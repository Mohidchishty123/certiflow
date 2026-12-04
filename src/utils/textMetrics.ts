import { CanvasField, PreviewMode, RecipientRow, TextCasing } from '../types/certiflow';

let sharedMeasureCanvas: HTMLCanvasElement | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedMeasureCanvas) {
    sharedMeasureCanvas = document.createElement('canvas');
  }
  return sharedMeasureCanvas.getContext('2d');
}

export function applyTextCasing(text: string, casing: TextCasing): string {
  if (!text) return '';
  switch (casing) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'title':
      return text.replace(
        /\b([a-zA-Z])([a-zA-Z']*)/g,
        (_, first: string, rest: string) => first.toUpperCase() + rest.toLowerCase()
      );
    case 'original':
    default:
      return text;
  }
}

export function resolveFieldText(
  field: CanvasField,
  previewMode: PreviewMode,
  row: RecipientRow | null
): string {
  if (field.kind === 'static-text') {
    return applyTextCasing(field.staticText ?? '', field.casing);
  }
  if (field.kind === 'dynamic') {
    const col = field.columnKey ?? field.label;
    if (previewMode === 'placeholder' || !row) {
      return `{{${col}}}`;
    }
    const raw = row.values[col] ?? '';
    return applyTextCasing(raw, field.casing);
  }
  return '';
}

export function measureTextWidth(
  text: string,
  fontFamily: string,
  fontSize: number,
  bold: boolean,
  italic: boolean,
  letterSpacing: number
): number {
  const ctx = getMeasureContext();
  if (!ctx || !text) return 0;
  const style = italic ? 'italic' : 'normal';
  const weight = bold ? '700' : '400';
  ctx.font = `${style} ${weight} ${fontSize}px "${fontFamily}", Georgia, sans-serif`;
  const baseWidth = ctx.measureText(text).width;
  const spacingTotal = text.length > 1 ? (text.length - 1) * letterSpacing : 0;
  return baseWidth + spacingTotal;
}

export interface AutoFitResult {
  fittedFontSize: number;
  measuredWidth: number;
  isScaled: boolean;
}

/**
 * FR-1.4 Auto-Fit Bounding Box:
 * Measures text width against the field's box width in template-natural pixels
 * and proportionally reduces font size whenever the value exceeds the box width.
 */
export function computeAutoFitFontSize(
  text: string,
  field: CanvasField,
  boxWidthPx: number
): AutoFitResult {
  const targetSize = Math.max(6, field.fontSize);
  if (!text || boxWidthPx <= 4) {
    return { fittedFontSize: targetSize, measuredWidth: 0, isScaled: false };
  }

  const measured = measureTextWidth(
    text,
    field.fontFamily,
    targetSize,
    field.bold,
    field.italic,
    field.letterSpacing
  );

  if (!field.autoFit || measured <= boxWidthPx) {
    return { fittedFontSize: targetSize, measuredWidth: measured, isScaled: false };
  }

  // Proportional reduction with a 98.5% safety margin so glyphs never clip borders
  const ratio = (boxWidthPx * 0.985) / measured;
  const floor = Math.max(8, field.minFontSize || 10);
  let fitted = Math.max(floor, Math.floor(targetSize * ratio * 10) / 10);

  // One refinement pass to account for non-linear kerning/letter-spacing
  const reMeasured = measureTextWidth(
    text,
    field.fontFamily,
    fitted,
    field.bold,
    field.italic,
    field.letterSpacing
  );
  if (reMeasured > boxWidthPx && fitted > floor) {
    fitted = Math.max(floor, Math.floor(fitted * ((boxWidthPx * 0.985) / reMeasured) * 10) / 10);
  }

  return {
    fittedFontSize: fitted,
    measuredWidth: measureTextWidth(
      text,
      field.fontFamily,
      fitted,
      field.bold,
      field.italic,
      field.letterSpacing
    ),
    isScaled: fitted < targetSize,
  };
}

/**
 * Sanitizes a generated filename by removing illegal filesystem characters.
 */
export function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.\s]+|[_.\s]+$/g, '');
  return cleaned.slice(0, 140) || 'certificate';
}

export function buildRowFilename(
  pattern: string,
  row: RecipientRow,
  index: number,
  extension: 'pdf' | 'png'
): string {
  const basePattern = pattern.trim() || 'Certificate_{{Row}}';
  let resolved = basePattern.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, token: string) => {
    if (token.toLowerCase() === 'row' || token.toLowerCase() === 'index') {
      return String(index + 1).padStart(3, '0');
    }
    const val = row.values[token];
    if (val !== undefined && val.trim() !== '') return val.trim();
    // Case-insensitive fallback match
    const matchKey = Object.keys(row.values).find(
      (k) => k.toLowerCase() === token.toLowerCase()
    );
    return matchKey && row.values[matchKey]?.trim()
      ? row.values[matchKey].trim()
      : `row_${index + 1}`;
  });

  // Strip extension if user typed .pdf or .png in pattern
  resolved = resolved.replace(/\.(pdf|png)$/i, '');
  return `${sanitizeFilename(resolved)}.${extension}`;
}

export function isRowEmpty(row: RecipientRow, headers: string[]): boolean {
  return headers.every((h) => !row.values[h] || row.values[h].trim() === '');
}

/**
 * FR-1.5 Preview Longest Value:
 * Finds the active row with the longest string for the selected field's column,
 * or across all mapped dynamic columns if no specific dynamic field is selected.
 */
export function findLongestValueRow(
  rows: RecipientRow[],
  targetColumns: string[]
): { rowIndex: number; column: string; value: string } | null {
  if (!rows.length || !targetColumns.length) return null;

  let bestIndex = -1;
  let bestCol = targetColumns[0];
  let bestVal = '';

  rows.forEach((row, idx) => {
    if (row.excluded) return;
    for (const col of targetColumns) {
      const val = (row.values[col] ?? '').trim();
      if (val.length > bestVal.length) {
        bestVal = val;
        bestCol = col;
        bestIndex = idx;
      }
    }
  });

  if (bestIndex === -1) return null;
  return { rowIndex: bestIndex, column: bestCol, value: bestVal };
}
