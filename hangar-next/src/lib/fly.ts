export interface FlyOptions {
  imageUrl: string;
  sourceEl: HTMLElement | null;
  targetEl: HTMLElement | null;
  reducedMotion: boolean;
  onComplete?: () => void;
}

export function flyGarmentToBag({
  imageUrl,
  sourceEl,
  targetEl,
  reducedMotion,
  onComplete,
}: FlyOptions): void {
  if (typeof document === "undefined" || !sourceEl || !targetEl || !imageUrl) {
    onComplete?.();
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const dstRect = targetEl.getBoundingClientRect();

  if (srcRect.width === 0 || dstRect.width === 0) {
    onComplete?.();
    return;
  }

  const ghost = document.createElement("img");
  ghost.src = imageUrl;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.position = "fixed";
  ghost.style.left = `${srcRect.left + srcRect.width * 0.2}px`;
  ghost.style.top = `${srcRect.top + srcRect.height * 0.15}px`;
  ghost.style.width = `${Math.max(56, Math.min(112, srcRect.width * 0.6))}px`;
  ghost.style.height = `${Math.max(72, Math.min(140, srcRect.height * 0.72))}px`;
  ghost.style.objectFit = "cover";
  ghost.style.zIndex = "70";
  ghost.style.pointerEvents = "none";
  ghost.style.borderRadius = "2px";
  ghost.style.boxShadow = "0 18px 36px rgba(27, 5, 12, 0.35)";
  ghost.style.border = "1px solid rgba(75, 24, 39, 0.25)";

  if (reducedMotion) {
    ghost.style.transition = "opacity 160ms linear";
    ghost.style.opacity = "0.9";
    document.body.appendChild(ghost);
    requestAnimationFrame(() => {
      ghost.style.opacity = "0";
    });
    window.setTimeout(() => {
      ghost.remove();
      onComplete?.();
    }, 170);
    return;
  }

  const deltaX =
    dstRect.left + dstRect.width / 2 - (srcRect.left + srcRect.width * 0.2 + 36);
  const deltaY =
    dstRect.top + dstRect.height / 2 - (srcRect.top + srcRect.height * 0.15 + 45);

  ghost.style.transformOrigin = "center center";
  ghost.style.transform = "translate3d(0px, 0px, 0px) scale(1) rotate(0deg)";
  ghost.style.opacity = "1";
  ghost.style.transition =
    "transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-in 120ms";

  document.body.appendChild(ghost);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ghost.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0px) scale(0.24) rotate(-8deg)`;
      ghost.style.opacity = "0.15";
    });
  });

  window.setTimeout(() => {
    ghost.remove();
    onComplete?.();
  }, 580);
}
