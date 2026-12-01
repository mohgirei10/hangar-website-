import * as THREE from "three";
import type { QualityProfile } from "./types";

export interface RoomRig {
  group: THREE.Group;
  railMesh: THREE.Mesh;
  dispose: () => void;
}

function createEnvironmentTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#eef2ea");

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5),
    new THREE.MeshBasicMaterial({ color: "#fff5ec" })
  );
  warmPanel.position.set(4, 5, 4);
  warmPanel.lookAt(0, 1.5, 0);
  envScene.add(warmPanel);

  const sagePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 6),
    new THREE.MeshBasicMaterial({ color: "#d7ddd2" })
  );
  sagePanel.position.set(-5, 3, 2);
  sagePanel.lookAt(0, 1.5, 0);
  envScene.add(sagePanel);

  const wineBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 4),
    new THREE.MeshBasicMaterial({ color: "#4b1827" })
  );
  wineBounce.position.set(0, -3, 0);
  wineBounce.rotation.x = -Math.PI / 2;
  envScene.add(wineBounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  warmPanel.geometry.dispose();
  (warmPanel.material as THREE.Material).dispose();
  sagePanel.geometry.dispose();
  (sagePanel.material as THREE.Material).dispose();
  wineBounce.geometry.dispose();
  (wineBounce.material as THREE.Material).dispose();
  pmrem.dispose();

  return rt.texture;
}

export function buildHangarRoom(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  profile: QualityProfile
): RoomRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const envTex = createEnvironmentTexture(renderer);
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;
  disposables.push(envTex);

  const keyLight = new THREE.DirectionalLight("#fff7f0", 1.85);
  keyLight.position.set(3.5, 6.2, 4.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  const d = 7.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  group.add(keyLight);

  const fillLight = new THREE.HemisphereLight("#eef2ea", "#4b1827", 0.92);
  fillLight.position.set(0, 6, 0);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight("#ff6b1a", 0.42);
  rimLight.position.set(-4.5, 3.2, -3.2);
  group.add(rimLight);

  const floorGeo = new THREE.PlaneGeometry(34, 14);
  const floorMat = new THREE.MeshStandardMaterial({
    color: "#c8d0c2",
    roughness: 0.34,
    metalness: 0.14,
  });
  disposables.push(floorGeo, floorMat);

  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.25;
  floor.receiveShadow = true;
  group.add(floor);

  const sheenGeo = new THREE.PlaneGeometry(24, 2.2);
  const sheenMat = new THREE.MeshStandardMaterial({
    color: "#eef2ea",
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.26,
  });
  disposables.push(sheenGeo, sheenMat);

  const sheen = new THREE.Mesh(sheenGeo, sheenMat);
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(0, -2.245, 0);
  group.add(sheen);

  const backWallGeo = new THREE.PlaneGeometry(34, 10);
  const backWallMat = new THREE.MeshStandardMaterial({
    color: "#d7ddd2",
    roughness: 0.88,
    metalness: 0.02,
  });
  disposables.push(backWallGeo, backWallMat);

  const backWall = new THREE.Mesh(backWallGeo, backWallMat);
  backWall.position.set(0, 2.2, -2.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  const dadoGeo = new THREE.BoxGeometry(34, 0.12, 0.08);
  const dadoMat = new THREE.MeshStandardMaterial({
    color: "#4b1827",
    roughness: 0.65,
    metalness: 0.1,
  });
  disposables.push(dadoGeo, dadoMat);

  const dadoRail = new THREE.Mesh(dadoGeo, dadoMat);
  dadoRail.position.set(0, -0.65, -2.45);
  group.add(dadoRail);

  const railGeo = new THREE.CylinderGeometry(
    0.045,
    0.045,
    15.5,
    profile.isLowPower ? 16 : 28
  );
  railGeo.rotateZ(Math.PI / 2);
  const railMat = new THREE.MeshStandardMaterial({
    color: "#2c0b15",
    roughness: 0.32,
    metalness: 0.72,
  });
  disposables.push(railGeo, railMat);

  const railMesh = new THREE.Mesh(railGeo, railMat);
  railMesh.position.set(0, 1.55, 0);
  railMesh.castShadow = true;
  group.add(railMesh);

  const postGeo = new THREE.CylinderGeometry(0.05, 0.055, 3.82, 16);
  const postMat = new THREE.MeshStandardMaterial({
    color: "#4b1827",
    roughness: 0.42,
    metalness: 0.6,
  });
  disposables.push(postGeo, postMat);

  for (const xPos of [-7.4, 7.4]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xPos, -0.35, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);
  }

  scene.add(group);

  return {
    group,
    railMesh,
    dispose: () => {
      scene.remove(group);
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
