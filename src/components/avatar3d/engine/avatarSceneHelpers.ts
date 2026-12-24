import * as THREE from 'three';
import {
  EXPRESSION_PRESETS,
  type AvatarLabState,
  type AvatarModelFamily,
  type AvatarOutfitId,
} from '../avatarTypes';

export const PEDESTAL_HEIGHT = 0.08;

export function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) loseExt.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function createStudioTextures(maxAnisotropy: number) {
  const [bgCanvas, bgCtx] = makeCanvas(512, 512);
  const bgGrad = bgCtx.createLinearGradient(0, 0, 0, 512);
  bgGrad.addColorStop(0, '#0f1c40');
  bgGrad.addColorStop(0.5, '#1b3166');
  bgGrad.addColorStop(0.84, '#243c78');
  bgGrad.addColorStop(1, '#122046');
  bgCtx.fillStyle = bgGrad;
  bgCtx.fillRect(0, 0, 512, 512);
  const halo = bgCtx.createRadialGradient(256, 220, 20, 256, 240, 270);
  halo.addColorStop(0, 'rgba(235, 204, 134, 0.24)');
  halo.addColorStop(0.45, 'rgba(130, 158, 220, 0.14)');
  halo.addColorStop(1, 'rgba(16, 29, 64, 0)');
  bgCtx.fillStyle = halo;
  bgCtx.fillRect(0, 0, 512, 512);
  const backdrop = new THREE.CanvasTexture(bgCanvas);
  backdrop.colorSpace = THREE.SRGBColorSpace;
  backdrop.needsUpdate = true;

  const [pedCanvas, pedCtx] = makeCanvas(512, 512);
  const pGrad = pedCtx.createRadialGradient(256, 256, 20, 256, 256, 256);
  pGrad.addColorStop(0, '#27407f');
  pGrad.addColorStop(0.6, '#182957');
  pGrad.addColorStop(1, '#0c1530');
  pedCtx.fillStyle = pGrad;
  pedCtx.fillRect(0, 0, 512, 512);
  for (let r = 48; r < 246; r += 36) {
    pedCtx.beginPath();
    pedCtx.arc(256, 256, r, 0, Math.PI * 2);
    pedCtx.strokeStyle = r === 216 ? 'rgba(229,195,112,0.75)' : 'rgba(229,195,112,0.16)';
    pedCtx.lineWidth = r === 216 ? 3 : 1.3;
    pedCtx.stroke();
  }
  const pedestalTop = new THREE.CanvasTexture(pedCanvas);
  pedestalTop.colorSpace = THREE.SRGBColorSpace;
  pedestalTop.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  pedestalTop.needsUpdate = true;

  const [shCanvas, shCtx] = makeCanvas(256, 256);
  const shGrad = shCtx.createRadialGradient(128, 128, 14, 128, 128, 122);
  shGrad.addColorStop(0, 'rgba(5,9,22,0.62)');
  shGrad.addColorStop(0.45, 'rgba(5,9,22,0.3)');
  shGrad.addColorStop(1, 'rgba(5,9,22,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    backdrop,
    pedestalTop,
    contactShadow,
    dispose: () => {
      backdrop.dispose();
      pedestalTop.dispose();
      contactShadow.dispose();
    },
  };
}

export function buildLuxuryStage(textures: ReturnType<typeof createStudioTextures>) {
  const stage = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const floor = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(7.2, 64)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#13224a',
        roughness: 0.72,
        metalness: 0.14,
      })
    )
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  stage.add(floor);

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e5c370',
      roughness: 0.25,
      metalness: 0.9,
    })
  );

  const outerRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.95, 0.968, 72)), goldMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.003;
  stage.add(outerRing);

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const floorShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 1.9)), shadowMat);
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = 0.002;
  stage.add(floorShadow);

  const pedSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#142450', roughness: 0.34, metalness: 0.36 })
  );
  const pedTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pedestalTop,
      roughness: 0.26,
      metalness: 0.42,
    })
  );
  const pedBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.48, 0.54, PEDESTAL_HEIGHT, 48)),
    [pedSideMat, pedTopMat, pedSideMat]
  );
  pedBase.position.y = PEDESTAL_HEIGHT / 2;
  pedBase.receiveShadow = true;
  pedBase.castShadow = true;
  stage.add(pedBase);

  const pedRingTop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.48, 0.008, 12, 64)),
    goldMat
  );
  pedRingTop.rotation.x = Math.PI / 2;
  pedRingTop.position.y = PEDESTAL_HEIGHT - 0.004;
  stage.add(pedRingTop);

  const feetShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.7, 0.48)), shadowMat);
  feetShadow.rotation.x = -Math.PI / 2;
  feetShadow.position.y = PEDESTAL_HEIGHT + 0.002;
  stage.add(feetShadow);

  return {
    stage,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export type AvatarMaterialRole =
  | 'skin'
  | 'hair'
  | 'eye'
  | 'top'
  | 'trouser'
  | 'shoe'
  | 'other';

export interface LoadedMaterialColors {
  material: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  role: AvatarMaterialRole;
}

export function classifyMaterialRole(
  meshName: string,
  matName: string,
  family: AvatarModelFamily
): AvatarMaterialRole {
  const m = matName.toLowerCase();
  const n = meshName.toLowerCase();

  if (family === 'mpfb') {
    if (m.includes('high-poly') || n.includes('high-poly') || m.includes('eye')) return 'eye';
    if (
      m.includes('ponytail') ||
      n.includes('ponytail') ||
      m.includes('eyebrow') ||
      m.includes('eyelash') ||
      m.includes('hair')
    ) {
      return 'hair';
    }
    if (m.includes('suit') || n.includes('suit') || m.includes('cloth')) return 'top';
    if (m.includes('body') || n === 'base' || m.includes('skin')) return 'skin';
    return 'other';
  }

  if (family === 'rocketbox') {
    if (m.includes('trouser') || n.includes('trouser')) return 'trouser';
    if (m.includes('shoe') || n.includes('shoe')) return 'shoe';
    if (m.includes('top_') || n.includes('top_') || n.includes('outfit_original')) return 'top';
    if (m.includes('opacity') || n === 'hair' || n.includes('hair')) return 'hair';
    if (m.includes('skin_') || n.includes('skin_') || m.includes('_head')) return 'skin';
    return 'other';
  }

  // Generic heuristics for user-uploaded local GLB/GLTF models
  if (/(iris|eye|cornea|pupil)/.test(m) || /(iris|eye)/.test(n)) return 'eye';
  if (/(hair|brow|lash|ponytail|braid|bob)/.test(m) || /hair/.test(n)) return 'hair';
  if (/(shoe|boot|heel|sandal|sneaker)/.test(m) || /(shoe|boot)/.test(n)) return 'shoe';
  if (/(pant|trouser|jean|skirt|short|bottom|legwear)/.test(m)) return 'trouser';
  if (/(shirt|top|dress|gown|coat|blazer|jacket|suit|sweater|hoodie|cloth|outfit|tshirt|tee)/.test(m)) {
    return 'top';
  }
  if (/(skin|body|head|face|hand|arm|neck)/.test(m) || /(body|head|skin)/.test(n)) return 'skin';
  return 'other';
}

export function applyOutfitVisibility(
  root: THREE.Object3D,
  outfit: AvatarOutfitId,
  family: AvatarModelFamily
): void {
  if (family !== 'rocketbox') return;
  const showOriginal = outfit === 'original';
  const showShirt = outfit === 'shirt';
  const showTee = outfit === 'tee';

  root.traverse((obj) => {
    const name = obj.name || '';
    if (name === 'Outfit_original' || name === 'Skin_original') {
      obj.visible = showOriginal;
    } else if (name === 'Top_shirt' || name === 'Skin_shirt') {
      obj.visible = showShirt;
    } else if (name === 'Top_tee' || name === 'Skin_tee') {
      obj.visible = showTee;
    } else if (name === 'Trousers' || name === 'Shoes') {
      obj.visible = showShirt || showTee;
    }
  });
}

const _tint = new THREE.Color();

export function applyMaterialTints(
  entries: LoadedMaterialColors[],
  state: AvatarLabState
): void {
  for (let i = 0; i < entries.length; i += 1) {
    const { material, baseColor, role } = entries[i];
    if (role === 'top') {
      material.color.copy(baseColor).multiply(_tint.set(state.topColor));
    } else if (role === 'trouser') {
      material.color.copy(baseColor).multiply(_tint.set(state.trouserColor));
    } else if (role === 'shoe') {
      material.color.copy(baseColor).multiply(_tint.set(state.shoeColor));
    } else if (role === 'skin') {
      material.color.copy(baseColor).multiply(_tint.set(state.skinColor));
    } else if (role === 'hair') {
      material.color.copy(baseColor).multiply(_tint.set(state.hairColor));
    } else if (role === 'eye') {
      material.color.copy(baseColor).multiply(_tint.set(state.eyeColor));
    }
  }
}

export function computeTargetMorphWeights(
  state: AvatarLabState,
  blinkValue: number
): Record<string, number> {
  const preset = EXPRESSION_PRESETS.find((e) => e.id === state.expressionId);
  const w: Record<string, number> = { ...(preset?.weights ?? {}) };

  const fs = state.faceSliders;
  if (fs.smile > 0.001) {
    w.mouthSmileLeft = Math.min(1, (w.mouthSmileLeft ?? 0) + fs.smile);
    w.mouthSmileRight = Math.min(1, (w.mouthSmileRight ?? 0) + fs.smile);
    w.cheekSquintLeft = Math.min(1, (w.cheekSquintLeft ?? 0) + fs.smile * 0.45);
    w.cheekSquintRight = Math.min(1, (w.cheekSquintRight ?? 0) + fs.smile * 0.45);
  }
  if (fs.browRaise > 0.001) {
    w.browInnerUp = Math.min(1, (w.browInnerUp ?? 0) + fs.browRaise);
    w.browOuterUpLeft = Math.min(1, (w.browOuterUpLeft ?? 0) + fs.browRaise * 0.85);
    w.browOuterUpRight = Math.min(1, (w.browOuterUpRight ?? 0) + fs.browRaise * 0.85);
  }
  if (fs.browFurrow > 0.001) {
    w.browDownLeft = Math.min(1, (w.browDownLeft ?? 0) + fs.browFurrow);
    w.browDownRight = Math.min(1, (w.browDownRight ?? 0) + fs.browFurrow);
  }
  if (fs.squint > 0.001) {
    w.eyeSquintLeft = Math.min(1, (w.eyeSquintLeft ?? 0) + fs.squint);
    w.eyeSquintRight = Math.min(1, (w.eyeSquintRight ?? 0) + fs.squint);
  }
  if (fs.eyeWide > 0.001) {
    w.eyeWideLeft = Math.min(1, (w.eyeWideLeft ?? 0) + fs.eyeWide);
    w.eyeWideRight = Math.min(1, (w.eyeWideRight ?? 0) + fs.eyeWide);
  }
  if (fs.mouthOpen > 0.001) {
    w.jawOpen = Math.min(1, (w.jawOpen ?? 0) + fs.mouthOpen);
  }
  if (fs.cheekPuff > 0.001) {
    w.cheekPuff = Math.min(1, (w.cheekPuff ?? 0) + fs.cheekPuff);
  }
  if (fs.noseLift > 0.001) {
    w.noseSneerLeft = Math.min(1, (w.noseSneerLeft ?? 0) + fs.noseLift);
    w.noseSneerRight = Math.min(1, (w.noseSneerRight ?? 0) + fs.noseLift);
  }
  if (fs.lipFullness > 0.001) {
    w.mouthPucker = Math.min(1, (w.mouthPucker ?? 0) + fs.lipFullness * 0.55);
    w.mouthUpperUpLeft = Math.min(1, (w.mouthUpperUpLeft ?? 0) + fs.lipFullness * 0.35);
    w.mouthUpperUpRight = Math.min(1, (w.mouthUpperUpRight ?? 0) + fs.lipFullness * 0.35);
    w.mouthLowerDownLeft = Math.min(1, (w.mouthLowerDownLeft ?? 0) + fs.lipFullness * 0.3);
    w.mouthLowerDownRight = Math.min(1, (w.mouthLowerDownRight ?? 0) + fs.lipFullness * 0.3);
  }
  if (fs.jawForward > 0.001) {
    w.jawForward = Math.min(1, (w.jawForward ?? 0) + fs.jawForward);
  }
  if (fs.gazeX > 0.01) {
    w.eyeLookOutRight = fs.gazeX;
    w.eyeLookInLeft = fs.gazeX;
  } else if (fs.gazeX < -0.01) {
    w.eyeLookOutLeft = -fs.gazeX;
    w.eyeLookInRight = -fs.gazeX;
  }
  if (fs.gazeY > 0.01) {
    w.eyeLookUpLeft = fs.gazeY;
    w.eyeLookUpRight = fs.gazeY;
  } else if (fs.gazeY < -0.01) {
    w.eyeLookDownLeft = -fs.gazeY;
    w.eyeLookDownRight = -fs.gazeY;
  }
  if (blinkValue > 0.001) {
    w.eyeBlinkLeft = Math.max(w.eyeBlinkLeft ?? 0, blinkValue);
    w.eyeBlinkRight = Math.max(w.eyeBlinkRight ?? 0, blinkValue);
  }
  return w;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  const seenMats = new Set<THREE.Material>();
  const seenTexs = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (seenMats.has(m)) return;
        seenMats.add(m);
        Object.values(m).forEach((val) => {
          if (val && typeof val === 'object' && 'isTexture' in val) {
            const t = val as THREE.Texture;
            if (!seenTexs.has(t)) {
              seenTexs.add(t);
              t.dispose();
            }
          }
        });
        m.dispose();
      });
    }
  });
}
