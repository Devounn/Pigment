export const MODEL_INPUT_SIZE = 256;
export const MAX_OUTPUT_SIDE = 1024;

/** Convert sRGB [0..255] to CIE Lab L channel in [0..100]. */
export function rgbToL(r8: number, g8: number, b8: number): number {
  let r = r8 / 255;
  let g = g8 / 255;
  let b = b8 / 255;

  r = r <= 0.04045 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  g = g <= 0.04045 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  b = b <= 0.04045 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);

  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const fy = y > 0.008856 ? Math.cbrt(y) : 7.787 * y + 16 / 116;
  return Math.max(0, Math.min(100, 116 * fy - 16));
}

/** Convert CIE Lab (L in [0..100], a/b in [-127..127]) to sRGB [0..255]. */
export function labToRgb(L: number, a: number, b: number): [number, number, number] {
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const d = 6 / 29;
  const finv = (t: number) => (t > d ? t * t * t : 3 * d * d * (t - 4 / 29));

  const X = 0.95047 * finv(fx);
  const Y = 1.0 * finv(fy);
  const Z = 1.08883 * finv(fz);

  const rl = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const gl = -0.969266 * X + 1.8760108 * Y + 0.041556 * Z;
  const bl = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;

  const gamma = (c: number) => {
    const clamped = Math.max(0, c);
    const s =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(s * 255)));
  };

  return [gamma(rl), gamma(gl), gamma(bl)];
}

export interface PreparedImage {
  width: number;
  height: number;
  lTensor: Float32Array;
  lFull: Float32Array;
  grayscaleDataUrl: string;
}

function drawToImageData(
  img: HTMLImageElement,
  width: number,
  height: number
): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * Extracts normalized 256x256 L tensor for ONNX inference and preserves
 * full-resolution L channel + grayscale preview for crisp reconstruction.
 */
export function prepareImage(img: HTMLImageElement): PreparedImage {
  let outW = img.naturalWidth || img.width;
  let outH = img.naturalHeight || img.height;

  if (Math.max(outW, outH) > MAX_OUTPUT_SIDE) {
    const scale = MAX_OUTPUT_SIDE / Math.max(outW, outH);
    outW = Math.round(outW * scale);
    outH = Math.round(outH * scale);
  }

  const data256 = drawToImageData(img, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const pixelCount256 = MODEL_INPUT_SIZE * MODEL_INPUT_SIZE;
  const lTensor = new Float32Array(pixelCount256);

  for (let i = 0; i < pixelCount256; i++) {
    const L = rgbToL(
      data256.data[i * 4],
      data256.data[i * 4 + 1],
      data256.data[i * 4 + 2]
    );
    lTensor[i] = L / 50.0 - 1.0;
  }

  const fullData = drawToImageData(img, outW, outH);
  const grayCanvas = document.createElement('canvas');
  grayCanvas.width = outW;
  grayCanvas.height = outH;
  const gCtx = grayCanvas.getContext('2d');
  if (!gCtx) throw new Error('Could not acquire 2D canvas context');

  const gImg = gCtx.createImageData(outW, outH);
  const lFull = new Float32Array(outW * outH);

  for (let i = 0; i < outW * outH; i++) {
    const L = rgbToL(
      fullData.data[i * 4],
      fullData.data[i * 4 + 1],
      fullData.data[i * 4 + 2]
    );
    lFull[i] = L;
    const v = Math.max(0, Math.min(255, Math.round(L * 2.55)));
    gImg.data[i * 4] = v;
    gImg.data[i * 4 + 1] = v;
    gImg.data[i * 4 + 2] = v;
    gImg.data[i * 4 + 3] = 255;
  }

  gCtx.putImageData(gImg, 0, 0);

  return {
    width: outW,
    height: outH,
    lTensor,
    lFull,
    grayscaleDataUrl: grayCanvas.toDataURL('image/png'),
  };
}

/**
 * Bilinearly upsamples predicted (2, 256, 256) normalized ab channels
 * onto full-resolution L and converts back to an sRGB PNG data URL.
 */
export function reconstructColorDataUrl(
  lFull: Float32Array,
  ab: Float32Array,
  width: number,
  height: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');

  const outImg = ctx.createImageData(width, height);
  const bOffset = MODEL_INPUT_SIZE * MODEL_INPUT_SIZE;

  for (let y = 0; y < height; y++) {
    const sy = (y + 0.5) * (MODEL_INPUT_SIZE / height) - 0.5;
    const y0 = Math.max(0, Math.min(MODEL_INPUT_SIZE - 1, Math.floor(sy)));
    const y1 = Math.min(MODEL_INPUT_SIZE - 1, y0 + 1);
    const wy = Math.max(0, sy - y0);

    for (let x = 0; x < width; x++) {
      const sx = (x + 0.5) * (MODEL_INPUT_SIZE / width) - 0.5;
      const x0 = Math.max(0, Math.min(MODEL_INPUT_SIZE - 1, Math.floor(sx)));
      const x1 = Math.min(MODEL_INPUT_SIZE - 1, x0 + 1);
      const wx = Math.max(0, sx - x0);

      const i00 = y0 * MODEL_INPUT_SIZE + x0;
      const i01 = y0 * MODEL_INPUT_SIZE + x1;
      const i10 = y1 * MODEL_INPUT_SIZE + x0;
      const i11 = y1 * MODEL_INPUT_SIZE + x1;

      const aNorm =
        (1 - wy) * ((1 - wx) * ab[i00] + wx * ab[i01]) +
        wy * ((1 - wx) * ab[i10] + wx * ab[i11]);
      const bNorm =
        (1 - wy) * ((1 - wx) * ab[bOffset + i00] + wx * ab[bOffset + i01]) +
        wy * ((1 - wx) * ab[bOffset + i10] + wx * ab[bOffset + i11]);

      const idx = y * width + x;
      const [r, g, b] = labToRgb(lFull[idx], aNorm * 128, bNorm * 128);
      outImg.data[idx * 4] = r;
      outImg.data[idx * 4 + 1] = g;
      outImg.data[idx * 4 + 2] = b;
      outImg.data[idx * 4 + 3] = 255;
    }
  }

  ctx.putImageData(outImg, 0, 0);
  return canvas.toDataURL('image/png');
}
