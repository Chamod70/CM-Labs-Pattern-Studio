export type StudioMode = 'automatic' | 'manual';

export type SidebarTab = 'motif' | 'library' | 'arrange' | 'canvas' | 'color' | 'export';

export type LayoutStyle =
  // Basic
  | 'free-scatter'
  | 'neat-grid'
  // Row Shift (Brick)
  | 'brick-half'
  | 'stair-brick-3'
  | 'stair-brick-4'
  | 'zigzag-brick-3'
  | 'side-wave'
  | 'honeycomb'
  // Column Shift (Drop)
  | 'half-drop'
  | 'stair-drop-3'
  | 'stair-drop-4'
  | 'zigzag-drop-3'
  | 'wave-drop'
  | 'diamond'
  // Mirror & Rotation
  | 'box-mirror';

export type SequenceOrder = 'sequential' | 'reverse' | 'shuffle' | 'random' | 'alternating';

export type SizingMode = 'auto-fit' | 'fixed-scale' | 'uniform-cell';

export type BgLayerStyle = 'none' | 'dots' | 'waves' | 'diagonal-lines' | 'grid' | 'stars' | 'custom';

export type ExportFormat = 'png' | 'svg';

export type PreviewMode = 'single' | 'grid';

export interface MotifAsset {
  id: string;
  name: string;
  kind: 'svg' | 'png';
  /** Original/normalized SVG markup (for kind === 'svg') */
  svgContent?: string;
  /** Renderable data URL or object URL */
  dataUrl: string;
  /** Intrinsic aspect dimensions */
  width: number;
  height: number;
  /** User scale multiplier (0.2 - 3.0) */
  scale: number;
  /** Whether active in pattern generation */
  active: boolean;
  /** Source filename */
  sourceFile?: string;
}

export interface PlacedMotif {
  id: string;
  motifId: string;
  /** Center X inside tile [0, tileWidth) */
  x: number;
  /** Center Y inside tile [0, tileHeight) */
  y: number;
  /** Base rendered width/height before motif.scale */
  baseSize: number;
  /** Relative scale factor (from variation / user resize) */
  scale: number;
  /** Rotation in degrees */
  rotation: number;
  /** Horizontal flip */
  flipX?: boolean;
  /** Vertical flip */
  flipY?: boolean;
  /** Z-order / draw index */
  zIndex: number;
  /** True if user manually adjusted or placed this item */
  isManual?: boolean;
}

export interface ArrangeConfig {
  onePerMotif: boolean;
  layoutStyle: LayoutStyle;
  sequenceOrder: SequenceOrder;
  columns: number;
  cellFill: number; // 0 - 100
  positionJitter: number; // 0 - 100
  restartEachRow: boolean;
  sizingMode: SizingMode;
  sizeVariation: number; // 0 - 100
  seed: number;
}

export interface BgMotifLayer {
  enabled: boolean;
  style: BgLayerStyle;
  dataUrl?: string;
  svgContent?: string;
  kind?: 'svg' | 'png';
  fileName?: string;
  color1: string;
  color2: string;
  opacity: number; // 0 - 100
  scale: number; // 20 - 200 (density / repeat size)
}

export interface CanvasConfig {
  widthMm: number;
  heightMm: number;
  dpi: number;
  backgroundColor: string;
  transparentBackground: boolean;
  bgSwatches: string[];
  bgLayer: BgMotifLayer;
}

export interface ColorTuning {
  motifTintEnabled: boolean;
  motifTintColor: string;
  motifTintStrength: number; // 0 - 100 (for SVG recolor / overlay)
  hueRotate: number; // -180 to 180
  saturate: number; // 0 to 200
  brightness: number; // 50 to 150
  opacity: number; // 10 to 100
}

export interface ExportConfig {
  mode: 'single' | 'tiled';
  repeatGrid: 2 | 3 | 4;
  format: ExportFormat;
  scaleMultiplier: 1 | 2 | 3 | 4;
  includeGuides: boolean;
  fileName: string;
}

export interface SplitOptions {
  enabled: boolean;
  mergeTolerance: number; // 0 - 100
  mergeSmallFragments: boolean;
}

export interface PatternSnapshot {
  mode: StudioMode;
  motifs: MotifAsset[];
  manualPlacements: PlacedMotif[];
  autoOverrides: Record<string, { dx: number; dy: number; scale?: number; rotation?: number }>;
  arrange: ArrangeConfig;
  canvas: CanvasConfig;
  color: ColorTuning;
}

export interface LayoutOption {
  value: LayoutStyle;
  label: string;
  description: string;
}

export interface LayoutGroup {
  category: string;
  options: LayoutOption[];
}

export const LAYOUT_GROUPS: LayoutGroup[] = [
  {
    category: 'Basic',
    options: [
      { value: 'free-scatter', label: 'Free Scatter', description: 'Controlled random seamless scatter' },
      { value: 'neat-grid', label: 'Neat Grid', description: 'Aligned rows and columns' },
    ],
  },
  {
    category: 'Row Shift (Brick)',
    options: [
      { value: 'brick-half', label: 'Brick (Shift 1/2 Row)', description: 'Classic running-bond horizontal shift' },
      { value: 'stair-brick-3', label: 'Stair Brick (Shift 1/3)', description: 'Stepped 1/3 row repeat' },
      { value: 'stair-brick-4', label: 'Stair Brick (Shift 1/4)', description: 'Stepped 1/4 row repeat' },
      { value: 'zigzag-brick-3', label: 'Zigzag Brick (1/3 Alternating)', description: 'Alternating +1/3 and -1/3 row shifts' },
      { value: 'side-wave', label: 'Side Wave (Up-Down)', description: 'Gentle sinusoidal row rhythm' },
      { value: 'honeycomb', label: 'Honeycomb (Hex)', description: 'Hexagonal offset packing' },
    ],
  },
  {
    category: 'Column Shift (Drop)',
    options: [
      { value: 'half-drop', label: 'Half-Drop (Shift 1/2 Column)', description: 'Classic wallpaper vertical drop' },
      { value: 'stair-drop-3', label: 'Stair Drop (1/3)', description: 'Stepped 1/3 column drop' },
      { value: 'stair-drop-4', label: 'Stair Drop (1/4)', description: 'Stepped 1/4 column drop' },
      { value: 'zigzag-drop-3', label: 'Zigzag Drop (1/3 Alternating)', description: 'Alternating vertical drop shifts' },
      { value: 'wave-drop', label: 'Wave (Up-Down)', description: 'Sinusoidal vertical wave columns' },
      { value: 'diamond', label: 'Diamond (2-Way Shift)', description: 'Diagonal diamond lattice arrangement' },
    ],
  },
  {
    category: 'Mirror & Rotation',
    options: [
      { value: 'box-mirror', label: 'Box Mirror', description: '4-way reflected tile symmetry' },
    ],
  },
];

export const MM_TO_PX_PREVIEW = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi);
