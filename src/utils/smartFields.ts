import { CanvasField } from '../types/certiflow';

const NAME_PATTERNS = [
  /^full[_\s-]*name$/i,
  /^student[_\s-]*name$/i,
  /^recipient[_\s-]*name$/i,
  /^participant[_\s-]*name$/i,
  /^candidate[_\s-]*name$/i,
  /^name$/i,
  /name/i,
  /student/i,
  /recipient/i,
  /participant/i,
];

const SECONDARY_PATTERNS = [
  /program|course|workshop|event|award|title|achievement|track|degree|department|class|grade/i,
];

const DATE_PATTERNS = [/date|issued|conferred|year/i];

const ID_PATTERNS = [/^(s\.?\s*no|sr\.?\s*no|id|no\.?|#|index|roll|reg)/i];

function findBestHeader(headers: string[], patterns: RegExp[], used: Set<string>): string | null {
  for (const rx of patterns) {
    const found = headers.find((h) => !used.has(h) && rx.test(h.trim()));
    if (found) return found;
  }
  return null;
}

/**
 * Automatically maps the most relevant columns from an uploaded Excel/CSV sheet
 * onto the certificate template so student names appear immediately on upload.
 */
export function buildSmartAutoFields(headers: string[], naturalWidth: number): CanvasField[] {
  if (!headers.length) return [];

  const natW = Math.max(800, naturalWidth || 2000);
  const used = new Set<string>();
  const fields: CanvasField[] = [];
  const ts = Date.now();

  // 1. Primary field: Student / Recipient Name (fallback to first non-ID column, or column 0)
  let primaryCol = findBestHeader(headers, NAME_PATTERNS, used);
  if (!primaryCol) {
    primaryCol = headers.find((h) => !ID_PATTERNS.some((rx) => rx.test(h.trim()))) ?? headers[0];
  }

  if (primaryCol) {
    used.add(primaryCol);
    fields.push({
      id: `auto_primary_${ts}`,
      kind: 'dynamic',
      label: primaryCol,
      columnKey: primaryCol,
      xPct: 0.15,
      yPct: 0.44,
      widthPct: 0.7,
      fontFamily: 'Playfair Display',
      fontSize: Math.round(natW * 0.038),
      color: '#0B0D12',
      bold: true,
      italic: false,
      letterSpacing: 0.4,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: Math.max(14, Math.round(natW * 0.014)),
      opacity: 1,
    });
  }

  // 2. Secondary field: Program / Course / Award (if present)
  const secondaryCol = findBestHeader(headers, SECONDARY_PATTERNS, used);
  if (secondaryCol) {
    used.add(secondaryCol);
    fields.push({
      id: `auto_secondary_${ts + 1}`,
      kind: 'dynamic',
      label: secondaryCol,
      columnKey: secondaryCol,
      xPct: 0.18,
      yPct: 0.58,
      widthPct: 0.64,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: Math.round(natW * 0.02),
      color: '#1D4ED8',
      bold: true,
      italic: false,
      letterSpacing: 0.2,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: Math.max(12, Math.round(natW * 0.011)),
      opacity: 1,
    });
  }

  // 3. Date field (if present)
  const dateCol = findBestHeader(headers, DATE_PATTERNS, used);
  if (dateCol) {
    used.add(dateCol);
    fields.push({
      id: `auto_date_${ts + 2}`,
      kind: 'dynamic',
      label: dateCol,
      columnKey: dateCol,
      xPct: 0.35,
      yPct: 0.75,
      widthPct: 0.3,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: Math.round(natW * 0.015),
      color: '#3D3B37',
      bold: false,
      italic: false,
      letterSpacing: 0,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: Math.max(11, Math.round(natW * 0.009)),
      opacity: 1,
    });
  }

  return fields;
}
