/**
 * Crops and enhances an uploaded portrait image to exact 35x45 mm studio
 * proportions (413 x 531 px at 300 DPI) on a pure white background.
 */
export async function processStudioPortrait(
  file: File,
  studioEnhance: boolean
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid PNG, JPG, or WebP portrait image.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image file is too large. Please choose a photo under 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    const targetW = 413; // 35 mm @ 300 DPI
    const targetH = 531; // 45 mm @ 300 DPI
    const targetRatio = targetW / targetH;
    const srcRatio = img.naturalWidth / img.naturalHeight;

    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (srcRatio > targetRatio) {
      sw = Math.round(img.naturalHeight * targetRatio);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(img.naturalWidth / targetRatio);
      // Slight upward bias (35%) to preserve headroom in vertical portraits
      sy = Math.round((img.naturalHeight - sh) * 0.35);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);

    if (studioEnhance) {
      ctx.filter = 'contrast(1.06) brightness(1.05) saturate(1.03)';
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    ctx.filter = 'none';

    if (studioEnhance) {
      // Gentle pure-white studio peripheral backdrop normalization
      const frame = ctx.getImageData(0, 0, targetW, targetH);
      const data = frame.data;
      for (let y = 0; y < targetH; y++) {
        for (let x = 0; x < targetW; x++) {
          const i = (y * targetW + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          const maxChannel = Math.max(r, g, b);
          const minChannel = Math.min(r, g, b);
          const neutralSpread = maxChannel - minChannel;

          // Only lift very bright, neutral near-white background pixels
          if (luminance > 224 && neutralSpread < 18) {
            const blend = Math.min(1, (luminance - 224) / 22);
            data[i] = Math.round(r + (255 - r) * blend);
            data[i + 1] = Math.round(g + (255 - g) * blend);
            data[i + 2] = Math.round(b + (255 - b) * blend);
          }
        }
      }
      ctx.putImageData(frame, 0, 0);
    }

    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
