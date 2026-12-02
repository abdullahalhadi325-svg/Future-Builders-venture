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
 * Falls back cleanly to an inline WebP data URL if Supabase Storage is not configured.
 */
export async function compressAndUploadAvatar(
  file: File,
  memberName: string,
  memberRole: string
): Promise<CompressedUploadResult> {
  const fileName = buildSeoAvatarFileName(memberName, memberRole);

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
    try {
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, webpBlob, {
          contentType: 'image/webp',
          upsert: true,
        });

      if (!uploadError) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        if (data?.publicUrl) {
          return {
            publicUrl: `${data.publicUrl}?v=${Date.now()}`,
            fileName,
            uploadedToStorage: true,
            bytes: webpBlob.size,
          };
        }
      }
    } catch {
      // Fall through cleanly to local WebP preview URL
    }
  }

  const dataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY);
  return {
    publicUrl: dataUrl,
    fileName,
    uploadedToStorage: false,
    bytes: webpBlob.size,
  };
}
