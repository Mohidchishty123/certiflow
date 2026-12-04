import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  FileImage,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ExportConfig,
  ExportFormat,
  ExportProgress,
  RecipientRow,
} from '../types/certiflow';
import { buildRowFilename } from '../utils/textMetrics';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  exportConfig: ExportConfig;
  onChangeConfig: (patch: Partial<ExportConfig>) => void;
  headers: string[];
  activeRows: RecipientRow[];
  progress: ExportProgress;
  onStartExport: () => void;
  onCancelExport: () => void;
}

const FORMAT_CARDS: Array<{
  id: ExportFormat;
  title: string;
  badge?: string;
  desc: string;
  icon: typeof Printer;
}> = [
  {
    id: 'merged-pdf',
    title: 'Single Merged Print PDF',
    badge: 'Print Ready',
    desc: 'One multi-page PDF combining every certificate for single-click cardstock printing.',
    icon: Printer,
  },
  {
    id: 'zip-pdf',
    title: 'ZIP of Individual PDFs',
    desc: 'Separate PDF file per recipient inside a ZIP archive with custom filenames.',
    icon: FileArchive,
  },
  {
    id: 'zip-png',
    title: 'ZIP of High-Res PNGs',
    desc: 'Lossless full-resolution PNG images ideal for digital badges and LMS sharing.',
    icon: FileImage,
  },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  exportConfig,
  onChangeConfig,
  headers,
  activeRows,
  progress,
  onStartExport,
  onCancelExport,
}) => {
  const isRunning =
    progress.status === 'preparing' ||
    progress.status === 'running' ||
    progress.status === 'packaging';

  const pct =
    progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;

  const sampleRow = activeRows[0] ?? null;
  const previewExt = exportConfig.format === 'zip-png' ? 'png' : 'pdf';
  const sampleFilename = sampleRow
    ? buildRowFilename(exportConfig.filenamePattern, sampleRow, 0, previewExt)
    : `Certificate_001.${previewExt}`;

  const insertToken = (token: string) => {
    const curr = exportConfig.filenamePattern;
    const sep = curr && !curr.endsWith('_') && !curr.endsWith('-') ? '_' : '';
    onChangeConfig({ filenamePattern: `${curr}${sep}{{${token}}}` });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!isRunning) onClose();
            }}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl max-h-[calc(100vh-2rem)] flex flex-col bg-white/95 backdrop-blur-xl border border-[#CBD6E6] rounded-xl shadow-paper-lg overflow-hidden text-[#020C21]"
          >
            {/* Header */}
            <div className="shrink-0 px-6 py-4 bg-[#E6EDF6] border-b border-[#D3DDE9] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#4A78B0] mb-1">
                  Local Print Engine
                </p>
                <h2 className="text-xl font-bold tracking-tight text-[#020C21]">
                  Bulk Certificate Export
                </h2>
                <p className="text-xs text-[#33415C] mt-0.5 tabular-nums-strict">
                  Generating {activeRows.length} certificate{activeRows.length === 1 ? '' : 's'}{' '}
                  locally inside a browser Web Worker
                </p>
              </div>
              {!isRunning && (
                <button
                  type="button"
                  onClick={onClose}
                  className="shrink-0 p-1.5 rounded text-[#33415C] hover:text-[#020C21] hover:bg-[#0F1B31]/8 transition-colors"
                  aria-label="Close export modal"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
              {/* Format Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
                  Output Format
                </label>
                <div className="grid gap-2">
                  {FORMAT_CARDS.map((card) => {
                    const Icon = card.icon;
                    const active = exportConfig.format === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isRunning}
                        onClick={() => onChangeConfig({ format: card.id })}
                        className={`w-full text-left rounded-lg border p-3 flex items-start gap-3.5 transition-all duration-150 disabled:opacity-60 ${
                          active
                            ? 'border-[#4A78B0] bg-[#EAF0F8] ring-1 ring-[#4A78B0]/30'
                            : 'border-[#D3DDE9] bg-[#F4F7FB] hover:border-[#4A78B0]/50 hover:bg-[#EAF0F8]/50'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded flex items-center justify-center shrink-0 border transition-colors ${
                            active
                              ? 'bg-[#0F1B31] text-white border-[#4A78B0]'
                              : 'bg-white/85 backdrop-blur-xl text-[#4A78B0] border-[#CBD6E6]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="text-sm font-bold text-[#020C21]">{card.title}</span>
                            {card.badge && (
                              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#DFE8F4] text-[#2F5A8E] border border-[#4A78B0]/40">
                                {card.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#26354E] mt-0.5 leading-relaxed">
                            {card.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Filename Template (for ZIP formats) */}
              {exportConfig.format !== 'merged-pdf' && (
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
                    Filename Pattern
                  </label>
                  <input
                    type="text"
                    disabled={isRunning}
                    value={exportConfig.filenamePattern}
                    onChange={(e) => onChangeConfig({ filenamePattern: e.target.value })}
                    placeholder="{{Roll_No}}_{{Full_Name}}"
                    className="studio-input font-mono text-xs"
                  />
                  {headers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] text-[#33415C]">Insert:</span>
                      {headers.slice(0, 6).map((h) => (
                        <button
                          key={h}
                          type="button"
                          disabled={isRunning}
                          onClick={() => insertToken(h)}
                          className="max-w-full truncate text-[11px] font-mono px-2 py-0.5 rounded border border-[#CBD6E6] bg-[#F4F7FB] text-[#0F182F] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
                        >
                          {`{{${h}}}`}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#33415C]">
                    <span className="shrink-0">Row 1 preview:</span>
                    <span className="font-mono text-[#2F5A8E] bg-[#F4F7FB] border border-[#D3DDE9] px-1.5 py-0.5 rounded break-all">
                      {sampleFilename}
                    </span>
                  </div>
                </div>
              )}

              {/* Live Progress Area */}
              {progress.status !== 'idle' && (
                <div className="rounded-lg border border-[#CBD6E6] bg-[#F4F7FB] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="min-w-0 font-medium text-[#020C21] flex items-center gap-1.5">
                      {progress.status === 'done' && (
                        <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
                      )}
                      {progress.status === 'error' && (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                      <span className="break-words">{progress.message}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[#202940] tabular-nums-strict">
                      {pct}%
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#E6EDF6] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ease-out rounded-full ${
                        progress.status === 'error'
                          ? 'bg-red-500'
                          : progress.status === 'cancelled'
                            ? 'bg-amber-500'
                            : 'bg-[#0F1B31]'
                      }`}
                      style={{ width: `${progress.status === 'preparing' ? 8 : pct}%` }}
                    />
                  </div>

                  {progress.error && (
                    <p className="text-xs text-red-700 leading-relaxed break-words">
                      {progress.error}
                    </p>
                  )}
                </div>
              )}

              {/* Privacy Assurance */}
              <div className="flex items-center gap-2 text-[11px] text-[#33415C]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
                <span>
                  Zero network upload — files are assembled and compressed directly on your machine.
                </span>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="shrink-0 px-6 py-3.5 bg-[#E6EDF6] border-t border-[#D3DDE9] flex items-center justify-end gap-2.5">
              {isRunning ? (
                <button
                  type="button"
                  onClick={onCancelExport}
                  className="btn-secondary text-red-700 border-red-300 hover:bg-red-50 hover:border-red-400"
                >
                  Cancel Export
                </button>
              ) : (
                <>
                  <button type="button" onClick={onClose} className="btn-secondary">
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={activeRows.length === 0}
                    onClick={onStartExport}
                    className="btn-primary"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      Generate {activeRows.length} Certificate{activeRows.length === 1 ? '' : 's'}
                    </span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
