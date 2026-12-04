import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CanvasField,
  CustomFontAsset,
  DatasetState,
  ExportConfig,
  ExportProgress,
  PreviewMode,
  TemplateAsset,
  ToastNotice,
} from './types/certiflow';
import { AuthUser } from './types/auth';
import { LandingPage } from './components/LandingPage';
import { StudioWorkspace } from './components/StudioWorkspace';
import { AuthPages, AuthScreenMode } from './components/AuthPages';
import { AccountSuspendedPage } from './components/AccountSuspendedPage';
import { AccountPage } from './components/AccountPage';
import { AdminPanel } from './components/AdminPanel';
import { PricingPage } from './components/PricingPage';
import { ToastStack } from './components/ToastStack';
import { useHistory } from './hooks/useHistory';
import {
  parseOverlayImageFile,
  parseSpreadsheetFile,
  parseTemplateFile,
} from './utils/parsers';
import {
  createSampleDataset,
  createSampleFields,
  createSampleSignatureDataUrl,
  createSampleTemplate,
} from './utils/sampleProject';
import { loadCustomFontFile, registerPersistedFonts } from './utils/fonts';
import {
  downloadLayoutJson,
  loadHeavyAssets,
  loadWorkspaceMeta,
  parseLayoutJsonFile,
  saveHeavyAssets,
  saveWorkspaceMeta,
} from './utils/storage';
import { findLongestValueRow, isRowEmpty } from './utils/textMetrics';
import { buildSmartAutoFields } from './utils/smartFields';
import { ActiveExportHandle, startBulkExport } from './utils/exportRunner';
import { apiGetMe, apiLogout } from './utils/api';

type AppRoute =
  | '/'
  | '/studio'
  | '/login'
  | '/signup'
  | '/reset-password'
  | '/pricing'
  | '/account'
  | '/admin'
  | '/account-suspended';

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const valid: AppRoute[] = [
    '/',
    '/studio',
    '/login',
    '/signup',
    '/reset-password',
    '/pricing',
    '/account',
    '/admin',
    '/account-suspended',
  ];
  return valid.includes(path as AppRoute) ? (path as AppRoute) : '/';
}

const EMPTY_DATASET: DatasetState = {
  fileName: null,
  headers: [],
  rows: [],
  filterEmptyRows: true,
};

const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  format: 'merged-pdf',
  filenamePattern: '{{Roll_No}}_{{Full_Name}}',
  pngQualityScale: 1,
};

const IDLE_EXPORT_PROGRESS: ExportProgress = {
  status: 'idle',
  current: 0,
  total: 0,
  message: '',
};

const FREE_TRIAL_BATCH_LIMIT = 15;

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [pendingAction, setPendingAction] = useState<'studio' | 'sample' | 'admin' | null>(null);

  const [template, setTemplate] = useState<TemplateAsset | null>(null);
  const [dataset, setDataset] = useState<DatasetState>(EMPTY_DATASET);
  const [customFonts, setCustomFonts] = useState<CustomFontAsset[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('live');
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const [exportConfig, setExportConfig] = useState<ExportConfig>(DEFAULT_EXPORT_CONFIG);
  const [exportProgress, setExportProgress] = useState<ExportProgress>(IDLE_EXPORT_PROGRESS);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const exportHandleRef = useRef<ActiveExportHandle | null>(null);

  const {
    state: fields,
    set: setFields,
    reset: resetFields,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistory<CanvasField[]>([]);

  const navigate = useCallback((nextRoute: AppRoute, replace = false) => {
    setRoute(nextRoute);
    if (window.location.pathname !== nextRoute) {
      if (replace) {
        window.history.replaceState(null, '', nextRoute);
      } else {
        window.history.pushState(null, '', nextRoute);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushToast = useCallback(
    (tone: ToastNotice['tone'], title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * FR-2.2 Real-Time Account Access Gate:
   * Queries GET /api/auth/me for live database account_status so blocked users are revoked instantly.
   */
  const refreshLiveSession = useCallback(async (): Promise<AuthUser | null> => {
    const liveUser = await apiGetMe();
    setAuthUser(liveUser);
    setAuthChecked(true);
    return liveUser;
  }, []);

  // Initial session validation on mount + re-check whenever user refocuses the browser tab
  useEffect(() => {
    void refreshLiveSession();
    const onFocus = () => {
      void refreshLiveSession();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshLiveSession]);

  // Enforce route guards reactively whenever authUser or route changes
  useEffect(() => {
    if (!authChecked) return;

    if (route === '/studio') {
      if (!authUser) {
        setPendingAction('studio');
        navigate('/login', true);
      } else if (authUser.account_status === 'blocked') {
        navigate('/account-suspended', true);
      }
    } else if (route === '/account') {
      if (!authUser) {
        navigate('/login', true);
      } else if (authUser.account_status === 'blocked') {
        navigate('/account-suspended', true);
      }
    } else if (route === '/admin') {
      if (!authUser) {
        setPendingAction('admin');
        navigate('/login', true);
      } else if (authUser.account_status === 'blocked') {
        navigate('/account-suspended', true);
      } else if (authUser.role !== 'admin') {
        pushToast('error', 'Admin access required', 'Only platform administrators can view /admin.');
        navigate('/studio', true);
      }
    } else if (route === '/account-suspended') {
      if (!authUser) {
        navigate('/login', true);
      } else if (authUser.account_status === 'active') {
        navigate('/studio', true);
      }
    }
  }, [authChecked, authUser, route, navigate, pushToast]);

  // FR-1.7 Restore local workspace from localStorage + IndexedDB on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const meta = loadWorkspaceMeta();
      const heavy = await loadHeavyAssets();
      if (!active) return;

      if (heavy.customFonts.length > 0) {
        await registerPersistedFonts(heavy.customFonts);
        setCustomFonts(heavy.customFonts);
      }
      if (heavy.template) setTemplate(heavy.template);
      if (heavy.dataset) {
        setDataset(heavy.dataset);
        if (heavy.dataset.rows.length > 0) {
          setActiveRowId(heavy.dataset.rows[0].id);
        }
      }
      if (meta) {
        resetFields(meta.fields);
        if (meta.exportConfig) setExportConfig(meta.exportConfig);
        if (meta.previewMode) setPreviewMode(meta.previewMode);
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [resetFields]);

  useEffect(() => {
    if (!hydrated) return;
    saveWorkspaceMeta({
      version: '1.0',
      fields,
      exportConfig,
      previewMode,
      activeRowIndex: 0,
    });
  }, [hydrated, fields, exportConfig, previewMode]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      void saveHeavyAssets({ template, dataset, customFonts });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hydrated, template, dataset, customFonts]);

  const activeRows = useMemo(() => {
    return dataset.rows.filter((row) => {
      if (row.excluded) return false;
      if (dataset.filterEmptyRows && isRowEmpty(row, dataset.headers)) return false;
      return true;
    });
  }, [dataset]);

  const handleLoadSample = useCallback(() => {
    const sampleTpl = createSampleTemplate();
    const sampleData = createSampleDataset();
    const sampleFields = createSampleFields();
    setTemplate(sampleTpl);
    setDataset(sampleData);
    resetFields(sampleFields);
    setSelectedFieldId(sampleFields[0].id);
    setActiveRowId(sampleData.rows[0].id);
    setPreviewMode('live');
    setExportConfig({
      format: 'merged-pdf',
      filenamePattern: '{{Roll_No}}_{{Full_Name}}',
      pngQualityScale: 1,
    });
    pushToast(
      'success',
      'Sample project loaded',
      '12 recipients & certificate template ready. Try "Preview Longest" to test Auto-Fit.'
    );
  }, [resetFields, pushToast]);

  const handleEnterStudio = useCallback(async () => {
    const live = await refreshLiveSession();
    if (!live) {
      setPendingAction('studio');
      navigate('/login');
      return;
    }
    if (live.account_status === 'blocked') {
      navigate('/account-suspended');
      return;
    }
    navigate('/studio');
  }, [refreshLiveSession, navigate]);

  const handleLoadSampleAndEnter = useCallback(async () => {
    const live = await refreshLiveSession();
    if (!live) {
      setPendingAction('sample');
      navigate('/login');
      return;
    }
    if (live.account_status === 'blocked') {
      navigate('/account-suspended');
      return;
    }
    handleLoadSample();
    navigate('/studio');
  }, [refreshLiveSession, handleLoadSample, navigate]);

  const handleAuthSuccess = useCallback(
    (user: AuthUser) => {
      setAuthUser(user);
      setAuthChecked(true);
      if (user.account_status === 'blocked') {
        navigate('/account-suspended');
        return;
      }
      pushToast('success', `Welcome, ${user.full_name}`, `${user.org_name} · ${user.plan_type.toUpperCase()} plan`);
      if (pendingAction === 'admin' && user.role === 'admin') {
        setPendingAction(null);
        navigate('/admin');
        return;
      }
      if (pendingAction === 'sample') {
        setPendingAction(null);
        handleLoadSample();
        navigate('/studio');
        return;
      }
      setPendingAction(null);
      navigate('/studio');
    },
    [pendingAction, handleLoadSample, navigate, pushToast]
  );

  const handleLogout = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      // Clear local session state regardless
    }
    setAuthUser(null);
    pushToast('info', 'Signed out', 'Your session has been closed.');
    navigate('/');
  }, [navigate, pushToast]);

  const handleUploadTemplate = useCallback(
    async (file: File) => {
      try {
        const { template: parsed, warning } = await parseTemplateFile(file);
        setTemplate(parsed);

        if (dataset.headers.length > 0) {
          const hasMatchingDynamic = fields.some(
            (f) => f.kind === 'dynamic' && f.columnKey && dataset.headers.includes(f.columnKey)
          );
          if (!hasMatchingDynamic) {
            const autoFields = buildSmartAutoFields(dataset.headers, parsed.naturalWidth);
            const staticOverlays = fields.filter((f) => f.kind !== 'dynamic');
            setFields([...staticOverlays, ...autoFields]);
            if (autoFields[0]) setSelectedFieldId(autoFields[0].id);
            setPreviewMode('live');
          }
        }

        pushToast(
          warning ? 'warning' : 'success',
          'Template loaded',
          warning ?? `${parsed.name} (${parsed.naturalWidth}×${parsed.naturalHeight}px)`
        );
      } catch (err: unknown) {
        pushToast(
          'error',
          'Could not load template',
          err instanceof Error ? err.message : 'Unsupported or invalid template file.'
        );
      }
    },
    [dataset.headers, fields, setFields, pushToast]
  );

  const handleUploadDataset = useCallback(
    async (file: File) => {
      try {
        const parsed = await parseSpreadsheetFile(file);
        setDataset(parsed);

        const firstValidRow =
          parsed.rows.find((r) => !isRowEmpty(r, parsed.headers)) ?? parsed.rows[0] ?? null;
        setActiveRowId(firstValidRow?.id ?? null);
        setPreviewMode('live');

        if (parsed.headers.length >= 2) {
          setExportConfig((prev) => ({
            ...prev,
            filenamePattern: `{{${parsed.headers[0]}}}_{{${parsed.headers[1]}}}`,
          }));
        } else if (parsed.headers.length === 1) {
          setExportConfig((prev) => ({
            ...prev,
            filenamePattern: `{{${parsed.headers[0]}}}`,
          }));
        }

        const hasMatchingDynamic = fields.some(
          (f) => f.kind === 'dynamic' && f.columnKey && parsed.headers.includes(f.columnKey)
        );
        let autoPlacedCount = 0;
        if (!hasMatchingDynamic) {
          const autoFields = buildSmartAutoFields(
            parsed.headers,
            template?.naturalWidth ?? 2000
          );
          const staticOverlays = fields.filter((f) => f.kind !== 'dynamic');
          setFields([...staticOverlays, ...autoFields]);
          if (autoFields[0]) setSelectedFieldId(autoFields[0].id);
          autoPlacedCount = autoFields.length;
        }

        const validCount = parsed.rows.filter((r) => !isRowEmpty(r, parsed.headers)).length;
        pushToast(
          'success',
          'Excel file uploaded',
          autoPlacedCount > 0
            ? `${validCount} rows loaded and ${autoPlacedCount} field${autoPlacedCount === 1 ? '' : 's'} placed on your template. Drag to position.`
            : `${validCount} rows and ${parsed.headers.length} columns parsed locally.`
        );
      } catch (err: unknown) {
        pushToast(
          'error',
          'Spreadsheet import failed',
          err instanceof Error ? err.message : 'Could not parse the selected spreadsheet.'
        );
      }
    },
    [fields, template, setFields, pushToast]
  );

  const handleRemoveTemplate = useCallback(() => {
    setTemplate(null);
    setSelectedFieldId(null);
    pushToast(
      'info',
      'Certificate template deleted',
      'Upload a new PNG, JPG, WebP, or PDF template anytime.'
    );
  }, [pushToast]);

  const handleRemoveDataset = useCallback(() => {
    setDataset(EMPTY_DATASET);
    setActiveRowId(null);
    setFields((prev) => prev.filter((f) => f.kind !== 'dynamic'));
    setSelectedFieldId((curr) => {
      const selected = fields.find((f) => f.id === curr);
      return selected?.kind === 'dynamic' ? null : curr;
    });
    setExportConfig((prev) => ({
      ...prev,
      filenamePattern: DEFAULT_EXPORT_CONFIG.filenamePattern,
    }));
    pushToast(
      'info',
      'Excel file deleted',
      'Upload a new Excel (.xlsx, .xls) or CSV file anytime.'
    );
  }, [fields, setFields, pushToast]);

  const handleAutoPlaceFields = useCallback(() => {
    if (!dataset.headers.length) return;
    const autoFields = buildSmartAutoFields(dataset.headers, template?.naturalWidth ?? 2000);
    const staticOverlays = fields.filter((f) => f.kind !== 'dynamic');
    setFields([...staticOverlays, ...autoFields]);
    if (autoFields[0]) setSelectedFieldId(autoFields[0].id);
    setPreviewMode('live');
    pushToast(
      'success',
      'Fields placed on template',
      `Mapped ${autoFields.map((f) => `{{${f.columnKey}}}`).join(', ')} in Live Data mode.`
    );
  }, [dataset.headers, template, fields, setFields, pushToast]);

  const handleUploadCustomFont = useCallback(
    async (file: File) => {
      try {
        const asset = await loadCustomFontFile(file);
        setCustomFonts((prev) => [
          ...prev.filter((f) => f.family !== asset.family),
          asset,
        ]);
        if (selectedFieldId) {
          setFields((prev) =>
            prev.map((f) => (f.id === selectedFieldId ? { ...f, fontFamily: asset.family } : f))
          );
        }
        pushToast(
          'success',
          `Font "${asset.family}" installed`,
          'Loaded locally for canvas preview and PDF embedding.'
        );
      } catch (err: unknown) {
        pushToast(
          'error',
          'Invalid font file',
          err instanceof Error ? err.message : 'Could not load custom font.'
        );
      }
    },
    [selectedFieldId, setFields, pushToast]
  );

  const handleAddColumnField = useCallback(
    (columnKey: string) => {
      const natW = template?.naturalWidth ?? 2000;
      const offset = (fields.length % 5) * 0.035;
      const newField: CanvasField = {
        id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'dynamic',
        label: columnKey,
        columnKey,
        xPct: 0.2,
        yPct: Math.min(0.82, 0.36 + offset),
        widthPct: 0.6,
        fontFamily: 'Playfair Display',
        fontSize: Math.round(natW * 0.032),
        color: '#161614',
        bold: false,
        italic: false,
        letterSpacing: 0,
        align: 'center',
        casing: 'original',
        autoFit: true,
        minFontSize: Math.max(12, Math.round(natW * 0.012)),
        opacity: 1,
      };
      setFields((prev) => [...prev, newField]);
      setSelectedFieldId(newField.id);
    },
    [template, fields.length, setFields]
  );

  const handleAddStaticText = useCallback(() => {
    const natW = template?.naturalWidth ?? 2000;
    const newField: CanvasField = {
      id: `static_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'static-text',
      label: 'Static Text',
      staticText: 'Distinguished Achievement',
      xPct: 0.25,
      yPct: 0.25,
      widthPct: 0.5,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: Math.round(natW * 0.022),
      color: '#262522',
      bold: false,
      italic: false,
      letterSpacing: 0.5,
      align: 'center',
      casing: 'original',
      autoFit: false,
      minFontSize: 12,
      opacity: 1,
    };
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newField.id);
  }, [template, setFields]);

  const handleUploadOverlayImage = useCallback(
    async (file: File) => {
      try {
        const { dataUrl, aspectRatio, name } = await parseOverlayImageFile(file);
        const natW = template?.naturalWidth ?? 2000;
        const natH = template?.naturalHeight ?? 1414;
        const widthPct = 0.16;
        const heightPct = (widthPct * natW) / Math.max(0.1, aspectRatio) / natH;

        const newField: CanvasField = {
          id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          label: name || 'Image Overlay',
          imageDataUrl: dataUrl,
          imageAspectRatio: aspectRatio,
          xPct: 0.42,
          yPct: 0.72,
          widthPct,
          heightPct,
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 24,
          color: '#161614',
          bold: false,
          italic: false,
          letterSpacing: 0,
          align: 'center',
          casing: 'original',
          autoFit: false,
          minFontSize: 12,
          opacity: 1,
        };
        setFields((prev) => [...prev, newField]);
        setSelectedFieldId(newField.id);
        pushToast('success', 'Overlay placed', `"${name}" added to canvas.`);
      } catch (err: unknown) {
        pushToast(
          'error',
          'Overlay upload failed',
          err instanceof Error ? err.message : 'Unsupported image file.'
        );
      }
    },
    [template, setFields, pushToast]
  );

  const handleAddSampleSignature = useCallback(() => {
    const sigUrl = createSampleSignatureDataUrl();
    const natW = template?.naturalWidth ?? 2000;
    const natH = template?.naturalHeight ?? 1414;
    const aspectRatio = 480 / 140;
    const widthPct = 0.18;
    const heightPct = (widthPct * natW) / aspectRatio / natH;

    const newField: CanvasField = {
      id: `sig_${Date.now()}`,
      kind: 'image',
      label: 'Signature Overlay',
      imageDataUrl: sigUrl,
      imageAspectRatio: aspectRatio,
      xPct: 0.68,
      yPct: 0.75,
      widthPct,
      heightPct,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 24,
      color: '#161614',
      bold: false,
      italic: false,
      letterSpacing: 0,
      align: 'center',
      casing: 'original',
      autoFit: false,
      minFontSize: 12,
      opacity: 0.95,
    };
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newField.id);
  }, [template, setFields]);

  const handleUpdateField = useCallback(
    (id: string, patch: Partial<CanvasField>, recordHistory = true) => {
      setFields(
        (prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        recordHistory
      );
    },
    [setFields]
  );

  const handleDuplicateField = useCallback(
    (id: string) => {
      const source = fields.find((f) => f.id === id);
      if (!source) return;
      const copy: CanvasField = {
        ...source,
        id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        xPct: Math.min(0.92, source.xPct + 0.02),
        yPct: Math.min(0.92, source.yPct + 0.03),
      };
      setFields((prev) => [...prev, copy]);
      setSelectedFieldId(copy.id);
    },
    [fields, setFields]
  );

  const handleDeleteField = useCallback(
    (id: string) => {
      setFields((prev) => prev.filter((f) => f.id !== id));
      setSelectedFieldId((curr) => (curr === id ? null : curr));
    },
    [setFields]
  );

  const handlePreviewLongest = useCallback(() => {
    const selected = fields.find((f) => f.id === selectedFieldId);
    const targetCols =
      selected?.kind === 'dynamic' && selected.columnKey
        ? [selected.columnKey]
        : Array.from(
            new Set(
              fields
                .filter((f) => f.kind === 'dynamic' && f.columnKey)
                .map((f) => f.columnKey!)
            )
          );

    const colsToCheck = targetCols.length > 0 ? targetCols : dataset.headers;
    const result = findLongestValueRow(activeRows, colsToCheck);
    if (!result) {
      pushToast('info', 'No active data to inspect', 'Import a spreadsheet with student rows first.');
      return;
    }

    const row = activeRows[result.rowIndex];
    setActiveRowId(row.id);
    setPreviewMode('live');
    pushToast(
      'info',
      `Jumped to longest ${result.column} (${result.value.length} chars)`,
      `"${result.value.slice(0, 68)}${result.value.length > 68 ? '…' : ''}"`
    );
  }, [fields, selectedFieldId, dataset.headers, activeRows, pushToast]);

  const handleExportLayoutJson = useCallback(() => {
    downloadLayoutJson(fields, exportConfig, customFonts);
    pushToast('success', 'Layout JSON saved', 'Reload this file anytime to restore your exact coordinates.');
  }, [fields, exportConfig, customFonts, pushToast]);

  const handleImportLayoutJson = useCallback(
    async (file: File) => {
      try {
        const payload = await parseLayoutJsonFile(file);
        setFields(payload.fields);
        if (payload.exportConfig) setExportConfig(payload.exportConfig);
        setSelectedFieldId(payload.fields[0]?.id ?? null);
        pushToast(
          'success',
          'Layout imported',
          `Loaded ${payload.fields.length} mapped field${payload.fields.length === 1 ? '' : 's'}.`
        );
      } catch (err: unknown) {
        pushToast(
          'error',
          'Layout import failed',
          err instanceof Error ? err.message : 'Invalid JSON layout file.'
        );
      }
    },
    [setFields, pushToast]
  );

  const handleStartExport = useCallback(async () => {
    if (!template || activeRows.length === 0) return;

    // Live FR-2.2 access check right before running a bulk export
    const live = await refreshLiveSession();
    if (!live) {
      navigate('/login');
      return;
    }
    if (live.account_status === 'blocked') {
      navigate('/account-suspended');
      return;
    }

    // Free Trial batch cap check (PRD §3)
    const isTrialLimited = live.role !== 'admin' && live.plan_type === 'free';
    const rowsToExport =
      isTrialLimited && activeRows.length > FREE_TRIAL_BATCH_LIMIT
        ? activeRows.slice(0, FREE_TRIAL_BATCH_LIMIT)
        : activeRows;

    if (isTrialLimited && activeRows.length > FREE_TRIAL_BATCH_LIMIT) {
      pushToast(
        'warning',
        `Free Trial batch limit (${FREE_TRIAL_BATCH_LIMIT} certificates)`,
        `Exporting the first ${FREE_TRIAL_BATCH_LIMIT} rows. Upgrade on /pricing for unlimited batches.`
      );
    }

    try {
      const handle = await startBulkExport({
        template,
        fields,
        rows: rowsToExport,
        exportConfig,
        customFonts,
        onProgress: setExportProgress,
        onComplete: ({ filename, count, durationMs }) => {
          pushToast(
            'success',
            `Exported ${count} certificate${count === 1 ? '' : 's'}`,
            `${filename} ready in ${(durationMs / 1000).toFixed(1)}s.`
          );
        },
      });
      exportHandleRef.current = handle;
    } catch (err: unknown) {
      setExportProgress({
        status: 'error',
        current: 0,
        total: rowsToExport.length,
        message: 'Could not start export worker.',
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }, [template, activeRows, fields, exportConfig, customFonts, refreshLiveSession, navigate, pushToast]);

  const handleCancelExport = useCallback(() => {
    exportHandleRef.current?.cancel();
    exportHandleRef.current = null;
  }, []);

  const hasSavedSession = Boolean(template || fields.length > 0 || dataset.rows.length > 0);

  const authMode: AuthScreenMode =
    route === '/signup' ? 'signup' : route === '/reset-password' ? 'reset' : 'login';

  return (
    <>
      {route === '/' && (
        <LandingPage
          currentUser={authUser}
          hasSavedSession={hasSavedSession}
          onEnterStudio={() => void handleEnterStudio()}
          onLoadSampleAndEnter={() => void handleLoadSampleAndEnter()}
          onGoPricing={() => navigate('/pricing')}
          onGoAccount={() => navigate('/account')}
          onGoAuth={(m) => navigate(m === 'signup' ? '/signup' : '/login')}
          onGoAdmin={() => navigate('/admin')}
          onLogout={() => void handleLogout()}
        />
      )}

      {(route === '/login' || route === '/signup' || route === '/reset-password') && (
        <AuthPages
          mode={authMode}
          onChangeMode={(m) =>
            navigate(m === 'signup' ? '/signup' : m === 'reset' ? '/reset-password' : '/login')
          }
          onAuthSuccess={handleAuthSuccess}
          onBackHome={() => navigate('/')}
          onGoPricing={() => navigate('/pricing')}
        />
      )}

      {route === '/pricing' && (
        <PricingPage
          currentUser={authUser}
          onBackHome={() => navigate('/')}
          onGoStudio={() => void handleEnterStudio()}
          onGoAccount={() => navigate('/account')}
          onGoAuth={(m) => navigate(m === 'signup' ? '/signup' : '/login')}
          onGoAdmin={() => navigate('/admin')}
          onLogout={() => void handleLogout()}
          onNotify={pushToast}
        />
      )}

      {route === '/account' && authUser && authUser.account_status === 'active' && (
        <AccountPage
          user={authUser}
          onBackHome={() => navigate('/')}
          onGoStudio={() => void handleEnterStudio()}
          onGoPricing={() => navigate('/pricing')}
          onGoAdmin={() => navigate('/admin')}
          onRefreshStatus={async () => {
            const live = await refreshLiveSession();
            if (live?.account_status === 'blocked') {
              navigate('/account-suspended');
            } else {
              pushToast('success', 'Account synced', 'Live plan and account details refreshed.');
            }
          }}
          onLogout={() => void handleLogout()}
        />
      )}

      {route === '/account-suspended' && authUser && (
        <AccountSuspendedPage
          user={authUser}
          onRecheckStatus={async () => {
            const live = await refreshLiveSession();
            if (live?.account_status === 'active') {
              pushToast('success', 'Account reactivated', 'Welcome back to CertiFlow Studio.');
              navigate('/studio');
            } else {
              pushToast('warning', 'Still suspended', 'Your account is still awaiting admin reactivation.');
            }
          }}
          onGoPricing={() => navigate('/pricing')}
          onLogout={() => void handleLogout()}
        />
      )}

      {route === '/admin' && authUser?.role === 'admin' && (
        <AdminPanel
          currentUser={authUser}
          onGoStudio={() => navigate('/studio')}
          onGoPricing={() => navigate('/pricing')}
          onBackHome={() => navigate('/')}
          onLogout={() => void handleLogout()}
          onNotify={pushToast}
        />
      )}

      {route === '/studio' && authUser && authUser.account_status === 'active' && (
        <StudioWorkspace
          currentUser={authUser}
          template={template}
          dataset={dataset}
          fields={fields}
          customFonts={customFonts}
          selectedFieldId={selectedFieldId}
          previewMode={previewMode}
          activeRowId={activeRowId}
          exportConfig={exportConfig}
          exportProgress={exportProgress}
          canUndo={canUndo}
          canRedo={canRedo}
          onBackToHome={() => navigate('/')}
          onGoPricing={() => navigate('/pricing')}
          onGoAccount={() => navigate('/account')}
          onGoAdmin={() => navigate('/admin')}
          onLogout={() => void handleLogout()}
          onUndo={undo}
          onRedo={redo}
          onSelectField={setSelectedFieldId}
          onUpdateField={handleUpdateField}
          onAddColumnField={handleAddColumnField}
          onAutoPlaceFields={handleAutoPlaceFields}
          onAddStaticText={handleAddStaticText}
          onUploadOverlayImage={handleUploadOverlayImage}
          onAddSampleSignature={handleAddSampleSignature}
          onDuplicateField={handleDuplicateField}
          onDeleteField={handleDeleteField}
          onUploadTemplate={handleUploadTemplate}
          onRemoveTemplate={handleRemoveTemplate}
          onUploadDataset={handleUploadDataset}
          onRemoveDataset={handleRemoveDataset}
          onUploadCustomFont={handleUploadCustomFont}
          onLoadSample={handleLoadSample}
          onSetPreviewMode={setPreviewMode}
          onSelectRow={setActiveRowId}
          onToggleRowExcluded={(rowId) =>
            setDataset((prev) => ({
              ...prev,
              rows: prev.rows.map((r) => (r.id === rowId ? { ...r, excluded: !r.excluded } : r)),
            }))
          }
          onToggleAllExcluded={(excludeAll) =>
            setDataset((prev) => ({
              ...prev,
              rows: prev.rows.map((r) => ({ ...r, excluded: excludeAll })),
            }))
          }
          onToggleFilterEmpty={() =>
            setDataset((prev) => ({ ...prev, filterEmptyRows: !prev.filterEmptyRows }))
          }
          onEditCell={(rowId, column, nextValue) =>
            setDataset((prev) => ({
              ...prev,
              rows: prev.rows.map((r) =>
                r.id === rowId ? { ...r, values: { ...r.values, [column]: nextValue } } : r
              ),
            }))
          }
          onPreviewLongest={handlePreviewLongest}
          onExportLayoutJson={handleExportLayoutJson}
          onImportLayoutJson={handleImportLayoutJson}
          onChangeExportConfig={(patch) =>
            setExportConfig((prev) => ({ ...prev, ...patch }))
          }
          onStartExport={handleStartExport}
          onCancelExport={handleCancelExport}
          onResetExportProgress={() => setExportProgress(IDLE_EXPORT_PROGRESS)}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
