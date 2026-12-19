import type { BgMotifLayer } from '../types/pattern';
import { svgToDataUrl } from './color';

/**
 * Builds a seamless SVG tile string for built-in background motif layers.
 */
export function buildBgPatternSvg(layer: BgMotifLayer): string | null {
  if (!layer.enabled || layer.style === 'none') return null;

  if (layer.style === 'custom' && layer.svgContent) {
    return layer.svgContent;
  }

  const size = Math.max(20, Math.round(layer.scale));
  const c1 = layer.color1 || '#38bdf8';
  const c2 = layer.color2 || '#0070ff';
  const op = Math.max(0, Math.min(1, layer.opacity / 100));

  switch (layer.style) {
    case 'dots':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size * 0.25}" cy="${size * 0.25}" r="${size * 0.08}" fill="${c1}" fill-opacity="${op}"/>
        <circle cx="${size * 0.75}" cy="${size * 0.75}" r="${size * 0.08}" fill="${c2}" fill-opacity="${op}"/>
      </svg>`;
    case 'waves':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <path d="M0 ${size * 0.25} Q ${size * 0.25} ${size * 0.05}, ${size * 0.5} ${size * 0.25} T ${size} ${size * 0.25}" fill="none" stroke="${c1}" stroke-width="${Math.max(1, size * 0.045)}" stroke-opacity="${op}" stroke-linecap="round"/>
        <path d="M0 ${size * 0.75} Q ${size * 0.25} ${size * 0.55}, ${size * 0.5} ${size * 0.75} T ${size} ${size * 0.75}" fill="none" stroke="${c2}" stroke-width="${Math.max(1, size * 0.045)}" stroke-opacity="${op}" stroke-linecap="round"/>
      </svg>`;
    case 'diagonal-lines':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <line x1="0" y1="${size}" x2="${size}" y2="0" stroke="${c1}" stroke-width="${Math.max(1, size * 0.04)}" stroke-opacity="${op}"/>
        <line x1="-${size * 0.5}" y1="${size * 0.5}" x2="${size * 0.5}" y2="-${size * 0.5}" stroke="${c2}" stroke-width="${Math.max(1, size * 0.04)}" stroke-opacity="${op}"/>
        <line x1="${size * 0.5}" y1="${size * 1.5}" x2="${size * 1.5}" y2="${size * 0.5}" stroke="${c2}" stroke-width="${Math.max(1, size * 0.04)}" stroke-opacity="${op}"/>
      </svg>`;
    case 'grid':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${c1}" stroke-width="${Math.max(1, size * 0.03)}" stroke-opacity="${op}"/>
        <circle cx="0" cy="0" r="${Math.max(1.2, size * 0.045)}" fill="${c2}" fill-opacity="${op}"/>
      </svg>`;
    case 'stars':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <path d="M${size * 0.5} ${size * 0.14} L${size * 0.56} ${size * 0.44} L${size * 0.86} ${size * 0.5} L${size * 0.56} ${size * 0.56} L${size * 0.5} ${size * 0.86} L${size * 0.44} ${size * 0.56} L${size * 0.14} ${size * 0.5} L${size * 0.44} ${size * 0.44} Z" fill="${c1}" fill-opacity="${op}"/>
        <circle cx="${size * 0.15}" cy="${size * 0.15}" r="${size * 0.045}" fill="${c2}" fill-opacity="${op}"/>
        <circle cx="${size * 0.85}" cy="${size * 0.85}" r="${size * 0.045}" fill="${c2}" fill-opacity="${op}"/>
      </svg>`;
    default:
      return null;
  }
}

export function getBgLayerDataUrl(layer: BgMotifLayer): string | null {
  if (!layer.enabled || layer.style === 'none') return null;
  if (layer.style === 'custom') {
    return layer.dataUrl || null;
  }
  const svg = buildBgPatternSvg(layer);
  return svg ? svgToDataUrl(svg) : null;
}
