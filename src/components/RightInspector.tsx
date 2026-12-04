import React from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  Copy,
  Italic,
  Maximize2,
  MousePointerClick,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CanvasField,
  CustomFontAsset,
  PreviewMode,
  RecipientRow,
  TemplateAsset,
  TextAlignment,
  TextCasing,
} from '../types/certiflow';
import { COLOR_SWATCHES, CURATED_FONTS } from '../utils/fonts';
import { computeAutoFitFontSize, resolveFieldText } from '../utils/textMetrics';

interface RightInspectorProps {
  selectedField: CanvasField | null;
  template: TemplateAsset | null;
  headers: string[];
  customFonts: CustomFontAsset[];
  previewMode: PreviewMode;
  activeRow: RecipientRow | null;
  onUpdateField: (id: string, patch: Partial<CanvasField>, recordHistory?: boolean) => void;
  onDuplicateField: (id: string) => void;
  onDeleteField: (id: string) => void;
  onUploadCustomFont: (file: File) => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  selectedField,
  template,
  headers,
  customFonts,
  previewMode,
  activeRow,
  onUpdateField,
  onDuplicateField,
  onDeleteField,
  onUploadCustomFont,
}) => {
  if (!selectedField) {
    const studioSteps = [
      {
        title: 'Upload Template & Data',
        description: (
          <>
            Upload your certificate design (PNG, JPG, WebP, or PDF) and Excel/CSV list from the
            left panel, or click <span className="font-semibold text-[#020C21]">Load Sample</span>.
          </>
        ),
      },
      {
        title: 'Place Fields on Canvas',
        description: (
          <>
            Click column tags (such as{' '}
            <span className="font-mono text-[10px] text-[#2F5A8E]">{'{{Full_Name}}'}</span>) or use{' '}
            <span className="font-semibold text-[#020C21]">Auto-Place</span> to insert dynamic
            fields, static text, or a signature overlay.
          </>
        ),
      },
      {
        title: 'Style & Align',
        description:
          'Click any field on the certificate to drag, resize, and fine-tune typography, ink color, and Auto-Fit settings here.',
      },
      {
        title: 'Preview & Bulk Export',
        description: (
          <>
            Switch to <span className="font-semibold text-[#020C21]">Live Data</span> or{' '}
            <span className="font-semibold text-[#020C21]">Preview Longest</span> in the top bar to
            verify long names, then click{' '}
            <span className="font-semibold text-[#020C21]">Bulk Export</span>.
          </>
        ),
      },
    ];

    return (
      <aside className="w-full shrink-0 bg-white/85 backdrop-blur-xl flex flex-col justify-between gap-5 p-5 h-full overflow-y-auto text-[#020C21]">
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
              Inspector
            </h3>
            <div className="rounded-lg border border-[#D3DDE9] bg-[#F4F7FB]/80 p-3 flex items-start gap-2.5">
              <MousePointerClick className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />
              <p className="text-xs text-[#1E2B44] leading-relaxed">
                Select any field on the certificate canvas to customize its font, size, alignment,
                color, Auto-Fit box, and exact position.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#D3DDE9] bg-[#F4F7FB] p-4 space-y-3.5">
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#4A78B0] shrink-0" />
                <p className="text-xs font-semibold text-[#020C21]">How to Use Studio</p>
              </div>
              <p className="text-[11px] text-[#33415C] mt-1">
                Follow these steps to create and export your certificates:
              </p>
            </div>

            <ol className="space-y-3">
              {studioSteps.map((step, index) => (
                <li key={step.title} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#EAF0F8] border border-[#4A78B0]/45 text-[#2F5A8E] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#020C21]">{step.title}</p>
                    <p className="text-[11px] text-[#33415C] leading-relaxed mt-0.5">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="shrink-0 rounded-lg border border-[#4A78B0]/40 bg-[#F4F7FB] p-4 flex items-start gap-2.5 text-[#020C21]">
          <ShieldCheck className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-[#020C21]">100% Local Browser Studio</p>
            <p className="text-[#33415C] mt-0.5">
              All templates, student lists, and PDF exports run strictly on your device with zero
              server uploads.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  const natW = template?.naturalWidth ?? 2000;
  const boxWidthPx = selectedField.widthPct * natW;
  const resolvedText =
    selectedField.kind !== 'image' ? resolveFieldText(selectedField, previewMode, activeRow) : '';
  const autoFitInfo =
    selectedField.kind !== 'image'
      ? computeAutoFitFontSize(resolvedText, selectedField, boxWidthPx)
      : null;

  const update = (patch: Partial<CanvasField>, recordHistory = true) => {
    onUpdateField(selectedField.id, patch, recordHistory);
  };

  return (
    <aside className="w-full shrink-0 bg-white/85 backdrop-blur-xl flex flex-col h-full overflow-y-auto text-[#020C21]">
      {/* Selected Element Header */}
      <div className="p-4 border-b border-[#DDE4EE] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#4A78B0] block">
            {selectedField.kind === 'dynamic'
              ? 'Dynamic Field'
              : selectedField.kind === 'image'
                ? 'Image Overlay'
                : 'Static Text'}
          </span>
          <h3 className="text-sm font-semibold text-[#020C21] truncate mt-0.5">
            {selectedField.kind === 'dynamic'
              ? `{{${selectedField.columnKey}}}`
              : selectedField.label}
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicateField(selectedField.id)}
            className="p-1.5 rounded text-[#1E2B44] hover:text-[#020C21] hover:bg-[#0F1B31]/8 transition-colors"
            title="Duplicate (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteField(selectedField.id)}
            className="p-1.5 rounded text-[#1E2B44] hover:text-red-700 hover:bg-red-50 transition-colors"
            title="Delete (Del)"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5 flex-1">
        {/* Content / Binding */}
        {selectedField.kind === 'dynamic' && headers.length > 0 && (
          <div>
            <label className="block text-[11px] font-medium text-[#1E2B44] mb-1.5">
              Bound Spreadsheet Column
            </label>
            <select
              className="studio-input font-mono text-xs"
              value={selectedField.columnKey ?? ''}
              onChange={(e) => update({ columnKey: e.target.value, label: e.target.value })}
            >
              {headers.map((h) => (
                <option key={h} value={h} className="bg-[#F4F7FB] text-[#020C21]">
                  {`{{${h}}}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {selectedField.kind === 'static-text' && (
          <div>
            <label className="block text-[11px] font-medium text-[#1E2B44] mb-1.5">
              Static Text Content
            </label>
            <input
              type="text"
              className="studio-input"
              value={selectedField.staticText ?? ''}
              onChange={(e) =>
                update({
                  staticText: e.target.value,
                  label: e.target.value.slice(0, 24) || 'Static Text',
                })
              }
              placeholder="Enter text..."
            />
          </div>
        )}

        {/* Typography Controls (Dynamic & Static Text) */}
        {selectedField.kind !== 'image' && (
          <>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
                  Typography
                </span>
                <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A78B0] hover:text-[#2F5A8E] cursor-pointer transition-colors">
                  <Upload className="w-3 h-3" />
                  <span>Upload .ttf / .otf</span>
                  <input
                    type="file"
                    accept=".ttf,.otf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadCustomFont(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {/* Font Family Selector */}
              <select
                className="studio-input text-xs"
                value={selectedField.fontFamily}
                onChange={(e) => update({ fontFamily: e.target.value })}
              >
                {customFonts.length > 0 && (
                  <optgroup label="Custom Uploaded Fonts" className="bg-[#F4F7FB] text-[#020C21]">
                    {customFonts.map((cf) => (
                      <option key={cf.id} value={cf.family} className="bg-[#F4F7FB] text-[#020C21]">
                        {cf.family}
                      </option>
                    ))}
                  </optgroup>
                )}
                {(['Serif', 'Sans-Serif', 'Script'] as const).map((cat) => (
                  <optgroup key={cat} label={cat} className="bg-[#F4F7FB] text-[#020C21]">
                    {CURATED_FONTS.filter((f) => f.category === cat).map((font) => (
                      <option
                        key={font.family}
                        value={font.family}
                        className="bg-[#F4F7FB] text-[#020C21]"
                      >
                        {font.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              {/* Size + Style Row */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <label className="block text-[10px] text-[#33415C] mb-1">Base Size (px)</label>
                  <input
                    type="number"
                    min={8}
                    max={260}
                    className="studio-input tabular-nums-strict text-xs"
                    value={selectedField.fontSize}
                    onChange={(e) =>
                      update({ fontSize: Math.max(8, Number(e.target.value) || 12) })
                    }
                  />
                </div>
                <div className="col-span-6">
                  <label className="block text-[10px] text-[#33415C] mb-1">Style</label>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => update({ bold: !selectedField.bold })}
                      className={`h-[32px] rounded border flex items-center justify-center transition-colors ${
                        selectedField.bold
                          ? 'bg-[#0F1B31] border-[#4A78B0] text-white font-semibold'
                          : 'bg-[#F4F7FB] border-[#CBD6E6] text-[#202940] hover:bg-[#EAF0F8]'
                      }`}
                      title="Bold"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => update({ italic: !selectedField.italic })}
                      className={`h-[32px] rounded border flex items-center justify-center transition-colors ${
                        selectedField.italic
                          ? 'bg-[#0F1B31] border-[#4A78B0] text-white font-semibold'
                          : 'bg-[#F4F7FB] border-[#CBD6E6] text-[#202940] hover:bg-[#EAF0F8]'
                      }`}
                      title="Italic"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Alignment & Letter Spacing */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <label className="block text-[10px] text-[#33415C] mb-1">Alignment</label>
                  <div className="grid grid-cols-3 rounded border border-[#CBD6E6] overflow-hidden bg-[#F4F7FB]">
                    {(
                      [
                        ['left', AlignLeft],
                        ['center', AlignCenter],
                        ['right', AlignRight],
                      ] as Array<[TextAlignment, typeof AlignLeft]>
                    ).map(([align, Icon]) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() => update({ align })}
                        className={`h-[30px] flex items-center justify-center transition-colors ${
                          selectedField.align === align
                            ? 'bg-[#0F1B31] text-white'
                            : 'text-[#1E2B44] hover:bg-[#EAF0F8]'
                        }`}
                        title={`Align ${align}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-6">
                  <label className="block text-[10px] text-[#33415C] mb-1">Letter Spacing</label>
                  <input
                    type="number"
                    step={0.5}
                    min={-4}
                    max={24}
                    className="studio-input tabular-nums-strict text-xs"
                    value={selectedField.letterSpacing}
                    onChange={(e) => update({ letterSpacing: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Casing Transform */}
              <div>
                <label className="block text-[10px] text-[#33415C] mb-1">Casing Transform</label>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ['original', 'Orig'],
                      ['uppercase', 'UPPER'],
                      ['title', 'Title'],
                      ['lowercase', 'lower'],
                    ] as Array<[TextCasing, string]>
                  ).map(([casing, label]) => (
                    <button
                      key={casing}
                      type="button"
                      onClick={() => update({ casing })}
                      className={`py-1.5 rounded border text-[11px] font-medium transition-colors ${
                        selectedField.casing === casing
                          ? 'border-[#4A78B0] bg-[#0F1B31] text-white font-semibold'
                          : 'border-[#CBD6E6] bg-[#F4F7FB] text-[#1E2B44] hover:bg-[#EAF0F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Picker + Institutional Swatches */}
              <div>
                <label className="block text-[10px] text-[#33415C] mb-1.5">
                  Ink Color (HEX)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedField.color}
                    onChange={(e) => update({ color: e.target.value }, false)}
                    onBlur={(e) => update({ color: e.target.value }, true)}
                    className="w-8 h-8 rounded border border-[#C4D0E0] cursor-pointer bg-[#F4F7FB] p-0.5 shrink-0"
                  />
                  <input
                    type="text"
                    className="studio-input font-mono text-xs uppercase"
                    value={selectedField.color}
                    onChange={(e) => update({ color: e.target.value })}
                    maxLength={7}
                  />
                </div>
                <div className="flex items-center gap-2 mt-2.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => update({ color: swatch.hex })}
                      title={`${swatch.name} (${swatch.hex})`}
                      className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                        selectedField.color.toLowerCase() === swatch.hex.toLowerCase()
                          ? 'ring-2 ring-[#4A78B0] ring-offset-1 ring-offset-white border-[#0F1B31]'
                          : 'border-[#CBD6E6]'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Auto-Fit Bounding Box Card */}
            <div className="rounded-lg border border-[#D3DDE9] bg-[#F4F7FB] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-[#4A78B0]" />
                  <span className="text-xs font-semibold text-[#020C21]">
                    Auto-Fit Bounding Box
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={selectedField.autoFit}
                  onClick={() => update({ autoFit: !selectedField.autoFit })}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                    selectedField.autoFit ? 'bg-[#0F1B31]' : 'bg-[#CBD6E6]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-[#E6EDF6] shadow transition duration-200 mt-0.5 ${
                      selectedField.autoFit ? 'translate-x-4 ml-0.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-[#33415C] leading-relaxed">
                Automatically shrinks font size when a long value exceeds the bounding box width.
              </p>

              {selectedField.autoFit && (
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] text-[#1E2B44]">Minimum Font Floor (px)</label>
                    <input
                      type="number"
                      min={8}
                      max={selectedField.fontSize}
                      className="w-16 rounded border border-[#CBD6E6] bg-[#E6EDF6] px-2 py-0.5 text-xs font-mono text-right text-[#020C21] tabular-nums-strict"
                      value={selectedField.minFontSize}
                      onChange={(e) =>
                        update({ minFontSize: Math.max(8, Number(e.target.value) || 12) })
                      }
                    />
                  </div>

                  {autoFitInfo?.isScaled && (
                    <div className="rounded bg-[#EAF0F8] border border-[#4A78B0]/50 px-2.5 py-1.5 text-[11px] text-[#2F5A8E] font-mono">
                      Active: {selectedField.fontSize}px → {autoFitInfo.fittedFontSize}px
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Opacity */}
        <div>
          <div className="flex items-center justify-between text-[11px] text-[#1E2B44] mb-1">
            <span>Opacity</span>
            <span className="font-mono tabular-nums-strict">
              {Math.round((selectedField.opacity ?? 1) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={selectedField.opacity ?? 1}
            onChange={(e) => update({ opacity: Number(e.target.value) }, false)}
            onMouseUp={(e) =>
              update({ opacity: Number((e.target as HTMLInputElement).value) }, true)
            }
            className="w-full accent-[#4A78B0]"
          />
        </div>

        {/* Normalized Geometry Readout & Centering */}
        <div className="pt-2 border-t border-[#DDE4EE] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#33415C] font-semibold">
              Normalized Geometry
            </span>
            <button
              type="button"
              onClick={() =>
                update({ xPct: Number(((1 - selectedField.widthPct) / 2).toFixed(4)) })
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A78B0] hover:text-[#2F5A8E] transition-colors"
              title="Center field horizontally on template"
            >
              <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
              <span>Center X</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-[#33415C] mb-0.5">X (%)</label>
              <input
                type="number"
                step={0.5}
                className="studio-input font-mono text-xs tabular-nums-strict"
                value={Number((selectedField.xPct * 100).toFixed(1))}
                onChange={(e) => update({ xPct: (Number(e.target.value) || 0) / 100 })}
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#33415C] mb-0.5">Y (%)</label>
              <input
                type="number"
                step={0.5}
                className="studio-input font-mono text-xs tabular-nums-strict"
                value={Number((selectedField.yPct * 100).toFixed(1))}
                onChange={(e) => update({ yPct: (Number(e.target.value) || 0) / 100 })}
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#33415C] mb-0.5">
                Width (%)
              </label>
              <input
                type="number"
                step={1}
                min={5}
                max={100}
                className="studio-input font-mono text-xs tabular-nums-strict"
                value={Number((selectedField.widthPct * 100).toFixed(1))}
                onChange={(e) =>
                  update({
                    widthPct: Math.max(0.05, Math.min(1, (Number(e.target.value) || 20) / 100)),
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
