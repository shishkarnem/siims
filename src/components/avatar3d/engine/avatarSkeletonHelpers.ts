import * as THREE from 'three';
import { SKELETON_BONE_SLOTS, type BodyProportions, type FaceSliders } from '../avatarTypes';

export interface RigBoneMap {
  bySlot: Map<string, THREE.Object3D>;
  baseScale: Map<THREE.Object3D, THREE.Vector3>;
  baseRotation: Map<THREE.Object3D, THREE.Euler>;
  list: { slotId: string; label: string; bone: THREE.Object3D }[];
}

export function collectRigBones(root: THREE.Object3D): RigBoneMap {
  const bySlot = new Map<string, THREE.Object3D>();
  const baseScale = new Map<THREE.Object3D, THREE.Vector3>();
  const baseRotation = new Map<THREE.Object3D, THREE.Euler>();
  const allObjects: { obj: THREE.Object3D; lname: string }[] = [];

  root.traverse((obj) => {
    const lname = (obj.name || '').toLowerCase().trim();
    if (!lname) return;
    allObjects.push({ obj, lname });
    if (!baseScale.has(obj)) {
      baseScale.set(obj, obj.scale.clone());
      baseRotation.set(obj, obj.rotation.clone());
    }
  });

  const list: { slotId: string; label: string; bone: THREE.Object3D }[] = [];

  for (const slot of SKELETON_BONE_SLOTS) {
    let matched: THREE.Object3D | undefined;
    for (const pattern of slot.patterns) {
      matched = allObjects.find((x) => x.lname === pattern)?.obj;
      if (matched) break;
    }
    if (!matched) {
      for (const pattern of slot.patterns) {
        matched = allObjects.find(
          (x) =>
            (x.obj as THREE.Bone).isBone &&
            x.lname.includes(pattern.replace('mixamorig:', ''))
        )?.obj;
        if (matched) break;
      }
    }
    if (matched) {
      bySlot.set(slot.id, matched);
      list.push({ slotId: slot.id, label: slot.label, bone: matched });
    }
  }

  return { bySlot, baseScale, baseRotation, list };
}

function scaleBoneXZ(
  rig: RigBoneMap,
  slotId: string,
  sx: number,
  sy: number,
  sz: number
): void {
  const bone = rig.bySlot.get(slotId);
  if (!bone) return;
  const base = rig.baseScale.get(bone);
  if (!base) return;
  bone.scale.set(base.x * sx, base.y * sy, base.z * sz);
}

export function applyGranularProportions(
  rig: RigBoneMap,
  body: BodyProportions,
  face: FaceSliders
): void {
  // Overall weight scales radial thickness (X/Z) while keeping height clean
  const w = body.weight;
  const hipsXZ = body.hips * (0.85 + (w - 1) * 0.65 + 0.15);
  const waistXZ = body.waist * (0.85 + (w - 1) * 0.72 + 0.15);
  const chestXZ = body.chest * (0.85 + (w - 1) * 0.55 + 0.15);
  const shoulderX = body.shoulders;
  const neckXZ = body.neck * (0.9 + (w - 1) * 0.3 + 0.1);
  const armXZ = body.upperArms * (0.88 + (w - 1) * 0.45 + 0.12);
  const foreXZ = body.forearms * (0.9 + (w - 1) * 0.35 + 0.1);
  const thighXZ = body.thighs * (0.86 + (w - 1) * 0.6 + 0.14);
  const calfXZ = body.calves * (0.88 + (w - 1) * 0.42 + 0.12);

  // Hips / pelvis
  scaleBoneXZ(rig, 'hips', hipsXZ, 1, hipsXZ);
  // Waist / lower spine (compensate parent scale slightly so torso stays proportional)
  const wInv = 1 / Math.max(0.65, hipsXZ);
  scaleBoneXZ(rig, 'waist', waistXZ * wInv, 1, waistXZ * wInv);
  // Chest / upper spine
  const cInv = 1 / Math.max(0.65, waistXZ);
  scaleBoneXZ(rig, 'chest', chestXZ * shoulderX * cInv, 1, chestXZ * cInv);

  // Neck & head (compensate torso scale so head stays natural)
  const neckInv = 1 / Math.max(0.65, chestXZ);
  scaleBoneXZ(rig, 'neck', neckXZ * neckInv, 1, neckXZ * neckInv);
  const headInv = 1 / Math.max(0.65, neckXZ);
  const hs = face.headScale;
  scaleBoneXZ(rig, 'head', hs * face.jawWidth * headInv, hs, hs * headInv);

  // Shoulders & Arms
  scaleBoneXZ(rig, 'leftShoulder', shoulderX * neckInv, 1, 1);
  scaleBoneXZ(rig, 'rightShoulder', shoulderX * neckInv, 1, 1);
  const sInv = 1 / Math.max(0.65, shoulderX);
  scaleBoneXZ(rig, 'leftArm', armXZ * sInv, 1, armXZ);
  scaleBoneXZ(rig, 'rightArm', armXZ * sInv, 1, armXZ);
  const aInv = 1 / Math.max(0.65, armXZ);
  scaleBoneXZ(rig, 'leftForeArm', foreXZ * aInv, 1, foreXZ * aInv);
  scaleBoneXZ(rig, 'rightForeArm', foreXZ * aInv, 1, foreXZ * aInv);
  const fInv = 1 / Math.max(0.65, foreXZ);
  scaleBoneXZ(rig, 'leftHand', body.hands * fInv, body.hands, body.hands * fInv);
  scaleBoneXZ(rig, 'rightHand', body.hands * fInv, body.hands, body.hands * fInv);

  // Legs & feet
  const legLen = body.legLength;
  const hInv = 1 / Math.max(0.65, hipsXZ);
  scaleBoneXZ(rig, 'leftUpLeg', thighXZ * hInv, legLen, thighXZ * hInv);
  scaleBoneXZ(rig, 'rightUpLeg', thighXZ * hInv, legLen, thighXZ * hInv);
  const tInv = 1 / Math.max(0.65, thighXZ);
  scaleBoneXZ(rig, 'leftLeg', calfXZ * tInv, 1, calfXZ * tInv);
  scaleBoneXZ(rig, 'rightLeg', calfXZ * tInv, 1, calfXZ * tInv);
  const clInv = 1 / Math.max(0.65, calfXZ);
  scaleBoneXZ(rig, 'leftFoot', body.feet * clInv, body.feet, body.feet * clInv);
  scaleBoneXZ(rig, 'rightFoot', body.feet * clInv, body.feet, body.feet * clInv);
}

export function resetAllBoneRotations(rig: RigBoneMap): void {
  rig.bySlot.forEach((bone) => {
    const base = rig.baseRotation.get(bone);
    if (base) bone.rotation.copy(base);
  });
}

const _boneWorldPos = new THREE.Vector3();

export function findClosestBoneSlot(
  rig: RigBoneMap,
  hitPoint: THREE.Vector3
): { slotId: string; label: string; bone: THREE.Object3D } | null {
  let best: { slotId: string; label: string; bone: THREE.Object3D } | null = null;
  let bestDistSq = Infinity;

  for (let i = 0; i < rig.list.length; i += 1) {
    const item = rig.list[i];
    item.bone.getWorldPosition(_boneWorldPos);
    const dSq = _boneWorldPos.distanceToSquared(hitPoint);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = item;
    }
  }
  return best;
}
