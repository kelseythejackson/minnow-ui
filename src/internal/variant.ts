import type { ComplexAttributeConverter } from 'lit';

/**
 * The `variant` attribute (CLAUDE.md section 6, Variants; docs/text-field-type-variant.plan.md,
 * section 3).
 *
 * A variant is appearance only. The property reflects; the default is the unattributed base
 * style, and each other value is a `:host([variant='…'])` block that sets tokens only. An unknown
 * attribute value reads as the default (as native enumerated attributes do), matches no variant
 * block, so it also looks like the default, and logs one console warning per page per element.
 */

/** Container style of a text field: Input now; Spinbutton, Combobox, and Textarea later. */
export const FIELD_VARIANTS = ['outlined', 'filled', 'underlined'] as const;

/** `outlined` (default), `filled`, or `underlined`. Appearance only. */
export type MinnowFieldVariant = (typeof FIELD_VARIANTS)[number];

/**
 * Placement of a disclosure's or accordion header's icon (accordion.spec.md, amendment P1).
 * Not a variant (it is its own axis), but it shares the unknown-value rule below.
 */
export const ICON_PLACEMENTS = ['end', 'start'] as const;

/** `end` (the default in an accordion) or `start` (the default on a standalone disclosure). */
export type MinnowIconPlacement = (typeof ICON_PLACEMENTS)[number];

/** Element and attribute names already warned about, so each pair logs once per page. */
const warned = new Set<string>();

/**
 * Logs one warning per page per element name and attribute for an unknown value of an
 * enumerated attribute: `variant` by default, or another one such as `icon-placement`.
 * Exported for tests.
 */
export function warnUnknownVariant(
  tagName: string,
  value: string,
  values: readonly string[],
  fallback: string,
  attribute = 'variant',
): void {
  const key = `${tagName} ${attribute}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(
    `<${tagName}>: unknown ${attribute} "${value}". Use ${values.map((v) => `"${v}"`).join(', ')}; ` +
      `showing "${fallback}".`,
  );
}

/** Forgets which elements were warned about. Tests only. */
export function resetVariantWarnings(): void {
  warned.clear();
}

/** The value if it is one of `values`, else `fallback`. For render code that maps a variant. */
export function resolveVariant<T extends string>(
  values: readonly T[],
  value: string | null | undefined,
  fallback: T,
): T {
  return values.includes(value as T) ? (value as T) : fallback;
}

/**
 * The attribute converter for a `variant` property, or another enumerated attribute named by
 * `attribute`. A missing attribute reads as `fallback` silently; an unknown one reads as
 * `fallback` and warns once per page for `tagName`.
 */
export function variantConverter<T extends string>(
  tagName: string,
  values: readonly T[],
  fallback: T,
  attribute = 'variant',
): ComplexAttributeConverter<T> {
  return {
    fromAttribute: (value: string | null): T => {
      if (value !== null && !values.includes(value as T)) {
        warnUnknownVariant(tagName, value, values, fallback, attribute);
      }
      return resolveVariant(values, value, fallback);
    },
    toAttribute: (value: T): string => value,
  };
}
