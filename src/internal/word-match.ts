/**
 * Word-start matching (combobox.spec.md decision C), shared by Combobox's built-in filter and
 * Command Palette's (command-palette.spec.md decision G).
 */

/** Compares ignoring case and accents ("é" matches "E"), in the page's language. */
const collator = new Intl.Collator(undefined, { sensitivity: 'base', usage: 'search' });

/** Starts of words: after whitespace or common punctuation. */
const WORD_START = /(?:^|[\s\-–—(),./&+])(?=\S)/g;

/**
 * Whether `text`, or any word in it, starts with `typed`, ignoring case and accents. Empty
 * (or all-space) `typed` matches everything.
 */
export function startsWithMatch(text: string, typed: string): boolean {
  const query = typed.trim();
  if (query === '') return true;
  for (const match of text.matchAll(WORD_START)) {
    const start = match.index + match[0].length;
    if (collator.compare(text.slice(start, start + query.length), query) === 0) return true;
  }
  return false;
}
