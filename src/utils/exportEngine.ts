import type {
  CanvasConfig,
  ColorTuning,
  ExportConfig,
  MotifAsset,
  PlacedMotif,
} from '../types/pattern';
import { getBgLayerDataUrl, buildBgPatternSvg } from './bgPatterns';
import { svgToDataUrl, tintSvgContent } from './color';
import { getMotifRenderSize, getToroidalInstances } from './tilingEngine';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function getEffectiveDataUrl(motif: MotifAsset, color: ColorTuning): string {
  if (motif.kind === 'svg' && motif.svgContent && color.motifTintEnabled && color.motifTintStrength > 0) {
    return svgToDataUrl(tintSvgContent(motif.svgContent, color.motifTintColor, color.motifTintStrength));
  }
  return motif.dataUrl;
}

/**
 * Generates clean, seamless vector SVG markup for single tile or tiled grid sheet.
 * Embeds PNG raster motifs cleanly as data-URI `<image>` tags inside the SVG.
 */
export function generateSeamlessSvgMarkup(
  tileW: number,
  tileH: number,
  motifs: MotifAsset[],
  placements: PlacedMotif[],
  canvas: CanvasConfig,
  color: ColorTuning,
  exportCfg: ExportConfig
): string {
  const repeats = exportCfg.mode === 'tiled' ? exportCfg.repeatGrid : 1;
  const outW = tileW * repeats;
  const outH = tileH * repeats;

  const motifMap = new Map(motifs.map((m) => [m.id, m]));
  const defs: string[] = [];

  // Clip path for single tile
  defs.push(`<clipPath id="cm-tile-clip"><rect x="0" y="0" width="${tileW}" height="${tileH}"/></clipPath>`);

  // Optional background pattern layer
  let bgPatternRect = '';
  if (canvas.bgLayer.enabled && canvas.bgLayer.style !== 'none') {
    const bgDataUrl = getBgLayerDataUrl(canvas.bgLayer);
    const pSize = Math.max(20, canvas.bgLayer.scale);
    if (canvas.bgLayer.style !== 'custom') {
      const pSvg = buildBgPatternSvg(canvas.bgLayer);
      if (pSvg) {
        const inner = pSvg.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
        defs.push(`<pattern id="cm-bg-motif" width="${pSize}" height="${pSize}" patternUnits="userSpaceOnUse">${inner}</pattern>`);
        bgPatternRect = `<rect x="0" y="0" width="${tileW}" height="${tileH}" fill="url(#cm-bg-motif)"/>`;
      }
    } else if (bgDataUrl) {
      defs.push(
        `<pattern id="cm-bg-motif" width="${pSize}" height="${pSize}" patternUnits="userSpaceOnUse"><image href="${bgDataUrl}" width="${pSize}" height="${pSize}" opacity="${(canvas.bgLayer.opacity / 100).toFixed(2)}" preserveAspectRatio="xMidYMid slice"/></pattern>`
      );
      bgPatternRect = `<rect x="0" y="0" width="${tileW}" height="${tileH}" fill="url(#cm-bg-motif)"/>`;
    }
  }

  // Optional global filter for color tuning
  const hasFilter = color.hueRotate !== 0 || color.saturate !== 100 || color.brightness !== 100;
  let filterAttr = '';
  if (hasFilter) {
    const sat = (color.saturate / 100).toFixed(2);
    const br = (color.brightness / 100).toFixed(2);
    defs.push(
      `<filter id="cm-color-tune"><feColorMatrix type="hueRotate" values="${color.hueRotate}"/><feColorMatrix type="saturate" values="${sat}"/><feComponentTransfer><feFuncR type="linear" slope="${br}"/><feFuncG type="linear" slope="${br}"/><feFuncB type="linear" slope="${br}"/></feComponentTransfer></filter>`
    );
    filterAttr = ' filter="url(#cm-color-tune)"';
  }

  // Build single tile content with toroidal wrapping
  const placedNodes: string[] = [];
  for (const p of placements) {
    const motif = motifMap.get(p.motifId);
    if (!motif) continue;

    const { w, h } = getMotifRenderSize(motif, p);
    const radius = Math.hypot(w, h) / 2;
    const instances = getToroidalInstances(p.x, p.y, radius, radius, tileW, tileH);
    const href = getEffectiveDataUrl(motif, color);

    for (const inst of instances) {
      const sx = p.flipX ? -1 : 1;
      const sy = p.flipY ? -1 : 1;
      const transform = `translate(${inst.x.toFixed(2)} ${inst.y.toFixed(2)}) rotate(${p.rotation.toFixed(2)}) scale(${sx} ${sy})`;
      placedNodes.push(
        `<image href="${href}" x="${(-w / 2).toFixed(2)}" y="${(-h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" transform="${transform}" opacity="${(color.opacity / 100).toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`
      );
    }
  }

  const bgRect = canvas.transparentBackground
    ? ''
    : `<rect x="0" y="0" width="${tileW}" height="${tileH}" fill="${canvas.backgroundColor}"/>`;

  defs.push(`<g id="cm-single-tile" clip-path="url(#cm-tile-clip)">${bgRect}${bgPatternRect}<g${filterAttr}>${placedNodes.join('')}</g></g>`);

  const uses: string[] = [];
  for (let r = 0; r < repeats; r++) {
    for (let c = 0; c < repeats; c++) {
      uses.push(`<use href="#cm-single-tile" x="${c * tileW}" y="${r * tileH}"/>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${outW}" height="${outH}" viewBox="0 0 ${outW} ${outH}">\n<defs>${defs.join('')}</defs>\n${uses.join('\n')}\n</svg>`;
}

/**
 * Renders the seamless tile or tiled preview sheet to an offscreen Canvas and downloads as PNG.
 */
export async function exportSeamlessPng(
  tileW: number,
  tileH: number,
  motifs: MotifAsset[],
  placements: PlacedMotif[],
  canvasCfg: CanvasConfig,
  color: ColorTuning,
  exportCfg: ExportConfig
): Promise<void> {
  const repeats = exportCfg.mode === 'tiled' ? exportCfg.repeatGrid : 1;
  const mult = exportCfg.scaleMultiplier;

  const singleCanvas = document.createElement('canvas');
  singleCanvas.width = Math.round(tileW * mult);
  singleCanvas.height = Math.round(tileH * mult);
  const ctx = singleCanvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize export canvas');

  ctx.save();
  ctx.scale(mult, mult);

  if (!canvasCfg.transparentBackground) {
    ctx.fillStyle = canvasCfg.backgroundColor;
    ctx.fillRect(0, 0, tileW, tileH);
  }

  // Background motif layer
  if (canvasCfg.bgLayer.enabled && canvasCfg.bgLayer.style !== 'none') {
    const bgUrl = getBgLayerDataUrl(canvasCfg.bgLayer);
    if (bgUrl) {
      try {
        const bgImg = await loadImage(bgUrl);
        const pSize = Math.max(20, canvasCfg.bgLayer.scale);
        const patternTile = document.createElement('canvas');
        patternTile.width = Math.round(pSize * mult);
        patternTile.height = Math.round(pSize * mult);
        const pctx = patternTile.getContext('2d');
        if (pctx) {
          pctx.scale(mult, mult);
          if (canvasCfg.bgLayer.style === 'custom') {
            pctx.globalAlpha = canvasCfg.bgLayer.opacity / 100;
          }
          pctx.drawImage(bgImg, 0, 0, pSize, pSize);
          const pat = ctx.createPattern(patternTile, 'repeat');
          if (pat) {
            ctx.save();
            ctx.scale(1 / mult, 1 / mult);
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, tileW * mult, tileH * mult);
            ctx.restore();
          }
        }
      } catch {
        // Ignore broken bg layer image
      }
    }
  }

  // Preload all active motif images
  const motifMap = new Map(motifs.map((m) => [m.id, m]));
  const imgCache = new Map<string, HTMLImageElement>();
  await Promise.all(
    motifs.map(async (m) => {
      try {
        const img = await loadImage(getEffectiveDataUrl(m, color));
        imgCache.set(m.id, img);
      } catch {
        // skip
      }
    })
  );

  // Draw motifs with toroidal wrapping & color tuning filter
  ctx.filter = `hue-rotate(${color.hueRotate}deg) saturate(${color.saturate}%) brightness(${color.brightness}%)`;
  ctx.globalAlpha = color.opacity / 100;

  for (const p of placements) {
    const motif = motifMap.get(p.motifId);
    const img = imgCache.get(p.motifId);
    if (!motif || !img) continue;

    const { w, h } = getMotifRenderSize(motif, p);
    const radius = Math.hypot(w, h) / 2;
    const instances = getToroidalInstances(p.x, p.y, radius, radius, tileW, tileH);

    for (const inst of instances) {
      ctx.save();
      ctx.translate(inst.x, inst.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  ctx.restore();

  // Tile into output sheet if tiled mode
  let outCanvas = singleCanvas;
  if (repeats > 1) {
    outCanvas = document.createElement('canvas');
    outCanvas.width = singleCanvas.width * repeats;
    outCanvas.height = singleCanvas.height * repeats;
    const octx = outCanvas.getContext('2d');
    if (octx) {
      for (let r = 0; r < repeats; r++) {
        for (let c = 0; c < repeats; c++) {
          octx.drawImage(singleCanvas, c * singleCanvas.width, r * singleCanvas.height);
        }
      }
      if (exportCfg.includeGuides) {
        octx.strokeStyle = 'rgba(0, 198, 255, 0.55)';
        octx.lineWidth = Math.max(1, mult);
        octx.setLineDash([8 * mult, 6 * mult]);
        for (let i = 1; i < repeats; i++) {
          octx.beginPath();
          octx.moveTo(i * singleCanvas.width, 0);
          octx.lineTo(i * singleCanvas.width, outCanvas.height);
          octx.stroke();
          octx.beginPath();
          octx.moveTo(0, i * singleCanvas.height);
          octx.lineTo(outCanvas.width, i * singleCanvas.height);
          octx.stroke();
        }
      }
    }
  }

  const blob = await new Promise<Blob | null>((resolve) => outCanvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export failed');

  const suffix = exportCfg.mode === 'tiled' ? `-${repeats}x${repeats}` : '-tile';
  triggerDownload(blob, `${exportCfg.fileName || 'cm-pattern'}${suffix}-${mult}x.png`);
}

export function exportSeamlessSvg(
  tileW: number,
  tileH: number,
  motifs: MotifAsset[],
  placements: PlacedMotif[],
  canvasCfg: CanvasConfig,
  color: ColorTuning,
  exportCfg: ExportConfig
): void {
  const markup = generateSeamlessSvgMarkup(tileW, tileH, motifs, placements, canvasCfg, color, exportCfg);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const suffix = exportCfg.mode === 'tiled' ? `-${exportCfg.repeatGrid}x${exportCfg.repeatGrid}` : '-tile';
  triggerDownload(blob, `${exportCfg.fileName || 'cm-pattern'}${suffix}.svg`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
