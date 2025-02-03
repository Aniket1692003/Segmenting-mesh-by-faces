function hslToHex(h: number, s: number, l: number): string {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');  
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export const generateUniqueColors = (count: number): string[] => {
  const goldenAngle = 137.507764;
  const colors: string[] = [];
  // Fixed saturation and lightness values for good contrast.
  const saturation = 65; // as percentage
  const lightness = 60;  // as percentage
  for (let i = 0; i < count; i++) {
    const hue = (i * goldenAngle) % 360;
    colors.push(hslToHex(hue, saturation, lightness));
  }
  return colors;
}

const colorCache = new Map<number, string[]>();

export const getDistinctColors = (count: number): string[] => {
  if (colorCache.has(count)) return colorCache.get(count)!;
  const colors = generateUniqueColors(count);
  colorCache.set(count, colors);
  return colors;
};
