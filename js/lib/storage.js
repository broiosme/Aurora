// =========================================
// STORAGE HELPER — Image Upload + Resize
// js/lib/storage.js
// =========================================
import { supabase } from "./supabaseClient.js";
import { STORAGE_BUCKET } from "../config.js";

/**
 * Resize image di client sebelum upload (max 800px, jpeg 0.7)
 * Mengatasi quota & performa. Return Blob
 */
export function resizeImageFile(file, maxSize = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("File bukan gambar"));
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gagal resize gambar"));
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gagal load gambar"));
    };
    img.src = url;
  });
}

/**
 * Upload blob/file ke Supabase Storage bucket `aurora-images`
 * Return public URL
 */
export async function uploadImage(blobOrFile, ownerId) {
  const ext = "jpg";
  const fileName = `${ownerId || "anon"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(fileName, blobOrFile, {
      contentType: "image/jpeg",
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(data.path);
  return urlData.publicUrl;
}

/**
 * Helper gabungan: resize lalu upload
 */
export async function resizeAndUploadImage(file, ownerId) {
  const resizedBlob = await resizeImageFile(file, 800, 0.7);
  return uploadImage(resizedBlob, ownerId);
}

/**
 * Hapus image dari storage via URL (opsional, jika user hapus memory)
 */
export async function deleteImageByUrl(publicUrl) {
  try {
    const url = new URL(publicUrl);
    // path setelah /storage/v1/object/public/aurora-images/
    const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
    const idx = url.pathname.indexOf(marker);
    if (idx === -1) return;
    const path = url.pathname.slice(idx + marker.length);
    const decodedPath = decodeURIComponent(path);
    const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([decodedPath]);
    if (error) console.warn("[Storage] delete error:", error);
  } catch (e) {
    console.warn("[Storage] deleteImageByUrl failed:", e);
  }
}
