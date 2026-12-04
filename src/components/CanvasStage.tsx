import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Text as KonvaText, Rect, Line, Transformer, Group } from 'react-konva';
import type Konva from 'konva';
import {
  ChevronLeft,
  ChevronRight,
  FileUp,
  LayoutTemplate,
  Maximize2,
  RotateCcw,
  SearchCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CanvasField,
  PreviewMode,
  RecipientRow,
  TemplateAsset,
} from '../types/certiflow';
import { computeAutoFitFontSize, resolveFieldText } from '../utils/textMetrics';

interface CanvasStageProps {
  template: TemplateAsset | null;
  fields: CanvasField[];
  selectedFieldId: string | null;
  previewMode: PreviewMode;
  activeRow: RecipientRow | null;
  activeRowIndex?: number;
  totalActiveRows?: number;
  onStepRow?: (delta: number) => void;
  onPreviewLongest?: () => void;
  onSelectField: (id: string | null) => void;
  onUpdateField: (id: string, patch: Partial<CanvasField>, recordHistory?: boolean) => void;
  onUploadTemplate: (file: File) => void;
  onLoadSample: () => void;
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    let cancelled = false;
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);
  return img;
}

interface FieldNodeProps {
  field: CanvasField;
  isSelected: boolean;
  naturalWidth: number;
  naturalHeight: number;
  previewMode: PreviewMode;
  activeRow: RecipientRow | null;
  onSelect: () => void;
  onDragMoveSnap: (
    field: CanvasField,
    node: Konva.Node,
    boxW: number,
    boxH: number
  ) => void;
  onDragEndCommit: (field: CanvasField, node: Konva.Node) => void;
  onTransformEndCommit: (field: CanvasField, node: Konva.Node) => void;
}

const FieldNode: React.FC<FieldNodeProps> = ({
  field,
  isSelected,
  naturalWidth,
  naturalHeight,
  previewMode,
  activeRow,
  onSelect,
  onDragMoveSnap,
  onDragEndCommit,
  onTransformEndCommit,
}) => {
  const overlayImg = useHtmlImage(field.kind === 'image' ? field.imageDataUrl : undefined);
  const [hovered, setHovered] = useState(false);

  const x = field.xPct * naturalWidth;
  const y = field.yPct * naturalHeight;
  const boxW = Math.max(40, field.widthPct * naturalWidth);

  if (field.kind === 'image') {
    const boxH = field.heightPct
      ? field.heightPct * naturalHeight
      : boxW / Math.max(0.1, field.imageAspectRatio || 1);

    return (
      <Group
        id={`field_${field.id}`}
        x={x}
        y={y}
        width={boxW}
        height={boxH}
        draggable
        onClick={(e) => {
          e.cancelBubble = true;
          onSelect();
        }}
        onTap={(e) => {
          e.cancelBubble = true;
          onSelect();
        }}
        onMouseEnter={(e) => {
          setHovered(true);
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'move';
        }}
        onMouseLeave={(e) => {
          setHovered(false);
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'default';
        }}
        onDragMove={(e) => onDragMoveSnap(field, e.target, boxW, boxH)}
        onDragEnd={(e) => onDragEndCommit(field, e.target)}
        onTransformEnd={(e) => onTransformEndCommit(field, e.target)}
      >
        {(isSelected || hovered) && (
          <Rect
            x={-2}
            y={-2}
            width={boxW + 4}
            height={boxH + 4}
            stroke={isSelected ? '#C5794B' : '#948275'}
            strokeWidth={isSelected ? 2.5 : 1.5}
            dash={[8, 6]}
            fill={isSelected ? 'rgba(197, 121, 75, 0.08)' : 'transparent'}
            listening={false}
          />
        )}
        {overlayImg && (
          <KonvaImage
            image={overlayImg}
            width={boxW}
            height={boxH}
            opacity={field.opacity ?? 1}
          />
        )}
      </Group>
    );
  }

  const text = resolveFieldText(field, previewMode, activeRow);
  const autoFit = computeAutoFitFontSize(text, field, boxW);
  const fittedFontSize = autoFit.fittedFontSize;
  const boxH = Math.max(fittedFontSize * 1.25, 28);
  const fontStyle = [field.italic ? 'italic' : '', field.bold ? 'bold' : '']
    .filter(Boolean)
    .join(' ') || 'normal';

  return (
    <Group
      id={`field_${field.id}`}
      x={x}
      y={y}
      width={boxW}
      height={boxH}
      draggable
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onMouseEnter={(e) => {
        setHovered(true);
        const container = e.target.getStage()?.container();
        if (container) container.style.cursor = 'move';
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        const container = e.target.getStage()?.container();
        if (container) container.style.cursor = 'default';
      }}
      onDragMove={(e) => onDragMoveSnap(field, e.target, boxW, boxH)}
      onDragEnd={(e) => onDragEndCommit(field, e.target)}
      onTransformEnd={(e) => onTransformEndCommit(field, e.target)}
    >
      {/* Bounding Box Frame */}
      <Rect
        x={0}
        y={0}
        width={boxW}
        height={boxH}
        stroke={
          isSelected
            ? autoFit.isScaled
              ? '#E5A47A'
              : '#C5794B'
            : hovered
              ? '#948275'
              : previewMode === 'placeholder'
                ? 'rgba(197, 121, 75, 0.5)'
                : 'transparent'
        }
        strokeWidth={isSelected ? 2.5 : 1.5}
        dash={isSelected ? [10, 6] : [6, 6]}
        fill={
          isSelected
            ? autoFit.isScaled
              ? 'rgba(197, 121, 75, 0.10)'
              : 'rgba(197, 121, 75, 0.07)'
            : hovered
              ? 'rgba(18, 17, 16, 0.03)'
              : 'transparent'
        }
        cornerRadius={4}
      />

      <KonvaText
        x={0}
        y={0}
        width={boxW}
        height={boxH}
        text={text || ' '}
        fontFamily={field.fontFamily}
        fontSize={fittedFontSize}
        fontStyle={fontStyle}
        fill={field.color}
        align={field.align}
        letterSpacing={field.letterSpacing}
        opacity={field.opacity ?? 1}
        wrap="none"
        ellipsis={false}
        listening={false}
      />
    </Group>
  );
};

export const CanvasStage: React.FC<CanvasStageProps> = ({
  template,
  fields,
  selectedFieldId,
  previewMode,
  activeRow,
  activeRowIndex = 0,
  totalActiveRows = 0,
  onStepRow,
  onPreviewLongest,
  onSelectField,
  onUpdateField,
  onUploadTemplate,
  onLoadSample,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const [viewport, setViewport] = useState({ width: 900, height: 600 });
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsZoom, setFsZoom] = useState(1);
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [snapGuides, setSnapGuides] = useState<{ v?: number; h?: number }>({});
  const [isDragOver, setIsDragOver] = useState(false);

  const templateImg = useHtmlImage(template?.previewDataUrl);

  // Track window size & keyboard navigation while in Full-Screen Review Mode
  useEffect(() => {
    document.body.dataset.certiflowFullscreen = isFullscreen ? 'true' : 'false';
    if (!isFullscreen) return;
    const onResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsFullscreen(false);
        setFsZoom(1);
      } else if (e.key === 'ArrowRight' && onStepRow) {
        e.preventDefault();
        onStepRow(1);
      } else if (e.key === 'ArrowLeft' && onStepRow) {
        e.preventDefault();
        onStepRow(-1);
      }
    };
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.dataset.certiflowFullscreen = 'false';
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, onStepRow]);

  // Track container dimensions cleanly via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setViewport({ width: Math.max(320, rect.width), height: Math.max(260, rect.height) });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Compute fit-to-viewport scale
  const fitScale = useMemo(() => {
    if (!template) return 1;
    const padX = 72;
    const padY = 72;
    const availW = Math.max(240, viewport.width - padX);
    const availH = Math.max(200, viewport.height - padY);
    return Math.min(availW / template.naturalWidth, availH / template.naturalHeight, 1);
  }, [template, viewport]);

  const effectiveScale = fitScale * zoomMultiplier;

  // Attach Konva Transformer to currently selected node
  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedFieldId) ?? null,
    [fields, selectedFieldId]
  );

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (!selectedFieldId) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const node = stage.findOne(`#field_${selectedFieldId}`);
    if (node) {
      tr.nodes([node]);
      tr.getLayer()?.batchDraw();
    } else {
      tr.nodes([]);
    }
  }, [selectedFieldId, fields, template, effectiveScale]);

  const handleDragMoveSnap = (
    field: CanvasField,
    node: Konva.Node,
    boxW: number,
    boxH: number
  ) => {
    if (!template) return;
    const natW = template.naturalWidth;
    const natH = template.naturalHeight;
    const snapThreshold = Math.max(10, natW * 0.008);

    let nextX = node.x();
    let nextY = node.y();
    const guides: { v?: number; h?: number } = {};

    // Magnetic snap to horizontal center of certificate
    const boxCenterX = nextX + boxW / 2;
    const canvasCenterX = natW / 2;
    if (Math.abs(boxCenterX - canvasCenterX) < snapThreshold) {
      nextX = canvasCenterX - boxW / 2;
      guides.v = canvasCenterX;
    }

    // Magnetic snap to vertical center of certificate
    const boxCenterY = nextY + boxH / 2;
    const canvasCenterY = natH / 2;
    if (Math.abs(boxCenterY - canvasCenterY) < snapThreshold) {
      nextY = canvasCenterY - boxH / 2;
      guides.h = canvasCenterY;
    }

    // Magnetic snap to other fields' centers
    if (guides.v === undefined) {
      for (const other of fields) {
        if (other.id === field.id) continue;
        const otherCenter = (other.xPct + other.widthPct / 2) * natW;
        if (Math.abs(boxCenterX - otherCenter) < snapThreshold * 0.8) {
          nextX = otherCenter - boxW / 2;
          guides.v = otherCenter;
          break;
        }
      }
    }

    node.x(nextX);
    node.y(nextY);
    setSnapGuides(guides);
  };

  const handleDragEndCommit = (field: CanvasField, node: Konva.Node) => {
    setSnapGuides({});
    if (!template) return;
    const xPct = Math.max(-0.2, Math.min(0.98, node.x() / template.naturalWidth));
    const yPct = Math.max(-0.1, Math.min(0.98, node.y() / template.naturalHeight));
    onUpdateField(field.id, { xPct, yPct }, true);
  };

  const handleTransformEndCommit = (field: CanvasField, node: Konva.Node) => {
    if (!template) return;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);

    const newWidthPx = Math.max(50, node.width() * scaleX);
    const widthPct = Math.min(1, newWidthPx / template.naturalWidth);
    const xPct = Math.max(-0.2, Math.min(0.98, node.x() / template.naturalWidth));
    const yPct = Math.max(-0.1, Math.min(0.98, node.y() / template.naturalHeight));

    if (field.kind === 'image') {
      const newHeightPx = Math.max(24, node.height() * scaleY);
      const heightPct = Math.min(1, newHeightPx / template.naturalHeight);
      onUpdateField(field.id, { xPct, yPct, widthPct, heightPct }, true);
    } else {
      onUpdateField(field.id, { xPct, yPct, widthPct }, true);
    }
  };

  // Empty state: Drop zone for certificate template
  if (!template) {
    return (
      <div
        ref={containerRef}
        className="flex-1 studio-mat relative flex items-center justify-center p-6 overflow-hidden"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onUploadTemplate(file);
        }}
      >
        <div
          className={`max-w-lg w-full bg-white/85 backdrop-blur-xl rounded-xl border-2 border-dashed p-10 text-center shadow-paper-lg transition-all duration-200 text-[#020C21] ${
            isDragOver ? 'border-[#4A78B0] bg-[#EAF0F8]/50 scale-[1.01]' : 'border-[#C4D0E0]'
          }`}
        >
          <div className="w-14 h-14 rounded-xl bg-[#EAF0F8] border border-[#4A78B0]/40 text-[#4A78B0] flex items-center justify-center mx-auto mb-5">
            <FileUp className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#020C21]">
            Step 1: Upload your certificate template
          </h2>
          <p className="text-sm text-[#26354E] mt-2 leading-relaxed">
            Accepts high-resolution <span className="font-mono text-xs text-[#4A78B0]">PNG</span>,{' '}
            <span className="font-mono text-xs text-[#4A78B0]">JPG</span>,{' '}
            <span className="font-mono text-xs text-[#4A78B0]">WebP</span>, or single-page{' '}
            <span className="font-mono text-xs text-[#4A78B0]">PDF</span> templates exported from
            Canva, Figma, or Photoshop.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <label className="btn-primary cursor-pointer">
              <span>Choose Template File</span>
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
            <button type="button" onClick={onLoadSample} className="btn-secondary">
              <LayoutTemplate className="w-4 h-4 text-[#4A78B0]" />
              <span>Load Sample Project</span>
            </button>
          </div>

          <p className="text-[11px] text-[#33415C] mt-6">
            Recommended max 15 MB · Files remain strictly on your device
          </p>
        </div>
      </div>
    );
  }

  const stageW = Math.round(template.naturalWidth * effectiveScale);
  const stageH = Math.round(template.naturalHeight * effectiveScale);

  // Fullscreen Review Mode scale calculation
  const fsFitScale = Math.min(
    Math.max(320, windowSize.width - 96) / template.naturalWidth,
    Math.max(240, windowSize.height - 130) / template.naturalHeight,
    1.5
  );
  const fsEffectiveScale = fsFitScale * fsZoom;
  const fsStageW = Math.round(template.naturalWidth * fsEffectiveScale);
  const fsStageH = Math.round(template.naturalHeight * fsEffectiveScale);

  return (
    <div
      ref={containerRef}
      className="flex-1 studio-mat relative flex flex-col min-h-0 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectField(null);
      }}
    >
      {/* Centered Floating Zoom, Reset & Full-Screen Review Pill — Always Properly Seated Above Certificate */}
      <div className="shrink-0 pt-3 pb-1 px-4 z-20 flex justify-center pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap bg-white/95 backdrop-blur border border-[#CBD6E6] rounded-full px-3 py-1 shadow-paper text-xs text-[#020C21]">
          <span className="font-mono text-[11px] text-[#1E2B44] px-1.5 tabular-nums-strict whitespace-nowrap hidden sm:inline">
            {template.naturalWidth} × {template.naturalHeight}px
          </span>
          <span className="h-3.5 w-[1px] bg-[#CBD6E6] hidden sm:inline-block" />
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
            className="p-1 rounded-full hover:bg-[#0F1B31]/8 text-[#202940] hover:text-[#020C21] transition-colors"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomMultiplier(1)}
            className="font-mono text-[11px] px-1.5 py-0.5 rounded hover:bg-[#0F1B31]/8 text-center tabular-nums-strict text-[#4A78B0] font-semibold transition-colors"
            title="Reset to 100% original fit"
          >
            {Math.round(zoomMultiplier * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1 rounded-full hover:bg-[#0F1B31]/8 text-[#202940] hover:text-[#020C21] transition-colors"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {zoomMultiplier !== 1 && (
            <button
              type="button"
              onClick={() => setZoomMultiplier(1)}
              className="p-1 rounded-full hover:bg-[#0F1B31]/8 text-[#4A78B0] hover:text-[#020C21] transition-colors"
              title="Reset zoom to original 100% layout"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <span className="h-3.5 w-[1px] bg-[#CBD6E6] mx-0.5" />

          <button
            type="button"
            onClick={() => {
              setFsZoom(1);
              setIsFullscreen(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-[#4A78B0] text-[#020C21] hover:text-white font-medium transition-colors"
            title="Review certificates in Full-Screen Mode"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="text-[11px]">Full Screen</span>
          </button>
        </div>
      </div>

      {/* Scrollable Centered Certificate Artboard */}
      <div
        className="flex-1 min-h-0 overflow-auto flex items-center justify-center px-8 pt-2 pb-6"
        onMouseDown={() => {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onSelectField(null);
        }}
      >
        <div
          className="bg-white shadow-studio-canvas ring-1 ring-ink-900/10 transition-shadow duration-200 shrink-0"
          style={{ width: stageW, height: stageH }}
        >
        <Stage
          ref={stageRef}
          width={stageW}
          height={stageH}
          scaleX={effectiveScale}
          scaleY={effectiveScale}
          onMouseDown={(e) => {
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
            if (e.target === e.target.getStage() || e.target.name() === 'template-bg') {
              onSelectField(null);
            }
          }}
        >
          <Layer>
            {templateImg && (
              <KonvaImage
                name="template-bg"
                image={templateImg}
                x={0}
                y={0}
                width={template.naturalWidth}
                height={template.naturalHeight}
              />
            )}

            {/* Magnetic Center / Alignment Guides */}
            {snapGuides.v !== undefined && (
              <Line
                points={[snapGuides.v, 0, snapGuides.v, template.naturalHeight]}
                stroke="#C5794B"
                strokeWidth={2 / effectiveScale}
                dash={[8 / effectiveScale, 6 / effectiveScale]}
                listening={false}
              />
            )}
            {snapGuides.h !== undefined && (
              <Line
                points={[0, snapGuides.h, template.naturalWidth, snapGuides.h]}
                stroke="#C5794B"
                strokeWidth={2 / effectiveScale}
                dash={[8 / effectiveScale, 6 / effectiveScale]}
                listening={false}
              />
            )}

            {/* Placed Fields */}
            {fields.map((field) => (
              <FieldNode
                key={field.id}
                field={field}
                isSelected={field.id === selectedFieldId}
                naturalWidth={template.naturalWidth}
                naturalHeight={template.naturalHeight}
                previewMode={previewMode}
                activeRow={activeRow}
                onSelect={() => onSelectField(field.id)}
                onDragMoveSnap={handleDragMoveSnap}
                onDragEndCommit={handleDragEndCommit}
                onTransformEndCommit={handleTransformEndCommit}
              />
            ))}

            {/* Precision Transform Handles */}
            <Transformer
              ref={trRef}
              rotateEnabled={false}
              keepRatio={selectedField?.kind === 'image'}
              enabledAnchors={
                selectedField?.kind === 'image'
                  ? ['top-left', 'top-right', 'bottom-left', 'bottom-right']
                  : ['middle-left', 'middle-right']
              }
              borderStroke="#C5794B"
              borderStrokeWidth={1.5}
              anchorStroke="#121110"
              anchorFill="#EDE3DA"
              anchorSize={9}
              anchorCornerRadius={2}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 36) return oldBox;
                return newBox;
              }}
            />
          </Layer>
        </Stage>
        </div>
      </div>

      {/* Full-Screen Certificate Review Mode Overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-[#0D0C0B]/95 backdrop-blur-md flex flex-col text-[#020C21]">
          {/* Top Full-Screen Review Bar */}
          <div className="h-14 shrink-0 px-6 bg-white/85 backdrop-blur-xl border-b border-[#D3DDE9] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A78B0] font-semibold whitespace-nowrap">
                Full-Screen Review
              </span>
              <span className="h-4 w-[1px] bg-[#CBD6E6]" />
              <span className="text-xs text-[#202940] truncate">
                {template.name} ({template.naturalWidth}×{template.naturalHeight}px)
              </span>
            </div>

            {/* Center: Student Row Stepper & Longest Name Check */}
            {totalActiveRows > 0 && onStepRow && (
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 border border-[#CBD6E6] rounded bg-[#F4F7FB] px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => onStepRow(-1)}
                    className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#020C21] transition-colors"
                    title="Previous certificate (Left Arrow)"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-xs px-2.5 text-[#020C21] tabular-nums-strict whitespace-nowrap">
                    {activeRowIndex + 1} / {totalActiveRows}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStepRow(1)}
                    className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#020C21] transition-colors"
                    title="Next certificate (Right Arrow)"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {onPreviewLongest && (
                  <button
                    type="button"
                    onClick={onPreviewLongest}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#4A78B0]/45 bg-[#EAF0F8] px-3 py-1.5 text-xs font-medium text-[#020C21] hover:bg-[#DFE8F4] transition-colors"
                  >
                    <SearchCheck className="w-3.5 h-3.5 text-[#4A78B0]" />
                    <span>Longest Name</span>
                  </button>
                )}
              </div>
            )}

            {/* Right: Full-Screen Zoom & Close */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 border border-[#CBD6E6] rounded bg-[#F4F7FB] px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => setFsZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#202940] hover:text-[#020C21]"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFsZoom(1)}
                  className="font-mono text-[11px] px-1.5 text-[#4A78B0] font-semibold tabular-nums-strict"
                  title="Reset zoom to original fit"
                >
                  {Math.round(fsZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setFsZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                  className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#202940] hover:text-[#020C21]"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {fsZoom !== 1 && (
                  <button
                    type="button"
                    onClick={() => setFsZoom(1)}
                    className="p-1 rounded hover:bg-[#0F1B31]/8 text-[#4A78B0]"
                    title="Reset to 100% original fit"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setFsZoom(1);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[#C4D0E0] bg-[#F4F7FB] px-3 py-1.5 text-xs font-medium text-[#020C21] hover:border-[#4A78B0] hover:bg-[#EAF0F8] transition-colors"
                title="Exit Full Screen (Esc)"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Full-Screen Clean Certificate Stage (No Bounding Boxes — True Print Preview) */}
          <div className="flex-1 overflow-auto flex items-center justify-center p-8 studio-mat">
            <div
              className="bg-white shadow-studio-canvas ring-1 ring-[#CBD6E6]"
              style={{ width: fsStageW, height: fsStageH }}
            >
              <Stage
                width={fsStageW}
                height={fsStageH}
                scaleX={fsEffectiveScale}
                scaleY={fsEffectiveScale}
              >
                <Layer>
                  {templateImg && (
                    <KonvaImage
                      image={templateImg}
                      x={0}
                      y={0}
                      width={template.naturalWidth}
                      height={template.naturalHeight}
                    />
                  )}
                  {fields.map((field) => {
                    const x = field.xPct * template.naturalWidth;
                    const y = field.yPct * template.naturalHeight;
                    const boxW = Math.max(40, field.widthPct * template.naturalWidth);
                    if (field.kind === 'image') {
                      return (
                        <FieldNode
                          key={`fs_${field.id}`}
                          field={field}
                          isSelected={false}
                          naturalWidth={template.naturalWidth}
                          naturalHeight={template.naturalHeight}
                          previewMode="live"
                          activeRow={activeRow}
                          onSelect={() => {}}
                          onDragMoveSnap={() => {}}
                          onDragEndCommit={() => {}}
                          onTransformEndCommit={() => {}}
                        />
                      );
                    }
                    const text = resolveFieldText(field, 'live', activeRow);
                    const autoFit = computeAutoFitFontSize(text, field, boxW);
                    const fontStyle =
                      [field.italic ? 'italic' : '', field.bold ? 'bold' : '']
                        .filter(Boolean)
                        .join(' ') || 'normal';
                    return (
                      <KonvaText
                        key={`fs_${field.id}`}
                        x={x}
                        y={y}
                        width={boxW}
                        text={text || ' '}
                        fontFamily={field.fontFamily}
                        fontSize={autoFit.fittedFontSize}
                        fontStyle={fontStyle}
                        fill={field.color}
                        align={field.align}
                        letterSpacing={field.letterSpacing}
                        opacity={field.opacity ?? 1}
                        wrap="none"
                        listening={false}
                      />
                    );
                  })}
                </Layer>
              </Stage>
            </div>
          </div>

          {/* Subtle Bottom Keyboard Hint */}
          <div className="h-9 shrink-0 px-6 bg-white/85 backdrop-blur-xl border-t border-[#DDE4EE] flex items-center justify-center gap-6 text-[11px] font-mono text-[#33415C]">
            <span>← / → Switch Students</span>
            <span>·</span>
            <span>Esc Exit Full Screen</span>
          </div>
        </div>
      )}
    </div>
  );
};
