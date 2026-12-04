import { CustomFontAsset, FontOption } from '../types/certiflow';

export const CURATED_FONTS: FontOption[] = [
  // Serif
  {
    family: 'Playfair Display',
    label: 'Playfair Display',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf',
  },
  {
    family: 'Cormorant Garamond',
    label: 'Cormorant Garamond',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/cormorantgaramond/CormorantGaramond-Regular.ttf',
  },
  {
    family: 'Libre Baskerville',
    label: 'Libre Baskerville',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/librebaskerville/LibreBaskerville-Regular.ttf',
  },
  {
    family: 'Merriweather',
    label: 'Merriweather',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/merriweather/Merriweather-Regular.ttf',
  },
  {
    family: 'Cinzel',
    label: 'Cinzel',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/cinzel/Cinzel%5Bwght%5D.ttf',
  },
  {
    family: 'Newsreader',
    label: 'Newsreader',
    category: 'Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/newsreader/Newsreader%5Bopsz%2Cwght%5D.ttf',
  },

  // Sans-Serif
  {
    family: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    category: 'Sans-Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/plusjakartasans/PlusJakartaSans%5Bwght%5D.ttf',
  },
  {
    family: 'Montserrat',
    label: 'Montserrat',
    category: 'Sans-Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/montserrat/Montserrat%5Bwght%5D.ttf',
  },
  {
    family: 'Inter',
    label: 'Inter',
    category: 'Sans-Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf',
  },
  {
    family: 'Lato',
    label: 'Lato',
    category: 'Sans-Serif',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Regular.ttf',
  },

  // Script
  {
    family: 'Great Vibes',
    label: 'Great Vibes',
    category: 'Script',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/greatvibes/GreatVibes-Regular.ttf',
  },
  {
    family: 'Alex Brush',
    label: 'Alex Brush',
    category: 'Script',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/alexbrush/AlexBrush-Regular.ttf',
  },
  {
    family: 'Dancing Script',
    label: 'Dancing Script',
    category: 'Script',
    ttfUrl: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/dancingscript/DancingScript%5Bwght%5D.ttf',
  },
];

export const COLOR_SWATCHES = [
  { name: 'Foundry Iron', hex: '#121110' },
  { name: 'Dark Hearth', hex: '#1F1815' },
  { name: 'Copper Shadow', hex: '#5D3827' },
  { name: 'Molten Copper', hex: '#C5794B' },
  { name: 'Warm Ash', hex: '#EDE3DA' },
  { name: 'Antique Gold', hex: '#8A6B2E' },
  { name: 'Deep Navy', hex: '#1B2A4A' },
];

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Validates and loads a user-uploaded .ttf or .otf font file into document.fonts
 * and returns a serializable CustomFontAsset.
 */
export async function loadCustomFontFile(file: File): Promise<CustomFontAsset> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.ttf') && !lower.endsWith('.otf')) {
    throw new Error(
      'Unsupported font format. Please upload a valid TrueType (.ttf) or OpenType (.otf) font file.'
    );
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Font file exceeds 12 MB. Please choose a smaller .ttf or .otf file.');
  }

  const buffer = await file.arrayBuffer();
  // Quick magic-byte validation for TrueType / OpenType
  const view = new DataView(buffer);
  if (buffer.byteLength < 12) {
    throw new Error('The selected font file appears corrupted or empty.');
  }
  const tag = view.getUint32(0, false);
  const isValidHeader =
    tag === 0x00010000 || // TrueType
    tag === 0x4f54544f || // OTTO (OpenType CFF)
    tag === 0x74727565 || // true (Apple TrueType)
    tag === 0x74746366;   // ttcf (TrueType Collection)

  if (!isValidHeader) {
    throw new Error(
      'Invalid font signature. Please ensure the file is a genuine .ttf or .otf font (not a renamed web font or archive).'
    );
  }

  const rawName = file.name.replace(/\.(ttf|otf)$/i, '').replace(/[_-]+/g, ' ').trim();
  const family = rawName || 'Custom Font';

  try {
    const face = new FontFace(family, buffer);
    await face.load();
    document.fonts.add(face);
  } catch {
    throw new Error(
      `The browser could not parse "${file.name}". The font table may be damaged or unsupported.`
    );
  }

  return {
    id: `font_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    family,
    fileName: file.name,
    dataBase64: arrayBufferToBase64(buffer),
  };
}

/**
 * Re-registers persisted custom fonts into document.fonts after a page refresh.
 */
export async function registerPersistedFonts(fonts: CustomFontAsset[]): Promise<void> {
  for (const font of fonts) {
    try {
      const bytes = base64ToUint8Array(font.dataBase64);
      const face = new FontFace(font.family, bytes.buffer as ArrayBuffer);
      await face.load();
      document.fonts.add(face);
    } catch {
      // Ignore individual broken persisted fonts
    }
  }
}

/**
 * Attempts to fetch a curated Google Font's TTF bytes for exact PDF embedding.
 * Returns null gracefully if offline or blocked so the worker falls back cleanly.
 */
const fontBytesCache = new Map<string, Uint8Array | null>();

export async function fetchCuratedFontBytes(family: string): Promise<Uint8Array | null> {
  if (fontBytesCache.has(family)) {
    return fontBytesCache.get(family) ?? null;
  }
  const match = CURATED_FONTS.find((f) => f.family === family);
  if (!match?.ttfUrl) {
    fontBytesCache.set(family, null);
    return null;
  }
  try {
    const response = await fetch(match.ttfUrl, { mode: 'cors' });
    if (!response.ok) {
      fontBytesCache.set(family, null);
      return null;
    }
    const buf = await response.arrayBuffer();
    const bytes = new Uint8Array(buf);
    fontBytesCache.set(family, bytes);
    return bytes;
  } catch {
    fontBytesCache.set(family, null);
    return null;
  }
}
