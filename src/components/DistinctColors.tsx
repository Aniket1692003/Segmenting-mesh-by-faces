const labToXYZ = (L: number, a: number, b: number) => {
  let y = (L + 16) / 116;
  let x = a / 500 + y;
  let z = y - b / 200;
  const epsilon = 0.008856;
  const kappa = 903.3;
  x = (x ** 3 > epsilon ? x ** 3 : (116 * x - 16) / kappa) * 95.047;
  y = (y ** 3 > epsilon ? y ** 3 : (116 * y - 16) / kappa) * 100.0;
  z = (z ** 3 > epsilon ? z ** 3 : (116 * z - 16) / kappa) * 108.883;
  return { x, y, z };
};

const xyzToRGB = (x: number, y: number, z: number) => {
  x /= 100;
  y /= 100;
  z /= 100;
  let r = x * 3.2406 + y * (-1.5372) + z * (-0.4986);
  let g = x * (-0.9689) + y * 1.8758 + z * 0.0415;
  let b = x * 0.0557 + y * (-0.2040) + z * 1.0570;
  const correct = (c: number) => (c > 0.0031308 ? 1.055 * Math.pow(c, 1/2.4) - 0.055 : 12.92 * c);
  r = correct(r);
  g = correct(g);
  b = correct(b);
  r = Math.min(Math.max(0, r), 1);
  g = Math.min(Math.max(0, g), 1);
  b = Math.min(Math.max(0, b), 1);
  return { r, g, b };
};

const rgbToHex = (r: number, g: number, b: number) => {
  const toHex = (val: number) => {
    const hex = Math.round(val * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return "#" + toHex(r) + toHex(g) + toHex(b);
};

const labToHex = (L: number, a: number, b: number) => {
  const { x, y, z } = labToXYZ(L, a, b);
  const { r, g, b: bComp } = xyzToRGB(x, y, z);
  return rgbToHex(r, g, bComp);
};

export const generateDistinctLabColors = (count: number): string[] => {
  const colors: string[] = [];
  const lightnessCycle = [60, 65, 70];
  const radiusCycle = [70, 80, 90];
  for (let i = 0; i < count; i++) {
    const L = lightnessCycle[i % lightnessCycle.length];
    const r = radiusCycle[i % radiusCycle.length];
    const angle = (2 * Math.PI * i) / count;
    colors.push(labToHex(L, r * Math.cos(angle), r * Math.sin(angle)));
  }
  return colors;
};

const colorCache = new Map<number, string[]>();
const CACHE_LIMIT = 50;

export const getDistinctColors = (count: number): string[] => {
  if (colorCache.has(count)) return colorCache.get(count)!;
  if (colorCache.size > CACHE_LIMIT) {
    colorCache.clear(); 
  }
  const colors = generateDistinctLabColors(count);
  colorCache.set(count, colors);
  return colors;
};
