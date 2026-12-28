/**
 * PawYield AI — 100% Client-Side Photo Signal Extractor (Zero Server Upload / $0 Cost)
 * Computes sharpness (Laplacian variance), exposure, center-subject framing, and warmth
 * on an offscreen HTML5 Canvas in <30ms.
 * License: MIT
 */

export function analyzeImageDataToFlags(imageData) {
  const { width, height, data } = imageData || {};
  if (!(width >= 3 && height >= 3 && data && data.length === width * height * 4)) {
    throw new RangeError("Invalid image data");
  }
  const gray = new Float32Array(width * height);

  let sumLum = 0;
  let sumWarm = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[p] = lum;
    sumLum += lum;
    sumWarm += r - b;
  }

  const meanLum = sumLum / (width * height);
  const meanWarm = sumWarm / (width * height);

  // Laplacian variance for sharpness (Focus vs Blur) + center vs border edge energy
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  let centerEdge = 0;
  let centerCount = 0;
  let borderEdge = 0;
  let borderCount = 0;

  const x1 = Math.floor(width * 0.22);
  const x2 = Math.floor(width * 0.78);
  const y1 = Math.floor(height * 0.22);
  const y2 = Math.floor(height * 0.78);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const lap =
        gray[idx - width] + gray[idx + width] + gray[idx - 1] + gray[idx + 1] - 4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;

      const absLap = Math.abs(lap);
      if (x >= x1 && x <= x2 && y >= y1 && y <= y2) {
        centerEdge += absLap;
        centerCount++;
      } else {
        borderEdge += absLap;
        borderCount++;
      }
    }
  }

  const lapMean = lapSum / Math.max(1, lapCount);
  const lapVar = lapSqSum / Math.max(1, lapCount) - lapMean * lapMean;
  const centerRatio = (centerEdge / Math.max(1, centerCount)) / Math.max(0.5, borderEdge / Math.max(1, borderCount));

  const isBlurry = lapVar < 140 ? 1 : 0;
  const isNear = centerRatio >= 1.1 ? 1 : 0;
  const isLowLight = meanLum < 70 || meanLum > 225;

  return {
    metrics: {
      sharpnessVariance: Number(lapVar.toFixed(1)),
      meanBrightness: Number(meanLum.toFixed(1)),
      centerSubjectRatio: Number(centerRatio.toFixed(2)),
      warmthIndex: Number(meanWarm.toFixed(1)),
      lightingNote: isLowLight ? "Harsh or dim lighting detected" : "Balanced lighting",
      lightingKey: isLowLight ? "lightPoor" : "lightOk",
    },
    // Only the two signals these pixel statistics can roughly estimate are suggested.
    // The other ten flags stay as the user set them.
    suggestedFlags: {
      Near: isNear,
      Blur: isBlurry,
    },
  };
}
