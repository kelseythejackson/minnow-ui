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

/** Element names already warned about, so each logs once per page. */
const warned = new Set<string>();

/** Logs one warning per page per element name for an unknown variant. Exported for tests. */
export function warnUnknownVariant(
  tagName: string,
  value: string,
  values: readonly string[],
  fallback: string,
): void {
  if (warned.has(tagName)) return;
  warned.add(tagName);
  console.warn(
    `<${tagName}>: unknown variant "${value}". Use ${values.map((v) => `"${v}"`).join(', ')}; ` +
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
 * The attribute converter for a `variant` property. A missing attribute reads as `fallback`
 * silently; an unknown one reads as `fallback` and warns once per page for `tagName`.
 */
export function variantConverter<T extends string>(
  tagName: string,
  values: readonly T[],
  fallback: T,
): ComplexAttributeConverter<T> {
  return {
    fromAttribute: (value: string | null): T => {
      if (value !== null && !values.includes(value as T)) {
        warnUnknownVariant(tagName, value, values, fallback);
      }
      return resolveVariant(values, value, fallback);
    },
    toAttribute: (value: T): string => value,
  };
}
