export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_GIF_BYTES = 1.5 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 2_800_000;
const MAX_DIMENSION = 1400;

export interface ProcessedImage {
  /** Transient data URL used for immediate previews; never persisted. */
  preview: string;
  /** Binary payload written to IndexedDB. */
  blob: Blob;
  alt: string;
  width: number;
  height: number;
  /** True when the original image has transparent pixels. */
  transparent: boolean;
}

/** Decodes a `data:` URL (base64 or URL-encoded) into a Blob. */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return null;

  const header = dataUrl.slice(0, comma);
  const payload = dataUrl.slice(comma + 1);
  const mime = /^data:([^;,]+)/i.exec(header)?.[1] ?? 'application/octet-stream';

  try {
    if (/;base64/i.test(header)) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(payload)], { type: mime });
  } catch {
    return null;
  }
}

function hasTransparentPixels(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
): boolean {
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] < 255) return true;
  }
  return false;
}

function encodeTransparentImage(canvas: HTMLCanvasElement): string {
  let src = canvas.toDataURL('image/webp', 0.82);
  if (!src.startsWith('data:image/webp')) {
    src = canvas.toDataURL('image/png');
  }

  if (src.length <= MAX_DATA_URL_LENGTH) return src;

  // Keep the alpha channel: shrink the image instead of flattening it to JPEG.
  let scale = 0.85;
  while (scale > 0.35) {
    const width = Math.max(1, Math.round(canvas.width * scale));
    const height = Math.max(1, Math.round(canvas.height * scale));
    const smaller = document.createElement('canvas');
    smaller.width = width;
    smaller.height = height;
    const context = smaller.getContext('2d');
    if (!context) break;
    context.drawImage(canvas, 0, 0, width, height);
    src = smaller.toDataURL('image/webp', 0.7);
    if (!src.startsWith('data:image/webp')) {
      src = smaller.toDataURL('image/png');
    }
    if (src.length <= MAX_DATA_URL_LENGTH) return src;
    scale *= 0.82;
  }

  return src;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Não foi possível ler o arquivo de imagem.'));
    };
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('O arquivo de imagem está corrompido ou não pôde ser aberto.'));
    };
    image.src = url;
  });
}

/**
 * Samples the decoded first frame to detect alpha. Used for GIFs, which are
 * stored as-is to keep their animation instead of being re-encoded.
 */
async function detectImageTransparency(blob: Blob): Promise<boolean> {
  let image: HTMLImageElement;
  try {
    image = await loadImageElement(blob);
  } catch {
    return false;
  }
  if (!image.naturalWidth || !image.naturalHeight) return false;

  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return false;
  context.drawImage(image, 0, 0, width, height);
  return hasTransparentPixels(context, width, height);
}

/**
 * Validates and downsizes a local image before it is stored in IndexedDB.
 * Returns the binary payload plus a short-lived preview URL.
 */
export async function processImageFile(file: File): Promise<ProcessedImage> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Formato inválido. Envie uma imagem PNG, JPG, WEBP ou GIF.');
  }
  if (file.size === 0) {
    throw new Error('O arquivo está vazio. Escolha outra imagem.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('A imagem é muito grande. O limite é de 10 MB.');
  }

  if (file.type === 'image/gif') {
    if (file.size > MAX_GIF_BYTES) {
      throw new Error('GIFs animados devem ter no máximo 1,5 MB. Tente um arquivo menor.');
    }
    const [preview, transparent] = await Promise.all([
      readAsDataUrl(file),
      detectImageTransparency(file),
    ]);
    return {
      preview,
      blob: file,
      alt: file.name.replace(/\.[^.]+$/, ''),
      width: 0,
      height: 0,
      transparent,
    };
  }

  let image: HTMLImageElement;
  try {
    image = await loadImageElement(file);
  } catch (error) {
    throw error instanceof Error ? error : new Error('Não foi possível abrir a imagem.');
  }

  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('A imagem não possui dimensões válidas.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Seu navegador não conseguiu processar a imagem.');
  }

  // JPEG has no alpha channel, so give it an explicit white background. PNG and
  // WEBP are drawn as-is to preserve transparency.
  if (file.type === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(image, 0, 0, width, height);

  // Check the pixels themselves instead of trusting the file MIME type: some
  // browsers and drag sources report an empty or generic type for valid PNGs.
  const transparent = hasTransparentPixels(context, width, height);

  let src = transparent
    ? encodeTransparentImage(canvas)
    : canvas.toDataURL('image/webp', 0.82);

  if (!transparent && !src.startsWith('data:image/webp')) {
    src = canvas.toDataURL('image/jpeg', 0.82);
  }

  if (!transparent && src.length > MAX_DATA_URL_LENGTH) {
    src = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (src.length > MAX_DATA_URL_LENGTH) {
    throw new Error('A imagem ficou grande demais após o processamento. Tente uma imagem menor.');
  }

  const blob = dataUrlToBlob(src);
  if (!blob) {
    throw new Error('Não foi possível preparar a imagem para salvar.');
  }

  return { preview: src, blob, alt: file.name.replace(/\.[^.]+$/, ''), width, height, transparent };
}
