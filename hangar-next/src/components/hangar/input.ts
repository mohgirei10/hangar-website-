import * as THREE from "three";

export interface HangarInputHandlers {
  onPanDelta: (deltaWorldX: number) => void;
  onWheelDelta: (deltaWorldX: number) => void;
  onArrowStep: (direction: -1 | 1) => void;
  onSelectProductId: (productId: string | null) => void;
  onDragInspectYaw: (deltaYaw: number) => void;
  onHoverChange: (isInteractive: boolean) => void;
  isInspecting: () => boolean;
}

export function attachHangarInput(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  getHitObjects: () => THREE.Object3D[],
  handlers: HangarInputHandlers
): () => void {
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  let activePointerId: number | null = null;
  let lastX = 0;
  let downX = 0;
  let downY = 0;
  let movedDistance = 0;

  const updatePointerNdc = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  };

  const pickProductId = (clientX: number, clientY: number): string | null => {
    updatePointerNdc(clientX, clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(getHitObjects(), false);
    for (const hit of hits) {
      const pid = hit.object.userData?.productId;
      if (typeof pid === "string") {
        return pid;
      }
    }
    return null;
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    activePointerId = e.pointerId;
    lastX = e.clientX;
    downX = e.clientX;
    downY = e.clientY;
    movedDistance = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) {
      if (!handlers.isInspecting()) {
        const hitId = pickProductId(e.clientX, e.clientY);
        handlers.onHoverChange(hitId !== null);
      }
      return;
    }

    const dx = e.clientX - lastX;
    lastX = e.clientX;
    movedDistance += Math.hypot(e.clientX - downX, e.clientY - downY) * 0.04;

    if (handlers.isInspecting()) {
      handlers.onDragInspectYaw(dx * 0.012);
    } else {
      const rect = canvas.getBoundingClientRect();
      const worldPerPx = rect.width > 0 ? 9.5 / rect.width : 0.01;
      handlers.onPanDelta(-dx * worldPerPx);
    }
  };

  const finishPointer = (e: PointerEvent, allowTap: boolean) => {
    if (activePointerId !== e.pointerId) return;
    const totalDrag = Math.hypot(e.clientX - downX, e.clientY - downY);
    activePointerId = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }

    if (allowTap && totalDrag < 7 && movedDistance < 1.2 && !handlers.isInspecting()) {
      const hitId = pickProductId(e.clientX, e.clientY);
      if (hitId) {
        handlers.onSelectProductId(hitId);
      }
    }
  };

  const handlePointerUp = (e: PointerEvent) => finishPointer(e, true);
  const handlePointerCancel = (e: PointerEvent) => finishPointer(e, false);

  const handleWheel = (e: WheelEvent) => {
    if (handlers.isInspecting()) return;
    e.preventDefault();
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    handlers.onWheelDelta(dominant * 0.0045);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlers.onArrowStep(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handlers.onArrowStep(1);
    } else if (e.key === "Escape" && handlers.isInspecting()) {
      e.preventDefault();
      handlers.onSelectProductId(null);
    }
  };

  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerup", handlePointerUp);
  canvas.addEventListener("pointercancel", handlePointerCancel);
  canvas.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("keydown", handleKeyDown);

  return () => {
    canvas.removeEventListener("pointerdown", handlePointerDown);
    canvas.removeEventListener("pointermove", handlePointerMove);
    canvas.removeEventListener("pointerup", handlePointerUp);
    canvas.removeEventListener("pointercancel", handlePointerCancel);
    canvas.removeEventListener("wheel", handleWheel);
    window.removeEventListener("keydown", handleKeyDown);
  };
}
