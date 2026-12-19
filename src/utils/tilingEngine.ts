import type { ArrangeConfig, MotifAsset, PlacedMotif } from '../types/pattern';

/**
 * True toroidal / modulo edge wrap helper.
 * Always maps any coordinate into [0, size).
 */
export function wrapCoord(value: number, size: number): number {
  if (size <= 0) return 0;
  return ((value % size) + size) % size;
}

/**
 * Deterministic Mulberry32 PRNG for reproducible seamless layouts.
 */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface WrapInstance {
  x: number;
  y: number;
  isGhost: boolean;
}

/**
 * Given a placed motif center (x, y) and its visual bounding radius/half-extent,
 * returns the primary wrapped position plus all ghost copies across opposite edges/corners
 * so the tile is 100% seamless when repeated.
 */
export function getToroidalInstances(
  x: number,
  y: number,
  halfW: number,
  halfH: number,
  tileW: number,
  tileH: number
): WrapInstance[] {
  const wx = wrapCoord(x, tileW);
  const wy = wrapCoord(y, tileH);

  const offsetsX = [0];
  const offsetsY = [0];

  if (wx - halfW < 0) offsetsX.push(tileW);
  if (wx + halfW > tileW) offsetsX.push(-tileW);

  if (wy - halfH < 0) offsetsY.push(tileH);
  if (wy + halfH > tileH) offsetsY.push(-tileH);

  const instances: WrapInstance[] = [];
  for (const ox of offsetsX) {
    for (const oy of offsetsY) {
      instances.push({
        x: wx + ox,
        y: wy + oy,
        isGhost: ox !== 0 || oy !== 0,
      });
    }
  }
  return instances;
}

/**
 * Computes base cell-relative motif size based on sizing mode and cellFill %.
 */
function computeBaseSize(
  cellW: number,
  cellH: number,
  tileW: number,
  tileH: number,
  arrange: ArrangeConfig
): number {
  const fillRatio = Math.max(0.05, Math.min(1.4, arrange.cellFill / 100));
  const cellMin = Math.min(cellW, cellH);

  if (arrange.sizingMode === 'fixed-scale') {
    const ref = Math.min(tileW, tileH) * 0.25;
    return ref * (fillRatio * 1.35);
  }
  if (arrange.sizingMode === 'uniform-cell') {
    return Math.sqrt(cellW * cellH) * fillRatio * 1.15;
  }
  // auto-fit
  return cellMin * fillRatio * 1.15;
}

/**
 * Generates all placed motifs for Automatic Mode across all 15 tiling rules.
 */
export function generateAutomaticPlacements(
  motifs: MotifAsset[],
  tileW: number,
  tileH: number,
  arrange: ArrangeConfig,
  overrides: Record<string, { dx: number; dy: number; scale?: number; rotation?: number }>
): PlacedMotif[] {
  const activeMotifs = motifs.filter((m) => m.active);
  if (activeMotifs.length === 0) return [];

  const rng = createRng(arrange.seed || 42);
  const cols = Math.max(1, Math.min(16, Math.round(arrange.columns)));
  const rows = Math.max(1, Math.round(cols * (tileH / tileW)));
  const cellW = tileW / cols;
  const cellH = tileH / rows;
  const baseSize = computeBaseSize(cellW, cellH, tileW, tileH, arrange);

  const orderedMotifs =
    arrange.sequenceOrder === 'reverse'
      ? [...activeMotifs].reverse()
      : arrange.sequenceOrder === 'shuffle'
        ? shuffleWithRng(activeMotifs, rng)
        : activeMotifs;

  const pickMotif = (index: number, row: number, col: number): MotifAsset => {
    const seqIdx = arrange.restartEachRow ? col : index;
    if (arrange.sequenceOrder === 'random') {
      return orderedMotifs[Math.floor(rng() * orderedMotifs.length)];
    }
    if (arrange.sequenceOrder === 'alternating' && orderedMotifs.length > 1) {
      const idx = (row % 2 === 0 ? seqIdx : seqIdx + 1) % orderedMotifs.length;
      return orderedMotifs[idx];
    }
    return orderedMotifs[seqIdx % orderedMotifs.length];
  };

  const applyJitterAndVar = (x: number, y: number, id: string, baseScale = 1, rot = 0) => {
    const jx = (rng() - 0.5) * cellW * (arrange.positionJitter / 100) * 1.1;
    const jy = (rng() - 0.5) * cellH * (arrange.positionJitter / 100) * 1.1;
    const vFactor = 1 + (rng() - 0.5) * (arrange.sizeVariation / 100) * 0.9;
    const ov = overrides[id];

    return {
      x: wrapCoord(x + jx + (ov?.dx ?? 0), tileW),
      y: wrapCoord(y + jy + (ov?.dy ?? 0), tileH),
      scale: Math.max(0.15, baseScale * vFactor * (ov?.scale ?? 1)),
      rotation: ov?.rotation ?? rot,
    };
  };

  const placed: PlacedMotif[] = [];

  // Special Case: Box Mirror (4-way symmetric tile)
  if (arrange.layoutStyle === 'box-mirror') {
    const halfCols = Math.max(1, Math.ceil(cols / 2));
    const halfRows = Math.max(1, Math.ceil(rows / 2));
    const qCellW = tileW / (halfCols * 2);
    const qCellH = tileH / (halfRows * 2);
    let idx = 0;

    for (let r = 0; r < halfRows; r++) {
      for (let c = 0; c < halfCols; c++) {
        if (arrange.onePerMotif && idx >= activeMotifs.length) break;
        const motif = pickMotif(idx, r, c);
        const cx = (c + 0.5) * qCellW;
        const cy = (r + 0.5) * qCellH;
        const jx = (rng() - 0.5) * qCellW * (arrange.positionJitter / 100) * 0.6;
        const jy = (rng() - 0.5) * qCellH * (arrange.positionJitter / 100) * 0.6;
        const vFactor = 1 + (rng() - 0.5) * (arrange.sizeVariation / 100) * 0.7;

        const quads: Array<{ px: number; py: number; fx: boolean; fy: boolean; suffix: string }> = [
          { px: cx + jx, py: cy + jy, fx: false, fy: false, suffix: 'tl' },
          { px: tileW - (cx + jx), py: cy + jy, fx: true, fy: false, suffix: 'tr' },
          { px: cx + jx, py: tileH - (cy + jy), fx: false, fy: true, suffix: 'bl' },
          { px: tileW - (cx + jx), py: tileH - (cy + jy), fx: true, fy: true, suffix: 'br' },
        ];

        for (const q of quads) {
          const id = `auto-bm-${r}-${c}-${q.suffix}`;
          const ov = overrides[id];
          placed.push({
            id,
            motifId: motif.id,
            x: wrapCoord(q.px + (ov?.dx ?? 0), tileW),
            y: wrapCoord(q.py + (ov?.dy ?? 0), tileH),
            baseSize: Math.min(qCellW, qCellH) * Math.max(0.1, arrange.cellFill / 100) * 1.15,
            scale: Math.max(0.15, vFactor * (ov?.scale ?? 1)),
            rotation: ov?.rotation ?? 0,
            flipX: q.fx,
            flipY: q.fy,
            zIndex: placed.length,
          });
        }
        idx++;
      }
    }
    return placed;
  }

  // Special Case: Free Scatter (organic seamless scatter with soft collision avoidance)
  if (arrange.layoutStyle === 'free-scatter') {
    const targetCount = arrange.onePerMotif
      ? activeMotifs.length
      : Math.max(activeMotifs.length, cols * rows);
    const points: Array<{ x: number; y: number }> = [];
    const minDist = Math.min(tileW, tileH) / Math.sqrt(targetCount * 1.55);

    for (let i = 0; i < targetCount; i++) {
      let bestX = rng() * tileW;
      let bestY = rng() * tileH;
      let bestScore = -1;

      const attempts = 18;
      for (let a = 0; a < attempts; a++) {
        const tx = rng() * tileW;
        const ty = rng() * tileH;
        let closest = Infinity;
        for (const p of points) {
          let dx = Math.abs(tx - p.x);
          let dy = Math.abs(ty - p.y);
          if (dx > tileW / 2) dx = tileW - dx;
          if (dy > tileH / 2) dy = tileH - dy;
          const d = Math.hypot(dx, dy);
          if (d < closest) closest = d;
        }
        if (closest > bestScore) {
          bestScore = closest;
          bestX = tx;
          bestY = ty;
        }
        if (closest >= minDist) break;
      }

      points.push({ x: bestX, y: bestY });
      const motif = pickMotif(i, 0, i);
      const id = `auto-fs-${i}`;
      const rot = (rng() - 0.5) * 44 * (0.25 + arrange.positionJitter / 100);
      const jv = applyJitterAndVar(bestX, bestY, id, 1, rot);
      placed.push({
        id,
        motifId: motif.id,
        x: jv.x,
        y: jv.y,
        baseSize,
        scale: jv.scale,
        rotation: jv.rotation,
        zIndex: i,
      });
    }
    return placed;
  }

  // Standard Row/Column lattice layouts (Grid, Bricks, Drops, Waves, Honeycomb, Diamond)
  let seqIndex = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (arrange.onePerMotif && seqIndex >= activeMotifs.length) {
        return placed;
      }

      let rawX = (c + 0.5) * cellW;
      let rawY = (r + 0.5) * cellH;

      switch (arrange.layoutStyle) {
        case 'neat-grid':
          break;
        // Row Shift (Brick)
        case 'brick-half':
          if (r % 2 === 1) rawX += cellW * 0.5;
          break;
        case 'stair-brick-3':
          rawX += ((r % 3) / 3) * cellW;
          break;
        case 'stair-brick-4':
          rawX += ((r % 4) / 4) * cellW;
          break;
        case 'zigzag-brick-3': {
          const step = r % 4;
          const shift = step === 1 ? 1 / 3 : step === 2 ? 2 / 3 : step === 3 ? 1 / 3 : 0;
          rawX += shift * cellW;
          break;
        }
        case 'side-wave':
          rawX += Math.sin((r / rows) * Math.PI * 2) * cellW * 0.35;
          rawY += Math.sin((c / cols) * Math.PI * 2) * cellH * 0.14;
          break;
        case 'honeycomb':
          if (r % 2 === 1) rawX += cellW * 0.5;
          break;
        // Column Shift (Drop)
        case 'half-drop':
          if (c % 2 === 1) rawY += cellH * 0.5;
          break;
        case 'stair-drop-3':
          rawY += ((c % 3) / 3) * cellH;
          break;
        case 'stair-drop-4':
          rawY += ((c % 4) / 4) * cellH;
          break;
        case 'zigzag-drop-3': {
          const step = c % 4;
          const shift = step === 1 ? 1 / 3 : step === 2 ? 2 / 3 : step === 3 ? 1 / 3 : 0;
          rawY += shift * cellH;
          break;
        }
        case 'wave-drop':
          rawY += Math.sin((c / cols) * Math.PI * 2) * cellH * 0.38;
          break;
        case 'diamond':
          if (r % 2 === 1) rawX += cellW * 0.5;
          if (c % 2 === 1) rawY += cellH * 0.25;
          break;
      }

      const motif = pickMotif(seqIndex, r, c);
      const id = `auto-${arrange.layoutStyle}-${r}-${c}`;
      const jv = applyJitterAndVar(rawX, rawY, id, 1, 0);

      placed.push({
        id,
        motifId: motif.id,
        x: jv.x,
        y: jv.y,
        baseSize,
        scale: jv.scale,
        rotation: jv.rotation,
        zIndex: seqIndex,
      });

      seqIndex++;
    }
  }

  return placed;
}

/**
 * Computes rendered pixel width & height of a placed motif preserving aspect ratio.
 */
export function getMotifRenderSize(
  motif: MotifAsset,
  placement: PlacedMotif
): { w: number; h: number } {
  const maxDim = Math.max(1, motif.width, motif.height);
  const target = placement.baseSize * placement.scale * motif.scale;
  return {
    w: (motif.width / maxDim) * target,
    h: (motif.height / maxDim) * target,
  };
}
