/**
 * Type-ahead for lists (select.spec.md, Keyboard: "Printable characters"), following the APG
 * Select-Only Combobox example. Built for Select; Menu Button is the next user (its menu items
 * use the same first-characters search). Only what Select uses is here.
 *
 * Rules:
 * - Characters typed within `timeout` ms (500) build one search string.
 * - The search starts at the item after `fromIndex` and wraps, so the current item is checked
 *   last. Matching is a case-insensitive prefix match on each item's label.
 * - If nothing matches and the string is one character repeated ("bbb"), it searches for that
 *   character alone, so repeating a key cycles through the items that start with it.
 * - If still nothing matches, the string is cleared.
 * - Items for which `isSkipped` returns true (disabled options) never match.
 *
 * Owners call `reset()` when they disconnect, which clears the pending timer.
 */
export class TypeAhead {
  private search = '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly timeout = 500) {}

  /** Whether `key` is a character that type-ahead uses (one printable character, not Space). */
  static isTypeAheadKey(event: KeyboardEvent): boolean {
    return (
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    );
  }

  /**
   * Adds `char` to the search string and returns the index of the matching item, or -1.
   * `labels` are the items' labels in order; `fromIndex` is the current item (or -1).
   */
  type(
    char: string,
    labels: readonly string[],
    fromIndex: number,
    isSkipped: (index: number) => boolean = () => false,
  ): number {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.reset(), this.timeout);
    this.search += char.toLowerCase();

    const start = fromIndex + 1;
    const order = labels.map((_, i) => (start + i) % labels.length);
    const find = (prefix: string) =>
      order.find((i) => !isSkipped(i) && labels[i].toLowerCase().startsWith(prefix)) ?? -1;

    let match = find(this.search);
    if (match < 0 && [...this.search].every((c) => c === this.search[0])) {
      match = find(this.search[0]);
    }
    if (match < 0) this.reset();
    return match;
  }

  /** Clears the search string and its timer. */
  reset(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.search = '';
  }
}
