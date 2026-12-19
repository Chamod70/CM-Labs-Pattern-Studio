export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c; g = x; b = 0;
  } else if (hue < 120) {
    r = x; g = c; b = 0;
  } else if (hue < 180) {
    r = 0; g = c; b = x;
  } else if (hue < 240) {
    r = 0; g = x; b = c;
  } else if (hue < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Generates 20 harmonious background swatches spanning deep midnight navies,
 * soft pastels, rich jewel tones, and clean neutrals.
 */
export function generateRandomBackgroundSwatches(count = 20): string[] {
  const swatches: string[] = [];
  const baseHue = Math.floor(Math.random() * 360);

  // Include a balanced variety: dark studio tones, pastels, vibrant accents, neutrals
  for (let i = 0; i < count; i++) {
    const mode = i % 4;
    const hue = (baseHue + i * 29 + Math.floor(Math.random() * 14)) % 360;
    if (mode === 0) {
      // Deep studio navy/slate/jewel
      swatches.push(hslToHex(hue, 38 + Math.random() * 35, 10 + Math.random() * 16));
    } else if (mode === 1) {
      // Airy pastel
      swatches.push(hslToHex(hue, 45 + Math.random() * 30, 84 + Math.random() * 11));
    } else if (mode === 2) {
      // Muted mid-tone
      swatches.push(hslToHex(hue, 28 + Math.random() * 28, 36 + Math.random() * 26));
    } else {
      // Fresh tinted neutral / cream / mist
      swatches.push(hslToHex(hue, 12 + Math.random() * 22, 91 + Math.random() * 7));
    }
  }
  return swatches;
}

export const DEFAULT_CM_SWATCHES: string[] = [
  '#061229',
  '#0b1f42',
  '#0f2e5c',
  '#0a2239',
  '#0c1a2e',
  '#e6f4ff',
  '#d2ecff',
  '#f4f8fc',
  '#fff8ef',
  '#fef1e6',
  '#e8faf6',
  '#0d3b3e',
  '#1b2a4a',
  '#231942',
  '#f3eefe',
  '#fdeef4',
  '#1e293b',
  '#334155',
  '#0f172a',
  '#ffffff',
];

export function isValidHex(hex: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex.trim());
}

/**
 * Simple tinting of an SVG string by injecting/replacing fill/stroke colors
 * while preserving `none` and `transparent`.
 */
export function tintSvgContent(svg: string, color: string, strength: number): string {
  if (strength <= 0) return svg;
  if (strength >= 95) {
    return svg
      .replace(/fill="(?!none|transparent|url\()[^"]*"/gi, `fill="${color}"`)
      .replace(/stroke="(?!none|transparent|url\()[^"]*"/gi, `stroke="${color}"`)
      .replace(/fill:\s*(?!none|transparent|url\()[^;"]+/gi, `fill:${color}`)
      .replace(/stroke:\s*(?!none|transparent|url\()[^;"]+/gi, `stroke:${color}`);
  }
  // Blend via SVG color matrix / overlay filter for smooth strength control
  const id = 'cm-tint-filter';
  const r = parseInt(color.slice(1, 3), 16) / 255;
  const g = parseInt(color.slice(3, 5), 16) / 255;
  const b = parseInt(color.slice(5, 7), 16) / 255;
  const a = strength / 100;
  const filterDef = `<defs><filter id="${id}"><feColorMatrix type="matrix" values="${(1 - a).toFixed(2)} 0 0 0 ${(r * a).toFixed(2)} 0 ${(1 - a).toFixed(2)} 0 0 ${(g * a).toFixed(2)} 0 0 ${(1 - a).toFixed(2)} 0 ${(b * a).toFixed(2)} 0 0 0 1 0"/></filter></defs>`;

  if (svg.includes('cm-tint-filter')) return svg;
  return svg.replace(/<svg([^>]*)>/i, `<svg$1>${filterDef}<g filter="url(#${id})">`).replace(/<\/svg>\s*$/i, '</g></svg>');
}

export function svgToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}
