/// <reference lib="webworker" />

import { PDFDocument, PDFFont, PDFImage, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import JSZip from 'jszip';
import {
  CanvasField,
  ExportConfig,
  RecipientRow,
  TemplateAsset,
} from '../types/certiflow';
import { applyTextCasing, buildRowFilename } from '../utils/textMetrics';

export interface WorkerExportRequest {
  type: 'start';
  template: TemplateAsset;
  fields: CanvasField[];
  rows: RecipientRow[];
  exportConfig: ExportConfig;
  /** Map of fontFamily -> raw TTF/OTF bytes (both custom uploaded fonts and pre-fetched Google fonts) */
  fontBuffers: Record<string, Uint8Array>;
}

export interface WorkerCancelRequest {
  type: 'cancel';
}

export type WorkerInboundMessage = WorkerExportRequest | WorkerCancelRequest;

export type WorkerOutboundMessage =
  | { type: 'progress'; current: number; total: number; message: string; stage: 'running' | 'packaging' }
  | { type: 'complete'; blob: Blob; filename: string; count: number; durationMs: number }
  | { type: 'cancelled' }
  | { type: 'error'; error: string };

let isCancelled = false;

function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function base64ToBytes(base64: string): Uint8Array {
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  return { bytes: base64ToBytes(b64), mime };
}

function resolveRowFieldText(field: CanvasField, row: RecipientRow): string {
  if (field.kind === 'static-text') {
    return applyTextCasing(field.staticText ?? '', field.casing);
  }
  if (field.kind === 'dynamic') {
    const col = field.columnKey ?? field.label;
    return applyTextCasing(row.values[col] ?? '', field.casing);
  }
  return '';
}

function pickFallbackStandardFont(field: CanvasField): StandardFonts {
  const fam = field.fontFamily.toLowerCase();
  const isSerif =
    fam.includes('serif') ||
    fam.includes('playfair') ||
    fam.includes('cormorant') ||
    fam.includes('baskerville') ||
    fam.includes('merriweather') ||
    fam.includes('cinzel') ||
    fam.includes('newsreader') ||
    fam.includes('georgia') ||
    fam.includes('times') ||
    fam.includes('vibes') ||
    fam.includes('brush') ||
    fam.includes('script');

  if (isSerif) {
    if (field.bold && field.italic) return StandardFonts.TimesRomanBoldItalic;
    if (field.bold) return StandardFonts.TimesRomanBold;
    if (field.italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (field.bold && field.italic) return StandardFonts.HelveticaBoldOblique;
  if (field.bold) return StandardFonts.HelveticaBold;
  if (field.italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

function measurePdfTextWidth(
  font: PDFFont,
  text: string,
  size: number,
  letterSpacing: number
): number {
  if (!text) return 0;
  const base = font.widthOfTextAtSize(text, size);
  const extra = text.length > 1 ? (text.length - 1) * letterSpacing : 0;
  return base + extra;
}

function drawPdfTextWithSpacing(
  page: ReturnType<PDFDocument['getPages']>[number],
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  letterSpacing: number,
  opacity: number
) {
  if (!text) return;
  if (Math.abs(letterSpacing) < 0.05) {
    page.drawText(text, { x, y, size, font, color, opacity });
    return;
  }
  let cursorX = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    page.drawText(ch, { x: cursorX, y, size, font, color, opacity });
    cursorX += font.widthOfTextAtSize(ch, size) + letterSpacing;
  }
}

async function embedFontsInDoc(
  doc: PDFDocument,
  fields: CanvasField[],
  fontBuffers: Record<string, Uint8Array>
): Promise<Map<string, PDFFont>> {
  doc.registerFontkit(fontkit);
  const map = new Map<string, PDFFont>();

  for (const field of fields) {
    if (field.kind === 'image') continue;
    const key = `${field.fontFamily}__${field.bold ? 'b' : 'r'}__${field.italic ? 'i' : 'n'}`;
    if (map.has(key)) continue;

    const customBytes = fontBuffers[field.fontFamily];
    if (customBytes) {
      try {
        const embedded = await doc.embedFont(customBytes, { subset: true });
        map.set(key, embedded);
        continue;
      } catch {
        // Fallback cleanly to standard font if subsetting fails for a font
      }
    }
    const std = pickFallbackStandardFont(field);
    const embedded = await doc.embedFont(std);
    map.set(key, embedded);
  }
  return map;
}

async function embedOverlayImages(
  doc: PDFDocument,
  fields: CanvasField[]
): Promise<Map<string, PDFImage>> {
  const map = new Map<string, PDFImage>();
  for (const field of fields) {
    if (field.kind !== 'image' || !field.imageDataUrl) continue;
    if (map.has(field.id)) continue;
    try {
      const { bytes, mime } = dataUrlToBytes(field.imageDataUrl);
      const img =
        mime.includes('jpeg') || mime.includes('jpg')
          ? await doc.embedJpg(bytes)
          : await doc.embedPng(bytes);
      map.set(field.id, img);
    } catch {
      // Skip unreadable overlay
    }
  }
  return map;
}

function drawFieldsOntoPdfPage(
  page: ReturnType<PDFDocument['getPages']>[number],
  fields: CanvasField[],
  row: RecipientRow,
  template: TemplateAsset,
  fontMap: Map<string, PDFFont>,
  overlayMap: Map<string, PDFImage>
) {
  const { width: pageWidth, height: pageHeight } = page.getSize();
  const scaleFactor = pageWidth / Math.max(1, template.naturalWidth);

  for (const field of fields) {
    const x = field.xPct * pageWidth;
    const yTop = field.yPct * pageHeight;
    const boxWidth = field.widthPct * pageWidth;
    const opacity = field.opacity ?? 1;

    if (field.kind === 'image') {
      const img = overlayMap.get(field.id);
      if (!img) continue;
      const boxHeight = field.heightPct
        ? field.heightPct * pageHeight
        : boxWidth / Math.max(0.1, field.imageAspectRatio || 1);
      // Invert Y-axis from top-left to PDF bottom-left
      const pdfY = pageHeight - yTop - boxHeight;
      page.drawImage(img, {
        x,
        y: pdfY,
        width: boxWidth,
        height: boxHeight,
        opacity,
      });
      continue;
    }

    const text = resolveRowFieldText(field, row);
    if (!text) continue;

    const fontKey = `${field.fontFamily}__${field.bold ? 'b' : 'r'}__${field.italic ? 'i' : 'n'}`;
    const font = fontMap.get(fontKey);
    if (!font) continue;

    const targetFontSize = Math.max(6, field.fontSize * scaleFactor);
    const minFontSize = Math.max(6, (field.minFontSize || 10) * scaleFactor);
    const letterSpacing = field.letterSpacing * scaleFactor;

    let fittedSize = targetFontSize;
    if (field.autoFit && boxWidth > 4) {
      const measured = measurePdfTextWidth(font, text, fittedSize, letterSpacing);
      if (measured > boxWidth) {
        const ratio = (boxWidth * 0.985) / measured;
        fittedSize = Math.max(minFontSize, targetFontSize * ratio);
        const reMeasured = measurePdfTextWidth(font, text, fittedSize, letterSpacing);
        if (reMeasured > boxWidth && fittedSize > minFontSize) {
          fittedSize = Math.max(minFontSize, fittedSize * ((boxWidth * 0.985) / reMeasured));
        }
      }
    }

    const finalTextWidth = measurePdfTextWidth(font, text, fittedSize, letterSpacing);
    let drawX = x;
    if (field.align === 'center') {
      drawX = x + (boxWidth - finalTextWidth) / 2;
    } else if (field.align === 'right') {
      drawX = x + boxWidth - finalTextWidth;
    }

    // Critical Normalized Coordinate Translation (PRD Page 4):
    // Invert Y-axis: pdfY = pageHeight - y - fontSize (calibrated to baseline ~0.88 of em-box)
    const pdfY = pageHeight - yTop - fittedSize * 0.88;
    const { r, g, b } = hexToRgbNormalized(field.color);

    drawPdfTextWithSpacing(
      page,
      text,
      drawX,
      pdfY,
      font,
      fittedSize,
      rgb(r, g, b),
      letterSpacing,
      opacity
    );
  }
}

async function createTemplateBasePdfBytes(template: TemplateAsset): Promise<Uint8Array> {
  if (template.sourceType === 'pdf' && template.pdfBase64) {
    return base64ToBytes(template.pdfBase64);
  }
  const doc = await PDFDocument.create();
  // Map natural pixels to PDF points at 72/96 (0.75) or preserve A4-like proportion cleanly
  const pageWidth = template.naturalWidth * 0.75;
  const pageHeight = template.naturalHeight * 0.75;
  const page = doc.addPage([pageWidth, pageHeight]);
  const { bytes, mime } = dataUrlToBytes(template.previewDataUrl);
  const bg =
    mime.includes('jpeg') || mime.includes('jpg')
      ? await doc.embedJpg(bytes)
      : await doc.embedPng(bytes);
  page.drawImage(bg, { x: 0, y: 0, width: pageWidth, height: pageHeight });
  return doc.save();
}

function deduplicateName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const dot = name.lastIndexOf('.');
  const stem = dot >= 0 ? name.slice(0, dot) : name;
  const ext = dot >= 0 ? name.slice(dot) : '';
  let counter = 2;
  let candidate = `${stem}_${counter}${ext}`;
  while (used.has(candidate)) {
    counter++;
    candidate = `${stem}_${counter}${ext}`;
  }
  used.add(candidate);
  return candidate;
}

async function runMergedPdfExport(req: WorkerExportRequest, startTime: number) {
  const { template, fields, rows, fontBuffers } = req;
  const baseBytes = await createTemplateBasePdfBytes(template);
  const sourceDoc = await PDFDocument.load(baseBytes);
  const outDoc = await PDFDocument.create();

  const fontMap = await embedFontsInDoc(outDoc, fields, fontBuffers);
  const overlayMap = await embedOverlayImages(outDoc, fields);

  for (let i = 0; i < rows.length; i++) {
    if (isCancelled) {
      self.postMessage({ type: 'cancelled' } satisfies WorkerOutboundMessage);
      return;
    }

    const [copiedPage] = await outDoc.copyPages(sourceDoc, [0]);
    outDoc.addPage(copiedPage);
    drawFieldsOntoPdfPage(copiedPage, fields, rows[i], template, fontMap, overlayMap);

    if (i % 5 === 0 || i === rows.length - 1) {
      self.postMessage({
        type: 'progress',
        current: i + 1,
        total: rows.length,
        stage: 'running',
        message: `Assembling page ${i + 1} of ${rows.length}...`,
      } satisfies WorkerOutboundMessage);
      // Yield briefly to keep cancel responsiveness crisp
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  self.postMessage({
    type: 'progress',
    current: rows.length,
    total: rows.length,
    stage: 'packaging',
    message: 'Finalizing merged print-ready PDF...',
  } satisfies WorkerOutboundMessage);

  const finalBytes = await outDoc.save();
  const blob = new Blob([finalBytes as BlobPart], { type: 'application/pdf' });
  const baseName = template.name.replace(/\.[^.]+$/, '') || 'Certificates';

  self.postMessage({
    type: 'complete',
    blob,
    filename: `${baseName}_Merged_${rows.length}_PrintReady.pdf`,
    count: rows.length,
    durationMs: Date.now() - startTime,
  } satisfies WorkerOutboundMessage);
}

async function runZipPdfExport(req: WorkerExportRequest, startTime: number) {
  const { template, fields, rows, exportConfig, fontBuffers } = req;
  const baseBytes = await createTemplateBasePdfBytes(template);
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    if (isCancelled) {
      self.postMessage({ type: 'cancelled' } satisfies WorkerOutboundMessage);
      return;
    }

    const doc = await PDFDocument.load(baseBytes);
    const fontMap = await embedFontsInDoc(doc, fields, fontBuffers);
    const overlayMap = await embedOverlayImages(doc, fields);
    const page = doc.getPages()[0];
    drawFieldsOntoPdfPage(page, fields, rows[i], template, fontMap, overlayMap);

    const pdfBytes = await doc.save();
    const rawName = buildRowFilename(exportConfig.filenamePattern, rows[i], i, 'pdf');
    const uniqueName = deduplicateName(rawName, usedNames);
    zip.file(uniqueName, pdfBytes);

    if (i % 2 === 0 || i === rows.length - 1) {
      self.postMessage({
        type: 'progress',
        current: i + 1,
        total: rows.length,
        stage: 'running',
        message: `Rendering PDF ${i + 1} of ${rows.length} (${uniqueName})`,
      } satisfies WorkerOutboundMessage);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  self.postMessage({
    type: 'progress',
    current: rows.length,
    total: rows.length,
    stage: 'packaging',
    message: 'Compressing PDF archive (ZIP)...',
  } satisfies WorkerOutboundMessage);

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  self.postMessage({
    type: 'complete',
    blob,
    filename: `CertiFlow_PDFs_${rows.length}_files.zip`,
    count: rows.length,
    durationMs: Date.now() - startTime,
  } satisfies WorkerOutboundMessage);
}

async function loadFontsIntoWorker(fontBuffers: Record<string, Uint8Array>) {
  // Register custom/Google fonts inside the Worker's FontFaceSet if available
  const workerFonts = (self as unknown as { fonts?: FontFaceSet }).fonts;
  if (!workerFonts) return;
  for (const [family, bytes] of Object.entries(fontBuffers)) {
    try {
      const face = new FontFace(family, bytes.buffer as ArrayBuffer);
      await face.load();
      workerFonts.add(face);
    } catch {
      // Fallback to system fonts if FontFace fails in worker
    }
  }
}

function drawCanvasTextWithSpacing(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number
) {
  if (!text) return;
  if (Math.abs(letterSpacing) < 0.05) {
    ctx.fillText(text, x, y);
    return;
  }
  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacing;
  }
}

function measureCanvasTextWithSpacing(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  letterSpacing: number
): number {
  if (!text) return 0;
  const base = ctx.measureText(text).width;
  return base + (text.length > 1 ? (text.length - 1) * letterSpacing : 0);
}

async function runZipPngExport(req: WorkerExportRequest, startTime: number) {
  const { template, fields, rows, exportConfig, fontBuffers } = req;
  await loadFontsIntoWorker(fontBuffers);

  const { bytes: tplBytes, mime: tplMime } = dataUrlToBytes(template.previewDataUrl);
  const tplBlob = new Blob([tplBytes as BlobPart], { type: tplMime });
  const tplBitmap = await createImageBitmap(tplBlob);

  // Pre-decode image overlays
  const overlayBitmaps = new Map<string, ImageBitmap>();
  for (const field of fields) {
    if (field.kind === 'image' && field.imageDataUrl) {
      try {
        const { bytes, mime } = dataUrlToBytes(field.imageDataUrl);
        const bm = await createImageBitmap(new Blob([bytes as BlobPart], { type: mime }));
        overlayBitmaps.set(field.id, bm);
      } catch {
        // Ignore
      }
    }
  }

  const width = template.naturalWidth;
  const height = template.naturalHeight;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OffscreenCanvas 2D context is not available in this browser.');

  const zip = new JSZip();
  const usedNames = new Set<string>();

  try {
    for (let i = 0; i < rows.length; i++) {
      if (isCancelled) {
        self.postMessage({ type: 'cancelled' } satisfies WorkerOutboundMessage);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(tplBitmap, 0, 0, width, height);

      for (const field of fields) {
        const x = field.xPct * width;
        const y = field.yPct * height;
        const boxWidth = field.widthPct * width;
        ctx.save();
        ctx.globalAlpha = field.opacity ?? 1;

        if (field.kind === 'image') {
          const bm = overlayBitmaps.get(field.id);
          if (bm) {
            const boxHeight = field.heightPct
              ? field.heightPct * height
              : boxWidth / Math.max(0.1, field.imageAspectRatio || 1);
            ctx.drawImage(bm, x, y, boxWidth, boxHeight);
          }
          ctx.restore();
          continue;
        }

        const text = resolveRowFieldText(field, rows[i]);
        if (!text) {
          ctx.restore();
          continue;
        }

        const style = field.italic ? 'italic' : 'normal';
        const weight = field.bold ? '700' : '400';
        let fittedSize = Math.max(6, field.fontSize);
        const floor = Math.max(8, field.minFontSize || 10);

        ctx.font = `${style} ${weight} ${fittedSize}px "${field.fontFamily}", Georgia, sans-serif`;
        if (field.autoFit && boxWidth > 4) {
          const measured = measureCanvasTextWithSpacing(ctx, text, field.letterSpacing);
          if (measured > boxWidth) {
            fittedSize = Math.max(floor, fittedSize * ((boxWidth * 0.985) / measured));
            ctx.font = `${style} ${weight} ${fittedSize}px "${field.fontFamily}", Georgia, sans-serif`;
            const reMeasured = measureCanvasTextWithSpacing(ctx, text, field.letterSpacing);
            if (reMeasured > boxWidth && fittedSize > floor) {
              fittedSize = Math.max(floor, fittedSize * ((boxWidth * 0.985) / reMeasured));
              ctx.font = `${style} ${weight} ${fittedSize}px "${field.fontFamily}", Georgia, sans-serif`;
            }
          }
        }

        const finalWidth = measureCanvasTextWithSpacing(ctx, text, field.letterSpacing);
        let drawX = x;
        if (field.align === 'center') {
          drawX = x + (boxWidth - finalWidth) / 2;
        } else if (field.align === 'right') {
          drawX = x + boxWidth - finalWidth;
        }

        ctx.fillStyle = field.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawCanvasTextWithSpacing(ctx, text, drawX, y, field.letterSpacing);
        ctx.restore();
      }

      const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
      const rawName = buildRowFilename(exportConfig.filenamePattern, rows[i], i, 'png');
      const uniqueName = deduplicateName(rawName, usedNames);
      zip.file(uniqueName, pngBlob);

      if (i % 2 === 0 || i === rows.length - 1) {
        self.postMessage({
          type: 'progress',
          current: i + 1,
          total: rows.length,
          stage: 'running',
          message: `Rendering PNG ${i + 1} of ${rows.length} (${uniqueName})`,
        } satisfies WorkerOutboundMessage);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  } finally {
    tplBitmap.close();
    overlayBitmaps.forEach((bm) => bm.close());
  }

  self.postMessage({
    type: 'progress',
    current: rows.length,
    total: rows.length,
    stage: 'packaging',
    message: 'Compressing high-res PNG archive (ZIP)...',
  } satisfies WorkerOutboundMessage);

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  self.postMessage({
    type: 'complete',
    blob,
    filename: `CertiFlow_PNGs_${rows.length}_files.zip`,
    count: rows.length,
    durationMs: Date.now() - startTime,
  } satisfies WorkerOutboundMessage);
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (msg.type === 'cancel') {
    isCancelled = true;
    return;
  }

  if (msg.type === 'start') {
    isCancelled = false;
    const startTime = Date.now();
    try {
      if (msg.exportConfig.format === 'merged-pdf') {
        await runMergedPdfExport(msg, startTime);
      } else if (msg.exportConfig.format === 'zip-pdf') {
        await runZipPdfExport(msg, startTime);
      } else {
        await runZipPngExport(msg, startTime);
      }
    } catch (err: unknown) {
      self.postMessage({
        type: 'error',
        error: err instanceof Error ? err.message : 'An unexpected error occurred during export.',
      } satisfies WorkerOutboundMessage);
    }
  }
};
