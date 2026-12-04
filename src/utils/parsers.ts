import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import * as pdfjsLib from 'pdfjs-dist';
import { DatasetState, RecipientRow, TemplateAsset } from '../types/certiflow';
import { arrayBufferToBase64 } from './fonts';

// Configure pdf.js worker cleanly via Vite asset URL
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const MAX_TEMPLATE_BYTES = 15 * 1024 * 1024; // 15 MB recommended max per PRD FR-1.1

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the selected file from disk.'));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () =>
      reject(new Error('The image file appears corrupted or cannot be decoded by your browser.'));
    img.src = dataUrl;
  });
}

/**
 * FR-1.1 Template Upload & Canvas Setup
 * Accepts .png, .jpg, .jpeg, .webp, and single-page .pdf files.
 */
export async function parseTemplateFile(file: File): Promise<{
  template: TemplateAsset;
  warning?: string;
}> {
  let warning: string | undefined;
  if (file.size > MAX_TEMPLATE_BYTES) {
    warning = `This template is ${(file.size / (1024 * 1024)).toFixed(1)} MB (recommended max is 15 MB). Export may use more browser memory.`;
  }

  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');

  if (isPdf) {
    const buffer = await file.arrayBuffer();
    const pdfBase64 = arrayBufferToBase64(buffer);

    let pdfDoc: pdfjsLib.PDFDocumentProxy;
    try {
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
      pdfDoc = await loadingTask.promise;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('password')) {
        throw new Error(
          'This PDF template is password-protected. Please remove the password protection and try again.'
        );
      }
      throw new Error(
        'Could not open this PDF file. Please verify it is a valid, uncorrupted single-page PDF.'
      );
    }

    if (pdfDoc.numPages > 1) {
      warning = `This PDF has ${pdfDoc.numPages} pages. CertiFlow V1 uses Page 1 as the certificate template.`;
    }

    const page = await pdfDoc.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    // Render at crisp print-preview resolution (~2000px on the longest side)
    const targetLongestSide = 2000;
    const renderScale = Math.min(
      3,
      Math.max(1.5, targetLongestSide / Math.max(baseViewport.width, baseViewport.height))
    );
    const viewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context to render PDF template.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    const previewDataUrl = canvas.toDataURL('image/png');

    return {
      template: {
        name: file.name,
        mimeType: 'application/pdf',
        sourceType: 'pdf',
        previewDataUrl,
        pdfBase64,
        naturalWidth: canvas.width,
        naturalHeight: canvas.height,
        pdfPageWidth: baseViewport.width,
        pdfPageHeight: baseViewport.height,
      },
      warning,
    };
  }

  const isAcceptedImage =
    ACCEPTED_IMAGE_TYPES.includes(file.type) ||
    /\.(png|jpe?g|webp)$/i.test(lowerName);

  if (!isAcceptedImage) {
    throw new Error(
      `Unsupported template file type ("${file.name}"). Please upload a PNG, JPG, JPEG, WebP, or single-page PDF template.`
    );
  }

  const previewDataUrl = await readFileAsDataUrl(file);
  const { width, height } = await loadImageDimensions(previewDataUrl);

  if (width < 200 || height < 200) {
    warning = `Low-resolution template detected (${width}×${height}px). For crisp print quality, we recommend at least 1500px wide.`;
  }

  return {
    template: {
      name: file.name,
      mimeType: file.type || 'image/png',
      sourceType: 'image',
      previewDataUrl,
      naturalWidth: width,
      naturalHeight: height,
    },
    warning,
  };
}

/**
 * Parses an uploaded signature or seal image overlay (PNG/JPG/WebP).
 */
export async function parseOverlayImageFile(
  file: File
): Promise<{ dataUrl: string; aspectRatio: number; name: string }> {
  const lower = file.name.toLowerCase();
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type) && !/\.(png|jpe?g|webp)$/i.test(lower)) {
    throw new Error(
      'Unsupported overlay image. Please upload a transparent PNG, JPG, or WebP file.'
    );
  }
  const dataUrl = await readFileAsDataUrl(file);
  const { width, height } = await loadImageDimensions(dataUrl);
  return {
    dataUrl,
    aspectRatio: width / Math.max(1, height),
    name: file.name.replace(/\.[^.]+$/, ''),
  };
}

/**
 * FR-1.2 Excel / CSV Import & Data Grid
 * Parses .xlsx, .xls, and .csv completely client-side with resilient error handling.
 */
export async function parseSpreadsheetFile(file: File): Promise<DatasetState> {
  const lower = file.name.toLowerCase();
  const isCsv = lower.endsWith('.csv') || file.type === 'text/csv';
  const isExcel = /\.(xlsx|xls)$/i.test(lower);

  if (!isCsv && !isExcel) {
    throw new Error(
      `Unsupported spreadsheet format ("${file.name}"). Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.`
    );
  }

  let rawRows: string[][] = [];

  if (isCsv) {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('This CSV file is empty. Please add a header row and at least one recipient row.');
    }
    const parsed = Papa.parse<string[]>(text, {
      skipEmptyLines: false,
    });
    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`Could not parse CSV file: ${parsed.errors[0].message}`);
    }
    rawRows = parsed.data.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []));
  } else {
    const buffer = await file.arrayBuffer();
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'array' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.toLowerCase().includes('password') ||
        msg.toLowerCase().includes('encrypted') ||
        msg.toLowerCase().includes('cfb')
      ) {
        throw new Error(
          'This Excel workbook appears to be password-protected or encrypted. Please save an unprotected copy in Excel or export as CSV and upload again.'
        );
      }
      throw new Error(
        'Could not read this Excel workbook. Please verify it is a valid .xlsx or .xls file.'
      );
    }

    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('This Excel workbook does not contain any worksheets.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      blankrows: true,
    });
    rawRows = aoa.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []));
  }

  // Skip any completely blank leading rows so Row 1 headers are found reliably
  const firstNonEmptyIdx = rawRows.findIndex((row) =>
    row.some((cell) => cell.trim().length > 0)
  );
  if (firstNonEmptyIdx === -1) {
    throw new Error('The uploaded sheet is empty. Please ensure Row 1 contains column headers.');
  }

  const rawHeaders = rawRows[firstNonEmptyIdx];
  const seen = new Map<string, number>();
  const headers: string[] = [];

  rawHeaders.forEach((h, idx) => {
    const cleaned = (h || '').trim() || `Column_${idx + 1}`;
    const count = seen.get(cleaned) ?? 0;
    seen.set(cleaned, count + 1);
    headers.push(count === 0 ? cleaned : `${cleaned}_${count + 1}`);
  });

  if (headers.length === 0 || headers.every((h) => h.startsWith('Column_'))) {
    throw new Error(
      'No column headers were detected in Row 1. Please put field names (e.g., Full_Name, Program, Date) in the first row.'
    );
  }

  const dataRows = rawRows.slice(firstNonEmptyIdx + 1);
  if (dataRows.length === 0) {
    throw new Error(
      'Headers were found, but there are no recipient rows below Row 1. Add at least one data row to generate certificates.'
    );
  }

  const rows: RecipientRow[] = dataRows.map((cells, idx) => {
    const values: Record<string, string> = {};
    headers.forEach((h, colIdx) => {
      values[h] = cells[colIdx] ?? '';
    });
    return {
      id: `row_${Date.now()}_${idx}`,
      excluded: false,
      values,
    };
  });

  const nonEmptyCount = rows.filter((r) =>
    headers.some((h) => (r.values[h] ?? '').trim().length > 0)
  ).length;

  if (nonEmptyCount === 0) {
    throw new Error('All rows below the header are empty. Please add recipient data and re-upload.');
  }

  return {
    fileName: file.name,
    headers,
    rows,
    filterEmptyRows: true,
  };
}
