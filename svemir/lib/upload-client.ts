"use client";

/**
 * Browser side of image uploads, shared by Change image, the add form and the
 * note editor. Returns the stored image's URL, or throws with a message that
 * makes sense to a person.
 */

// Vercel refuses request bodies over 4.5 MB, so anything near that is shrunk
// in the browser first (the server caps images at 1600px anyway).
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_EDGE = 2400;

async function shrink(file: Blob): Promise<Blob> {
  // Re-encoding a GIF would drop its animation.
  if (file.size <= MAX_UPLOAD_BYTES || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const out = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/webp", 0.88)
    );
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}

export async function uploadImageFile(file: Blob): Promise<string> {
  const body = await shrink(file);
  if (body.size > MAX_UPLOAD_BYTES) {
    throw new Error("That image is too large (max 4 MB).");
  }
  const fd = new FormData();
  fd.append("file", body, "image");
  const res = await fetch("/api/upload-image", { method: "POST", body: fd });
  // A crashed server answers with an HTML page, so don't assume JSON.
  const data = (await res.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;
  if (!res.ok || !data?.url) {
    throw new Error(data?.error ?? `Upload failed (error ${res.status}). Please try again.`);
  }
  return data.url;
}
