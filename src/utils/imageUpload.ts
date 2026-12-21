import { isSupabaseConfigured, supabase } from '../lib/supabase';

const MAX_DIMENSION = 800;
const WEBP_QUALITY = 0.82;

export function slugifySeoSegment(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function buildSeoAvatarFileName(name: string, role: string): string {
  const nameSlug = slugifySeoSegment(name) || 'builder';
  const roleSlug = slugifySeoSegment(role) || 'member';
  return `${nameSlug}-${roleSlug}-future-builders-venture.webp`;
}

export interface CompressedUploadResult {
  publicUrl: string;
  fileName: string;
  uploadedToStorage: boolean;
  bytes: number;
}

/**
 * Compresses an uploaded image via HTML5 Canvas to WebP (max 800px, quality 0.82),
 * renames using the SEO slug convention, and uploads to Supabase Storage `avatars` bucket.
 * Inline WebP data URL only when Supabase is not configured at all: if it
 * is configured and the upload fails, this throws — silently storing a
 * base64 blob in the database would bloat every row that references it.
 */
export async function compressAndUploadAvatar(
  file: File,
  memberName: string,
  memberRole: string
): Promise<CompressedUploadResult> {
  // Unique suffix so re-uploading the same name+role never overwrites
  // the previous image (buildSeoAvatarFileName stays deterministic for
  // the admin slug preview).
  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const fileName = buildSeoAvatarFileName(memberName, memberRole).replace(
    /\.webp$/,
    `-${uniqueSuffix}.webp`
  );

  const imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode selected image file.'));
    };
    img.src = objectUrl;
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(imageBitmap.width, imageBitmap.height));
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser Canvas 2D context unavailable.');
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const webpBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('WebP compression failed.'));
        }
      },
      'image/webp',
      WEBP_QUALITY
    );
  });

  if (isSupabaseConfigured && supabase) {
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, webpBlob, {
        contentType: 'image/webp',
        upsert: false,
      });
    if (uploadError) {
      throw new Error(
        `Supabase Storage upload failed (${uploadError.message}). ` +
          'Nothing was saved as a fallback — check the avatars bucket/policies and try again.'
      );
    }
    const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
    if (!data?.publicUrl) {
      throw new Error('Supabase Storage upload succeeded but no public URL was returned.');
    }
    return {
      publicUrl: data.publicUrl,
      fileName,
      uploadedToStorage: true,
      bytes: webpBlob.size,
    };
  }

  const dataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY);
  return {
    publicUrl: dataUrl,
    fileName,
    uploadedToStorage: false,
    bytes: webpBlob.size,
  };
}
