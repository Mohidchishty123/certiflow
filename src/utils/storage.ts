import {
  CustomFontAsset,
  DatasetState,
  ExportConfig,
  LayoutJsonPayload,
  TemplateAsset,
  WorkspacePersistedState,
} from '../types/certiflow';

const LOCAL_STORAGE_KEY = 'certiflow_v1_workspace_meta';
const IDB_NAME = 'certiflow_v1_assets_db';
const IDB_STORE = 'kv';

function openAssetsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(key: string, value: T | null): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (value === null) {
        store.delete(key);
      } else {
        store.put(value, key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful degradation if IndexedDB is unavailable (e.g. private browsing)
  }
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openAssetsDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export function saveWorkspaceMeta(state: WorkspacePersistedState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWorkspaceMeta(): WorkspacePersistedState | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspacePersistedState;
    if (parsed && parsed.version === '1.0' && Array.isArray(parsed.fields)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveHeavyAssets(assets: {
  template: TemplateAsset | null;
  dataset: DatasetState;
  customFonts: CustomFontAsset[];
}): Promise<void> {
  await Promise.all([
    idbPut('template', assets.template),
    idbPut('dataset', assets.dataset),
    idbPut('customFonts', assets.customFonts),
  ]);
}

export async function loadHeavyAssets(): Promise<{
  template: TemplateAsset | null;
  dataset: DatasetState | null;
  customFonts: CustomFontAsset[];
}> {
  const [template, dataset, customFonts] = await Promise.all([
    idbGet<TemplateAsset>('template'),
    idbGet<DatasetState>('dataset'),
    idbGet<CustomFontAsset[]>('customFonts'),
  ]);
  return {
    template,
    dataset,
    customFonts: customFonts ?? [],
  };
}

export async function clearPersistedWorkspace(): Promise<void> {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
  await Promise.all([
    idbPut('template', null),
    idbPut('dataset', null),
    idbPut('customFonts', null),
  ]);
}

/**
 * FR-1.7 Export Layout JSON
 */
export function downloadLayoutJson(
  fields: WorkspacePersistedState['fields'],
  exportConfig: ExportConfig,
  customFonts: CustomFontAsset[]
): void {
  const payload: LayoutJsonPayload = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    appName: 'CertiFlow',
    fields,
    exportConfig,
    customFontNames: customFonts.map((f) => f.family),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `certiflow-layout-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * FR-1.7 Import Layout JSON
 */
export async function parseLayoutJsonFile(file: File): Promise<LayoutJsonPayload> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  const obj = parsed as Partial<LayoutJsonPayload>;
  if (!obj || obj.appName !== 'CertiFlow' || !Array.isArray(obj.fields)) {
    throw new Error(
      'This JSON file is not a valid CertiFlow layout file. Please select a layout exported from CertiFlow.'
    );
  }
  return obj as LayoutJsonPayload;
}
