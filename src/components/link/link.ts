import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { styles } from './link.styles.js';

/** Values accepted by `MinnowLink.current` (decision C): `aria-current`'s tokens, plus `auto`. */
export type MinnowLinkCurrent = 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'auto';

/** `aria-current`'s tokens that `current` passes on as they are. */
const CURRENT_TOKENS = new Set(['page', 'step', 'location', 'date', 'time', 'true']);

/** The kinds of hint a link can carry (decision C), in the order their text is read. */
type HintKind = 'new-tab' | 'external' | 'download';

/** Which hints apply: a new tab from `target`, external from the host, a download from `download`. */
function hintKinds(a: HTMLAnchorElement, external: boolean): HintKind[] {
  const kinds: HintKind[] = [];
  const target = (a.getAttribute('target') ?? '').trim().toLowerCase();
  if (target !== '' && !['_self', '_parent', '_top'].includes(target)) kinds.push('new-tab');
  if (external) kinds.push('external');
  if (a.hasAttribute('download')) kinds.push('download');
  return kinds;
}

/**
 * `current="auto"` (decision C): the link's URL is the page's when the origin and path match,
 * ignoring one trailing slash, the query, and the hash.
 */
function isCurrentPage(a: HTMLAnchorElement): boolean {
  if (!a.hasAttribute('href')) return false;
  let url: URL;
  try {
    url = new URL(a.href);
  } catch {
    return false;
  }
  const trim = (path: string) => (path.length > 1 ? path.replace(/\/$/, '') : path);
  return url.origin === location.origin && trim(url.pathname) === trim(location.pathname);
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** The icon's strokes, on a 16-unit grid. */
function iconPaths(icon: HintKind): SVGPathElement[] {
  const d = {
    'new-tab': [
      'M9 2.5h4.5V7',
      'M13.5 2.5 7.5 8.5',
      'M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3',
    ],
    external: ['M4.5 11.5l7-7', 'M5.5 4.5h6v6'],
    download: ['M8 2.5v8', 'M4.5 7 8 10.5 11.5 7', 'M2.5 13.5h11'],
  }[icon];
  return d.map((path) => {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', path);
    return p;
  });
}

/**
 * The hint span appended to the `<a>` (decision D). Styled through CSSOM properties, not a
 * stylesheet: the visually hidden text must win over any author rule (as the
 * `mn-visually-hidden` utility does with `!important`), inline styles do, and writing them
 * through `element.style` is allowed under a Content Security Policy that blocks `style`
 * attributes. The icon reads its size from `--minnow-link-icon-size`.
 */
function createHint(): HTMLElement {
  const hint = document.createElement('span');
  hint.dataset.minnowLinkHint = '';
  hint.style.whiteSpace = 'nowrap';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  Object.assign(svg.style, {
    display: 'inline-block',
    inlineSize: 'var(--minnow-link-icon-size, var(--minnow-size-icon-inline))',
    blockSize: 'var(--minnow-link-icon-size, var(--minnow-size-icon-inline))',
    marginInlineStart: 'var(--minnow-link-icon-gap, var(--minnow-space-icon-inline))',
  });
  const text = document.createElement('span');
  text.dataset.minnowLinkHintText = '';
  // The visually hidden technique (1px box, clipped), as the mn-visually-hidden utility.
  Object.assign(text.style, {
    position: 'absolute',
    inlineSize: '1px',
    blockSize: '1px',
    margin: '-1px',
    padding: '0',
    border: '0',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  });
  hint.append(svg, text);
  return hint;
}

/** The no-link warning is logged once per page, not once per element (as Card's). */
const warned = { noLink: false };

function warnNoLink(el: HTMLElement): void {
  if (warned.noLink) return;
  warned.noLink = true;
  console.warn(
    '<minnow-link> needs exactly one <a href> child; it adds nothing to anything else.',
    el,
  );
}

/**
 * A native link with what a plain `<a href>` lacks (link.spec.md decisions A–D): it tells people
 * when the link opens a new tab, goes to another site, or downloads a file, and it marks the
 * current page. It wraps the author's own `<a href>`, which stays a real light-DOM link: in
 * `document.links`, and working before (or without) JavaScript.
 *
 * @summary Link. Spec: src/components/link/link.spec.md
 *
 * @slot - The author's `<a href>`, its one element child.
 *
 * @attr {'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'auto'} current - Sets `aria-current` on the link; `auto` sets `page` when the link's URL is the page's. Reflects.
 * @attr {boolean} external - The link goes to another site: an icon and a hint. Reflects.
 * @attr {string} file-info - Download details added to the download hint, such as "PDF, 2 MB".
 * @attr {string} new-tab-label - The hint for a link that opens a new tab. Default: the locale's `opensInNewTab` term ("(opens in a new tab)" in English).
 * @attr {string} external-label - The hint for an external link. Default: the locale's `externalSite` term ("(external site)" in English).
 * @attr {string} download-label - The hint for a download link, before `file-info`. Default: the locale's `download` term ("(download)" in English).
 * @prop {HTMLAnchorElement | null} link - The wrapped `<a>`. Read-only.
 *
 * @csspart base - The inline wrapper around the link.
 *
 * @cssprop --minnow-link-color - Link text and underline; LinkText in forced colors. Falls back to `--minnow-color-link`.
 * @cssprop --minnow-link-color-visited - Visited links (color only); VisitedText in forced colors. Falls back to `--minnow-color-link-visited`.
 * @cssprop --minnow-link-color-hover - Hovered links. Falls back to `--minnow-color-link`.
 * @cssprop --minnow-link-color-current - The current page's link; LinkText in forced colors. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-link-underline-thickness - The underline. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-link-underline-thickness-hover - The underline on hover. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-link-underline-offset - The underline's distance from the text. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-link-icon-size - The new-tab, external, and download icons. Falls back to `--minnow-size-icon-inline` (0.875em).
 * @cssprop --minnow-link-icon-gap - The space before the icon. Falls back to `--minnow-space-icon-inline` (0.25em).
 * @cssprop --minnow-link-focus-ring-color - Keyboard focus; CanvasText in forced colors. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-link-focus-ring-width - Its width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-link-focus-ring-offset - Its offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-link')
export class MinnowLink extends LitElement {
  static override styles = styles;

  /** Sets `aria-current` on the link; `auto` sets `page` when the URL matches (decision C). */
  @property({ reflect: true }) current?: MinnowLinkCurrent;

  /** The link goes to another site (decision C). */
  @property({ type: Boolean, reflect: true }) external = false;

  /** Download details added to the download hint, such as "PDF, 2 MB" (decision C). */
  @property({ attribute: 'file-info' }) fileInfo?: string;

  /** The hint for a link that opens a new tab (decision F). */
  @property({ attribute: 'new-tab-label' }) newTabLabel?: string;

  /** The hint for an external link (decision F). */
  @property({ attribute: 'external-label' }) externalLabel?: string;

  /** The hint for a download link, before `file-info` (decision F). */
  @property({ attribute: 'download-label' }) downloadLabel?: string;

  /** Built-in text in the element's language (docs/localization.spec.md). */
  private readonly localize = new LocalizeController(this);

  /** The wrapped `<a>`: the one `<a>` element child, or null when there is none or more than one. */
  get link(): HTMLAnchorElement | null {
    const anchors = [...this.children].filter(
      (c): c is HTMLAnchorElement => c instanceof HTMLAnchorElement,
    );
    return anchors.length === 1 ? anchors[0] : null;
  }

  /** Re-runs `current="auto"`'s match, for apps that route with `pushState` (decision C). */
  checkCurrent(): void {
    this.sync();
  }

  /** The `<a>` Minnow last wrote to, so its writes can be taken back when it changes. */
  private written: HTMLAnchorElement | null = null;

  /** Whether `aria-current` on `written` is Minnow's (an author's own value is left alone). */
  private wroteCurrent = false;

  /** The link's children or the `<a>`'s attributes changed: sync again. */
  private readonly observer = new MutationObserver(() => this.sync());

  private readonly handleLocation = (): void => this.sync();

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'target', 'download', 'aria-current'],
    });
    window.addEventListener('popstate', this.handleLocation);
    window.addEventListener('hashchange', this.handleLocation);
    // A reconnected link renders nothing new, so updated() wouldn't run: write again here.
    this.sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    window.removeEventListener('popstate', this.handleLocation);
    window.removeEventListener('hashchange', this.handleLocation);
    this.release();
  }

  protected override updated(): void {
    this.sync();
  }

  /**
   * Writes what decisions C and D name onto the `<a>`, and nothing else: `aria-current` while
   * `current` applies, and the hint span while a hint applies. Both are taken back when they stop
   * applying, or when the `<a>` is replaced.
   */
  private sync(): void {
    const a = this.link;
    if (a !== this.written) this.release();
    if (!a) {
      if (this.isConnected && this.children.length > 0) warnNoLink(this);
      return;
    }
    this.written = a;
    this.syncCurrent(a);
    this.syncHint(a);
    // Our own writes queue records; drop them so they don't sync again.
    this.observer.takeRecords();
  }

  /** `aria-current` from `current` (decision C); `auto` matches the page's URL. */
  private syncCurrent(a: HTMLAnchorElement): void {
    const value =
      this.current === 'auto'
        ? isCurrentPage(a)
          ? 'page'
          : null
        : this.current && CURRENT_TOKENS.has(this.current)
          ? this.current
          : null;
    if (value) {
      if (a.getAttribute('aria-current') !== value) a.setAttribute('aria-current', value);
      this.wroteCurrent = true;
    } else if (this.wroteCurrent) {
      a.removeAttribute('aria-current');
      this.wroteCurrent = false;
    }
  }

  /** The hint span: an icon and hidden text, inside the `<a>` as its last child (decision D). */
  private syncHint(a: HTMLAnchorElement): void {
    const kinds = hintKinds(a, this.external);
    const texts = kinds.map((kind) =>
      kind === 'new-tab'
        ? (this.newTabLabel ?? this.localize.term('opensInNewTab'))
        : kind === 'external'
          ? (this.externalLabel ?? this.localize.term('externalSite'))
          : this.fileInfo
            ? `${this.downloadLabel ?? this.localize.term('download')} (${this.fileInfo})`
            : (this.downloadLabel ?? this.localize.term('download')),
    );
    let hint = a.querySelector<HTMLElement>(':scope > [data-minnow-link-hint]');
    if (texts.length === 0) {
      hint?.remove();
      return;
    }
    if (!hint) hint = createHint();
    if (hint !== a.lastElementChild || a.lastChild !== hint) a.append(hint);
    // One icon, the most specific: download, then external, then new tab.
    const icon = kinds.includes('download')
      ? 'download'
      : kinds.includes('external')
        ? 'external'
        : 'new-tab';
    const svg = hint.querySelector('svg')!;
    if (svg.dataset.icon !== icon) {
      svg.dataset.icon = icon;
      svg.replaceChildren(...iconPaths(icon));
    }
    // The arrows point toward the inline end, so they mirror in right-to-left; the download
    // arrow points down and doesn't. Direction is read on each sync.
    const mirror = icon !== 'download' && getComputedStyle(a).direction === 'rtl';
    const transform = mirror ? 'scaleX(-1)' : '';
    if (svg.style.transform !== transform) svg.style.transform = transform;
    const text = hint.querySelector<HTMLElement>('[data-minnow-link-hint-text]')!;
    const words = ` ${texts.join(' ')}`;
    if (text.textContent !== words) text.textContent = words;
  }

  /** Takes back Minnow's writes from the `<a>` it last wrote to. */
  private release(): void {
    const a = this.written;
    if (!a) return;
    a.querySelector(':scope > [data-minnow-link-hint]')?.remove();
    if (this.wroteCurrent) a.removeAttribute('aria-current');
    this.wroteCurrent = false;
    this.written = null;
  }

  override render() {
    return html`<span part="base"><slot></slot></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-link': MinnowLink;
  }
}
