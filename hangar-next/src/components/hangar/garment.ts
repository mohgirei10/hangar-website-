import * as THREE from "three";
import type { Product } from "@/lib/products";
import type { InspectionAngle, QualityProfile } from "./types";

export interface GarmentNode {
  product: Product;
  index: number;
  root: THREE.Group;
  swingPivot: THREE.Group;
  fabricGroup: THREE.Group;
  tagPivot: THREE.Group;
  hitMeshes: THREE.Object3D[];
  baseX: number;
  baseY: number;
  baseZ: number;
  spinOffset: number;
  inspectYaw: number;
  targetInspectYaw: number;
  inspectLift: number;
  targetInspectLift: number;
  tagAngle: number;
  tagVelocity: number;
  update: (
    elapsed: number,
    dt: number,
    railVelocity: number,
    isFocused: boolean,
    isSelected: boolean
  ) => void;
  setInspectionAngle: (angle: InspectionAngle) => void;
  addDragYaw: (deltaYaw: number) => void;
  dispose: () => void;
}

function getMaterialPalette(tone: Product["fabricTone"]): {
  fabric: string;
  trim: string;
  accent: string;
} {
  switch (tone) {
    case "sageDeep":
      return { fabric: "#7d8974", trim: "#4b1827", accent: "#eef2ea" };
    case "wineSoft":
      return { fabric: "#682539", trim: "#2c0b15", accent: "#d7ddd2" };
    case "emberDark":
      return { fabric: "#360d19", trim: "#4b1827", accent: "#ff6b1a" };
    case "wine":
    default:
      return { fabric: "#4b1827", trim: "#2c0b15", accent: "#d7ddd2" };
  }
}

function createClothShape(silhouette: Product["silhouette"]): THREE.Shape {
  const shape = new THREE.Shape();

  if (silhouette === "coat") {
    shape.moveTo(-0.22, -0.05);
    shape.quadraticCurveTo(0, -0.14, 0.22, -0.05);
    shape.lineTo(0.66, -0.26);
    shape.lineTo(0.84, -1.12);
    shape.lineTo(0.62, -1.16);
    shape.lineTo(0.5, -0.56);
    shape.lineTo(0.58, -1.96);
    shape.lineTo(-0.58, -1.96);
    shape.lineTo(-0.5, -0.56);
    shape.lineTo(-0.62, -1.16);
    shape.lineTo(-0.84, -1.12);
    shape.lineTo(-0.66, -0.26);
    shape.closePath();
    return shape;
  }

  if (silhouette === "overshirt") {
    shape.moveTo(-0.18, -0.06);
    shape.lineTo(0, -0.12);
    shape.lineTo(0.18, -0.06);
    shape.lineTo(0.6, -0.26);
    shape.lineTo(0.76, -0.98);
    shape.lineTo(0.56, -1.02);
    shape.lineTo(0.46, -0.52);
    shape.lineTo(0.5, -1.68);
    shape.lineTo(-0.5, -1.68);
    shape.lineTo(-0.46, -0.52);
    shape.lineTo(-0.56, -1.02);
    shape.lineTo(-0.76, -0.98);
    shape.lineTo(-0.6, -0.26);
    shape.closePath();
    return shape;
  }

  if (silhouette === "knit") {
    shape.moveTo(-0.2, -0.07);
    shape.quadraticCurveTo(0, -0.15, 0.2, -0.07);
    shape.lineTo(0.58, -0.28);
    shape.lineTo(0.7, -1.02);
    shape.lineTo(0.52, -1.05);
    shape.lineTo(0.44, -0.54);
    shape.lineTo(0.48, -1.62);
    shape.lineTo(-0.48, -1.62);
    shape.lineTo(-0.44, -0.54);
    shape.lineTo(-0.52, -1.05);
    shape.lineTo(-0.7, -1.02);
    shape.lineTo(-0.58, -0.28);
    shape.closePath();
    return shape;
  }

  shape.moveTo(-0.46, -0.16);
  shape.lineTo(0.46, -0.16);
  shape.lineTo(0.54, -1.85);
  shape.lineTo(0.12, -1.85);
  shape.lineTo(0.03, -0.78);
  shape.lineTo(-0.03, -0.78);
  shape.lineTo(-0.12, -1.85);
  shape.lineTo(-0.54, -1.85);
  shape.closePath();
  return shape;
}

export function createGarmentNode(
  product: Product,
  index: number,
  profile: QualityProfile
): GarmentNode {
  const disposables: Array<{ dispose: () => void }> = [];
  const palette = getMaterialPalette(product.fabricTone);

  const root = new THREE.Group();
  const baseX = product.railOffset;
  const baseY = 1.55;
  const baseZ = 0;
  root.position.set(baseX, baseY, baseZ);

  const swingPivot = new THREE.Group();
  root.add(swingPivot);

  const hookGeo = new THREE.TorusGeometry(0.09, 0.018, 12, 24, Math.PI * 1.45);
  const hookMat = new THREE.MeshStandardMaterial({
    color: "#2c0b15",
    roughness: 0.28,
    metalness: 0.78,
  });
  disposables.push(hookGeo, hookMat);

  const hook = new THREE.Mesh(hookGeo, hookMat);
  hook.position.set(0, 0.04, 0);
  hook.rotation.z = Math.PI * 0.15;
  hook.castShadow = true;
  swingPivot.add(hook);

  const yokeGeo = new THREE.BoxGeometry(0.96, 0.045, 0.075);
  const yokeMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.5,
    metalness: 0.35,
  });
  disposables.push(yokeGeo, yokeMat);

  const yoke = new THREE.Mesh(yokeGeo, yokeMat);
  yoke.position.set(0, -0.06, 0);
  yoke.castShadow = true;
  swingPivot.add(yoke);

  const fabricGroup = new THREE.Group();
  swingPivot.add(fabricGroup);

  const shape = createClothShape(product.silhouette);
  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: profile.isLowPower ? 2 : 4,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.032,
    curveSegments: profile.curveSegments,
  });
  extrudeGeo.translate(0, 0, -0.08);

  const clothMat = new THREE.MeshStandardMaterial({
    color: palette.fabric,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  disposables.push(extrudeGeo, clothMat);

  const clothMesh = new THREE.Mesh(extrudeGeo, clothMat);
  clothMesh.castShadow = true;
  clothMesh.receiveShadow = true;
  clothMesh.userData = { productId: product.id };
  fabricGroup.add(clothMesh);

  const hemGeo = new THREE.BoxGeometry(1.06, 0.055, 0.22);
  const hemMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.65,
    metalness: 0.12,
  });
  disposables.push(hemGeo, hemMat);

  const hemMesh = new THREE.Mesh(hemGeo, hemMat);
  hemMesh.position.set(0, -1.84, 0);
  hemMesh.castShadow = true;
  hemMesh.userData = { productId: product.id };
  fabricGroup.add(hemMesh);

  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.38, -0.24, 0.11);
  swingPivot.add(tagPivot);

  const cordGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6);
  const cordMat = new THREE.MeshStandardMaterial({
    color: "#2c0b15",
    roughness: 0.7,
  });
  const tagCardGeo = new THREE.BoxGeometry(0.14, 0.22, 0.012);
  const tagCardMat = new THREE.MeshStandardMaterial({
    color: product.soldOutSizes.length === product.sizes.length ? "#8d9984" : "#ff6b1a",
    roughness: 0.45,
    metalness: 0.08,
  });
  disposables.push(cordGeo, cordMat, tagCardGeo, tagCardMat);

  const cord = new THREE.Mesh(cordGeo, cordMat);
  cord.position.y = -0.08;
  tagPivot.add(cord);

  const tagCard = new THREE.Mesh(tagCardGeo, tagCardMat);
  tagCard.position.y = -0.26;
  tagCard.castShadow = true;
  tagCard.userData = { productId: product.id };
  tagPivot.add(tagCard);

  let spinOffset = 0;
  let inspectYaw = 0;
  let targetInspectYaw = 0;
  let inspectLift = 0;
  let targetInspectLift = 0;
  let tagAngle = 0;
  let tagVelocity = 0;

  const setInspectionAngle = (angle: InspectionAngle) => {
    if (angle === "front") targetInspectYaw = 0;
    if (angle === "side") targetInspectYaw = Math.PI * 0.5;
    if (angle === "back") targetInspectYaw = Math.PI;
  };

  const addDragYaw = (deltaYaw: number) => {
    targetInspectYaw += deltaYaw;
  };

  const update = (
    elapsed: number,
    dt: number,
    railVelocity: number,
    isFocused: boolean,
    isSelected: boolean
  ) => {
    const safeDt = Math.min(dt, 0.05);

    const turnSpeed = isFocused ? 0.34 : 0.16;
    spinOffset += safeDt * turnSpeed;

    const swayTarget = THREE.MathUtils.clamp(railVelocity * -0.025, -0.14, 0.14);
    fabricGroup.rotation.z = THREE.MathUtils.lerp(
      fabricGroup.rotation.z,
      swayTarget + Math.sin(elapsed * 1.4 + index) * 0.015,
      1 - Math.exp(-safeDt * 8)
    );
    fabricGroup.rotation.x = THREE.MathUtils.lerp(
      fabricGroup.rotation.x,
      Math.abs(railVelocity) * 0.015,
      1 - Math.exp(-safeDt * 8)
    );

    const tagForce =
      -18 * tagAngle - 3.6 * tagVelocity - railVelocity * 0.65;
    tagVelocity += tagForce * safeDt;
    tagAngle += tagVelocity * safeDt;
    tagPivot.rotation.z = tagAngle;
    tagPivot.rotation.y = Math.sin(elapsed * 1.8 + index * 1.1) * 0.16;

    targetInspectLift = isSelected ? 0.38 : 0;
    inspectLift = THREE.MathUtils.lerp(
      inspectLift,
      targetInspectLift,
      1 - Math.exp(-safeDt * 9)
    );
    inspectYaw = THREE.MathUtils.lerp(
      inspectYaw,
      targetInspectYaw,
      1 - Math.exp(-safeDt * 10)
    );

    root.position.y = baseY + inspectLift;
    root.position.z = baseZ + (isSelected ? 1.15 : isFocused ? 0.18 : 0);

    swingPivot.rotation.y = isSelected
      ? inspectYaw
      : Math.sin(spinOffset) * 0.42;
  };

  return {
    product,
    index,
    root,
    swingPivot,
    fabricGroup,
    tagPivot,
    hitMeshes: [clothMesh, hemMesh, tagCard],
    baseX,
    baseY,
    baseZ,
    spinOffset,
    inspectYaw,
    targetInspectYaw,
    inspectLift,
    targetInspectLift,
    tagAngle,
    tagVelocity,
    update,
    setInspectionAngle,
    addDragYaw,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
