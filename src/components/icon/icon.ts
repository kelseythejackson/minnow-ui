import { LitElement, html, nothing } from 'lit';
import { classMap } from 'lit/directives/class-map.js';
import type { PropertyValues, TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { MIRRORED_ICONS, iconTemplate, isIconName } from '../../internal/icons.js';
import type { MinnowIconName } from '../../internal/icons.js';
import { styles } from './icon.styles.js';

export { ICON_NAMES, type MinnowIconName } from '../../internal/icons.js';

/** A library registered with `registerIconLibrary()` (icon.spec.md, decision D). */
export interface MinnowIconLibrary {
  /** The URL of the SVG for a name, or `undefined` when the library has no such icon. */
  resolve(name: string): string | undefined;
  /** Changes the sanitized `<svg>` before it is shown (a class, a fill). */
  mutate?(svg: SVGSVGElement): void;
}

/** What the icon shows: nothing, a built-in, a slotted `<svg>`, or a drawing from a URL. */
type IconStatus = 'empty' | 'builtin' | 'slotted' | 'loading' | 'loaded' | 'error';

/** The built-in set's name, which a page can't register (decision D). */
const RESERVED_LIBRARY = 'minnow';

const libraries = new Map<string, MinnowIconLibrary>();

/** Connected icons with a `library`, re-resolved when that library is registered or removed. */
const libraryIcons = new Set<MinnowIcon>();

/** @internal Package-internal: makes an icon resolve its source again on the next update. */
const resolveAgain = Symbol('resolveAgain');

function refreshLibrary(name: string): void {
  for (const icon of libraryIcons) if (icon.library === name) icon[resolveAgain]();
}

/**
 * Registers an icon library under `name`, for `<minnow-icon library="name">`. Registering the same
 * name again replaces it, and icons using it resolve again. `minnow` is reserved for the built-in
 * set and throws.
 */
export function registerIconLibrary(name: string, library: MinnowIconLibrary): void {
  if (name === RESERVED_LIBRARY) {
    throw new Error(
      `minnow-icon: "${RESERVED_LIBRARY}" is the built-in set and can't be registered.`,
    );
  }
  libraries.set(name, library);
  refreshLibrary(name);
}

/** Removes the library registered under `name`, if any; icons using it wait, empty. */
export function unregisterIconLibrary(name: string): void {
  if (libraries.delete(name)) refreshLibrary(name);
}

/* ---------------------------------------------------------------------------------------------
 * Warnings, each logged once per page.
 * ------------------------------------------------------------------------------------------- */

const warned = new Set<string>();

function warnOnce(key: string, message: string): void {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`minnow-icon: ${message}`);
}

/** Libraries already being watched for the late-registration warning (decision J). */
const watchedLibraries = new Set<string>();

/** Warns once if `name` is still unregistered one second after the page has loaded. */
function watchLibrary(name: string): void {
  if (watchedLibraries.has(name)) return;
  watchedLibraries.add(name);
  const check = (): void => {
    setTimeout(() => {
      if (!libraries.has(name)) {
        warnOnce(
          `library:${name}`,
          `the icon library "${name}" isn't registered. Call registerIconLibrary("${name}", …).`,
        );
      }
    }, 1000);
  };
  if (document.readyState === 'complete') check();
  else window.addEventListener('load', check, { once: true });
}

/** @internal Package-internal, for tests: forgets the warnings already logged. */
export function resetIconWarnings(): void {
  warned.clear();
  watchedLibraries.clear();
}

/* ---------------------------------------------------------------------------------------------
 * Loading and sanitizing (icon.spec.md, Loading, sanitizing, and caching; decision D).
 * ------------------------------------------------------------------------------------------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Elements kept from a fetched file; anything else is removed with its content. */
const ALLOWED_ELEMENTS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'rect',
  'defs',
  'symbol',
  'use',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'pattern',
]);

/** A `url(…)` that points anywhere but a fragment in the same file. */
const EXTERNAL_URL = /url\(\s*(?!['"]?#)/i;

/** True for an attribute a fetched file may keep. */
function allowedAttribute(attr: Attr): boolean {
  const name = attr.name.toLowerCase();
  const value = attr.value.trim();
  if (name.startsWith('on') || name === 'style') return false;
  if (/^\s*(javascript|data|vbscript):/i.test(value) || /javascript:/i.test(value)) return false;
  if (name === 'href' || name === 'xlink:href') return value.startsWith('#');
  return !EXTERNAL_URL.test(value);
}

/** Removes everything not in the allowlist, in place. */
function sanitize(element: Element): void {
  for (const child of [...element.children]) {
    if (child.namespaceURI !== SVG_NS || !ALLOWED_ELEMENTS.has(child.localName.toLowerCase())) {
      child.remove();
    } else {
      sanitize(child);
    }
  }
  for (const attr of [...element.attributes]) {
    if (!allowedAttribute(attr)) element.removeAttributeNode(attr);
  }
}

interface TrustedTypePolicyLike {
  createHTML(input: string): unknown;
}

let parsePolicy: TrustedTypePolicyLike | null | undefined;

/**
 * The text to give `DOMParser`: through a `minnow-icon` Trusted Types policy where the platform
 * has Trusted Types (the parser is a sink), else the string. The policy passes the text through:
 * parsing as `image/svg+xml` runs nothing, and the result is sanitized before it is shown.
 */
function parserInput(text: string): string {
  if (parsePolicy === undefined) {
    const tt = (
      globalThis as {
        trustedTypes?: {
          createPolicy(name: string, rules: { createHTML(s: string): string }): unknown;
        };
      }
    ).trustedTypes;
    try {
      parsePolicy = tt
        ? (tt.createPolicy('minnow-icon', { createHTML: (s) => s }) as TrustedTypePolicyLike)
        : null;
    } catch {
      parsePolicy = null;
    }
  }
  return (parsePolicy ? parsePolicy.createHTML(text) : text) as string;
}

/** Parses and sanitizes an SVG file; `null` when it isn't one. */
function parseIcon(text: string): SVGSVGElement | null {
  const doc = new DOMParser().parseFromString(parserInput(text), 'image/svg+xml');
  const root = doc.documentElement;
  if (
    root.namespaceURI !== SVG_NS ||
    root.localName !== 'svg' ||
    doc.getElementsByTagName('parsererror').length > 0
  ) {
    return null;
  }
  sanitize(root);
  if (root.childElementCount === 0) return null;
  const svg = document.importNode(root, true) as unknown as SVGSVGElement;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('part', 'svg');
  return svg;
}

/**
 * Sanitized drawings by URL. A network failure or a server error (5xx) is forgotten, so the next
 * request tries again; a client error (4xx) or a file that isn't SVG is kept.
 */
const cache = new Map<string, Promise<SVGSVGElement | null>>();

function fetchIcon(url: string): Promise<SVGSVGElement | null> {
  let request = cache.get(url);
  if (!request) {
    request = (async () => {
      let text: string;
      try {
        const response = await fetch(url, { mode: 'cors', credentials: 'same-origin' });
        if (!response.ok) {
          if (response.status >= 500) cache.delete(url);
          return null;
        }
        text = await response.text();
      } catch {
        cache.delete(url);
        return null;
      }
      try {
        return parseIcon(text);
      } catch {
        return null;
      }
    })();
    cache.set(url, request);
  }
  return request;
}

/** Native-shaped, non-bubbling `load` and `error`, as a native `<img>` fires (decision F). */
function fireLoad(host: HTMLElement): void {
  host.dispatchEvent(new Event('load'));
}
function fireError(host: HTMLElement): void {
  host.dispatchEvent(new Event('error'));
}

/**
 * The host's role and name through `ElementInternals` (CLAUDE.md 3.3; decision B, amended
 * 2026-12-08): `img` named by `label`, or no role and no name when decorative. A module-level
 * function, so the manifest doesn't list a public `role` field (CLAUDE.md section 5, docs tooling).
 */
function setIconSemantics(internals: ElementInternals, label: string | undefined): void {
  internals.role = label === undefined ? null : 'img';
  internals.ariaLabel = label ?? null;
}

/**
 * A string attribute that reads `undefined` once removed (Lit's default gives `null`), so a removed
 * `name` or `src` is no source at all (CLAUDE.md section 5, reflected properties).
 */
const optionalString = {
  fromAttribute: (value: string | null): string | undefined => value ?? undefined,
};

/** Text that isn't only whitespace. */
const hasText = (node: Node): boolean =>
  node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '';

/**
 * One icon: a built-in by `name`, one from a registered `library`, an SVG file from `src`, or a
 * slotted `<svg>`. With `label` it is an image named by that text; without, it is decorative and
 * hidden from assistive technology. It takes no focus and does nothing when pressed. There is no
 * WAI-ARIA APG pattern for icons (icon.spec.md, APG pattern link).
 *
 * @summary Icon. Spec: src/components/icon/icon.spec.md
 *
 * @attr {string} name - A built-in icon's name, or the name a `library` resolves.
 * @attr {string} library - A library registered with `registerIconLibrary()`.
 * @attr {string} src - URL of an SVG file, fetched, sanitized, and drawn inline.
 * @attr {string} label - The icon's name, read as an image. Unset or blank: decorative.
 * @attr {boolean} mirror - Flips the icon in right-to-left. Built-in directional icons flip without it. Reflects.
 *
 * @fires {Event} load - An icon from `src` or a library was drawn. Doesn't bubble, as native.
 * @fires {Event} error - An icon from `src` or a library failed, or a built-in name is unknown. Doesn't bubble, as native.
 *
 * @slot - An inline `<svg>`, which wins over `src`, `library`, and `name`.
 *
 * @csspart base - The wrapper around the drawing.
 * @csspart svg - The drawn `<svg>` (built-in, `src`, or library).
 *
 * @cssprop --minnow-icon-size - Width and height. Default `--minnow-size-icon` (1em).
 * @cssprop --minnow-icon-color - Stroke and fill color. Default `currentColor`.
 * @cssprop --minnow-icon-stroke-width - Built-in icons' stroke, in viewBox units. Default `--minnow-stroke-width-icon` (1.5).
 * @cssprop --minnow-icon-vertical-align - Offset from the text baseline. Default `--minnow-space-icon-baseline` (-0.125em).
 */
@customElement('minnow-icon')
export class MinnowIcon extends LitElement {
  static override styles = styles;

  /** Only the first child `<svg>` is shown; other content is ignored (Slots). */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /** A built-in icon's name, or the name a `library` resolves. */
  @property({ converter: optionalString }) name?: string;

  /** A library registered with `registerIconLibrary()`. */
  @property({ converter: optionalString }) library?: string;

  /** URL of an SVG file. */
  @property({ converter: optionalString }) src?: string;

  /** The icon's name. Unset or blank: decorative. */
  @property({ converter: optionalString }) label?: string;

  /** Flips the icon in right-to-left. */
  @property({ type: Boolean, reflect: true }) mirror = false;

  protected readonly internals = this.attachInternals();

  /** The child `<svg>` shown through the slot, if any. */
  private slotted: SVGSVGElement | null = null;

  /** The drawing from `src` or a library, once loaded. */
  private drawing: SVGSVGElement | null = null;

  private status: IconStatus = 'empty';

  /** Counts source changes, so only the latest request is shown (latest wins). */
  private request = 0;

  /** Set when the source must be worked out again (children, a library, a reconnect). */
  private stale = true;

  /** An event to fire once the current update has rendered. */
  private pendingEvent: 'load' | 'error' | null = null;

  /** Resolves again only when the child `<svg>` itself changes, so `load` doesn't repeat. */
  private readonly children$ = new MutationObserver(() => {
    const svg = [...this.childNodes].find((n) => n instanceof SVGSVGElement) ?? null;
    if (svg !== this.slotted) this[resolveAgain]();
  });

  /** @internal Package-internal: resolve the source again on the next update. */
  [resolveAgain](): void {
    this.stale = true;
    this.requestUpdate();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.children$.observe(this, { childList: true });
    if (this.library !== undefined) libraryIcons.add(this);
    // A load cut off by a disconnect starts again (its result was ignored).
    if (this.status === 'loading') this[resolveAgain]();
    if (this.hasUpdated) this.syncMirrored();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.children$.disconnect();
    libraryIcons.delete(this);
    if (this.status === 'loading') this.request += 1;
  }

  /** True when `label` names the icon (blank counts as none). */
  private get named(): boolean {
    return (this.label ?? '').trim() !== '';
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('library')) {
      if (this.library !== undefined && this.isConnected) libraryIcons.add(this);
      else libraryIcons.delete(this);
    }
    if (this.stale || changed.has('name') || changed.has('library') || changed.has('src')) {
      this.stale = false;
      this.resolveSource();
    }
    setIconSemantics(this.internals, this.named ? this.label!.trim() : undefined);
    this.setState('labelled', this.named);
    this.setState('loading', this.status === 'loading');
    this.setState('error', this.status === 'error');
  }

  /** Works out which source wins (decision C) and starts loading it. */
  private resolveSource(): void {
    const children = [...this.childNodes];
    const svg = children.find((n): n is SVGSVGElement => n instanceof SVGSVGElement) ?? null;
    if (children.some((n) => (n instanceof Element && n !== svg) || hasText(n))) {
      warnOnce('content', 'only one child <svg> is shown; other content is ignored.');
    }
    const sources = [svg !== null, this.src !== undefined, this.name !== undefined];
    if (sources.filter(Boolean).length > 1) {
      warnOnce(
        'sources',
        'more than one source is set; a slotted <svg> wins, then src, then name.',
      );
    }

    this.slotted = svg;
    if (svg) {
      this.request += 1;
      this.drawing = null;
      this.status = 'slotted';
      return;
    }

    if (this.src !== undefined) {
      this.load(this.src);
    } else if (this.library !== undefined && this.name !== undefined) {
      const library = libraries.get(this.library);
      if (!library) {
        // Waits, empty, until the library is registered (decision J).
        this.request += 1;
        this.drawing = null;
        this.status = 'empty';
        watchLibrary(this.library);
        return;
      }
      let url: string | undefined;
      try {
        url = library.resolve(this.name);
      } catch {
        url = undefined;
      }
      if (url === undefined) this.fail();
      else this.load(url, library.mutate ? (svg) => library.mutate!(svg) : undefined);
    } else if (this.name !== undefined && this.library === undefined) {
      this.request += 1;
      this.drawing = null;
      if (isIconName(this.name)) {
        this.status = 'builtin';
      } else {
        warnOnce(`name:${this.name}`, `"${this.name}" isn't a built-in icon.`);
        this.fail();
      }
    } else {
      this.request += 1;
      this.drawing = null;
      this.status = 'empty';
    }
  }

  private fail(): void {
    this.request += 1;
    this.drawing = null;
    this.status = 'error';
    this.pendingEvent = 'error';
  }

  private load(url: string, mutate?: (svg: SVGSVGElement) => void): void {
    const request = ++this.request;
    this.drawing = null;
    this.status = 'loading';
    void fetchIcon(url).then((template) => {
      if (request !== this.request) return;
      let svg = template ? (template.cloneNode(true) as SVGSVGElement) : null;
      if (svg && mutate) {
        try {
          mutate(svg);
        } catch {
          svg = null;
        }
      }
      this.drawing = svg;
      this.status = svg ? 'loaded' : 'error';
      this.pendingEvent = svg ? 'load' : 'error';
      this.requestUpdate();
    });
  }

  private setState(state: string, on: boolean): void {
    try {
      if (on) this.internals.states.add(state);
      else this.internals.states.delete(state);
    } catch {
      // Custom states unsupported: styling hooks only, nothing exposed.
    }
  }

  protected override updated(): void {
    this.syncMirrored();
    const slot = this.shadowRoot!.querySelector('slot')!;
    if (this.slotted) slot.assign(this.slotted);
    else slot.assign();
    const event = this.pendingEvent;
    this.pendingEvent = null;
    if (event === 'load') fireLoad(this);
    else if (event === 'error') fireError(this);
  }

  private drawn(): TemplateResult | SVGSVGElement | typeof nothing {
    if (this.status === 'builtin' && this.name !== undefined && isIconName(this.name)) {
      return iconTemplate(this.name, { part: 'svg' });
    }
    if (this.status === 'loaded' && this.drawing) return this.drawing;
    return nothing;
  }

  /** A built-in icon is showing. */
  private get builtin(): boolean {
    return this.status === 'builtin';
  }

  /** A built-in that points along the line, so it mirrors in right-to-left (decision G). */
  private get directional(): boolean {
    return this.builtin && MIRRORED_ICONS.has(this.name as MinnowIconName);
  }

  /**
   * `:state(mirrored)`: drawn flipped. Read from the computed direction at each update and on
   * connect; the flip itself is CSS (`:host(:dir(rtl))`) and never waits for an update.
   */
  private syncMirrored(): void {
    this.setState('mirrored', (this.mirror || this.directional) && this.matches(':dir(rtl)'));
  }

  override render() {
    return html`<span
      part="base"
      class=${classMap({ builtin: this.builtin, directional: this.directional })}
      ><slot></slot>${this.drawn()}</span
    >`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-icon': MinnowIcon;
  }
}
