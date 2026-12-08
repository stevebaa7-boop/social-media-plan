export interface PreviewFont {
  id: string;
  name: string;
  stack: string;
}

/** Free fonts loaded from Google Fonts, with local fallbacks. */
export const PREVIEW_FONTS: PreviewFont[] = [
  { id: 'inter', name: 'Inter', stack: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
  { id: 'roboto', name: 'Roboto', stack: "'Roboto', Arial, sans-serif" },
  { id: 'montserrat', name: 'Montserrat', stack: "'Montserrat', 'Segoe UI', sans-serif" },
  { id: 'open-sans', name: 'Open Sans', stack: "'Open Sans', 'Segoe UI', sans-serif" },
  { id: 'jetbrains-mono', name: 'JetBrains Mono', stack: "'JetBrains Mono', 'Courier New', monospace" },
];

export function isPreviewFont(value: unknown): value is string {
  return typeof value === 'string' && PREVIEW_FONTS.some(font => font.id === value);
}

export function getFontStack(id: string): string {
  return PREVIEW_FONTS.find(font => font.id === id)?.stack ?? PREVIEW_FONTS[0].stack;
}
