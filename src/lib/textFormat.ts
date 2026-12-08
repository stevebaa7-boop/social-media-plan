/**
 * Unicode text formatting for social platforms.
 *
 * These are real Unicode characters, not HTML or Markdown. LinkedIn, Facebook
 * and X generally display them, but exact rendering depends on the device.
 * Accented characters and unsupported symbols are left untouched.
 */

export type TextFormatStyle = 'bold' | 'italic' | 'boldItalic' | 'underline' | 'strike' | 'monospace';

export const FORMAT_STYLE_LABELS: Record<TextFormatStyle, string> = {
  bold: 'Gras',
  italic: 'Italique',
  boldItalic: 'Gras italique',
  underline: 'Souligné',
  strike: 'Barré',
  monospace: 'Mono',
};

const UPPER_A = 65;
const UPPER_Z = 90;
const LOWER_A = 97;
const LOWER_Z = 122;
const DIGIT_0 = 48;
const DIGIT_9 = 57;

function mapLettersAndDigits(
  text: string,
  upperOffset: number,
  lowerOffset: number,
  digitOffset?: number,
): string {
  let output = '';
  for (const char of text) {
    const code = char.codePointAt(0) as number;
    if (code >= UPPER_A && code <= UPPER_Z) {
      output += String.fromCodePoint(code + upperOffset);
    } else if (code >= LOWER_A && code <= LOWER_Z) {
      // U+1D455 (mathematical italic h) is reserved: Unicode uses U+210E.
      output += code === 104 && lowerOffset === 0x1d44e - 97
        ? 'ℎ'
        : String.fromCodePoint(code + lowerOffset);
    } else if (digitOffset !== undefined && code >= DIGIT_0 && code <= DIGIT_9) {
      output += String.fromCodePoint(code + digitOffset);
    } else {
      output += char;
    }
  }
  return output;
}

function addCombining(text: string, combining: string): string {
  return [...text].map(char => (char === '\n' || char === '\r' ? char : `${char}${combining}`)).join('');
}

export function formatText(text: string, style: TextFormatStyle): string {
  switch (style) {
    case 'bold':
      return mapLettersAndDigits(text, 0x1d400 - UPPER_A, 0x1d41a - LOWER_A, 0x1d7ce - DIGIT_0);
    case 'italic':
      return mapLettersAndDigits(text, 0x1d434 - UPPER_A, 0x1d44e - LOWER_A);
    case 'boldItalic':
      return mapLettersAndDigits(text, 0x1d468 - UPPER_A, 0x1d482 - LOWER_A);
    case 'monospace':
      return mapLettersAndDigits(text, 0x1d670 - UPPER_A, 0x1d68a - LOWER_A, 0x1d7f6 - DIGIT_0);
    case 'underline':
      return addCombining(text, '̲');
    case 'strike':
      return addCombining(text, '̶');
  }
}

export interface FormatSelectionResult {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

/** Formats only the selected range and returns the selection to restore. */
export function formatSelection(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  style: TextFormatStyle,
): FormatSelectionResult {
  if (selectionStart < 0 || selectionEnd > text.length || selectionStart >= selectionEnd) {
    return { text, selectionStart, selectionEnd };
  }
  const selected = text.slice(selectionStart, selectionEnd);
  const formatted = formatText(selected, style);
  return {
    text: text.slice(0, selectionStart) + formatted + text.slice(selectionEnd),
    selectionStart,
    selectionEnd: selectionStart + formatted.length,
  };
}
