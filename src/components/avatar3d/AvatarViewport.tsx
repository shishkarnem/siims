import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  getModelMeta,
  type AvatarCameraPreset,
  type AvatarLabState,
} from './avatarTypes';
import { loadAvatarBinary, type LoadModelProgress } from './engine/avatarCache';
import {
  PEDESTAL_HEIGHT,
  applyMaterialTints,
  applyOutfitVisibility,
  buildLuxuryStage,
  classifyMaterialRole,
  computeTargetMorphWeights,
  createStudioTextures,
  detectSoftwareGl,
  disposeObjectTree,
  type AvatarMaterialRole,
  type LoadedMaterialColors,
} from './engine/avatarSceneHelpers';
import {
  applyGranularProportions,
  collectRigBones,
  findClosestBoneSlot,
  resetAllBoneRotations,
  type RigBoneMap,
} from './engine/avatarSkeletonHelpers';

export interface AvatarViewportHandle {
  capturePng: () => string | null;
  resetCamera: () => void;
  resetBones: () => void;
  selectBoneBySlot: (slotId: string) => void;
}

export interface LoadedModelInfo {
  fromCache: boolean;
  s3ExpiresHuman?: string;
  animations: string[];
  availableBoneSlots: { slotId: string; label: string }[];
  materialRoles: AvatarMaterialRole[];
}

interface AvatarViewportProps {
  state: AvatarLabState;
  customGlbBuffer: ArrayBuffer | null;
  cameraPreset: AvatarCameraPreset;
  presetTrigger: number;
  reloadTrigger: number;
  onModelLoaded?: (info: LoadedModelInfo) => void;
  onBonePicked?: (slotId: string, label: string) => void;
  onBoneDragPauseAnimation?: () => void;
}

interface ActiveAvatarRuntime {
  modelId: string;
  family: 'rocketbox' | 'mpfb' | 'custom';
  wrapper: THREE.Group;
  root: THREE.Object3D;
  baseScale: number;
  rigBones: RigBoneMap;
  mixer: THREE.AnimationMixer | null;
  actions: Map<string, THREE.AnimationAction>;
  currentAction: THREE.AnimationAction | null;
  morphMeshes: THREE.Mesh[];
  materials: LoadedMaterialColors[];
  animationNames: string[];
}

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _headWorld = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function computeCameraGoal(
  preset: AvatarCameraPreset,
  runtime: ActiveAvatarRuntime | null
): { pos: [number, number, number]; target: [number, number, number] } {
  const height = 1.7;
  let headY = 1.56;
  let headZ = 0.04;
  const headBone = runtime?.rigBones.bySlot.get('head');
  if (headBone) {
    headBone.getWorldPosition(_headWorld);
    if (_headWorld.y > 0.6 && _headWorld.y < 2.6) {
      headY = _headWorld.y + 0.06;
      headZ = _headWorld.z;
    }
  }
  switch (preset) {
    case 'portrait':
      return { pos: [0.12, headY + 0.01, headZ + 0.68], target: [0, headY - 0.01, headZ] };
    case 'threeQuarter':
      return { pos: [1.55, height * 0.74, 2.25], target: [0, height * 0.56, 0] };
    case 'back':
      return { pos: [-0.22, height * 0.74, -3.0], target: [0, height * 0.56, 0] };
    case 'full':
    default:
      return { pos: [0.22, height * 0.72, 3.05], target: [0, height * 0.56, 0] };
  }
}

export const AvatarViewport = forwardRef<AvatarViewportHandle, AvatarViewportProps>(
  function AvatarViewport(
    {
      state,
      customGlbBuffer,
      cameraPreset,
      presetTrigger,
      reloadTrigger,
      onModelLoaded,
      onBonePicked,
      onBoneDragPauseAnimation,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);
    const [progress, setProgress] = useState<LoadModelProgress | null>(null);
    const [loadError, setLoadError] = useState('');
    const [activeBoneLabel, setActiveBoneLabel] = useState('');

    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const transformRef = useRef<TransformControls | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const runtimeRef = useRef<ActiveAvatarRuntime | null>(null);
    const requestRenderRef = useRef<(() => void) | null>(null);
    const stateRef = useRef<AvatarLabState>(state);
    stateRef.current = state;

    const callbacksRef = useRef({ onModelLoaded, onBonePicked, onBoneDragPauseAnimation });
    callbacksRef.current = { onModelLoaded, onBonePicked, onBoneDragPauseAnimation };

    const cameraGoalRef = useRef<{
      active: boolean;
      pos: [number, number, number];
      target: [number, number, number];
    }>({
      active: false,
      pos: [0.22, 1.22, 3.05],
      target: [0, 0.96, 0],
    });

    const playAnimation = (
      rt: ActiveAvatarRuntime,
      name: string,
      playing: boolean,
      speed: number
    ) => {
      if (!rt.mixer || rt.actions.size === 0) return;
      const desired =
        rt.actions.get(name) ?? rt.actions.get('Idle') ?? Array.from(rt.actions.values())[0];
      if (!desired) return;
      if (rt.currentAction !== desired) {
        rt.currentAction?.fadeOut(0.28);
        desired.reset().fadeIn(0.28).play();
        rt.currentAction = desired;
      }
      desired.paused = !playing;
      desired.timeScale = speed;
    };

    const groundAvatar = (rt: ActiveAvatarRuntime) => {
      rt.wrapper.updateMatrixWorld(true);
      _box.setFromObject(rt.root);
      if (Number.isFinite(_box.min.y)) {
        rt.wrapper.position.y += PEDESTAL_HEIGHT - _box.min.y;
      }
    };

    const applyRuntimeState = (rt: ActiveAvatarRuntime, s: AvatarLabState) => {
      applyOutfitVisibility(rt.root, s.outfit, rt.family);
      applyMaterialTints(rt.materials, s);

      const heightFactor = s.body.heightCm / 170;
      rt.wrapper.scale.setScalar(rt.baseScale * heightFactor);
      applyGranularProportions(rt.rigBones, s.body, s.faceSliders);
      groundAvatar(rt);

      playAnimation(rt, s.animationName, s.animationPlaying && !s.interactiveBones, s.animationSpeed);
    };

    const attachGizmoToSlot = (slotId: string) => {
      const tc = transformRef.current;
      const rt = runtimeRef.current;
      if (!tc || !rt || !stateRef.current.interactiveBones) {
        tc?.detach();
        setActiveBoneLabel('');
        return;
      }
      const bone = rt.rigBones.bySlot.get(slotId);
      const found = rt.rigBones.list.find((x) => x.slotId === slotId);
      if (bone && found) {
        tc.attach(bone);
        setActiveBoneLabel(found.label);
      } else {
        tc.detach();
        setActiveBoneLabel('');
      }
      requestRenderRef.current?.();
    };

    useImperativeHandle(ref, () => ({
      capturePng: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        const tc = transformRef.current;
        if (!renderer || !scene || !camera) return null;
        const prevObj = tc?.object ?? null;
        if (tc && prevObj) tc.detach();
        renderer.render(scene, camera);
        let dataUrl: string | null = null;
        try {
          dataUrl = renderer.domElement.toDataURL('image/png');
        } catch {
          dataUrl = null;
        }
        if (tc && prevObj) tc.attach(prevObj);
        renderer.render(scene, camera);
        return dataUrl;
      },
      resetCamera: () => {
        const goal = computeCameraGoal('full', runtimeRef.current);
        cameraGoalRef.current = { active: true, pos: goal.pos, target: goal.target };
        requestRenderRef.current?.();
      },
      resetBones: () => {
        const rt = runtimeRef.current;
        if (!rt) return;
        resetAllBoneRotations(rt.rigBones);
        groundAvatar(rt);
        requestRenderRef.current?.();
      },
      selectBoneBySlot: (slotId: string) => {
        attachGizmoToSlot(slotId);
      },
    }));

    // Mount WebGL scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return undefined;

      const isSoftwareGl = detectSoftwareGl();
      const width = Math.max(280, container.clientWidth);
      const height = Math.max(360, container.clientHeight);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
      } catch {
        setContextLost(true);
        return undefined;
      }

      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const textures = createStudioTextures(renderer.capabilities.getMaxAnisotropy());
      const scene = new THREE.Scene();
      scene.background = textures.backdrop;
      scene.fog = new THREE.Fog('#172957', 5.4, 14);
      sceneRef.current = scene;

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 45);
      camera.position.set(0.22, 1.22, 3.05);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.96, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 0.36;
      controls.maxDistance = 5.4;
      controls.minPolarAngle = 0.14;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.update();
      controlsRef.current = controls;

      // Real interactive skeleton rotation gizmo (TransformControls)
      const transform = new TransformControls(camera, renderer.domElement);
      transform.setMode('rotate');
      transform.setSize(0.55);
      transform.setSpace('local');
      scene.add(transform.getHelper());
      transformRef.current = transform;

      const onDraggingChanged = (event: { value: unknown }) => {
        const dragging = Boolean(event.value);
        controls.enabled = !dragging;
        if (dragging) {
          callbacksRef.current.onBoneDragPauseAnimation?.();
        }
      };
      transform.addEventListener('dragging-changed', onDraggingChanged);

      const onTransformChange = () => {
        const rt = runtimeRef.current;
        if (rt && transform.object) groundAvatar(rt);
        requestRenderRef.current?.();
      };
      transform.addEventListener('objectChange', onTransformChange);

      const handleControlStart = () => {
        cameraGoalRef.current.active = false;
      };
      controls.addEventListener('start', handleControlStart);

      // Raycast click on avatar to select closest skeleton bone directly
      let pointerDownX = 0;
      let pointerDownY = 0;
      const handlePointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      };
      const handlePointerUp = (e: PointerEvent) => {
        if (!stateRef.current.interactiveBones) return;
        const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (moved > 6) return; // Was an orbit drag, not a click
        const rt = runtimeRef.current;
        if (!rt) return;

        const rect = renderer.domElement.getBoundingClientRect();
        _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointer, camera);

        const hits = _raycaster.intersectObject(rt.root, true);
        if (hits.length === 0) return;
        const closest = findClosestBoneSlot(rt.rigBones, hits[0].point);
        if (closest) {
          transform.attach(closest.bone);
          setActiveBoneLabel(closest.label);
          callbacksRef.current.onBonePicked?.(closest.slotId, closest.label);
          callbacksRef.current.onBoneDragPauseAnimation?.();
          requestRenderRef.current?.();
        }
      };
      renderer.domElement.addEventListener('pointerdown', handlePointerDown);
      renderer.domElement.addEventListener('pointerup', handlePointerUp);

      const stageHandle = buildLuxuryStage(textures);
      scene.add(stageHandle.stage);

      scene.add(new THREE.HemisphereLight('#c4d8ff', '#3a2d26', 0.95));

      const keyLight = new THREE.DirectionalLight('#fff0d9', 2.15);
      keyLight.position.set(2.4, 3.5, 2.8);
      keyLight.castShadow = true;
      const mapSize = isSoftwareGl ? 512 : 1024;
      keyLight.shadow.mapSize.set(mapSize, mapSize);
      keyLight.shadow.camera.near = 0.4;
      keyLight.shadow.camera.far = 10;
      keyLight.shadow.camera.left = -1.6;
      keyLight.shadow.camera.right = 1.6;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -0.4;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.025;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#f2d6a0', 1.2);
      rimLight.position.set(-2.3, 2.3, -2.5);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight('#a8c4f5', 0.62);
      fillLight.position.set(-2.5, 1.4, 2.1);
      scene.add(fillLight);

      const extraLights: THREE.Object3D[] = [];
      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const softL = new THREE.RectAreaLight('#fff6ea', 2.0, 1.6, 2.5);
        softL.position.set(-2.4, 1.75, 1.45);
        softL.lookAt(0, 1.1, 0);
        scene.add(softL);
        const softR = new THREE.RectAreaLight('#cce0ff', 1.65, 1.4, 2.3);
        softR.position.set(2.4, 1.8, 1.3);
        softR.lookAt(0, 1.1, 0);
        scene.add(softR);
        extraLights.push(softL, softR);
      }

      let disposed = false;
      let rafId = 0;
      let timerId: ReturnType<typeof setTimeout> | null = null;
      let drawPending = false;
      let lastTime = performance.now();
      let blinkCooldown = 2.8 + Math.random() * 2.2;
      let blinkPhase = 0;
      let elapsed = 0;

      const afterDraw = (cb: () => void) => {
        if (!isSoftwareGl) {
          rafId = window.requestAnimationFrame(cb);
          return;
        }
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync ? gl.clientWaitSync(sync, 0, 0) : gl.ALREADY_SIGNALED;
            if (status === gl.TIMEOUT_EXPIRED) {
              timerId = setTimeout(poll, 16);
              return;
            }
            if (sync) gl.deleteSync(sync);
            timerId = setTimeout(cb, 80);
          };
          timerId = setTimeout(poll, 16);
        } else {
          timerId = setTimeout(cb, 90);
        }
      };

      const renderFrame = () => {
        drawPending = false;
        if (disposed) return;

        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;

        const s = stateRef.current;
        const rt = runtimeRef.current;
        let needsContinuous = false;

        if (rt) {
          if (rt.mixer && s.animationPlaying && !s.interactiveBones) {
            rt.mixer.update(dt);
            needsContinuous = true;
          } else if (rt.family === 'mpfb' && s.animationPlaying && !s.interactiveBones) {
            const spine = rt.rigBones.bySlot.get('waist');
            const head = rt.rigBones.bySlot.get('head');
            if (spine) spine.rotation.x = Math.sin(elapsed * 1.45) * 0.018;
            if (head) head.rotation.y = Math.sin(elapsed * 0.55) * 0.05;
            needsContinuous = true;
          }

          if (s.turntable) {
            rt.wrapper.rotation.y += dt * 0.42;
            needsContinuous = true;
          }

          let blinkVal = 0;
          if (s.autoBlink) {
            needsContinuous = true;
            if (blinkPhase > 0) {
              blinkPhase += dt * 7.5;
              if (blinkPhase >= Math.PI) {
                blinkPhase = 0;
                blinkCooldown = 3.0 + Math.random() * 2.6;
              } else {
                blinkVal = Math.sin(blinkPhase);
              }
            } else {
              blinkCooldown -= dt;
              if (blinkCooldown <= 0) blinkPhase = 0.01;
            }
          }

          const targetWeights = computeTargetMorphWeights(s, blinkVal);
          for (let i = 0; i < rt.morphMeshes.length; i += 1) {
            const mesh = rt.morphMeshes[i];
            const dict = mesh.morphTargetDictionary;
            const infl = mesh.morphTargetInfluences;
            if (!dict || !infl) continue;
            for (const name of Object.keys(dict)) {
              const idx = dict[name];
              const tgt = targetWeights[name] ?? 0;
              const cur = infl[idx];
              const next = THREE.MathUtils.damp(cur, tgt, isSoftwareGl ? 18 : 10, dt);
              if (Math.abs(next - tgt) > 0.002) {
                infl[idx] = next;
                needsContinuous = true;
              } else {
                infl[idx] = tgt;
              }
            }
          }
        }

        if (cameraGoalRef.current.active) {
          _goalPos.set(...cameraGoalRef.current.pos);
          _goalTarget.set(...cameraGoalRef.current.target);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _goalPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _goalPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _goalPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, 7, dt);
          const dist =
            camera.position.distanceTo(_goalPos) + controls.target.distanceTo(_goalTarget);
          if (dist < 0.008) {
            camera.position.copy(_goalPos);
            controls.target.copy(_goalTarget);
            cameraGoalRef.current.active = false;
          } else {
            needsContinuous = true;
          }
        }

        const changed = controls.update();
        if (changed && !isSoftwareGl) needsContinuous = true;

        renderer.render(scene, camera);

        if (needsContinuous) {
          afterDraw(() => {
            if (!disposed) requestRender();
          });
        }
      };

      const requestRender = () => {
        if (disposed || drawPending) return;
        drawPending = true;
        rafId = window.requestAnimationFrame(renderFrame);
      };
      requestRenderRef.current = requestRender;

      controls.addEventListener('change', requestRender);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || disposed) return;
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      });
      ro.observe(container);

      requestRender();

      return () => {
        disposed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        if (timerId) clearTimeout(timerId);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
        renderer.domElement.removeEventListener('pointerup', handlePointerUp);
        transform.removeEventListener('dragging-changed', onDraggingChanged);
        transform.removeEventListener('objectChange', onTransformChange);
        transform.detach();
        scene.remove(transform.getHelper());
        transform.dispose();
        controls.removeEventListener('start', handleControlStart);
        controls.removeEventListener('change', requestRender);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        if (runtimeRef.current) {
          runtimeRef.current.mixer?.stopAllAction();
          scene.remove(runtimeRef.current.wrapper);
          disposeObjectTree(runtimeRef.current.wrapper);
          runtimeRef.current = null;
        }
        stageHandle.dispose();
        textures.dispose();
        extraLights.forEach((l) => scene.remove(l));
        envTex.dispose();
        pmrem.dispose();
        controls.dispose();
        renderer.dispose();
        rendererRef.current = null;
        sceneRef.current = null;
        cameraRef.current = null;
        controlsRef.current = null;
        transformRef.current = null;
        requestRenderRef.current = null;
      };
    }, []);

    // Load active model (catalog from IndexedDB/S3 OR local custom GLB buffer)
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return undefined;

      const modelMeta = getModelMeta(state.modelId, state.customModelName);
      const abort = new AbortController();
      let cancelled = false;

      const run = async () => {
        setLoadError('');
        try {
          let buffer: ArrayBuffer;
          let fromCache = false;
          let s3ExpiresHuman: string | undefined;

          if (modelMeta.id === 'custom') {
            if (!customGlbBuffer) {
              setProgress(null);
              return;
            }
            setProgress({ phase: 'parsing', percent: 90 });
            buffer = customGlbBuffer.slice(0);
            fromCache = true;
          } else {
            setProgress({ phase: 'cache', percent: 4 });
            const loaded = await loadAvatarBinary(modelMeta, abort.signal, (p) => {
              if (!cancelled) setProgress(p);
            });
            if (cancelled) return;
            buffer = loaded.buffer;
            fromCache = loaded.fromCache;
            s3ExpiresHuman = loaded.s3ExpiresHuman;
          }

          const loader = new GLTFLoader();
          const gltf = await new Promise<GLTF>((resolve, reject) => {
            loader.parse(buffer, '', resolve, reject);
          });
          if (cancelled) {
            disposeObjectTree(gltf.scene);
            return;
          }

          transformRef.current?.detach();
          setActiveBoneLabel('');

          if (runtimeRef.current) {
            runtimeRef.current.mixer?.stopAllAction();
            scene.remove(runtimeRef.current.wrapper);
            disposeObjectTree(runtimeRef.current.wrapper);
            runtimeRef.current = null;
          }

          const root = gltf.scene;
          const morphMeshes: THREE.Mesh[] = [];
          const materials: LoadedMaterialColors[] = [];
          const seenMats = new Set<THREE.Material>();

          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
              morphMeshes.push(mesh);
            }
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              if (seenMats.has(m)) return;
              seenMats.add(m);
              const std = m as THREE.MeshStandardMaterial;
              if (std && std.color) {
                const lname = (std.name || '').toLowerCase();
                if (
                  lname.includes('opacity') ||
                  lname.includes('eyelash') ||
                  lname.includes('eyebrow')
                ) {
                  std.side = THREE.DoubleSide;
                  if (std.alphaMap || std.map) std.alphaTest = 0.25;
                }
                materials.push({
                  material: std,
                  baseColor: std.color.clone(),
                  role: classifyMaterialRole(mesh.name || '', std.name || '', modelMeta.family),
                });
              }
            });
          });

          const rigBones = collectRigBones(root);

          const wrapper = new THREE.Group();
          wrapper.add(root);
          root.updateMatrixWorld(true);
          _box.setFromObject(root);
          _box.getSize(_size);
          _box.getCenter(_center);
          const rawHeight = _size.y > 0.05 ? _size.y : 1.7;
          const baseScale = 1.7 / rawHeight;
          root.position.set(-_center.x, 0, -_center.z);
          wrapper.scale.setScalar(baseScale);
          wrapper.updateMatrixWorld(true);
          _box.setFromObject(root);
          wrapper.position.y = PEDESTAL_HEIGHT - _box.min.y;
          scene.add(wrapper);

          let mixer: THREE.AnimationMixer | null = null;
          const actions = new Map<string, THREE.AnimationAction>();
          const animationNames: string[] = [];
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(root);
            gltf.animations.forEach((clip) => {
              animationNames.push(clip.name);
              actions.set(clip.name, mixer!.clipAction(clip));
            });
          }

          const rt: ActiveAvatarRuntime = {
            modelId: modelMeta.id,
            family: modelMeta.family,
            wrapper,
            root,
            baseScale,
            rigBones,
            mixer,
            actions,
            currentAction: null,
            morphMeshes,
            materials,
            animationNames,
          };

          runtimeRef.current = rt;
          applyRuntimeState(rt, stateRef.current);

          const goal = computeCameraGoal('full', rt);
          cameraGoalRef.current = { active: true, pos: goal.pos, target: goal.target };
          setProgress(null);

          callbacksRef.current.onModelLoaded?.({
            fromCache,
            s3ExpiresHuman,
            animations: animationNames,
            availableBoneSlots: rigBones.list.map((b) => ({ slotId: b.slotId, label: b.label })),
            materialRoles: Array.from(new Set(materials.map((m) => m.role))),
          });
          requestRenderRef.current?.();
        } catch (err) {
          if (cancelled || abort.signal.aborted) return;
          setProgress(null);
          setLoadError(err instanceof Error ? err.message : 'Не удалось загрузить 3D-модель.');
        }
      };

      void run();
      return () => {
        cancelled = true;
        abort.abort();
      };
    }, [state.modelId, customGlbBuffer, reloadTrigger]);

    // Sync outfit, colors, body proportions, face sliders, animations live
    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      applyRuntimeState(rt, state);
      requestRenderRef.current?.();
    }, [
      state.outfit,
      state.topColor,
      state.trouserColor,
      state.shoeColor,
      state.skinColor,
      state.hairColor,
      state.eyeColor,
      state.body,
      state.faceSliders,
      state.expressionId,
      state.animationName,
      state.animationPlaying,
      state.animationSpeed,
      state.autoBlink,
      state.turntable,
    ]);

    // Toggle TransformControls bone gizmo
    useEffect(() => {
      if (state.interactiveBones) {
        attachGizmoToSlot(state.selectedBoneSlot);
      } else {
        transformRef.current?.detach();
        setActiveBoneLabel('');
        requestRenderRef.current?.();
      }
    }, [state.interactiveBones, state.selectedBoneSlot]);

    // Smooth camera preset transitions
    useEffect(() => {
      if (presetTrigger === 0) return;
      const goal = computeCameraGoal(cameraPreset, runtimeRef.current);
      cameraGoalRef.current = { active: true, pos: goal.pos, target: goal.target };
      requestRenderRef.current?.();
    }, [cameraPreset, presetTrigger]);

    const progressLabel = progress
      ? progress.phase === 'cache'
        ? 'Проверяем кэш браузера...'
        : progress.phase === 'signing'
          ? 'Готовим временную ссылку в S3 (60 мин)...'
          : progress.phase === 'parsing'
            ? 'Собираем 3D-сцену и материалы PBR...'
            : `Загружаем модель: ${progress.percent}%${
                progress.loadedMb && progress.totalMb
                  ? ` (${progress.loadedMb.toFixed(1)} / ${progress.totalMb.toFixed(1)} МБ)`
                  : ''
              }`
      : '';

    return (
      <div className="relative w-full h-full overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {state.interactiveBones && activeBoneLabel && (
          <div className="pointer-events-none absolute top-3 right-3 z-10 px-3 py-1 border border-amber-200/80 bg-transparent text-[14px] font-medium text-amber-200">
            Кость: {activeBoneLabel} · Вращайте кольца
          </div>
        )}

        {progress && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#0f1c40]/92">
            <p className="text-[16px] font-semibold text-gold-gradient max-w-md">
              {progressLabel}
            </p>
            <div className="w-full max-w-xs h-2 border border-amber-200/80 bg-transparent overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 transition-[width] duration-150"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="text-[14px] text-white/90 max-w-sm">
              После загрузки модель кэшируется в IndexedDB и открывается мгновенно даже после редеплоя.
            </p>
          </div>
        )}

        {(loadError || contextLost) && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#0f1c40]/95">
            <p className="text-[16px] font-semibold text-gold-gradient">
              {contextLost ? '3D-контекст временно недоступен' : 'Ошибка загрузки 3D-модели'}
            </p>
            <p className="text-[14px] text-white max-w-md">
              {contextLost
                ? 'Обновите страницу, чтобы снова открыть интерактивную 3D-примерочную.'
                : loadError}
            </p>
          </div>
        )}
      </div>
    );
  }
);
