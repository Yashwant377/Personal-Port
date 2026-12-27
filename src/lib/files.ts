// File validation, image compression and thumbnail generation (all in the browser).

export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const PDF_MIME = ["application/pdf"];
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;

export type FileKind = "image" | "image+pdf" | "pdf";

/** Returns an error message, or null when the file is acceptable. */
export function validateFile(file: File, kind: FileKind): string | null {
  const allowed = kind === "pdf" ? PDF_MIME : kind === "image" ? IMAGE_MIME : [...IMAGE_MIME, ...PDF_MIME];
  if (!allowed.includes(file.type)) {
    return `"${file.name}" is not a supported file type.`;
  }
  const isPdf = file.type === "application/pdf";
  const max = isPdf ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) {
    return `"${file.name}" is too large (max ${Math.round(max / 1024 / 1024)} MB).`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = url;
  });
}

function supportsWebp(): boolean {
  try {
    return document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
}

function drawScaled(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export interface ProcessedImage {
  src: string;
  thumb: string;
  width: number;
  height: number;
  size: number;
}

/**
 * Compresses an image (max 1800px), creates a 480px thumbnail,
 * and returns data URLs. GIFs are kept as-is to preserve animation.
 */
export async function processImage(file: File): Promise<ProcessedImage> {
  const err = validateFile(file, "image");
  if (err) throw new Error(err);
  const img = await loadImage(file);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  if (file.type === "image/gif") {
    const original = await readAsDataUrl(file);
    return { src: original, thumb: original, width, height, size: file.size };
  }
  const mime = supportsWebp() ? "image/webp" : "image/jpeg";
  const full = drawScaled(img, 1800);
  const src = full.toDataURL(mime, 0.82);
  const thumb = drawScaled(img, 480).toDataURL(mime, 0.8);
  return { src, thumb, width, height, size: Math.round((src.length * 3) / 4) };
}

/** Image dimensions of a data URL (used for media library info). */
export function imageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

/** Approximate byte size of a base64 data URL. */
export function dataUrlSize(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return 0;
  return Math.round(((dataUrl.length - comma - 1) * 3) / 4);
}

/** Triggers a file download for a data URL (works for PDFs and images). */
export function downloadDataUrl(dataUrl: string, fileName: string, fallbackMime = "application/pdf") {
  const url = URL.createObjectURL(dataUrlToBlob(dataUrl, fallbackMime));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function dataUrlToBlob(dataUrl: string, fallbackMime = "application/octet-stream"): Blob {
  const [head, body = ""] = dataUrl.split(",");
  const mime = /data:([^;]+)/.exec(head)?.[1] || fallbackMime;
  const isB64 = head.includes(";base64");
  const bin = isB64 ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
