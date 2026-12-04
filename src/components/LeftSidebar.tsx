import React from 'react';
import {
  Copy,
  FileImage,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  LayoutTemplate,
  PenTool,
  Plus,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { CanvasField, DatasetState, TemplateAsset } from '../types/certiflow';

interface LeftSidebarProps {
  template: TemplateAsset | null;
  dataset: DatasetState;
  validRowCount: number;
  fields: CanvasField[];
  selectedFieldId: string | null;
  onUploadTemplate: (file: File) => void;
  onRemoveTemplate: () => void;
  onUploadDataset: (file: File) => void;
  onRemoveDataset: () => void;
  onLoadSample: () => void;
  onAddColumnField: (columnKey: string) => void;
  onAutoPlaceFields: () => void;
  onAddStaticText: () => void;
  onUploadOverlayImage: (file: File) => void;
  onAddSampleSignature: () => void;
  onSelectField: (id: string) => void;
  onDuplicateField: (id: string) => void;
  onDeleteField: (id: string) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  template,
  dataset,
  validRowCount,
  fields,
  selectedFieldId,
  onUploadTemplate,
  onRemoveTemplate,
  onUploadDataset,
  onRemoveDataset,
  onLoadSample,
  onAddColumnField,
  onAutoPlaceFields,
  onAddStaticText,
  onUploadOverlayImage,
  onAddSampleSignature,
  onSelectField,
  onDuplicateField,
  onDeleteField,
}) => {
  const placedColumns = new Set(
    fields.filter((f) => f.kind === 'dynamic' && f.columnKey).map((f) => f.columnKey!)
  );

  return (
    <aside className="w-full shrink-0 bg-white/85 backdrop-blur-xl flex flex-col h-full overflow-y-auto text-[#020C21]">
      {/* Section 1: Assets (Template & Spreadsheet) */}
      <div className="p-4 border-b border-[#DDE4EE] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
            1. Upload Files
          </h3>
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#4A78B0]/50 bg-[#EAF0F8] px-2.5 py-1 text-[11px] font-semibold text-[#020C21] hover:bg-[#4A78B0] hover:text-white hover:border-[#4A78B0] transition-colors"
            title="Load prebuilt certificate template & sample cohort"
          >
            <LayoutTemplate className="w-3 h-3 shrink-0" />
            <span>Load Sample</span>
          </button>
        </div>

        {/* Template Upload / Manage Card */}
        {template ? (
          <div className="rounded-lg border border-[#D3DDE9] bg-[#F4F7FB] p-3 space-y-2.5 transition-colors hover:border-[#4A78B0]/50">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded bg-[#EAF0F8] border border-[#4A78B0]/40 flex items-center justify-center text-[#4A78B0] shrink-0">
                <FileImage className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#020C21] block">
                  Certificate Template
                </span>
                <p className="text-[11px] text-[#1E2B44] truncate mt-0.5" title={template.name}>
                  {template.name}
                </p>
                <p className="text-[10px] font-mono text-[#33415C] mt-0.5 tabular-nums-strict">
                  {template.naturalWidth}×{template.naturalHeight} ·{' '}
                  {template.naturalWidth >= template.naturalHeight ? 'Landscape' : 'Portrait'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pt-2 border-t border-[#DDE4EE]">
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-[#CBD6E6] bg-white/85 backdrop-blur-xl px-2.5 py-1 text-[11px] font-medium text-[#020C21] cursor-pointer transition-colors hover:border-[#4A78B0] hover:bg-[#EAF0F8]">
                <Upload className="w-3 h-3 text-[#4A78B0] shrink-0" />
                <span>Replace</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadTemplate(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onRemoveTemplate}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded border border-[#CBD6E6] bg-white/85 backdrop-blur-xl px-2.5 py-1 text-[11px] font-medium text-[#202940] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                title="Remove uploaded template"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ) : (
          <label className="group block rounded-lg border border-dashed border-[#C4D0E0] bg-[#F4F7FB]/70 p-3 cursor-pointer transition-all duration-150 hover:border-[#4A78B0] hover:bg-[#EAF0F8]/60">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded bg-white/85 backdrop-blur-xl border border-[#CBD6E6] flex items-center justify-center text-[#4A78B0] shrink-0">
                <FileImage className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#020C21]">Certificate Template</span>
                  <Upload className="w-3 h-3 text-[#33415C] group-hover:text-[#4A78B0] transition-colors" />
                </div>
                <p className="text-[11px] text-[#33415C] mt-0.5">PNG, JPG, WebP, or PDF</p>
              </div>
            </div>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadTemplate(f);
                e.target.value = '';
              }}
            />
          </label>
        )}

        {/* Spreadsheet Upload / Manage Card */}
        {dataset.fileName ? (
          <div className="rounded-lg border border-[#D3DDE9] bg-[#F4F7FB] p-3 space-y-2.5 transition-colors hover:border-[#4A78B0]/50">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded bg-[#EAF0F8] border border-[#4A78B0]/40 flex items-center justify-center text-[#4A78B0] shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#020C21] block">
                  Upload Excel File
                </span>
                <p className="text-[11px] text-[#1E2B44] truncate mt-0.5" title={dataset.fileName}>
                  {dataset.fileName}
                </p>
                {dataset.headers.length > 0 && (
                  <p className="text-[10px] font-mono text-[#4A78B0] mt-0.5 tabular-nums-strict">
                    {validRowCount} active rows · {dataset.headers.length} columns
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 pt-2 border-t border-[#DDE4EE]">
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-[#CBD6E6] bg-white/85 backdrop-blur-xl px-2.5 py-1 text-[11px] font-medium text-[#020C21] cursor-pointer transition-colors hover:border-[#4A78B0] hover:bg-[#EAF0F8]">
                <Upload className="w-3 h-3 text-[#4A78B0] shrink-0" />
                <span>Replace</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadDataset(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onRemoveDataset}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded border border-[#CBD6E6] bg-white/85 backdrop-blur-xl px-2.5 py-1 text-[11px] font-medium text-[#202940] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                title="Remove uploaded Excel / CSV file"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ) : (
          <label className="group block rounded-lg border border-dashed border-[#C4D0E0] bg-[#F4F7FB]/70 p-3 cursor-pointer transition-all duration-150 hover:border-[#4A78B0] hover:bg-[#EAF0F8]/60">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded bg-white/85 backdrop-blur-xl border border-[#CBD6E6] flex items-center justify-center text-[#4A78B0] shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#020C21]">Upload Excel File</span>
                  <Upload className="w-3 h-3 text-[#33415C] group-hover:text-[#4A78B0] transition-colors" />
                </div>
                <p className="text-[11px] text-[#33415C] mt-0.5">Excel (.xlsx, .xls) or CSV</p>
              </div>
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadDataset(f);
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>

      {/* Section 2: Column Chips (One-Click Field Placement) */}
      <div className="p-4 border-b border-[#DDE4EE]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
            2. Student Fields
          </h3>
          {dataset.headers.length > 0 && template ? (
            <button
              type="button"
              onClick={onAutoPlaceFields}
              className="whitespace-nowrap rounded border border-[#4A78B0]/50 bg-[#EAF0F8] px-2 py-0.5 text-[11px] font-semibold text-[#020C21] hover:bg-[#4A78B0] hover:text-white hover:border-[#4A78B0] transition-colors"
              title="Automatically place key spreadsheet fields onto the certificate"
            >
              Auto-Place
            </button>
          ) : (
            <span className="text-[10px] text-[#33415C]">Click to place</span>
          )}
        </div>

        {dataset.headers.length === 0 ? (
          <p className="text-xs text-[#33415C] leading-relaxed bg-[#F4F7FB] border border-[#DDE4EE] rounded-lg p-3">
            Import an Excel or CSV file to extract column tags like{' '}
            <span className="font-mono text-[11px] text-[#4A78B0]">{'{{Full_Name}}'}</span>.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {dataset.headers.map((header) => {
              const isPlaced = placedColumns.has(header);
              return (
                <button
                  key={header}
                  type="button"
                  disabled={!template}
                  onClick={() => onAddColumnField(header)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-mono transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed ${
                    isPlaced
                      ? 'border-[#4A78B0]/60 bg-[#EAF0F8] text-[#020C21] hover:bg-[#DFE8F4]'
                      : 'border-[#CBD6E6] bg-[#F4F7FB] text-[#0F182F] hover:border-[#4A78B0] hover:text-[#020C21]'
                  }`}
                  title={
                    template
                      ? `Place {{${header}}} on canvas`
                      : 'Upload a template first to place fields'
                  }
                >
                  <Plus className="w-3 h-3 shrink-0 text-[#4A78B0]" />
                  <span className="truncate max-w-[160px]">{`{{${header}}}`}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: Static Text & Signature / Seal Overlays */}
      <div className="p-4 border-b border-[#DDE4EE] space-y-2">
        <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold mb-2">
          3. Static Overlays
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!template}
            onClick={onAddStaticText}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-[#CBD6E6] bg-[#F4F7FB] px-2.5 py-2 text-xs font-medium text-[#020C21] transition-all hover:border-[#4A78B0] hover:bg-[#EAF0F8] disabled:opacity-35"
          >
            <Type className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span>Static Text</span>
          </button>

          <label
            className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-[#CBD6E6] bg-[#F4F7FB] px-2.5 py-2 text-xs font-medium text-[#020C21] transition-all hover:border-[#4A78B0] hover:bg-[#EAF0F8] ${
              template ? 'cursor-pointer' : 'opacity-35 pointer-events-none'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
            <span>Seal / PNG</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadOverlayImage(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        <button
          type="button"
          disabled={!template}
          onClick={onAddSampleSignature}
          className="w-full flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-dashed border-[#C4D0E0] bg-[#F4F7FB]/60 px-2.5 py-1.5 text-[11px] font-medium text-[#202940] transition-all hover:border-[#4A78B0] hover:text-[#020C21] hover:bg-[#EAF0F8] disabled:opacity-35"
        >
          <PenTool className="w-3 h-3 text-[#4A78B0] shrink-0" />
          <span>Insert Sample Signature PNG</span>
        </button>
      </div>

      {/* Section 4: Placed Layers */}
      <div className="p-4 flex-1">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#4A78B0]" />
            <span>Canvas Layers</span>
          </h3>
          <span className="text-[11px] font-mono text-[#33415C] tabular-nums-strict">
            {fields.length}
          </span>
        </div>

        {fields.length === 0 ? (
          <p className="text-xs text-[#33415C] py-3 text-center">
            No fields placed on canvas yet.
          </p>
        ) : (
          <ul className="space-y-1">
            {fields.map((field) => {
              const selected = field.id === selectedFieldId;
              return (
                <li
                  key={field.id}
                  onClick={() => onSelectField(field.id)}
                  className={`group flex items-center justify-between gap-2 rounded px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#EAF0F8] text-[#020C21] border border-[#4A78B0]/60 font-medium'
                      : 'text-[#202940] border border-transparent hover:bg-[#F4F7FB]'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        field.kind === 'dynamic'
                          ? 'bg-[#0F1B31]'
                          : field.kind === 'image'
                            ? 'bg-amber-400'
                            : 'bg-[#A7B4C6]'
                      }`}
                    />
                    <span className="truncate">
                      {field.kind === 'dynamic' ? `{{${field.columnKey}}}` : field.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateField(field.id);
                      }}
                      className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#33415C] hover:text-[#020C21]"
                      title="Duplicate layer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteField(field.id);
                      }}
                      className="p-1 rounded hover:bg-red-100 text-[#33415C] hover:text-red-700"
                      title="Delete layer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};
