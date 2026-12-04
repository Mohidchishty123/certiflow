export type FieldKind = 'dynamic' | 'static-text' | 'image';

export type TextAlignment = 'left' | 'center' | 'right';

export type TextCasing = 'original' | 'uppercase' | 'title' | 'lowercase';

export type FontCategory = 'Serif' | 'Sans-Serif' | 'Script' | 'Custom';

export interface FontOption {
  family: string;
  label: string;
  category: FontCategory;
  isCustom?: boolean;
  /** Optional Fontsource CDN URL for regular TTF embedding in PDF */
  ttfUrl?: string;
}

export interface CustomFontAsset {
  id: string;
  family: string;
  fileName: string;
  /** Base64-encoded binary data of .ttf or .otf */
  dataBase64: string;
}

export interface CanvasField {
  id: string;
  kind: FieldKind;
  label: string;
  /** Column header name when kind === 'dynamic' */
  columnKey?: string;
  /** Literal text when kind === 'static-text' */
  staticText?: string;
  /** Data URL when kind === 'image' (e.g., transparent PNG signature or seal) */
  imageDataUrl?: string;
  /** Natural image aspect ratio for image overlays */
  imageAspectRatio?: number;

  /**
   * CRITICAL PRD REQUIREMENT: Normalized coordinates (0..1) relative to template natural dimensions.
   * Ensures ±1px fidelity across all monitor resolutions, zoom levels, and PDF points.
   */
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct?: number;

  // Typography properties (for dynamic & static-text)
  fontFamily: string;
  /** Font size in template natural pixels (relative to template naturalWidth/naturalHeight) */
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  letterSpacing: number;
  align: TextAlignment;
  casing: TextCasing;
  autoFit: boolean;
  minFontSize: number;
  opacity: number;
}

export interface TemplateAsset {
  name: string;
  mimeType: string;
  sourceType: 'image' | 'pdf';
  /** High-resolution raster preview dataURL (PNG/JPG/WebP or rasterized PDF page 1) */
  previewDataUrl: string;
  /** Original PDF bytes base64 if sourceType === 'pdf' so PDF export preserves vector quality */
  pdfBase64?: string;
  /** Natural pixel width (or PDF points * scale) */
  naturalWidth: number;
  /** Natural pixel height */
  naturalHeight: number;
  /** PDF native page width in points (for PDF templates or 72dpi equivalent) */
  pdfPageWidth?: number;
  pdfPageHeight?: number;
}

export interface RecipientRow {
  id: string;
  excluded: boolean;
  values: Record<string, string>;
}

export interface DatasetState {
  fileName: string | null;
  headers: string[];
  rows: RecipientRow[];
  filterEmptyRows: boolean;
}

export type PreviewMode = 'placeholder' | 'live';

export type ExportFormat = 'zip-pdf' | 'zip-png' | 'merged-pdf';

export interface ExportConfig {
  format: ExportFormat;
  filenamePattern: string;
  pngQualityScale: number;
}

export interface ExportProgress {
  status: 'idle' | 'preparing' | 'running' | 'packaging' | 'done' | 'cancelled' | 'error';
  current: number;
  total: number;
  message: string;
  startedAt?: number;
  error?: string;
}

export interface LayoutJsonPayload {
  version: '1.0';
  exportedAt: string;
  appName: 'CertiFlow';
  fields: CanvasField[];
  exportConfig: ExportConfig;
  customFontNames?: string[];
}

export interface WorkspacePersistedState {
  version: '1.0';
  fields: CanvasField[];
  exportConfig: ExportConfig;
  previewMode: PreviewMode;
  activeRowIndex: number;
}

export interface ToastNotice {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
}
