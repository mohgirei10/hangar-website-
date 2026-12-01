export interface LoopController {
  start: () => void;
  stop: () => void;
  isRunning: () => boolean;
}

export function createRenderLoop(
  onFrame: (elapsedSeconds: number, deltaSeconds: number) => void
): LoopController {
  let rafId: number | null = null;
  let running = false;
  let startTime = 0;
  let lastTime = 0;

  const tick = (now: number) => {
    if (!running) return;
    if (startTime === 0) {
      startTime = now;
      lastTime = now;
    }
    const elapsedSeconds = (now - startTime) / 1000;
    const deltaSeconds = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    onFrame(elapsedSeconds, deltaSeconds);
    rafId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running) return;
    running = true;
    startTime = 0;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return {
    start,
    stop,
    isRunning: () => running,
  };
}
