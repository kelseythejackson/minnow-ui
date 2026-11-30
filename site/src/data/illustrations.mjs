// Geometry for the docs site's line-art illustrations, in a 120 x 80 box. Drawn in the "offset
// fill" style (Figma: Explorations, "Chosen: Search first, offset fill"): an outline over a flat
// fill moved 5 px down and right.
//
//   shapes  closed surfaces, filled with --docs-illustration-fill
//   key     the part that carries the component's state, filled with --docs-illustration-fill-strong
//   lines   open strokes
//   onKey   strokes drawn over the key part
//   eye     [cx, cy] of a filled dot (the minnow's eye)
//
// Illustrations are decorative: Illustration.astro renders them aria-hidden.

export const illustrations = {
  button: {
    shapes: [],
    key: ['<rect x="18" y="24" width="84" height="32" rx="7"/>'],
    lines: [],
    onKey: ['<path d="M40 40h40"/>'],
  },
  'menu-button': {
    shapes: ['<rect x="30" y="30" width="60" height="44" rx="6"/>'],
    key: ['<rect x="30" y="6" width="44" height="18" rx="5"/>'],
    lines: ['<path d="M62 13l4 4 4-4"/>', '<path d="M40 52h36"/>', '<path d="M40 63h28"/>'],
    onKey: ['<path d="M38 15h18"/>', '<path d="M38 41h40"/>'],
  },
  'copy-button': {
    shapes: ['<rect x="30" y="8" width="44" height="52" rx="6"/>'],
    key: ['<rect x="46" y="20" width="44" height="52" rx="6"/>'],
    lines: [],
    onKey: ['<path d="M57 47l7 7 15-16"/>'],
  },
  checkbox: {
    shapes: [],
    key: ['<rect x="20" y="24" width="32" height="32" rx="6"/>'],
    lines: ['<path d="M62 36h38"/>', '<path d="M62 46h26"/>'],
    onKey: ['<path d="M28 40l6 6 11-13"/>'],
  },
  switch: {
    shapes: ['<rect x="22" y="22" width="76" height="36" rx="18"/>'],
    key: ['<circle cx="80" cy="40" r="12"/>'],
    lines: [],
    onKey: [],
  },
  select: {
    shapes: [
      '<rect x="14" y="8" width="92" height="22" rx="6"/>',
      '<rect x="14" y="36" width="92" height="38" rx="9"/>',
    ],
    key: ['<rect x="20" y="42" width="80" height="13" rx="4"/>'],
    lines: ['<path d="M88 16l4 4 4-4"/>', '<path d="M28 64h36"/>'],
    onKey: ['<path d="M28 48.5h34"/>'],
  },
  tabs: {
    shapes: ['<rect x="14" y="26" width="92" height="46" rx="6"/>'],
    key: ['<rect x="14" y="10" width="32" height="16" rx="4"/>'],
    lines: [
      '<path d="M54 18h18"/>',
      '<path d="M82 18h18"/>',
      '<path d="M26 42h56"/>',
      '<path d="M26 54h38"/>',
    ],
    onKey: ['<path d="M22 18h16"/>'],
  },
  accordion: {
    shapes: ['<rect x="16" y="8" width="88" height="64" rx="6"/>'],
    key: ['<rect x="16" y="26" width="88" height="28"/>'],
    lines: [
      '<path d="M24 14l4 4 4-4"/>',
      '<path d="M38 17h44"/>',
      '<path d="M24 62l4 4 4-4"/>',
      '<path d="M38 65h36"/>',
    ],
    onKey: ['<path d="M24 34l4 4 4-4"/>', '<path d="M38 37h48"/>', '<path d="M38 46h30"/>'],
  },
  disclosure: {
    shapes: ['<rect x="36" y="34" width="66" height="38" rx="6"/>'],
    key: [],
    lines: [
      '<path d="M20 18l6 6 6-6"/>',
      '<path d="M40 21h58"/>',
      '<path d="M44 46h46"/>',
      '<path d="M44 58h30"/>',
    ],
    onKey: [],
  },
  tooltip: {
    shapes: [
      '<path d="M26 8h68a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H66l-6 7-6-7H26a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z"/>',
    ],
    key: ['<rect x="40" y="52" width="40" height="20" rx="5"/>'],
    lines: ['<path d="M34 22h52"/>'],
    onKey: [],
  },
  dialog: {
    shapes: ['<rect x="8" y="8" width="104" height="64" rx="6" stroke-dasharray="4 4"/>'],
    key: ['<rect x="28" y="18" width="64" height="44" rx="6"/>'],
    lines: ['<path d="M36 30h30"/>', '<path d="M36 40h40"/>', '<path d="M80 26l6 6M86 26l-6 6"/>'],
    onKey: ['<rect x="62" y="48" width="22" height="8" rx="3"/>'],
  },
  alert: {
    shapes: ['<rect x="10" y="24" width="100" height="32" rx="6"/>'],
    key: ['<circle cx="26" cy="40" r="7"/>'],
    lines: ['<path d="M42 35h44"/>', '<path d="M42 45h56"/>'],
    onKey: ['<path d="M26 37v4"/>'],
  },
  'alert-dialog': {
    shapes: ['<rect x="8" y="8" width="104" height="64" rx="6" stroke-dasharray="4 4"/>'],
    key: ['<rect x="26" y="16" width="68" height="48" rx="6"/>'],
    lines: ['<path d="M34 28h34"/>', '<path d="M34 38h48"/>'],
    onKey: [
      '<rect x="34" y="48" width="20" height="8" rx="3"/>',
      '<rect x="60" y="48" width="24" height="8" rx="3"/>',
    ],
  },
  breadcrumb: {
    shapes: [],
    key: ['<rect x="82" y="30" width="28" height="20" rx="4"/>'],
    lines: [
      '<path d="M10 40h18"/>',
      '<path d="M34 36l4 4-4 4"/>',
      '<path d="M46 40h18"/>',
      '<path d="M70 36l4 4-4 4"/>',
    ],
    onKey: ['<path d="M88 40h16"/>'],
  },
  meter: {
    shapes: ['<rect x="12" y="34" width="96" height="12" rx="6"/>'],
    key: ['<rect x="12" y="34" width="58" height="12" rx="6"/>'],
    lines: ['<path d="M12 22h36"/>'],
    onKey: [],
  },
  card: {
    shapes: ['<rect x="28" y="6" width="64" height="68" rx="8"/>'],
    key: ['<path d="M36 6h48a8 8 0 0 1 8 8v16H28V14a8 8 0 0 1 8-8z"/>'],
    lines: ['<path d="M36 42h34"/>', '<path d="M36 52h46"/>', '<path d="M36 62h26"/>'],
    onKey: [],
  },
  theming: {
    shapes: [
      '<rect x="16" y="32" width="40" height="40" rx="8"/>',
      '<rect x="40" y="20" width="40" height="40" rx="8"/>',
    ],
    key: ['<rect x="64" y="8" width="40" height="40" rx="8"/>'],
    lines: [],
    onKey: ['<circle cx="84" cy="28" r="8"/>'],
  },
  accessibility: {
    shapes: [
      '<rect x="10" y="16" width="24" height="22" rx="5"/>',
      '<rect x="40" y="16" width="24" height="22" rx="5"/>',
      '<rect x="10" y="44" width="100" height="22" rx="5"/>',
    ],
    key: ['<rect x="70" y="16" width="40" height="22" rx="5"/>'],
    lines: ['<path d="M47 27h10"/>', '<path d="M17 27h10"/>', '<path d="M40 55h40"/>'],
    onKey: ['<path d="M82 27h16"/>'],
  },
  minnow: {
    shapes: ['<path d="M18 40C32 22 62 22 80 40C62 58 32 58 18 40Z"/>'],
    key: ['<path d="M80 40L100 26L96 40L100 54Z"/>'],
    lines: ['<path d="M28 40H70" stroke-dasharray="4 4"/>'],
    onKey: [],
    eye: [30, 35],
  },
  planned: {
    shapes: [],
    key: [],
    lines: ['<rect x="28" y="10" width="64" height="60" rx="8" stroke-dasharray="5 5"/>'],
    onKey: [],
  },
};
