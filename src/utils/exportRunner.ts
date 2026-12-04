import { saveAs } from 'file-saver';
import {
  CanvasField,
  CustomFontAsset,
  ExportConfig,
  ExportProgress,
  RecipientRow,
  TemplateAsset,
} from '../types/certiflow';
import { base64ToUint8Array, fetchCuratedFontBytes } from './fonts';
import type { WorkerOutboundMessage } from '../workers/export.worker';

export interface ActiveExportHandle {
  cancel: () => void;
}

/**
 * Launches the bulk export inside a dedicated Web Worker so the main UI stays 60fps responsive.
 */
export async function startBulkExport(params: {
  template: TemplateAsset;
  fields: CanvasField[];
  rows: RecipientRow[];
  exportConfig: ExportConfig;
  customFonts: CustomFontAsset[];
  onProgress: (progress: ExportProgress) => void;
  onComplete: (summary: { filename: string; count: number; durationMs: number }) => void;
}): Promise<ActiveExportHandle> {
  const { template, fields, rows, exportConfig, customFonts, onProgress, onComplete } = params;
  const startedAt = Date.now();

  onProgress({
    status: 'preparing',
    current: 0,
    total: rows.length,
    message: 'Preparing fonts and worker pipeline...',
    startedAt,
  });

  // Collect all unique font families used by fields
  const usedFamilies = new Set<string>();
  fields.forEach((f) => {
    if (f.kind !== 'image') usedFamilies.add(f.fontFamily);
  });

  const fontBuffers: Record<string, Uint8Array> = {};

  // 1. Attach any user-uploaded custom fonts (100% local)
  for (const cf of customFonts) {
    if (usedFamilies.has(cf.family)) {
      fontBuffers[cf.family] = base64ToUint8Array(cf.dataBase64);
    }
  }

  // 2. For curated Google Fonts, fetch TTF binaries if available so PDF & PNG match canvas 1:1
  await Promise.all(
    Array.from(usedFamilies).map(async (family) => {
      if (fontBuffers[family]) return;
      const bytes = await fetchCuratedFontBytes(family);
      if (bytes) {
        fontBuffers[family] = bytes;
      }
    })
  );

  const worker = new Worker(new URL('../workers/export.worker.ts', import.meta.url), {
    type: 'module',
  });

  let terminated = false;

  worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
    const msg = event.data;
    if (msg.type === 'progress') {
      onProgress({
        status: msg.stage === 'packaging' ? 'packaging' : 'running',
        current: msg.current,
        total: msg.total,
        message: msg.message,
        startedAt,
      });
    } else if (msg.type === 'complete') {
      saveAs(msg.blob, msg.filename);
      onProgress({
        status: 'done',
        current: msg.count,
        total: msg.count,
        message: `Exported ${msg.count} certificate${msg.count === 1 ? '' : 's'} in ${(msg.durationMs / 1000).toFixed(1)}s`,
        startedAt,
      });
      onComplete({
        filename: msg.filename,
        count: msg.count,
        durationMs: msg.durationMs,
      });
      worker.terminate();
      terminated = true;
    } else if (msg.type === 'cancelled') {
      onProgress({
        status: 'cancelled',
        current: 0,
        total: rows.length,
        message: 'Export cancelled by user.',
        startedAt,
      });
      worker.terminate();
      terminated = true;
    } else if (msg.type === 'error') {
      onProgress({
        status: 'error',
        current: 0,
        total: rows.length,
        message: 'Export failed.',
        error: msg.error,
        startedAt,
      });
      worker.terminate();
      terminated = true;
    }
  };

  worker.onerror = (err) => {
    onProgress({
      status: 'error',
      current: 0,
      total: rows.length,
      message: 'Worker execution error.',
      error: err.message || 'An unexpected Web Worker error occurred.',
      startedAt,
    });
    worker.terminate();
    terminated = true;
  };

  worker.postMessage({
    type: 'start',
    template,
    fields,
    rows,
    exportConfig,
    fontBuffers,
  });

  return {
    cancel: () => {
      if (terminated) return;
      worker.postMessage({ type: 'cancel' });
      // Guarantee immediate cleanup if worker is mid-ZIP compression
      setTimeout(() => {
        if (!terminated) {
          worker.terminate();
          terminated = true;
          onProgress({
            status: 'cancelled',
            current: 0,
            total: rows.length,
            message: 'Export cancelled.',
            startedAt,
          });
        }
      }, 250);
    },
  };
}
