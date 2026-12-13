const size = 32;
export const photoSize = size;

function perceptualHash(pixels: readonly number[]) {
  const means: number[] = [];
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      let sum = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) sum += pixels[(y + dy) * size + x + dx];
      }
      means.push(sum / 16);
    }
  }
  const dc = means.reduce((sum, value) => sum + value, 0) / means.length;
  const coefficients: number[] = [];
  for (let v = 0; v < 8; v++) {
    for (let u = 0; u < 8; u++) {
      if (u === 0 && v === 0) continue;
      let coefficient = 0;
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          coefficient +=
            (means[y * 8 + x] - dc) *
            Math.cos(((2 * x + 1) * u * Math.PI) / 16) *
            Math.cos(((2 * y + 1) * v * Math.PI) / 16);
        }
      }
      coefficients.push(coefficient);
    }
  }
  const median = [...coefficients].sort((a, b) => a - b)[31];
  return coefficients.map((value) => value > median);
}

function mean(pixels: readonly number[]) {
  return pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
}

function ssim(a: readonly number[], b: readonly number[]) {
  const first = mean(a),
    second = mean(b);
  let varianceA = 0,
    varianceB = 0,
    covariance = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] - first,
      y = b[i] - second;
    varianceA += x * x;
    varianceB += y * y;
    covariance += x * y;
  }
  const c1 = 6.5025,
    c2 = 58.5225,
    n = a.length - 1;
  return (
    ((2 * first * second + c1) * ((2 * covariance) / n + c2)) /
    ((first * first + second * second + c1) *
      ((varianceA + varianceB) / n + c2))
  );
}

const normalize = (text: string) =>
  text.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
const valid = (pixels: readonly number[]) =>
  pixels.length === size * size &&
  pixels.every((value) => Number.isFinite(value) && value >= 0 && value <= 255);

export function scorePhoto(input: {
  pixels: readonly number[];
  references: readonly (readonly number[])[];
  text: string;
  requiredWords: readonly string[];
  textWeight?: number;
  visualWeight?: number;
  passMark?: number;
}) {
  if (
    !valid(input.pixels) ||
    input.references.some((reference) => !valid(reference))
  ) {
    throw Error("Photo scores require 32 by 32 grayscale samples.");
  }
  const text = normalize(input.text);
  const checklist = input.requiredWords
    .filter((word) => normalize(word))
    .map((word) => ({ word, found: text.includes(normalize(word)) }));
  const textScore = checklist.length
    ? checklist.filter((item) => item.found).length / checklist.length
    : 0;
  const hash = perceptualHash(input.pixels);
  const visual = input.references.reduce((highest, reference) => {
    const referenceHash = perceptualHash(reference);
    const agreement =
      hash.filter((bit, index) => bit === referenceHash[index]).length /
      hash.length;
    const structure = Math.max(0, ssim(input.pixels, reference));
    return Math.max(highest, (agreement + structure) / 2);
  }, 0);
  const weight = (value: number | undefined) =>
    value === undefined ? 1 : Number.isFinite(value) ? Math.max(0, value) : 0;
  const textWeight = checklist.length ? weight(input.textWeight) : 0;
  const visualWeight = input.references.length ? weight(input.visualWeight) : 0;
  const total = textWeight + visualWeight;
  const blank = Math.max(...input.pixels) - Math.min(...input.pixels) < 4;
  const score =
    blank || !total
      ? 0
      : Math.round(
          (100 * (textScore * textWeight + visual * visualWeight)) / total,
        );
  const passMark = Number.isFinite(input.passMark)
    ? Math.min(100, Math.max(1, input.passMark ?? 70))
    : 70;
  return { score, passed: score >= passMark, passMark, checklist, blank };
}
