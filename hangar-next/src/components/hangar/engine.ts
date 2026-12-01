import * as THREE from "three";
import type { Product } from "@/lib/products";
import { createGarmentNode, type GarmentNode } from "./garment";
import { attachHangarInput } from "./input";
import { createRenderLoop } from "./loop";
import { buildHangarRoom } from "./room";
import type {
  HangarEngineCallbacks,
  InspectionAngle,
  QualityProfile,
} from "./types";

function detectQualityProfile(): QualityProfile {
  if (typeof window === "undefined") {
    return {
      isLowPower: false,
      maxPixelRatio: 2,
      shadowMapSize: 2048,
      curveSegments: 24,
    };
  }
  const cores = navigator.hardwareConcurrency ?? 4;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const isNarrow = window.innerWidth < 768;
  const isLowPower = isTouch || isNarrow || cores <= 4;

  return {
    isLowPower,
    maxPixelRatio: isLowPower ? 1.5 : 2,
    shadowMapSize: isLowPower ? 1024 : 2048,
    curveSegments: isLowPower ? 14 : 24,
  };
}

export class HangarEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private products: Product[];
  private callbacks: HangarEngineCallbacks;
  private profile: QualityProfile;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private nodes: GarmentNode[] = [];
  private roomDispose: () => void;
  private inputDetach: () => void;
  private loop: ReturnType<typeof createRenderLoop>;

  private targetCamX = 0;
  private currentCamX = 0;
  private camVelocity = 0;
  private activeIndex = 0;
  private selectedProductId: string | null = null;
  private reducedMotion = false;
  private disposed = false;

  public constructor(
    container: HTMLElement,
    products: Product[],
    callbacks: HangarEngineCallbacks
  ) {
    this.container = container;
    this.products = products;
    this.callbacks = callbacks;
    this.profile = detectQualityProfile();
    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#d7ddd2");
    this.scene.fog = new THREE.Fog("#d7ddd2", 9.5, 21);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    this.camera.position.set(0, 0.35, 5.8);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "block h-full w-full select-none";
    container.innerHTML = "";
    container.appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.profile.isLowPower,
      powerPreference: this.profile.isLowPower ? "low-power" : "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.profile.maxPixelRatio)
    );
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    const room = buildHangarRoom(this.scene, this.renderer, this.profile);
    this.roomDispose = room.dispose;

    this.products.forEach((product, idx) => {
      const node = createGarmentNode(product, idx, this.profile);
      this.scene.add(node.root);
      this.nodes.push(node);
    });

    if (this.products.length > 0) {
      this.targetCamX = this.products[0].railOffset;
      this.currentCamX = this.targetCamX;
      this.camera.position.x = this.currentCamX;
      this.callbacks.onActiveChange(0, this.products[0]);
    }

    const getHitObjects = () =>
      this.nodes.flatMap((node) => node.hitMeshes);

    this.inputDetach = attachHangarInput(
      this.canvas,
      this.camera,
      getHitObjects,
      {
        onPanDelta: (deltaWorldX) => {
          this.setTargetCamX(this.targetCamX + deltaWorldX);
        },
        onWheelDelta: (deltaWorldX) => {
          this.setTargetCamX(this.targetCamX + deltaWorldX);
        },
        onArrowStep: (dir) => {
          this.focusIndex(this.activeIndex + dir);
        },
        onSelectProductId: (productId) => {
          if (!productId) {
            this.selectProduct(null);
            return;
          }
          const foundIdx = this.nodes.findIndex(
            (n) => n.product.id === productId
          );
          if (foundIdx >= 0) {
            this.focusIndex(foundIdx);
            this.selectProduct(this.nodes[foundIdx].product);
          }
        },
        onDragInspectYaw: (deltaYaw) => {
          const activeNode = this.nodes.find(
            (n) => n.product.id === this.selectedProductId
          );
          activeNode?.addDragYaw(deltaYaw);
        },
        onHoverChange: (isInteractive) => {
          this.callbacks.onHoverInteractive(isInteractive);
        },
        isInspecting: () => this.selectedProductId !== null,
      }
    );

    window.addEventListener("resize", this.handleResize);
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.addEventListener(
      "webglcontextrestored",
      this.handleContextRestored
    );

    this.loop = createRenderLoop((elapsed, dt) => {
      this.step(elapsed, dt);
    });
    this.loop.start();
    this.callbacks.onReady();
  }

  private setTargetCamX(nextX: number): void {
    const minX = this.products[0]?.railOffset ?? -4.8;
    const maxX = this.products[this.products.length - 1]?.railOffset ?? 4.8;
    this.targetCamX = THREE.MathUtils.clamp(nextX, minX - 0.8, maxX + 0.8);

    let closestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    this.products.forEach((p, idx) => {
      const dist = Math.abs(p.railOffset - this.targetCamX);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== this.activeIndex && this.products[closestIdx]) {
      this.activeIndex = closestIdx;
      this.callbacks.onActiveChange(closestIdx, this.products[closestIdx]);
    }
  }

  public focusIndex(index: number): void {
    if (this.products.length === 0) return;
    const wrapped =
      ((index % this.products.length) + this.products.length) %
      this.products.length;
    this.activeIndex = wrapped;
    this.targetCamX = this.products[wrapped].railOffset;
    if (this.reducedMotion) {
      this.currentCamX = this.targetCamX;
    }
    this.callbacks.onActiveChange(wrapped, this.products[wrapped]);
  }

  public selectProduct(product: Product | null): void {
    this.selectedProductId = product ? product.id : null;
    if (product) {
      const idx = this.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        this.activeIndex = idx;
        this.targetCamX = product.railOffset;
        if (this.reducedMotion) {
          this.currentCamX = this.targetCamX;
        }
      }
    }
    this.callbacks.onSelectProduct(product);
  }

  public setInspectionAngle(angle: InspectionAngle): void {
    const activeNode = this.nodes.find(
      (n) => n.product.id === this.selectedProductId
    );
    activeNode?.setInspectionAngle(angle);
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.currentCamX = this.targetCamX;
    }
  }

  private step(elapsed: number, dt: number): void {
    if (this.disposed) return;

    const prevX = this.currentCamX;
    if (this.reducedMotion) {
      this.currentCamX = this.targetCamX;
      this.camVelocity = 0;
    } else {
      const smoothing = 1 - Math.exp(-dt * 8.5);
      this.currentCamX = THREE.MathUtils.lerp(
        this.currentCamX,
        this.targetCamX,
        smoothing
      );
      this.camVelocity = (this.currentCamX - prevX) / dt;
    }

    const targetZ = this.selectedProductId ? 4.45 : 5.8;
    const targetY = this.selectedProductId ? 0.52 : 0.35;
    this.camera.position.x = this.currentCamX;
    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      targetY,
      this.reducedMotion ? 1 : 1 - Math.exp(-dt * 7)
    );
    this.camera.position.z = THREE.MathUtils.lerp(
      this.camera.position.z,
      targetZ,
      this.reducedMotion ? 1 : 1 - Math.exp(-dt * 7)
    );

    const lookTargetY = this.selectedProductId ? 0.42 : 0.25;
    this.camera.lookAt(this.currentCamX, lookTargetY, 0);

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const isFocused = i === this.activeIndex;
      const isSelected = node.product.id === this.selectedProductId;
      node.update(elapsed, dt, this.camVelocity, isFocused, isSelected);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.profile.maxPixelRatio)
    );
    this.renderer.setSize(width, height, false);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.loop.stop();
    this.callbacks.onContextLost();
  };

  private handleContextRestored = (): void => {
    this.handleResize();
    this.loop.start();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loop.stop();
    this.inputDetach();
    window.removeEventListener("resize", this.handleResize);
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener(
      "webglcontextrestored",
      this.handleContextRestored
    );

    for (const node of this.nodes) {
      this.scene.remove(node.root);
      node.dispose();
    }
    this.nodes = [];
    this.roomDispose();
    this.renderer.dispose();
    if (this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
  }
}
