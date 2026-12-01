import type { Product } from "./products";

const IMAGE_CACHE = new Map<string, string>();

function getToneColors(tone: Product["fabricTone"]): {
  base: string;
  shade: string;
  highlight: string;
  stitch: string;
} {
  switch (tone) {
    case "sageDeep":
      return {
        base: "#8d9984",
        shade: "#66715e",
        highlight: "#b6c0ae",
        stitch: "#4b1827",
      };
    case "wineSoft":
      return {
        base: "#682539",
        shade: "#4b1827",
        highlight: "#8a4257",
        stitch: "#d7ddd2",
      };
    case "emberDark":
      return {
        base: "#4b1827",
        shade: "#2c0b15",
        highlight: "#682539",
        stitch: "#ff6b1a",
      };
    case "wine":
    default:
      return {
        base: "#4b1827",
        shade: "#2c0b15",
        highlight: "#682539",
        stitch: "#d7ddd2",
      };
  }
}

function drawSilhouettePath(
  ctx: CanvasRenderingContext2D,
  silhouette: Product["silhouette"],
  w: number,
  h: number
): void {
  ctx.beginPath();
  if (silhouette === "coat") {
    ctx.moveTo(w * 0.4, h * 0.12);
    ctx.quadraticCurveTo(w * 0.5, h * 0.16, w * 0.6, h * 0.12);
    ctx.lineTo(w * 0.82, h * 0.22);
    ctx.lineTo(w * 0.9, h * 0.58);
    ctx.lineTo(w * 0.78, h * 0.6);
    ctx.lineTo(w * 0.73, h * 0.34);
    ctx.lineTo(w * 0.77, h * 0.9);
    ctx.lineTo(w * 0.23, h * 0.9);
    ctx.lineTo(w * 0.27, h * 0.34);
    ctx.lineTo(w * 0.22, h * 0.6);
    ctx.lineTo(w * 0.1, h * 0.58);
    ctx.lineTo(w * 0.18, h * 0.22);
    ctx.closePath();
    return;
  }

  if (silhouette === "overshirt") {
    ctx.moveTo(w * 0.42, h * 0.14);
    ctx.lineTo(w * 0.5, h * 0.18);
    ctx.lineTo(w * 0.58, h * 0.14);
    ctx.lineTo(w * 0.8, h * 0.23);
    ctx.lineTo(w * 0.88, h * 0.54);
    ctx.lineTo(w * 0.77, h * 0.56);
    ctx.lineTo(w * 0.72, h * 0.33);
    ctx.lineTo(w * 0.74, h * 0.83);
    ctx.lineTo(w * 0.26, h * 0.83);
    ctx.lineTo(w * 0.28, h * 0.33);
    ctx.lineTo(w * 0.23, h * 0.56);
    ctx.lineTo(w * 0.12, h * 0.54);
    ctx.lineTo(w * 0.2, h * 0.23);
    ctx.closePath();
    return;
  }

  if (silhouette === "knit") {
    ctx.moveTo(w * 0.41, h * 0.15);
    ctx.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.59, h * 0.15);
    ctx.lineTo(w * 0.79, h * 0.24);
    ctx.lineTo(w * 0.85, h * 0.55);
    ctx.lineTo(w * 0.74, h * 0.57);
    ctx.lineTo(w * 0.7, h * 0.34);
    ctx.lineTo(w * 0.72, h * 0.81);
    ctx.lineTo(w * 0.28, h * 0.81);
    ctx.lineTo(w * 0.3, h * 0.34);
    ctx.lineTo(w * 0.26, h * 0.57);
    ctx.lineTo(w * 0.15, h * 0.55);
    ctx.lineTo(w * 0.21, h * 0.24);
    ctx.closePath();
    return;
  }

  ctx.moveTo(w * 0.27, h * 0.18);
  ctx.lineTo(w * 0.73, h * 0.18);
  ctx.lineTo(w * 0.77, h * 0.89);
  ctx.lineTo(w * 0.55, h * 0.89);
  ctx.lineTo(w * 0.5, h * 0.44);
  ctx.lineTo(w * 0.45, h * 0.89);
  ctx.lineTo(w * 0.23, h * 0.89);
  ctx.closePath();
}

export function renderGarmentDataUrl(product: Product): string {
  if (typeof document === "undefined") {
    return "";
  }
  const cacheKey = `${product.id}:${product.silhouette}:${product.fabricTone}`;
  const cached = IMAGE_CACHE.get(cacheKey);
  if (cached) {
    return cached;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return "";
  }

  const colors = getToneColors(product.fabricTone);
  ctx.fillStyle = "#eef2ea";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(75, 24, 39, 0.05)";
  ctx.lineWidth = 1;
  for (let x = 16; x < canvas.width; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  ctx.strokeStyle = "#2c0b15";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.5, 16);
  ctx.lineTo(canvas.width * 0.5, 42);
  ctx.moveTo(canvas.width * 0.22, canvas.height * 0.15);
  ctx.quadraticCurveTo(
    canvas.width * 0.5,
    canvas.height * 0.08,
    canvas.width * 0.78,
    canvas.height * 0.15
  );
  ctx.stroke();

  const grad = ctx.createLinearGradient(0, 40, canvas.width, canvas.height);
  grad.addColorStop(0, colors.highlight);
  grad.addColorStop(0.5, colors.base);
  grad.addColorStop(1, colors.shade);

  ctx.save();
  drawSilhouettePath(ctx, product.silhouette, canvas.width, canvas.height);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colors.stitch;
  ctx.stroke();

  ctx.strokeStyle = "rgba(27, 5, 12, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.42, canvas.height * 0.26);
  ctx.lineTo(canvas.width * 0.4, canvas.height * 0.86);
  ctx.moveTo(canvas.width * 0.58, canvas.height * 0.26);
  ctx.lineTo(canvas.width * 0.6, canvas.height * 0.86);
  ctx.stroke();
  ctx.restore();

  const url = canvas.toDataURL("image/png");
  IMAGE_CACHE.set(cacheKey, url);
  return url;
}
