import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Search,
  SearchCheck,
  Table2,
  Trash2,
} from 'lucide-react';
import { DatasetState, RecipientRow } from '../types/certiflow';
import { isRowEmpty } from '../utils/textMetrics';

interface DataGridDrawerProps {
  dataset: DatasetState;
  activeRowId: string | null;
  isOpen: boolean;
  onToggleOpen: () => void;
  onSelectRow: (rowId: string) => void;
  onToggleRowExcluded: (rowId: string) => void;
  onToggleAllExcluded: (excludeAll: boolean) => void;
  onToggleFilterEmpty: () => void;
  onEditCell: (rowId: string, column: string, nextValue: string) => void;
  onPreviewLongest: () => void;
  onRemoveDataset: () => void;
}

const MIN_DRAWER_HEIGHT = 110;
const MAX_DRAWER_HEIGHT = 480;
const DEFAULT_DRAWER_HEIGHT = 200;

export const DataGridDrawer: React.FC<DataGridDrawerProps> = ({
  dataset,
  activeRowId,
  isOpen,
  onToggleOpen,
  onSelectRow,
  onToggleRowExcluded,
  onToggleAllExcluded,
  onToggleFilterEmpty,
  onEditCell,
  onPreviewLongest,
  onRemoveDataset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerHeight, setDrawerHeight] = useState<number>(DEFAULT_DRAWER_HEIGHT);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const dragStartRef = useRef<{ startY: number; startHeight: number } | null>(null);

  // Drag-to-resize handler along the top edge of the Data Grid drawer
  const handleResizeStart = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!isOpen) {
        onToggleOpen();
        setDrawerHeight(DEFAULT_DRAWER_HEIGHT);
        return;
      }
      setIsResizing(true);
      dragStartRef.current = {
        startY: e.clientY,
        startHeight: drawerHeight,
      };
    },
    [isOpen, drawerHeight, onToggleOpen]
  );

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      // Moving mouse UP (smaller clientY) increases drawer height; moving DOWN decreases it
      const deltaY = dragStartRef.current.startY - e.clientY;
      const nextHeight = dragStartRef.current.startHeight + deltaY;
      if (nextHeight < 65) {
        // Snap closed if dragged all the way down
        if (isOpen) onToggleOpen();
        setIsResizing(false);
        dragStartRef.current = null;
        return;
      }
      const clamped = Math.max(
        MIN_DRAWER_HEIGHT,
        Math.min(MAX_DRAWER_HEIGHT, Math.round(nextHeight))
      );
      setDrawerHeight(clamped);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      dragStartRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, isOpen, onToggleOpen]);

  const { visibleRows, validCount, excludedCount, emptyCount } = useMemo(() => {
    let empty = 0;
    let excluded = 0;
    let valid = 0;
    const filtered: Array<{ row: RecipientRow; originalIndex: number; isEmpty: boolean }> = [];
    const q = searchQuery.trim().toLowerCase();

    dataset.rows.forEach((row, idx) => {
      const rowIsEmpty = isRowEmpty(row, dataset.headers);
      if (rowIsEmpty) empty++;
      if (dataset.filterEmptyRows && rowIsEmpty) return;

      if (row.excluded) {
        excluded++;
      } else {
        valid++;
      }

      if (q) {
        const matches = dataset.headers.some((h) =>
          (row.values[h] ?? '').toLowerCase().includes(q)
        );
        if (!matches) return;
      }

      filtered.push({ row, originalIndex: idx, isEmpty: rowIsEmpty });
    });

    return {
      visibleRows: filtered,
      validCount: valid,
      excludedCount: excluded,
      emptyCount: empty,
    };
  }, [dataset, searchQuery]);

  const allExcluded =
    visibleRows.length > 0 && visibleRows.every(({ row }) => row.excluded);

  return (
    <div className="bg-white/85 backdrop-blur-xl border-t border-[#D3DDE9] shrink-0 flex flex-col text-[#020C21] relative">
      {/* Interactive Drag-to-Resize Splitter Handle at the Top Edge */}
      <div
        onMouseDown={handleResizeStart}
        onDoubleClick={onToggleOpen}
        title="Drag up or down to adjust Excel table height (double-click to collapse/expand)"
        className={`group h-2.5 -mt-1 cursor-row-resize flex items-center justify-center select-none z-20 transition-colors ${
          isResizing
            ? 'bg-[#0F1B31]/30'
            : 'hover:bg-[#4A78B0]/15'
        }`}
      >
        <div
          className={`w-12 h-1 rounded-full transition-colors flex items-center justify-center ${
            isResizing
              ? 'bg-[#0F1B31]'
              : 'bg-[#CBD6E6] group-hover:bg-[#4A78B0]'
          }`}
        >
          <GripHorizontal className="w-3 h-3 text-[#4A78B0] opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* Drawer Header Bar — Responsive & Non-Clipping */}
      <div className="h-10 px-3.5 flex items-center justify-between gap-2 select-none overflow-x-auto">
        <button
          type="button"
          onClick={onToggleOpen}
          className="flex items-center gap-2 text-xs font-semibold text-[#020C21] hover:text-[#4A78B0] transition-colors whitespace-nowrap shrink-0"
        >
          <Table2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
          <span>Excel Data Grid</span>
          {dataset.rows.length > 0 && (
            <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded bg-[#EAF0F8] text-[#2F5A8E] border border-[#4A78B0]/40 tabular-nums-strict whitespace-nowrap">
              {validCount} valid
            </span>
          )}
          {excludedCount > 0 && (
            <span className="font-mono text-[11px] text-[#33415C] tabular-nums-strict whitespace-nowrap">
              · {excludedCount} excluded
            </span>
          )}
          {emptyCount > 0 && dataset.filterEmptyRows && (
            <span className="font-mono text-[11px] text-[#33415C] tabular-nums-strict hidden xl:inline whitespace-nowrap">
              · {emptyCount} empty hidden
            </span>
          )}
          {isOpen ? (
            <ChevronDown className="w-4 h-4 text-[#33415C] shrink-0" />
          ) : (
            <ChevronUp className="w-4 h-4 text-[#33415C] shrink-0" />
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {isOpen && dataset.rows.length > 0 && (
            <>
              <div className="relative hidden md:block">
                <Search className="w-3.5 h-3.5 text-[#33415C] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students..."
                  className="h-7 w-40 lg:w-48 rounded border border-[#CBD6E6] bg-[#F4F7FB] pl-7 pr-2.5 text-xs text-[#020C21] placeholder:text-[#47556E] focus:bg-[#E6EDF6] focus:border-[#4A78B0] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={onToggleFilterEmpty}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 h-7 px-2 rounded border text-[11px] font-medium transition-colors ${
                  dataset.filterEmptyRows
                    ? 'border-[#4A78B0]/50 bg-[#EAF0F8] text-[#020C21]'
                    : 'border-[#CBD6E6] bg-[#F4F7FB] text-[#26354E] hover:text-[#020C21]'
                }`}
                title="Automatically hide completely empty rows"
              >
                <Filter className="w-3 h-3 text-[#4A78B0] shrink-0" />
                <span>Hide Empty</span>
              </button>

              <button
                type="button"
                onClick={onPreviewLongest}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 h-7 px-2 rounded border border-[#4A78B0]/45 bg-[#EAF0F8] text-[11px] font-medium text-[#020C21] hover:bg-[#DFE8F4] hover:border-[#4A78B0] transition-colors"
                title="Jump to row with the longest string"
              >
                <SearchCheck className="w-3.5 h-3.5 text-[#4A78B0] shrink-0" />
                <span>Longest Name</span>
              </button>

              <button
                type="button"
                onClick={onRemoveDataset}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 h-7 px-2 rounded border border-[#CBD6E6] bg-[#F4F7FB] text-[11px] font-medium text-[#202940] hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                title="Remove uploaded Excel / CSV file"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>Delete Excel</span>
              </button>
            </>
          )}

          {/* Quick Height Toggle Button (Compact vs Expanded) */}
          {isOpen && (
            <button
              type="button"
              onClick={() =>
                setDrawerHeight((h) => (h > 240 ? DEFAULT_DRAWER_HEIGHT : 340))
              }
              className="p-1.5 rounded border border-[#D3DDE9] bg-[#F4F7FB] text-[#26354E] hover:text-[#020C21] hover:border-[#4A78B0]/50 transition-colors"
              title="Toggle table height (or drag top border up/down)"
            >
              {drawerHeight > 240 ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Adjustable Collapsible Table Body */}
      {isOpen && (
        <div
          style={{ height: `${drawerHeight}px` }}
          className="border-t border-[#DDE4EE] overflow-auto bg-[#E6EDF6]"
        >
          {dataset.headers.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#33415C] px-6 text-center">
              Upload an Excel (.xlsx, .xls) or CSV file from the left sidebar to inspect and edit
              student rows inline.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#F4F7FB] border-b border-[#D3DDE9]">
                <tr>
                  <th className="w-10 px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={!allExcluded && visibleRows.length > 0}
                      onChange={() => onToggleAllExcluded(!allExcluded)}
                      className="rounded border-[#CBD6E6] accent-[#4A78B0] cursor-pointer"
                      title={allExcluded ? 'Include all rows' : 'Exclude all rows'}
                    />
                  </th>
                  <th className="w-12 px-2 py-2 font-mono text-[10px] uppercase tracking-wider text-[#33415C]">
                    #
                  </th>
                  {dataset.headers.map((header) => (
                    <th
                      key={header}
                      className="px-3 py-2 font-mono text-[11px] font-semibold text-[#0F182F] whitespace-nowrap border-l border-[#DDE4EE]"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EE]">
                {visibleRows.map(({ row, originalIndex }) => {
                  const isActive = row.id === activeRowId;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelectRow(row.id)}
                      className={`transition-colors cursor-pointer ${
                        row.excluded
                          ? 'bg-[#EDF2F9]/70 text-[#47556E] line-through'
                          : isActive
                            ? 'bg-[#EAF0F8] text-[#020C21]'
                            : 'hover:bg-white/90 text-[#0F182F]'
                      }`}
                    >
                      <td
                        className="px-3 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={!row.excluded}
                          onChange={() => onToggleRowExcluded(row.id)}
                          className="rounded border-[#CBD6E6] accent-[#4A78B0] cursor-pointer"
                        />
                      </td>
                      <td className="px-2 py-1.5 font-mono text-[11px] text-[#33415C] tabular-nums-strict">
                        {originalIndex + 1}
                      </td>
                      {dataset.headers.map((header) => (
                        <td
                          key={header}
                          className="px-1.5 py-1 border-l border-[#DDE4EE] min-w-[140px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            value={row.values[header] ?? ''}
                            onFocus={() => onSelectRow(row.id)}
                            onChange={(e) => onEditCell(row.id, header, e.target.value)}
                            className={`w-full bg-transparent px-1.5 py-0.5 rounded text-xs focus:bg-[#F4F7FB] focus:outline-none focus:ring-1 focus:ring-[#4A78B0] ${
                              row.excluded ? 'line-through text-[#47556E]' : 'text-[#020C21]'
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {visibleRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={dataset.headers.length + 2}
                      className="px-4 py-8 text-center text-xs text-[#33415C]"
                    >
                      No matching student rows found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
