import type { MotifAsset, SplitOptions } from '../types/pattern';
import { svgToDataUrl } from './color';

interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MeasuredNode {
  el: Element;
  box: BBox;
  area: number;
}

function getSvgDimensions(svgEl: SVGSVGElement): { x: number; y: number; width: number; height: number } {
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((n) => !Number.isNaN(n)) && parts[2] > 0 && parts[3] > 0) {
      return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
    }
  }
  const w = parseFloat(svgEl.getAttribute('width') || '100') || 100;
  const h = parseFloat(svgEl.getAttribute('height') || '100') || 100;
  return { x: 0, y: 0, width: w, height: h };
}

function boxesOverlapOrNear(a: BBox, b: BBox, pad: number): boolean {
  return !(
    a.x + a.width + pad < b.x ||
    b.x + b.width + pad < a.x ||
    a.y + a.height + pad < b.y ||
    b.y + b.height + pad < a.y
  );
}

function unionBox(boxes: BBox[]): BBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function boxCenter(b: BBox): { cx: number; cy: number } {
  return { cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
}

function distBoxes(a: BBox, b: BBox): number {
  const ca = boxCenter(a);
  const cb = boxCenter(b);
  return Math.hypot(ca.cx - cb.cx, ca.cy - cb.cy);
}

/**
 * Collect top-level drawable leaf/group primitives from an SVG element.
 * Flattens single-wrapper `<g>` layers so multi-motif packs inside one outer group split cleanly.
 */
function collectCandidateNodes(root: Element): Element[] {
  const skipTags = new Set(['defs', 'style', 'title', 'desc', 'metadata', 'clippath', 'mask', 'lineargradient', 'radialgradient', 'pattern', 'filter']);
  const drawTags = new Set(['path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'text', 'image', 'use']);

  const children = Array.from(root.children).filter((el) => !skipTags.has(el.tagName.toLowerCase()));
  if (children.length === 1 && children[0].tagName.toLowerCase() === 'g') {
    const inner = collectCandidateNodes(children[0]);
    if (inner.length > 0) return inner;
  }

  const result: Element[] = [];
  for (const el of children) {
    const tag = el.tagName.toLowerCase();
    if (drawTags.has(tag)) {
      result.push(el);
    } else if (tag === 'g') {
      const subCount = Array.from(el.children).filter((c) => !skipTags.has(c.tagName.toLowerCase())).length;
      if (subCount > 0) result.push(el);
    }
  }
  return result;
}

/**
 * Normalizes a standalone SVG string and ensures it has viewBox and xmlns.
 */
function normalizeSingleSvg(rawSvg: string, name: string, sourceFile: string): MotifAsset {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) {
    throw new Error(`Invalid SVG file: ${name}`);
  }
  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const dims = getSvgDimensions(svgEl as SVGSVGElement);
  if (!svgEl.getAttribute('viewBox')) {
    svgEl.setAttribute('viewBox', `${dims.x} ${dims.y} ${dims.width} ${dims.height}`);
  }
  svgEl.setAttribute('width', String(dims.width));
  svgEl.setAttribute('height', String(dims.height));

  const serialized = new XMLSerializer().serializeToString(svgEl);
  return {
    id: `motif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    kind: 'svg',
    svgContent: serialized,
    dataUrl: svgToDataUrl(serialized),
    width: dims.width,
    height: dims.height,
    scale: 1,
    active: true,
    sourceFile,
  };
}

/**
 * Splits a multi-motif SVG pack into individual normalized MotifAsset items
 * using bounding-box proximity clustering (Union-Find).
 */
export function splitSvgPack(rawSvg: string, baseName: string, options: SplitOptions): MotifAsset[] {
  if (!options.enabled) {
    return [normalizeSingleSvg(rawSvg, baseName, `${baseName}.svg`)];
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const parsedSvg = doc.querySelector('svg');
  if (!parsedSvg) {
    throw new Error(`Invalid SVG file: ${baseName}`);
  }

  // Mount temporarily off-screen so browser computes accurate getBBox()
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '-99999px';
  host.style.width = '1px';
  host.style.height = '1px';
  host.style.opacity = '0';
  host.style.pointerEvents = 'none';
  document.body.appendChild(host);

  try {
    const liveSvg = document.importNode(parsedSvg, true) as SVGSVGElement;
    if (!liveSvg.getAttribute('xmlns')) {
      liveSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    const vb = getSvgDimensions(liveSvg);
    liveSvg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.width} ${vb.height}`);
    liveSvg.setAttribute('width', String(vb.width));
    liveSvg.setAttribute('height', String(vb.height));
    host.appendChild(liveSvg);

    const defsHtml = Array.from(liveSvg.children)
      .filter((el) => ['defs', 'style'].includes(el.tagName.toLowerCase()))
      .map((el) => el.outerHTML)
      .join('');

    const candidates = collectCandidateNodes(liveSvg);
    if (candidates.length <= 1) {
      return [normalizeSingleSvg(rawSvg, baseName, `${baseName}.svg`)];
    }

    const measured: MeasuredNode[] = [];
    for (const el of candidates) {
      try {
        const b = (el as SVGGraphicsElement).getBBox();
        if (b && (b.width > 0 || b.height > 0)) {
          measured.push({
            el,
            box: { x: b.x, y: b.y, width: Math.max(0.5, b.width), height: Math.max(0.5, b.height) },
            area: Math.max(0.5, b.width) * Math.max(0.5, b.height),
          });
        }
      } catch {
        // Ignore non-measurable elements
      }
    }

    if (measured.length <= 1) {
      return [normalizeSingleSvg(rawSvg, baseName, `${baseName}.svg`)];
    }

    // Distance padding derived from mergeTolerance (0-100%)
    const docDiag = Math.hypot(vb.width, vb.height);
    const pad = (options.mergeTolerance / 100) * (docDiag * 0.14);

    // Union-Find clustering
    const parent = measured.map((_, i) => i);
    const find = (i: number): number => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    };
    const unite = (a: number, b: number) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[ra] = rb;
    };

    for (let i = 0; i < measured.length; i++) {
      for (let j = i + 1; j < measured.length; j++) {
        if (boxesOverlapOrNear(measured[i].box, measured[j].box, pad)) {
          unite(i, j);
        }
      }
    }

    const clusterMap = new Map<number, MeasuredNode[]>();
    for (let i = 0; i < measured.length; i++) {
      const root = find(i);
      const arr = clusterMap.get(root) ?? [];
      arr.push(measured[i]);
      clusterMap.set(root, arr);
    }

    let clusters = Array.from(clusterMap.values()).map((nodes) => {
      const box = unionBox(nodes.map((n) => n.box));
      return { nodes, box, area: box.width * box.height };
    });

    // Optional: merge small stray fragments into their nearest larger motif
    if (options.mergeSmallFragments && clusters.length > 1) {
      const maxArea = Math.max(...clusters.map((c) => c.area));
      const threshold = maxArea * 0.045;
      const major = clusters.filter((c) => c.area >= threshold);
      const minor = clusters.filter((c) => c.area < threshold);

      if (major.length > 0 && minor.length > 0) {
        for (const frag of minor) {
          let bestIdx = 0;
          let bestDist = Infinity;
          for (let i = 0; i < major.length; i++) {
            const d = distBoxes(frag.box, major[i].box);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
          major[bestIdx].nodes.push(...frag.nodes);
          major[bestIdx].box = unionBox([major[bestIdx].box, frag.box]);
          major[bestIdx].area = major[bestIdx].box.width * major[bestIdx].box.height;
        }
        clusters = major;
      }
    }

    // Sort reading order (top-to-bottom, left-to-right)
    clusters.sort((a, b) => {
      const rowDiff = Math.round(a.box.y / (vb.height * 0.12)) - Math.round(b.box.y / (vb.height * 0.12));
      if (rowDiff !== 0) return rowDiff;
      return a.box.x - b.box.x;
    });

    // If only 1 cluster survived, return normalized single SVG
    if (clusters.length === 1) {
      return [normalizeSingleSvg(rawSvg, baseName, `${baseName}.svg`)];
    }

    // Serialize each cluster into its own tightly cropped SVG motif
    return clusters.map((cluster, idx) => {
      const margin = Math.max(cluster.box.width, cluster.box.height) * 0.04;
      const vx = cluster.box.x - margin;
      const vy = cluster.box.y - margin;
      const vw = cluster.box.width + margin * 2;
      const vh = cluster.box.height + margin * 2;

      const body = cluster.nodes.map((n) => n.el.outerHTML).join('\n');
      const motifSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}" width="${vw.toFixed(2)}" height="${vh.toFixed(2)}">${defsHtml}${body}</svg>`;

      return {
        id: `motif-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        name: `${baseName} #${idx + 1}`,
        kind: 'svg',
        svgContent: motifSvg,
        dataUrl: svgToDataUrl(motifSvg),
        width: vw,
        height: vh,
        scale: 1,
        active: true,
        sourceFile: `${baseName}.svg`,
      };
    });
  } finally {
    document.body.removeChild(host);
  }
}

/**
 * Loads one or more uploaded .svg or .png File objects into MotifAsset[]
 */
export async function processUploadedFiles(files: File[], splitOptions: SplitOptions): Promise<MotifAsset[]> {
  const results: MotifAsset[] = [];

  for (const file of files) {
    const ext = file.name.toLowerCase().split('.').pop();
    const baseName = file.name.replace(/\.[^.]+$/, '');

    if (ext === 'svg' || file.type === 'image/svg+xml') {
      const text = await file.text();
      const split = splitSvgPack(text, baseName, splitOptions);
      results.push(...split);
    } else if (ext === 'png' || file.type === 'image/png' || file.type.startsWith('image/')) {
      const asset = await loadRasterMotif(file, baseName);
      results.push(asset);
    }
  }

  return results;
}

function loadRasterMotif(file: File, baseName: string): Promise<MotifAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        resolve({
          id: `motif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: baseName,
          kind: 'png',
          dataUrl,
          width: img.naturalWidth || 256,
          height: img.naturalHeight || 256,
          scale: 1,
          active: true,
          sourceFile: file.name,
        });
      };
      img.onerror = () => reject(new Error(`Could not decode image ${file.name}`));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
