export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export type ImageValidationResult =
  | { ok: true; mime: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" }
  | { ok: false; error: string };

export function validateImageBytes(
  size: number,
  reportedType: string,
  bytes: Uint8Array
): ImageValidationResult {
  if (!Number.isInteger(size) || size <= 0) {
    return { ok: false, error: "Image file is empty." };
  }
  if (size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Image must be 5 MB or smaller." };
  }

  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isWebp =
    bytes.length >= 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === "RIFF" &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === "WEBP";

  const normalizedType = (reportedType || "").toLowerCase().split(";")[0].trim();

  if (isJpeg && normalizedType === "image/jpeg") {
    return { ok: true, mime: "image/jpeg", ext: "jpg" };
  }
  if (isPng && normalizedType === "image/png") {
    return { ok: true, mime: "image/png", ext: "png" };
  }
  if (isWebp && normalizedType === "image/webp") {
    return { ok: true, mime: "image/webp", ext: "webp" };
  }

  return { ok: false, error: "Only genuine JPG, PNG or WebP images are allowed." };
}
