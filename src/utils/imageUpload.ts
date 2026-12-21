import { isSupabaseConfigured, supabase } from '../lib/supabase';

const MAX_DIMENSION = 800;
const WEBP_QUALITY = 0.82;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface CompressUploadOptions {
  /** Longest edge after compression. Default 800 (avatars); the
   * Founder-page photo passes a larger value so it stays sharp. */
  maxDimension?: number;
}

/** Reject files canvas cannot (or should not) turn into a WebP photo. */
function assertUploadableImage(file: File): void {
  const name = file.name.toLowerCase();
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      `Image is ${(file.size / (1024 * 1024)).toFixed(1)} MB — the limit is 10 MB. ` +
        'Pick a smaller photo.'
    );
  }
  if (file.type === 'image/svg+xml' || name.endsWith('.svg')) {
    throw new Error('SVG files are not accepted here — upload a JPG, PNG or WebP photo instead.');
  }
  if (
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  ) {
    throw new Error(
      'HEIC/HEIF photos cannot be converted in the browser. ' +
        'Convert it to JPG or PNG first, then upload.'
    );
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not an image file. Upload a JPG, PNG or WebP photo.`);
  }
  if (!file.type && !/\.(jpe?g|png|webp|gif|avif|bmp)$/.test(name)) {
    throw new Error(`"${file.name}" does not look like an image file. Upload a JPG, PNG or WebP photo.`);
  }
}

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
  memberRole: string,
  options: CompressUploadOptions = {}
): Promise<CompressedUploadResult> {
  assertUploadableImage(file);
  const maxDimension = Math.min(2400, Math.max(200, options.maxDimension ?? MAX_DIMENSION));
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

  const scale = Math.min(1, maxDimension / Math.max(imageBitmap.width, imageBitmap.height));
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
        if (!blob) {
          reject(new Error('WebP compression failed.'));
        } else if (blob.type !== 'image/webp') {
          // Browsers without WebP encoding silently return a PNG blob;
          // uploading that under a .webp name would break the image.
          reject(
            new Error(
              'This browser cannot encode WebP images, so the photo was not uploaded. ' +
                'Try a current Chrome/Edge/Firefox, or paste an https image URL instead.'
            )
          );
        } else {
          resolve(blob);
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
      publicUrl: `${data.publicUrl}?v=${Date.now().toString(36)}`,
      fileName,
      uploadedToStorage: true,
      bytes: webpBlob.size,
    };
  }

  const dataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY);
  if (!dataUrl.startsWith('data:image/webp')) {
    throw new Error(
      'This browser cannot encode WebP images, so the photo was not saved. ' +
        'Try a current Chrome/Edge/Firefox, or paste an https image URL instead.'
    );
  }
  return {
    publicUrl: dataUrl,
    fileName,
    uploadedToStorage: false,
    bytes: webpBlob.size,
  };
}
