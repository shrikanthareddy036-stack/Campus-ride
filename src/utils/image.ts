const MAX_SHEETS_CELL_CHARS = 45000;
const TARGET_SIZE = 150;

/**
 * Center-crops and compresses any uploaded/captured image into a lightweight
 * ~150x150 JPEG base64 data URL so it fits safely inside a Google Sheet cell.
 */
export async function compressFacePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 15 MB.');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize photo compressor on this device.');
  }

  // Center-crop square so portraits look balanced in circular/rounded avatars
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const side = Math.min(srcWidth, srcHeight);
  const sx = Math.max(0, (srcWidth - side) / 2);
  const sy = Math.max(0, (srcHeight - side) / 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

  // Step down JPEG quality if needed to stay safely below Google Sheets' 50k char cell limit
  const qualities = [0.72, 0.58, 0.45, 0.34];
  let result = '';
  for (const q of qualities) {
    result = canvas.toDataURL('image/jpeg', q);
    if (result.length <= MAX_SHEETS_CELL_CHARS) {
      return result;
    }
  }

  // Final smaller fallback if image is unusually noisy
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = 120;
  smallCanvas.height = 120;
  const sCtx = smallCanvas.getContext('2d');
  if (sCtx) {
    sCtx.drawImage(canvas, 0, 0, 120, 120);
    const smaller = smallCanvas.toDataURL('image/jpeg', 0.5);
    if (smaller.length <= MAX_SHEETS_CELL_CHARS) {
      return smaller;
    }
  }

  throw new Error('Could not compress this photo small enough. Try a simpler selfie.');
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode selected image.'));
    img.src = src;
  });
}
