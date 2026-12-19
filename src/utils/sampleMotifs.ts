import type { MotifAsset } from '../types/pattern';
import { svgToDataUrl } from './color';

const rawSamples: Array<{ name: string; svg: string }> = [
  {
    name: 'CM Hex Shard',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="#0084ff" fill-opacity="0.16" stroke="#00c6ff" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="50,24 72,37 72,63 50,76 28,63 28,37" fill="#00c6ff"/>
      <circle cx="50" cy="50" r="8" fill="#061229"/>
    </svg>`,
  },
  {
    name: 'Sparkle Star',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4Z" fill="#38bdf8"/>
      <circle cx="50" cy="50" r="9" fill="#ffffff"/>
    </svg>`,
  },
  {
    name: 'Orbit Ring',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="34" fill="none" stroke="#0070ff" stroke-width="7"/>
      <circle cx="50" cy="50" r="14" fill="#00d4ff"/>
      <circle cx="80" cy="30" r="7" fill="#e0f2fe"/>
    </svg>`,
  },
  {
    name: 'Prism Leaf',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M50 10 C80 28 84 68 50 90 C16 68 20 28 50 10Z" fill="#0ea5e9"/>
      <path d="M50 10 C80 28 84 68 50 90 Z" fill="#0284c7" fill-opacity="0.55"/>
      <line x1="50" y1="22" x2="50" y2="82" stroke="#e0f2fe" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: 'Plus Node',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect x="40" y="14" width="20" height="72" rx="10" fill="#e0f2fe"/>
      <rect x="14" y="40" width="72" height="20" rx="10" fill="#00a8ff"/>
    </svg>`,
  },
];

export function createSampleMotifs(): MotifAsset[] {
  return rawSamples.map((s, idx) => ({
    id: `sample-${idx}-${Date.now()}`,
    name: s.name,
    kind: 'svg',
    svgContent: s.svg,
    dataUrl: svgToDataUrl(s.svg),
    width: 100,
    height: 100,
    scale: 1,
    active: true,
    sourceFile: 'CM Labs Starter Pack',
  }));
}
