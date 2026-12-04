import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileDown,
  FileUp,
  LogOut,
  Redo2,
  SearchCheck,
  Shield,
  ShieldCheck,
  Tag,
  Undo2,
  User as UserIcon,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import {
  CanvasField,
  CustomFontAsset,
  DatasetState,
  ExportConfig,
  ExportProgress,
  PreviewMode,
  RecipientRow,
  TemplateAsset,
} from '../types/certiflow';
import { BrandMark } from './BrandMark';
import { LeftSidebar } from './LeftSidebar';
import { CanvasStage } from './CanvasStage';
import { RightInspector } from './RightInspector';
import { DataGridDrawer } from './DataGridDrawer';
import { ExportModal } from './ExportModal';
import { isRowEmpty } from '../utils/textMetrics';

interface StudioWorkspaceProps {
  currentUser: AuthUser | null;
  template: TemplateAsset | null;
  dataset: DatasetState;
  fields: CanvasField[];
  customFonts: CustomFontAsset[];
  selectedFieldId: string | null;
  previewMode: PreviewMode;
  activeRowId: string | null;
  exportConfig: ExportConfig;
  exportProgress: ExportProgress;
  canUndo: boolean;
  canRedo: boolean;
  onBackToHome: () => void;
  onGoPricing: () => void;
  onGoAccount: () => void;
  onGoAdmin: () => void;
  onLogout: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectField: (id: string | null) => void;
  onUpdateField: (id: string, patch: Partial<CanvasField>, recordHistory?: boolean) => void;
  onAddColumnField: (columnKey: string) => void;
  onAutoPlaceFields: () => void;
  onAddStaticText: () => void;
  onUploadOverlayImage: (file: File) => void;
  onAddSampleSignature: () => void;
  onDuplicateField: (id: string) => void;
  onDeleteField: (id: string) => void;
  onUploadTemplate: (file: File) => void;
  onRemoveTemplate: () => void;
  onUploadDataset: (file: File) => void;
  onRemoveDataset: () => void;
  onUploadCustomFont: (file: File) => void;
  onLoadSample: () => void;
  onSetPreviewMode: (mode: PreviewMode) => void;
  onSelectRow: (rowId: string) => void;
  onToggleRowExcluded: (rowId: string) => void;
  onToggleAllExcluded: (excludeAll: boolean) => void;
  onToggleFilterEmpty: () => void;
  onEditCell: (rowId: string, column: string, nextValue: string) => void;
  onPreviewLongest: () => void;
  onExportLayoutJson: () => void;
  onImportLayoutJson: (file: File) => void;
  onChangeExportConfig: (patch: Partial<ExportConfig>) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onResetExportProgress: () => void;
}

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  currentUser,
  template,
  dataset,
  fields,
  customFonts,
  selectedFieldId,
  previewMode,
  activeRowId,
  exportConfig,
  exportProgress,
  canUndo,
  canRedo,
  onBackToHome,
  onGoPricing,
  onGoAccount,
  onGoAdmin,
  onLogout,
  onUndo,
  onRedo,
  onSelectField,
  onUpdateField,
  onAddColumnField,
  onAutoPlaceFields,
  onAddStaticText,
  onUploadOverlayImage,
  onAddSampleSignature,
  onDuplicateField,
  onDeleteField,
  onUploadTemplate,
  onRemoveTemplate,
  onUploadDataset,
  onRemoveDataset,
  onUploadCustomFont,
  onLoadSample,
  onSetPreviewMode,
  onSelectRow,
  onToggleRowExcluded,
  onToggleAllExcluded,
  onToggleFilterEmpty,
  onEditCell,
  onPreviewLongest,
  onExportLayoutJson,
  onImportLayoutJson,
  onChangeExportConfig,
  onStartExport,
  onCancelExport,
  onResetExportProgress,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');
  const [leftWidth, setLeftWidth] = useState(288);
  const [rightWidth, setRightWidth] = useState(320);
  const [resizingSide, setResizingSide] = useState<'left' | 'right' | null>(null);
  const sideDragRef = useRef<{ startX: number; startW: number } | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!resizingSide) return;
    const onMove = (e: MouseEvent) => {
      if (!sideDragRef.current) return;
      const dx = e.clientX - sideDragRef.current.startX;
      if (resizingSide === 'left') {
        setLeftWidth(Math.max(220, Math.min(440, sideDragRef.current.startW + dx)));
      } else {
        setRightWidth(Math.max(240, Math.min(460, sideDragRef.current.startW - dx)));
      }
    };
    const onUp = () => {
      setResizingSide(null);
      sideDragRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [resizingSide]);

  const activeRows = useMemo(() => {
    return dataset.rows.filter((row) => {
      if (row.excluded) return false;
      if (dataset.filterEmptyRows && isRowEmpty(row, dataset.headers)) return false;
      return true;
    });
  }, [dataset]);

  const activeRowIndex = useMemo(() => {
    if (!activeRows.length) return -1;
    const idx = activeRows.findIndex((r) => r.id === activeRowId);
    return idx >= 0 ? idx : 0;
  }, [activeRows, activeRowId]);

  const activeRow: RecipientRow | null =
    activeRowIndex >= 0 ? activeRows[activeRowIndex] : null;

  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedFieldId) ?? null,
    [fields, selectedFieldId]
  );

  // Auto-blur active form inputs when a field is newly selected on canvas/layers
  useEffect(() => {
    if (!selectedFieldId) return;
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')
    ) {
      active.blur();
    }
  }, [selectedFieldId]);

  // Keyboard shortcuts: Undo/Redo, Arrow nudging, Duplicate, Delete, Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.body.dataset.certiflowFullscreen === 'true' || exportModalOpen) return;

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && !isEditable) {
        const key = e.key.toLowerCase();
        if ((e.code === 'KeyZ' || key === 'z') && !e.shiftKey) {
          e.preventDefault();
          onUndo();
          return;
        }
        if (
          e.code === 'KeyY' ||
          key === 'y' ||
          ((e.code === 'KeyZ' || key === 'z') && e.shiftKey)
        ) {
          e.preventDefault();
          onRedo();
          return;
        }
        if (e.code === 'KeyD' || key === 'd') {
          e.preventDefault();
          if (selectedFieldId) {
            onDuplicateField(selectedFieldId);
          }
          return;
        }
      }

      if (isEditable) return;

      if (e.key === 'Escape' && selectedFieldId) {
        e.preventDefault();
        onSelectField(null);
        return;
      }

      if (!selectedField || !template) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onDeleteField(selectedField.id);
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const stepPx = e.shiftKey
          ? Math.max(20, Math.round(template.naturalWidth * 0.012))
          : Math.max(4, Math.round(template.naturalWidth * 0.002));
        const dxPct =
          e.key === 'ArrowLeft'
            ? -stepPx / template.naturalWidth
            : e.key === 'ArrowRight'
              ? stepPx / template.naturalWidth
              : 0;
        const dyPct =
          e.key === 'ArrowUp'
            ? -stepPx / template.naturalHeight
            : e.key === 'ArrowDown'
              ? stepPx / template.naturalHeight
              : 0;

        onUpdateField(
          selectedField.id,
          {
            xPct: Math.max(-0.1, Math.min(0.98, selectedField.xPct + dxPct)),
            yPct: Math.max(-0.1, Math.min(0.98, selectedField.yPct + dyPct)),
          },
          true
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    exportModalOpen,
    selectedField,
    selectedFieldId,
    template,
    onUndo,
    onRedo,
    onSelectField,
    onDuplicateField,
    onDeleteField,
    onUpdateField,
  ]);

  const stepRow = (delta: number) => {
    if (!activeRows.length) return;
    const nextIdx = (activeRowIndex + delta + activeRows.length) % activeRows.length;
    onSelectRow(activeRows[nextIdx].id);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpInput, 10);
    if (!isNaN(num) && num >= 1 && num <= activeRows.length) {
      onSelectRow(activeRows[num - 1].id);
      onSetPreviewMode('live');
    }
    setJumpInput('');
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#E6EDF6] text-[#020C21]">
      {/* Top Studio Header Toolbar — Unified Frosted Nav, Always-Visible Admin & Sign Out */}
      <header className="h-14 shrink-0 bg-white/85 backdrop-blur-xl border-b border-[#D3DDE9] px-3 flex items-center justify-between gap-2 z-30">
        {/* Left: Brand & Back */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded px-2 py-1.5 text-xs font-medium text-[#1E2B44] hover:text-[#020C21] hover:bg-[#0F1B31]/8 transition-colors"
            title="Back to Home"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Home</span>
          </button>

          <div className="h-5 w-[1px] bg-[#CBD6E6] shrink-0" />

          <div className="flex items-center gap-2 shrink-0">
            <BrandMark size={30} />
            <span className="font-serif uppercase text-[15px] font-semibold tracking-[0.04em] text-[#020C21] whitespace-nowrap">
              CertiFlow
            </span>
          </div>

          <div className="hidden 2xl:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-[#4A78B0]/40 bg-[#EAF0F8] px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[#020C21]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span>100% Local Studio</span>
          </div>
        </div>

        {/* Center: Smart Preview & Edge-Case Controls (FR-1.5) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Undo / Redo */}
          <div className="flex items-center border border-[#D3DDE9] rounded bg-[#F4F7FB] p-0.5 shrink-0">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              className="p-1.5 rounded text-[#202940] hover:bg-[#0F1B31]/8 hover:text-[#020C21] disabled:opacity-30 transition-all"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              className="p-1.5 rounded text-[#202940] hover:bg-[#0F1B31]/8 hover:text-[#020C21] disabled:opacity-30 transition-all"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Placeholder vs Live Data Toggle */}
          <div className="flex items-center border border-[#D3DDE9] rounded bg-[#F4F7FB] p-0.5 text-xs shrink-0">
            <button
              type="button"
              onClick={() => onSetPreviewMode('placeholder')}
              className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded font-medium transition-all ${
                previewMode === 'placeholder'
                  ? 'bg-[#0F1B31] text-white font-semibold'
                  : 'text-[#26354E] hover:text-[#020C21]'
              }`}
            >
              <Tag className="w-3 h-3 shrink-0" />
              <span>Tags</span>
            </button>
            <button
              type="button"
              onClick={() => onSetPreviewMode('live')}
              className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded font-medium transition-all ${
                previewMode === 'live'
                  ? 'bg-[#0F1B31] text-white font-semibold'
                  : 'text-[#26354E] hover:text-[#020C21]'
              }`}
            >
              <Eye className="w-3 h-3 shrink-0" />
              <span>Live Data</span>
            </button>
          </div>

          {/* Row Navigation & Jump */}
          {activeRows.length > 0 && (
            <div className="hidden sm:flex items-center gap-1 border border-[#D3DDE9] rounded bg-[#F4F7FB] px-1 py-0.5 shrink-0">
              <button
                type="button"
                onClick={() => stepRow(-1)}
                className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#1E2B44] hover:text-[#020C21] transition-colors"
                title="Previous recipient"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <form onSubmit={handleJumpSubmit} className="flex items-center">
                <input
                  type="text"
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value)}
                  placeholder={`${activeRowIndex + 1} / ${activeRows.length}`}
                  className="w-14 text-center font-mono text-[11px] font-semibold text-[#020C21] placeholder:text-[#0F182F] bg-transparent focus:outline-none tabular-nums-strict"
                  title="Type row number and press Enter to jump"
                />
              </form>
              <button
                type="button"
                onClick={() => stepRow(1)}
                className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#1E2B44] hover:text-[#020C21] transition-colors"
                title="Next recipient"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* One-Click Preview Longest Value */}
          {activeRows.length > 0 && (
            <button
              type="button"
              onClick={onPreviewLongest}
              className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-[#4A78B0]/45 bg-[#EAF0F8] px-2.5 py-1.5 text-xs font-medium text-[#020C21] transition-all hover:bg-[#DFE8F4] hover:border-[#4A78B0]"
              title="Jump straight to the row with the longest string for the selected field"
            >
              <SearchCheck className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
              <span className="hidden 2xl:inline">Preview </span>
              <span>Longest</span>
            </button>
          )}
        </div>

        {/* Right: JSON Layout Import/Export, Primary Bulk Export & Account */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => importJsonRef.current?.click()}
            className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-[#D3DDE9] bg-[#F4F7FB] px-2 py-1.5 text-xs font-medium text-[#0F182F] hover:text-[#020C21] hover:border-[#4A78B0]/50 transition-colors"
            title="Import Layout JSON"
          >
            <FileUp className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span className="hidden 2xl:inline">Import JSON</span>
          </button>
          <input
            ref={importJsonRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportLayoutJson(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={fields.length === 0}
            onClick={onExportLayoutJson}
            className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-[#D3DDE9] bg-[#F4F7FB] px-2 py-1.5 text-xs font-medium text-[#0F182F] hover:text-[#020C21] hover:border-[#4A78B0]/50 disabled:opacity-35 transition-colors"
            title="Save Layout JSON"
          >
            <FileDown className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span className="hidden 2xl:inline">Save JSON</span>
          </button>

          <button
            type="button"
            disabled={!template || activeRows.length === 0}
            onClick={() => {
              onResetExportProgress();
              setExportModalOpen(true);
            }}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Bulk Export</span>
          </button>

          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={onGoAdmin}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-[#4A78B0]/45 bg-[#EAF0F8] px-2.5 py-1.5 text-xs font-medium text-[#2F5A8E] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
              title="Open Admin Control Panel"
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Admin</span>
            </button>
          )}

          {currentUser && (
            <button
              type="button"
              onClick={onGoAccount}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-[#CBD6E6] bg-[#F4F7FB] px-2.5 py-1.5 text-xs font-medium text-[#0F182F] hover:border-[#4A78B0] hover:text-[#020C21] transition-colors"
              title={`Account & Plan (${currentUser.full_name} · ${currentUser.plan_type})`}
            >
              <UserIcon className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
              <span className="hidden xl:inline">Account</span>
            </button>
          )}

          {currentUser && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white transition-colors"
              title={`Sign out (${currentUser.email})`}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div style={{ width: `${leftWidth}px` }} className="shrink-0 h-full flex">
          <LeftSidebar
            template={template}
            dataset={dataset}
            validRowCount={activeRows.length}
            fields={fields}
            selectedFieldId={selectedFieldId}
            onUploadTemplate={onUploadTemplate}
            onRemoveTemplate={onRemoveTemplate}
            onUploadDataset={onUploadDataset}
            onRemoveDataset={onRemoveDataset}
            onLoadSample={onLoadSample}
            onAddColumnField={onAddColumnField}
            onAutoPlaceFields={onAutoPlaceFields}
            onAddStaticText={onAddStaticText}
            onUploadOverlayImage={onUploadOverlayImage}
            onAddSampleSignature={onAddSampleSignature}
            onSelectField={onSelectField}
            onDuplicateField={onDuplicateField}
            onDeleteField={onDeleteField}
          />
        </div>

        {/* Left Sidebar Drag-to-Resize Handle */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setResizingSide('left');
            sideDragRef.current = { startX: e.clientX, startW: leftWidth };
          }}
          title="Drag to adjust left panel width"
          className={`w-1.5 shrink-0 cursor-col-resize border-r border-[#D3DDE9] transition-colors ${
            resizingSide === 'left' ? 'bg-[#0F1B31]/50' : 'bg-white/85 backdrop-blur-xl hover:bg-[#0F1B31]/30'
          }`}
        />

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <CanvasStage
            template={template}
            fields={fields}
            selectedFieldId={selectedFieldId}
            previewMode={previewMode}
            activeRow={activeRow}
            activeRowIndex={activeRowIndex}
            totalActiveRows={activeRows.length}
            onStepRow={stepRow}
            onPreviewLongest={onPreviewLongest}
            onSelectField={onSelectField}
            onUpdateField={onUpdateField}
            onUploadTemplate={onUploadTemplate}
            onLoadSample={onLoadSample}
          />

          <DataGridDrawer
            dataset={dataset}
            activeRowId={activeRow?.id ?? null}
            isOpen={drawerOpen}
            onToggleOpen={() => setDrawerOpen((v) => !v)}
            onSelectRow={(id) => {
              onSelectRow(id);
              onSetPreviewMode('live');
            }}
            onToggleRowExcluded={onToggleRowExcluded}
            onToggleAllExcluded={onToggleAllExcluded}
            onToggleFilterEmpty={onToggleFilterEmpty}
            onEditCell={onEditCell}
            onPreviewLongest={onPreviewLongest}
            onRemoveDataset={onRemoveDataset}
          />
        </div>

        {/* Right Inspector Drag-to-Resize Handle */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setResizingSide('right');
            sideDragRef.current = { startX: e.clientX, startW: rightWidth };
          }}
          title="Drag to adjust right inspector width"
          className={`w-1.5 shrink-0 cursor-col-resize border-l border-[#D3DDE9] transition-colors ${
            resizingSide === 'right' ? 'bg-[#0F1B31]/50' : 'bg-white/85 backdrop-blur-xl hover:bg-[#0F1B31]/30'
          }`}
        />

        <div style={{ width: `${rightWidth}px` }} className="shrink-0 h-full flex">
          <RightInspector
            selectedField={selectedField}
            template={template}
            headers={dataset.headers}
            customFonts={customFonts}
            previewMode={previewMode}
            activeRow={activeRow}
            onUpdateField={onUpdateField}
            onDuplicateField={onDuplicateField}
            onDeleteField={onDeleteField}
            onUploadCustomFont={onUploadCustomFont}
          />
        </div>
      </div>

      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        exportConfig={exportConfig}
        onChangeConfig={onChangeExportConfig}
        headers={dataset.headers}
        activeRows={activeRows}
        progress={exportProgress}
        onStartExport={onStartExport}
        onCancelExport={onCancelExport}
      />
    </div>
  );
};
