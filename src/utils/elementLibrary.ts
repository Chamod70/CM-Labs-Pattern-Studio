import type { MotifAsset } from '../types/pattern';
import { svgToDataUrl } from './color';

export type LibraryCategory =
  | 'geometric'
  | 'botanical'
  | 'decorative'
  | 'abstract'
  | 'tech'
  | 'background';

export interface LibraryElement {
  id: string;
  name: string;
  category: LibraryCategory;
  tags: string[];
  buildSvg: (primary: string, secondary: string) => string;
  isSeamlessBg?: boolean;
}

const wrapSvg = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${inner}</svg>`;

function regularPolygonPoints(cx: number, cy: number, r: number, sides: number, rotDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function starPoints(cx: number, cy: number, outerR: number, innerR: number, spikes: number, rotDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = ((rotDeg + (i * 180) / spikes) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function flowerPetals(count: number, rx: number, ry: number, dist: number, color: string, rotOffset = 0): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = rotOffset + (i * 360) / count;
    parts.push(`<ellipse cx="50" cy="${(50 - dist).toFixed(1)}" rx="${rx}" ry="${ry}" fill="${color}" transform="rotate(${a.toFixed(1)} 50 50)"/>`);
  }
  return parts.join('');
}

function rayLines(count: number, r1: number, r2: number, sw: number, color: string, rotOffset = 0): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = rotOffset + (i * 360) / count;
    parts.push(`<line x1="50" y1="${(50 - r1).toFixed(1)}" x2="50" y2="${(50 - r2).toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" transform="rotate(${a.toFixed(1)} 50 50)"/>`);
  }
  return parts.join('');
}

function gearPath(cx: number, cy: number, rOuter: number, rInner: number, teeth: number): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    pts.push(`${(cx + rInner * Math.cos(a0)).toFixed(1)},${(cy + rInner * Math.sin(a0)).toFixed(1)}`);
    pts.push(`${(cx + rOuter * Math.cos(a1)).toFixed(1)},${(cy + rOuter * Math.sin(a1)).toFixed(1)}`);
    pts.push(`${(cx + rOuter * Math.cos(a2)).toFixed(1)},${(cy + rOuter * Math.sin(a2)).toFixed(1)}`);
    pts.push(`${(cx + rInner * Math.cos(a3)).toFixed(1)},${(cy + rInner * Math.sin(a3)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Generates an exact 1,000-element crisp inline SVG library across 6 categories.
 */
function generateLibrary(): LibraryElement[] {
  const list: LibraryElement[] = [];
  const add = (el: LibraryElement) => list.push(el);

  // ==========================================================
  // 1. GEOMETRIC & BAUHAUS (260 items)
  // ==========================================================
  const polyNames: Record<number, string> = {
    3: 'Triangle',
    4: 'Diamond',
    5: 'Pentagon',
    6: 'Hexagon',
    7: 'Heptagon',
    8: 'Octagon',
    9: 'Nonagon',
    10: 'Decagon',
    12: 'Dodecagon',
  };

  // Polygons (9 * 8 = 72)
  for (const sides of [3, 4, 5, 6, 7, 8, 9, 10, 12]) {
    const pName = polyNames[sides];
    const pts = regularPolygonPoints(50, 50, 38, sides);
    const ptsIn = regularPolygonPoints(50, 50, 22, sides);
    const ptsRot = regularPolygonPoints(50, 50, 38, sides, -90 + 180 / sides);
    const ptsInRot = regularPolygonPoints(50, 50, 22, sides, -90 + 180 / sides);
    add({ id: `geo-poly-${sides}-solid`, name: `${pName} Solid`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'solid'], buildSvg: (c1) => wrapSvg(`<polygon points="${pts}" fill="${c1}"/>`) });
    add({ id: `geo-poly-${sides}-ring`, name: `${pName} Outline`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'outline'], buildSvg: (c1) => wrapSvg(`<polygon points="${pts}" fill="none" stroke="${c1}" stroke-width="7" stroke-linejoin="round"/>`) });
    add({ id: `geo-poly-${sides}-dual`, name: `${pName} Nested`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'nested'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${pts}" fill="${c1}" fill-opacity="0.24" stroke="${c1}" stroke-width="5"/><polygon points="${ptsIn}" fill="${c2}"/>`) });
    add({ id: `geo-poly-${sides}-core`, name: `${pName} Dot Core`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'core'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${pts}" fill="${c1}"/><circle cx="50" cy="50" r="13" fill="${c2}"/>`) });
    add({ id: `geo-poly-${sides}-twist`, name: `${pName} Twist`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'twist'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${pts}" fill="none" stroke="${c1}" stroke-width="5"/><polygon points="${ptsInRot}" fill="none" stroke="${c2}" stroke-width="5"/>`) });
    add({ id: `geo-poly-${sides}-rot`, name: `${pName} Rotated`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'rotated'], buildSvg: (c1) => wrapSvg(`<polygon points="${ptsRot}" fill="${c1}"/>`) });
    add({ id: `geo-poly-${sides}-double`, name: `${pName} Double Ring`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'double'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${pts}" fill="none" stroke="${c1}" stroke-width="5"/><polygon points="${regularPolygonPoints(50,50,26,sides)}" fill="none" stroke="${c2}" stroke-width="5"/>`) });
    add({ id: `geo-poly-${sides}-starburst`, name: `${pName} Layered`, category: 'geometric', tags: ['polygon', pName.toLowerCase(), 'bauhaus'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${pts}" fill="${c1}"/><polygon points="${ptsRot}" fill="${c2}" fill-opacity="0.5"/>`) });
  }

  // Stars (11 * 6 = 66)
  for (const spikes of [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20]) {
    const spSharp = starPoints(50, 50, 42, 16, spikes);
    const spSoft = starPoints(50, 50, 42, 26, spikes);
    add({ id: `geo-star-${spikes}-sharp`, name: `${spikes}-Pt Sharp Star`, category: 'geometric', tags: ['star', `${spikes}-point`], buildSvg: (c1) => wrapSvg(`<polygon points="${spSharp}" fill="${c1}"/>`) });
    add({ id: `geo-star-${spikes}-soft`, name: `${spikes}-Pt Soft Star`, category: 'geometric', tags: ['star', 'burst', `${spikes}-point`], buildSvg: (c1) => wrapSvg(`<polygon points="${spSoft}" fill="${c1}"/>`) });
    add({ id: `geo-star-${spikes}-outline`, name: `${spikes}-Pt Star Line`, category: 'geometric', tags: ['star', 'outline'], buildSvg: (c1) => wrapSvg(`<polygon points="${spSharp}" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linejoin="round"/>`) });
    add({ id: `geo-star-${spikes}-core`, name: `${spikes}-Pt Star Core`, category: 'geometric', tags: ['star', 'dot'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${spSharp}" fill="${c1}"/><circle cx="50" cy="50" r="10" fill="${c2}"/>`) });
    add({ id: `geo-star-${spikes}-dual`, name: `${spikes}-Pt Star Halo`, category: 'geometric', tags: ['star', 'halo'], buildSvg: (c1, c2) => wrapSvg(`<circle cx="50" cy="50" r="40" fill="none" stroke="${c2}" stroke-width="3.5"/><polygon points="${starPoints(50,50,34,14,spikes)}" fill="${c1}"/>`) });
    add({ id: `geo-star-${spikes}-twotone`, name: `${spikes}-Pt Layered Star`, category: 'geometric', tags: ['star', 'layered'], buildSvg: (c1, c2) => wrapSvg(`<polygon points="${spSoft}" fill="${c2}" fill-opacity="0.55"/><polygon points="${starPoints(50,50,32,11,spikes, -90+180/spikes)}" fill="${c1}"/>`) });
  }

  // Concentric Rings & Targets (30)
  for (let i = 1; i <= 30; i++) {
    const rings = (i % 4) + 2;
    const sw = (i % 3) * 2 + 4;
    const dash = i > 15 ? ` stroke-dasharray="${4 + (i % 5) * 3} ${3 + (i % 4) * 2}"` : '';
    add({
      id: `geo-ring-${i}`,
      name: `Concentric Rings #${i}`,
      category: 'geometric',
      tags: ['circle', 'ring', 'target', 'bauhaus'],
      buildSvg: (c1, c2) => {
        const inner: string[] = [];
        for (let k = 0; k < rings; k++) {
          const r = 40 - k * (30 / rings);
          const col = k % 2 === 0 ? c1 : c2;
          inner.push(`<circle cx="50" cy="50" r="${r.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${sw}"${dash}/>`);
        }
        if (i % 2 === 0) inner.push(`<circle cx="50" cy="50" r="6" fill="${c1}"/>`);
        return wrapSvg(inner.join(''));
      },
    });
  }

  // Bauhaus Semicircles, Quarter Arcs & Pills (42)
  for (let i = 0; i < 42; i++) {
    const rot = (i % 4) * 90;
    const variant = i % 7;
    add({
      id: `geo-bauhaus-${i + 1}`,
      name: `Bauhaus Form #${i + 1}`,
      category: 'geometric',
      tags: ['bauhaus', 'modern', 'arch', 'pill', 'geometric'],
      buildSvg: (c1, c2) => {
        let body = '';
        if (variant === 0) body = `<path d="M14 68 A36 36 0 0 1 86 68 Z" fill="${c1}"/><circle cx="50" cy="24" r="10" fill="${c2}"/>`;
        else if (variant === 1) body = `<path d="M16 84 L16 16 A68 68 0 0 1 84 84 Z" fill="${c1}"/><circle cx="68" cy="32" r="11" fill="${c2}"/>`;
        else if (variant === 2) body = `<rect x="12" y="28" width="76" height="44" rx="22" fill="${c1}"/><circle cx="34" cy="50" r="14" fill="${c2}"/>`;
        else if (variant === 3) body = `<rect x="14" y="14" width="34" height="34" fill="${c1}"/><rect x="52" y="52" width="34" height="34" fill="${c1}"/><circle cx="69" cy="31" r="16" fill="${c2}"/><circle cx="31" cy="69" r="16" fill="${c2}"/>`;
        else if (variant === 4) body = `<path d="M12 82 L12 46 A38 38 0 0 1 88 46 L88 82" fill="none" stroke="${c1}" stroke-width="11" stroke-linecap="round"/><path d="M30 82 L30 50 A20 20 0 0 1 70 50 L70 82" fill="none" stroke="${c2}" stroke-width="9" stroke-linecap="round"/>`;
        else if (variant === 5) body = `<path d="M16 50 A34 34 0 0 1 84 50 Z" fill="${c1}"/><path d="M16 84 A34 34 0 0 1 84 84 Z" fill="${c2}"/>`;
        else body = `<rect x="14" y="14" width="72" height="72" rx="${(i % 3) * 14}" fill="${c2}" fill-opacity="0.22"/><polygon points="14,14 86,14 14,86" fill="${c1}"/><circle cx="66" cy="66" r="16" fill="${c2}"/>`;
        return wrapSvg(`<g transform="rotate(${rot} 50 50)">${body}</g>`);
      },
    });
  }

  // Chevrons, Crosses & Dot Matrices (50)
  for (let i = 0; i < 50; i++) {
    const mode = i % 5;
    const rot = (Math.floor(i / 5) % 4) * 90;
    add({
      id: `geo-struct-${i + 1}`,
      name: mode === 0 ? `Chevron #${i + 1}` : mode === 1 ? `Cross Plus #${i + 1}` : mode === 2 ? `Dot Block #${i + 1}` : mode === 3 ? `Diamond Grid #${i + 1}` : `Bar Stack #${i + 1}`,
      category: 'geometric',
      tags: ['chevron', 'cross', 'plus', 'grid', 'dots'],
      buildSvg: (c1, c2) => {
        let b = '';
        if (mode === 0) {
          const cnt = (i % 3) + 1;
          for (let k = 0; k < cnt; k++) {
            const y = 34 + k * 20;
            b += `<polyline points="16,${y + 20} 50,${y - 10} 84,${y + 20}" fill="none" stroke="${k % 2 ? c2 : c1}" stroke-width="${11 - cnt}" stroke-linecap="round" stroke-linejoin="round"/>`;
          }
        } else if (mode === 1) {
          const t = 14 + (i % 4) * 4;
          const rx = (i % 3) * 6;
          b = `<rect x="${50 - t / 2}" y="12" width="${t}" height="76" rx="${rx}" fill="${c1}"/><rect x="12" y="${50 - t / 2}" width="76" height="${t}" rx="${rx}" fill="${c2}"/>`;
        } else if (mode === 2) {
          const n = (i % 3) + 2;
          const gap = 64 / n;
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            b += `<circle cx="${(18 + gap * (c + 0.5)).toFixed(1)}" cy="${(18 + gap * (r + 0.5)).toFixed(1)}" r="${(gap * 0.32).toFixed(1)}" fill="${(r + c) % 2 === 0 ? c1 : c2}"/>`;
          }
        } else if (mode === 3) {
          b = `<polygon points="50,12 88,50 50,88 12,50" fill="none" stroke="${c1}" stroke-width="6"/><polygon points="50,26 74,50 50,74 26,50" fill="${c2}"/>`;
        } else {
          const bars = (i % 4) + 2;
          const bh = 68 / (bars * 1.6);
          for (let k = 0; k < bars; k++) {
            b += `<rect x="14" y="${(16 + k * (68 / bars)).toFixed(1)}" width="${k % 2 ? 72 : 52}" height="${bh.toFixed(1)}" rx="${(bh / 2).toFixed(1)}" fill="${k % 2 ? c2 : c1}"/>`;
          }
        }
        return wrapSvg(`<g transform="rotate(${rot} 50 50)">${b}</g>`);
      },
    });
  }

  // ==========================================================
  // 2. BOTANICAL, NATURE & ORGANIC (180 items)
  // ==========================================================
  // Blossoms & Daisies (60)
  for (let i = 0; i < 60; i++) {
    const petals = 3 + (i % 12);
    const rx = 6 + (i % 4) * 3;
    const ry = 14 + (i % 5) * 2.5;
    const dist = 20 + (i % 4) * 3;
    const core = 8 + (i % 4) * 2.5;
    add({
      id: `bot-flower-${i + 1}`,
      name: `${petals}-Petal Blossom #${i + 1}`,
      category: 'botanical',
      tags: ['flower', 'blossom', 'daisy', 'floral', 'petal'],
      buildSvg: (c1, c2) => wrapSvg(
        (i % 3 === 0 ? flowerPetals(petals, rx + 2, ry, dist, c2, 180 / petals) : '') +
        flowerPetals(petals, rx, ry, dist, c1) +
        `<circle cx="50" cy="50" r="${core}" fill="${c2}"/>`
      ),
    });
  }

  // Sunbursts & Celestial Rays (40)
  for (let i = 0; i < 40; i++) {
    const rays = 6 + (i % 10) * 2;
    const sw = 2.5 + (i % 4) * 1.2;
    const rCore = 14 + (i % 5) * 2.5;
    add({
      id: `bot-sun-${i + 1}`,
      name: `Sunburst ${rays}-Ray #${i + 1}`,
      category: 'botanical',
      tags: ['sun', 'sunburst', 'ray', 'celestial', 'summer'],
      buildSvg: (c1, c2) => wrapSvg(
        rayLines(rays, rCore + 5, 44, sw, c1, (i % 2) * (180 / rays)) +
        `<circle cx="50" cy="50" r="${rCore}" fill="${i % 3 === 0 ? c1 : c2}"/>` +
        (i % 4 === 0 ? `<circle cx="50" cy="50" r="${(rCore * 0.55).toFixed(1)}" fill="${c1}"/>` : '')
      ),
    });
  }

  // Leaves, Ferns, Tropical Palms (40)
  for (let i = 0; i < 40; i++) {
    const type = i % 5;
    const tilt = ((i % 4) - 1.5) * 16;
    add({
      id: `bot-leaf-${i + 1}`,
      name: type === 0 ? `Botanical Leaf #${i + 1}` : type === 1 ? `Monstera #${i + 1}` : type === 2 ? `Fern Sprig #${i + 1}` : type === 3 ? `Twin Sprout #${i + 1}` : `Lotus Petal #${i + 1}`,
      category: 'botanical',
      tags: ['leaf', 'monstera', 'fern', 'plant', 'nature', 'lotus'],
      buildSvg: (c1, c2) => {
        let g = '';
        if (type === 0) g = `<path d="M50 8 C84 26 86 68 50 92 C14 68 16 26 50 8 Z" fill="${c1}"/><path d="M50 20 L50 88 M50 40 L65 30 M50 56 L35 46 M50 72 L64 62" stroke="${c2}" stroke-width="3.2" stroke-linecap="round"/>`;
        else if (type === 1) g = `<path d="M50 10 C80 14 90 42 82 68 C74 84 62 88 50 90 C38 88 26 84 18 68 C10 42 20 14 50 10 Z" fill="${c1}"/><path d="M22 38 L40 43 M20 56 L39 58 M78 38 L60 43 M80 56 L61 58 M50 22 L50 90" stroke="${c2}" stroke-width="4" stroke-linecap="round"/>`;
        else if (type === 2) {
          g = `<line x1="50" y1="90" x2="50" y2="12" stroke="${c2}" stroke-width="3.5" stroke-linecap="round"/>`;
          for (let k = 0; k < 4; k++) {
            const y = 26 + k * 16;
            const len = 10 + k * 2.5;
            g += `<ellipse cx="${50 - len}" cy="${y}" rx="${len}" ry="4.5" fill="${c1}" transform="rotate(-28 ${50 - len} ${y})"/><ellipse cx="${50 + len}" cy="${y}" rx="${len}" ry="4.5" fill="${c1}" transform="rotate(28 ${50 + len} ${y})"/>`;
          }
        } else if (type === 3) {
          g = `<line x1="50" y1="88" x2="50" y2="48" stroke="${c2}" stroke-width="5" stroke-linecap="round"/><path d="M50 54 C20 52 14 28 18 16 C38 16 50 32 50 54 Z" fill="${c1}"/><path d="M50 62 C80 60 86 36 82 24 C62 24 50 40 50 62 Z" fill="${c2}"/>`;
        } else {
          g = `<path d="M50 14 C65 36 65 62 50 80 C35 62 35 36 50 14 Z" fill="${c1}"/><path d="M50 80 C26 74 16 56 16 36 C34 40 44 58 50 80 Z" fill="${c2}"/><path d="M50 80 C74 74 84 56 84 36 C66 40 56 58 50 80 Z" fill="${c2}"/>`;
        }
        return wrapSvg(`<g transform="rotate(${tilt.toFixed(1)} 50 50)">${g}</g>`);
      },
    });
  }

  // Moons, Clouds, Droplets, Waves, Berries, Trees, Butterflies (40)
  for (let i = 0; i < 40; i++) {
    const t = i % 8;
    const rot = (Math.floor(i / 8) * 18) - 36;
    add({
      id: `bot-nat-${i + 1}`,
      name: ['Crescent Moon', 'Cloud Puff', 'Droplet', 'Berry Cluster', 'Wave Crest', 'Pine Tree', 'Mushroom', 'Butterfly'][t] + ` #${i + 1}`,
      category: 'botanical',
      tags: ['moon', 'cloud', 'drop', 'berry', 'wave', 'tree', 'mushroom', 'butterfly', 'nature'],
      buildSvg: (c1, c2) => {
        let g = '';
        if (t === 0) g = `<path d="M62 12 A39 39 0 1 0 84 73 A31 31 0 1 1 62 12 Z" fill="${c1}"/>`;
        else if (t === 1) g = `<path d="M24 70 H76 A16 16 0 0 0 76 38 A22 22 0 0 0 34 32 A19 19 0 0 0 24 70 Z" fill="${c1}"/>`;
        else if (t === 2) g = `<path d="M50 10 C72 40 82 54 82 66 A32 32 0 0 1 18 66 C18 54 28 40 50 10 Z" fill="${c1}"/><path d="M36 62 A15 15 0 0 0 46 77" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>`;
        else if (t === 3) g = `<path d="M50 14 Q42 26 36 44 M50 14 Q58 26 64 44" fill="none" stroke="${c2}" stroke-width="4"/><circle cx="36" cy="56" r="16" fill="${c1}"/><circle cx="64" cy="56" r="16" fill="${c1}"/><circle cx="50" cy="72" r="16" fill="${c2}"/>`;
        else if (t === 4) g = `<path d="M8 62 Q28 18 54 44 T92 44 L92 78 L8 78 Z" fill="${c1}"/><path d="M12 66 Q32 42 54 60 T88 58" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>`;
        else if (t === 5) g = `<rect x="44" y="74" width="12" height="16" rx="2" fill="${c2}"/><polygon points="50,8 78,42 22,42" fill="${c1}"/><polygon points="50,26 84,64 16,64" fill="${c1}"/><polygon points="50,46 88,78 12,78" fill="${c1}"/>`;
        else if (t === 6) g = `<rect x="38" y="48" width="24" height="38" rx="9" fill="${c2}"/><path d="M12 52 A38 36 0 0 1 88 52 Z" fill="${c1}"/><circle cx="34" cy="36" r="5" fill="${c2}"/><circle cx="62" cy="32" r="6" fill="${c2}"/>`;
        else g = `<ellipse cx="30" cy="36" rx="20" ry="18" transform="rotate(-20 30 36)" fill="${c1}"/><ellipse cx="70" cy="36" rx="20" ry="18" transform="rotate(20 70 36)" fill="${c1}"/><ellipse cx="32" cy="66" rx="15" ry="13" fill="${c2}"/><ellipse cx="68" cy="66" rx="15" ry="13" fill="${c2}"/><rect x="46" y="24" width="8" height="52" rx="4" fill="#061229"/>`;
        return wrapSvg(`<g transform="rotate(${t === 5 || t === 6 ? 0 : rot} 50 50)">${g}</g>`);
      },
    });
  }

  // ==========================================================
  // 3. DECORATIVE, BOHO & FESTIVE (180 items)
  // ==========================================================
  // Mandalas & Rosettes (60)
  for (let i = 0; i < 60; i++) {
    const folds = 6 + (i % 8) * 2;
    const style = i % 3;
    add({
      id: `dec-mandala-${i + 1}`,
      name: `Mandala ${folds}-Fold #${i + 1}`,
      category: 'decorative',
      tags: ['mandala', 'rosette', 'boho', 'ornament', 'festive'],
      buildSvg: (c1, c2) => {
        if (style === 0) {
          return wrapSvg(
            `<circle cx="50" cy="50" r="42" fill="none" stroke="${c1}" stroke-width="2.5"/>` +
            flowerPetals(folds, 5, 16, 22, c1) +
            `<circle cx="50" cy="50" r="14" fill="${c2}"/>` +
            `<circle cx="50" cy="50" r="6" fill="${c1}"/>`
          );
        }
        if (style === 1) {
          return wrapSvg(
            `<polygon points="${starPoints(50, 50, 42, 24, folds)}" fill="none" stroke="${c1}" stroke-width="3"/>` +
            `<polygon points="${starPoints(50, 50, 26, 12, folds, 180 / folds)}" fill="${c2}"/>` +
            `<circle cx="50" cy="50" r="7" fill="${c1}"/>`
          );
        }
        return wrapSvg(
          rayLines(folds, 16, 42, 2.5, c2) +
          flowerPetals(folds, 4, 10, 28, c1, 180 / folds) +
          `<circle cx="50" cy="50" r="12" fill="none" stroke="${c1}" stroke-width="4"/>`
        );
      },
    });
  }

  // Sparkles, Hearts, Bows, Crowns, Lanterns, Eyes, Fans, Knots (120)
  for (let i = 0; i < 120; i++) {
    const t = i % 12;
    const rot = (Math.floor(i / 12) % 4) * 90;
    const names = [
      'Sparkle', 'Heart', 'Ribbon Bow', 'Swirl Curl', 'Scallop Fan', 'Lattice Motif',
      'Lantern', 'Crown Crest', 'Compass Star', 'Dot Cluster', 'Boho Eye', 'Celtic Knot',
    ];
    add({
      id: `dec-acc-${i + 1}`,
      name: `${names[t]} #${Math.floor(i / 12) + 1}`,
      category: 'decorative',
      tags: [names[t].toLowerCase(), 'boho', 'festive', 'accent', 'decorative'],
      buildSvg: (c1, c2) => {
        let g = '';
        switch (t) {
          case 0: g = `<path d="M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4 Z" fill="${i % 2 ? c1 : c2}"/><circle cx="50" cy="50" r="8" fill="${i % 2 ? c2 : c1}"/>`; break;
          case 1: g = i % 2 ? `<path d="M50 86 C50 86 12 61 12 34 A20 20 0 0 1 50 24 A20 20 0 0 1 88 34 C88 61 50 86 50 86 Z" fill="${c1}"/>` : `<path d="M50 84 C50 84 14 60 14 34 A19 19 0 0 1 50 25 A19 19 0 0 1 86 34 C86 60 50 84 50 84 Z" fill="none" stroke="${c2}" stroke-width="8"/>`; break;
          case 2: g = `<path d="M50 48 L22 26 C12 20 8 42 20 50 L50 48 Z M50 48 L78 26 C88 20 92 42 80 50 L50 48 Z" fill="${c1}"/><path d="M48 48 L28 84 L40 78 L50 56 L60 78 L72 84 L52 48 Z" fill="${c2}"/><circle cx="50" cy="48" r="9" fill="${c2}"/>`; break;
          case 3: g = `<path d="M50 50 C50 42 60 40 62 48 C65 60 48 68 38 58 C24 44 32 22 54 20 C76 18 88 42 82 64 C76 82 54 88 34 84" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/>`; break;
          case 4: g = `<path d="M12 76 A38 38 0 0 1 88 76 Z" fill="none" stroke="${c1}" stroke-width="6"/><path d="M26 76 A24 24 0 0 1 74 76 Z" fill="none" stroke="${c2}" stroke-width="6"/><path d="M40 76 A10 10 0 0 1 60 76 Z" fill="${c1}"/>`; break;
          case 5: g = `<path d="M50 10 C66 26 74 34 90 50 C74 66 66 74 50 90 C34 74 26 66 10 50 C26 34 34 26 50 10 Z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="50" cy="50" r="10" fill="${c2}"/>`; break;
          case 6: g = `<line x1="50" y1="6" x2="50" y2="20" stroke="${c2}" stroke-width="5"/><rect x="36" y="18" width="28" height="8" rx="3" fill="${c2}"/><path d="M30 30 C18 46 18 66 36 78 H64 C82 66 82 46 70 30 Z" fill="${c1}"/><rect x="36" y="78" width="28" height="8" rx="3" fill="${c2}"/><circle cx="50" cy="54" r="9" fill="#fff" fill-opacity="0.85"/>`; break;
          case 7: g = `<polygon points="14,72 18,30 38,48 50,22 62,48 82,30 86,72" fill="${c1}" stroke="${c1}" stroke-width="4" stroke-linejoin="round"/><rect x="14" y="74" width="72" height="10" rx="4" fill="${c2}"/>`; break;
          case 8: g = `<polygon points="50,6 58,42 94,50 58,58 50,94 42,58 6,50 42,42" fill="${c1}"/><polygon points="50,28 56,44 72,50 56,56 50,72 44,56 28,50 44,44" fill="${c2}"/>`; break;
          case 9: g = `<circle cx="34" cy="34" r="14" fill="${c1}"/><circle cx="68" cy="40" r="10" fill="${c2}"/><circle cx="46" cy="68" r="16" fill="${c2}"/><circle cx="74" cy="70" r="7" fill="${c1}"/>`; break;
          case 10: g = `<path d="M8 50 Q50 14 92 50 Q50 86 8 50 Z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="50" cy="50" r="16" fill="${c2}"/><circle cx="50" cy="50" r="7" fill="#061229"/>`; break;
          default: g = `<rect x="22" y="22" width="56" height="56" rx="14" fill="none" stroke="${c1}" stroke-width="7"/><rect x="22" y="22" width="56" height="56" rx="14" transform="rotate(45 50 50)" fill="none" stroke="${c2}" stroke-width="7"/>`; break;
        }
        return wrapSvg(`<g transform="rotate(${t === 6 || t === 7 || t === 1 ? 0 : rot} 50 50)">${g}</g>`);
      },
    });
  }

  // ==========================================================
  // 4. ABSTRACT & MODERN (140 items)
  // ==========================================================
  for (let i = 0; i < 140; i++) {
    const mode = i % 7;
    const rot = (Math.floor(i / 7) % 6) * 60;
    add({
      id: `abs-mod-${i + 1}`,
      name: ['Organic Blob', 'Orbit Graph', 'Split Tile', 'Wave Stack', 'Prism Slice', 'Nested Arc', 'Modern Totem'][mode] + ` #${i + 1}`,
      category: 'abstract',
      tags: ['abstract', 'modern', 'art', 'blob', 'minimal'],
      buildSvg: (c1, c2) => {
        let g = '';
        if (mode === 0) {
          const rx = 28 + (i % 4) * 4;
          const ry = 36 - (i % 3) * 4;
          g = `<ellipse cx="50" cy="50" rx="${rx}" ry="${ry}" fill="${c1}" fill-opacity="0.75" transform="rotate(${i * 15} 50 50)"/><ellipse cx="56" cy="46" rx="${ry * 0.7}" ry="${rx * 0.6}" fill="${c2}" fill-opacity="0.8"/>`;
        } else if (mode === 1) {
          g = `<circle cx="50" cy="50" r="34" fill="none" stroke="${c1}" stroke-width="3.5"/><circle cx="50" cy="16" r="7" fill="${c2}"/><circle cx="80" cy="67" r="9" fill="${c1}"/><circle cx="20" cy="67" r="6" fill="${c2}"/><circle cx="50" cy="50" r="10" fill="${c2}"/>`;
        } else if (mode === 2) {
          g = `<rect x="14" y="14" width="72" height="72" rx="14" fill="${c1}"/><circle cx="50" cy="50" r="26" fill="${c2}"/><rect x="50" y="14" width="36" height="36" fill="${c1}" fill-opacity="0.45"/>`;
        } else if (mode === 3) {
          g = `<path d="M12 30 Q31 12 50 30 T88 30" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/><path d="M12 50 Q31 32 50 50 T88 50" fill="none" stroke="${c2}" stroke-width="7" stroke-linecap="round"/><path d="M12 70 Q31 52 50 70 T88 70" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/>`;
        } else if (mode === 4) {
          g = `<polygon points="18,82 50,14 82,82" fill="${c1}" fill-opacity="0.8"/><polygon points="34,82 50,42 82,82" fill="${c2}"/>`;
        } else if (mode === 5) {
          g = `<path d="M16 74 A34 34 0 0 1 84 74" fill="none" stroke="${c1}" stroke-width="8" stroke-linecap="round"/><path d="M28 74 A22 22 0 0 1 72 74" fill="none" stroke="${c2}" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="74" r="8" fill="${c1}"/>`;
        } else {
          g = `<circle cx="50" cy="24" r="14" fill="${c1}"/><rect x="30" y="42" width="40" height="16" rx="8" fill="${c2}"/><polygon points="50,62 72,88 28,88" fill="${c1}"/>`;
        }
        return wrapSvg(`<g transform="rotate(${rot} 50 50)">${g}</g>`);
      },
    });
  }

  // ==========================================================
  // 5. TECH, GEARS & ICONS (100 items)
  // ==========================================================
  for (let i = 0; i < 40; i++) {
    const teeth = 6 + (i % 10);
    const rOut = 42;
    const rIn = 31 - (i % 3) * 2;
    add({
      id: `tech-gear-${i + 1}`,
      name: `Gear ${teeth}-Tooth #${i + 1}`,
      category: 'tech',
      tags: ['gear', 'cog', 'tech', 'mechanical', 'icon'],
      buildSvg: (c1, c2) => wrapSvg(
        `<polygon points="${gearPath(50, 50, rOut, rIn, teeth)}" fill="${c1}" stroke="${c1}" stroke-width="2" stroke-linejoin="round"/>` +
        `<circle cx="50" cy="50" r="${(rIn * 0.48).toFixed(1)}" fill="${c2}"/>`
      ),
    });
  }

  for (let i = 0; i < 60; i++) {
    const k = i % 6;
    const names = ['Microchip', 'Iso Cube', 'Radar Arc', 'Signal Waves', 'Shield Emblem', 'Circuit Cross'];
    add({
      id: `tech-icon-${i + 1}`,
      name: `${names[k]} #${Math.floor(i / 6) + 1}`,
      category: 'tech',
      tags: ['tech', 'circuit', 'cube', 'shield', 'signal', 'cyber'],
      buildSvg: (c1, c2) => {
        if (k === 0) return wrapSvg(`<rect x="26" y="26" width="48" height="48" rx="8" fill="${c1}"/><rect x="38" y="38" width="24" height="24" rx="4" fill="${c2}"/><g stroke="${c1}" stroke-width="5" stroke-linecap="round"><line x1="36" y1="12" x2="36" y2="24"/><line x1="50" y1="12" x2="50" y2="24"/><line x1="64" y1="12" x2="64" y2="24"/><line x1="36" y1="76" x2="36" y2="88"/><line x1="50" y1="76" x2="50" y2="88"/><line x1="64" y1="76" x2="64" y2="88"/><line x1="12" y1="36" x2="24" y2="36"/><line x1="12" y1="50" x2="24" y2="50"/><line x1="12" y1="64" x2="24" y2="64"/><line x1="76" y1="36" x2="88" y2="36"/><line x1="76" y1="50" x2="88" y2="50"/><line x1="76" y1="64" x2="88" y2="64"/></g>`);
        if (k === 1) return wrapSvg(`<polygon points="50,10 86,30 50,50 14,30" fill="${c1}"/><polygon points="14,30 50,50 50,90 14,70" fill="${c2}"/><polygon points="86,30 50,50 50,90 86,70" fill="${c1}" fill-opacity="0.65"/>`);
        if (k === 2) return wrapSvg(`<circle cx="50" cy="50" r="38" fill="none" stroke="${c1}" stroke-width="6" stroke-dasharray="45 25"/><circle cx="50" cy="50" r="24" fill="none" stroke="${c2}" stroke-width="5" stroke-dasharray="30 18"/><circle cx="50" cy="50" r="9" fill="${c1}"/>`);
        if (k === 3) return wrapSvg(`<rect x="18" y="${30 + (i % 3) * 6}" width="11" height="${52 - (i % 3) * 6}" rx="5" fill="${c1}"/><rect x="36" y="${16 + (i % 2) * 8}" width="11" height="${66 - (i % 2) * 8}" rx="5" fill="${c2}"/><rect x="54" y="28" width="11" height="54" rx="5" fill="${c1}"/><rect x="72" y="42" width="11" height="40" rx="5" fill="${c2}"/>`);
        if (k === 4) return wrapSvg(`<path d="M50 10 L82 22 V50 C82 70 66 84 50 90 C34 84 18 70 18 50 V22 Z" fill="${c1}"/><path d="M50 22 L70 30 V48 C70 62 60 72 50 77 Z" fill="${c2}"/>`);
        return wrapSvg(`<g stroke="${c1}" stroke-width="6" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="86"/><line x1="14" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="14" r="7" fill="${c2}"/><circle cx="50" cy="86" r="7" fill="${c2}"/><circle cx="14" cy="50" r="7" fill="${c2}"/><circle cx="86" cy="50" r="7" fill="${c2}"/><circle cx="50" cy="50" r="10" fill="${c1}"/>`);
      },
    });
  }

  // ==========================================================
  // 6. SEAMLESS BACKGROUND / FILLER ELEMENTS (140 items)
  // ==========================================================
  for (let i = 0; i < 140; i++) {
    const t = i % 10;
    const sw = 2 + (i % 4) * 1.4;
    const r = 4 + (i % 5) * 1.8;
    const bgNames = [
      'Wavy Lines', 'Polka Dots', 'Diagonal Hatch', 'Crosshatch', 'Confetti Specks',
      'Scallop Tile', 'Micro Grid', 'Herringbone', 'Diamond Mesh', 'Ring Lattice',
    ];
    add({
      id: `bg-tile-${i + 1}`,
      name: `${bgNames[t]} #${Math.floor(i / 10) + 1}`,
      category: 'background',
      tags: ['seamless', 'background', 'filler', bgNames[t].toLowerCase()],
      isSeamlessBg: true,
      buildSvg: (c1, c2) => {
        if (t === 0) return wrapSvg(`<path d="M0 25 Q25 ${5 + (i % 3) * 5} 50 25 T100 25" fill="none" stroke="${c1}" stroke-width="${sw}"/><path d="M0 75 Q25 ${55 + (i % 3) * 5} 50 75 T100 75" fill="none" stroke="${c2}" stroke-width="${sw}"/>`);
        if (t === 1) return wrapSvg(`<circle cx="25" cy="25" r="${r}" fill="${c1}"/><circle cx="75" cy="75" r="${r}" fill="${c2}"/><circle cx="75" cy="25" r="${(r * 0.55).toFixed(1)}" fill="${c2}" fill-opacity="0.55"/><circle cx="25" cy="75" r="${(r * 0.55).toFixed(1)}" fill="${c1}" fill-opacity="0.55"/>`);
        if (t === 2) return wrapSvg(`<line x1="0" y1="100" x2="100" y2="0" stroke="${c1}" stroke-width="${sw}"/><line x1="-50" y1="50" x2="50" y2="-50" stroke="${c2}" stroke-width="${sw}"/><line x1="50" y1="150" x2="150" y2="50" stroke="${c2}" stroke-width="${sw}"/>`);
        if (t === 3) return wrapSvg(`<path d="M0 0 L100 100 M100 0 L0 100" stroke="${c1}" stroke-width="${sw}"/><path d="M50 0 L100 50 M0 50 L50 100 M50 0 L0 50 M100 50 L50 100" stroke="${c2}" stroke-width="${(sw * 0.7).toFixed(1)}" stroke-opacity="0.75"/>`);
        if (t === 4) return wrapSvg(`<circle cx="${14 + (i % 10)}" cy="22" r="4" fill="${c1}"/><rect x="60" y="16" width="12" height="5" rx="2" transform="rotate(${20 + i * 7} 66 18)" fill="${c2}"/><circle cx="48" cy="54" r="3.5" fill="${c2}"/><rect x="18" y="72" width="10" height="5" rx="2" transform="rotate(${-30 + i * 5} 23 74)" fill="${c1}"/><circle cx="82" cy="78" r="4.5" fill="${c1}"/>`);
        if (t === 5) return wrapSvg(`<path d="M0 50 A25 25 0 0 1 50 50 A25 25 0 0 1 100 50" fill="none" stroke="${c1}" stroke-width="${sw}"/><path d="M-25 100 A25 25 0 0 1 25 100 A25 25 0 0 1 75 100 A25 25 0 0 1 125 100" fill="none" stroke="${c2}" stroke-width="${sw}"/>`);
        if (t === 6) return wrapSvg(`<path d="M100 0 L0 0 0 100 M50 0 L50 100 M0 50 L100 50" fill="none" stroke="${c1}" stroke-width="${sw}"/><circle cx="0" cy="0" r="${(r * 0.6).toFixed(1)}" fill="${c2}"/><circle cx="50" cy="50" r="${(r * 0.5).toFixed(1)}" fill="${c2}"/>`);
        if (t === 7) return wrapSvg(`<polyline points="0,35 50,10 100,35" fill="none" stroke="${c1}" stroke-width="${sw}"/><polyline points="0,68 50,43 100,68" fill="none" stroke="${c2}" stroke-width="${sw}"/><polyline points="0,101 50,76 100,101" fill="none" stroke="${c1}" stroke-width="${sw}"/>`);
        if (t === 8) return wrapSvg(`<polygon points="50,0 100,50 50,100 0,50" fill="none" stroke="${c1}" stroke-width="${sw}"/><circle cx="50" cy="50" r="${(r * 0.7).toFixed(1)}" fill="${c2}"/>`);
        return wrapSvg(`<circle cx="50" cy="50" r="34" fill="none" stroke="${c1}" stroke-width="${sw}"/><circle cx="0" cy="0" r="24" fill="none" stroke="${c2}" stroke-width="${(sw * 0.8).toFixed(1)}"/><circle cx="100" cy="0" r="24" fill="none" stroke="${c2}" stroke-width="${(sw * 0.8).toFixed(1)}"/><circle cx="0" cy="100" r="24" fill="none" stroke="${c2}" stroke-width="${(sw * 0.8).toFixed(1)}"/><circle cx="100" cy="100" r="24" fill="none" stroke="${c2}" stroke-width="${(sw * 0.8).toFixed(1)}"/>`);
      },
    });
  }

  return list;
}

export const ELEMENT_LIBRARY: LibraryElement[] = generateLibrary();

export const LIBRARY_CATEGORIES: Array<{ id: 'all' | LibraryCategory; label: string }> = [
  { id: 'all', label: `All (${ELEMENT_LIBRARY.length})` },
  { id: 'geometric', label: 'Geometric (260)' },
  { id: 'botanical', label: 'Botanical (180)' },
  { id: 'decorative', label: 'Decorative (180)' },
  { id: 'abstract', label: 'Abstract (140)' },
  { id: 'tech', label: 'Tech (100)' },
  { id: 'background', label: 'BG Fillers (140)' },
];

export function libraryElementToMotif(
  el: LibraryElement,
  primaryColor: string,
  secondaryColor: string
): MotifAsset {
  const svg = el.buildSvg(primaryColor, secondaryColor);
  return {
    id: `lib-${el.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: el.name,
    kind: 'svg',
    svgContent: svg,
    dataUrl: svgToDataUrl(svg),
    width: 100,
    height: 100,
    scale: 1,
    active: true,
    sourceFile: `CM Labs Library • ${el.category}`,
  };
}
