/**
 * Description controller (tooltip.spec.md, "Description controller"). Links a trigger's
 * focusable element to a description element with `ariaDescribedByElements`, across shadow
 * roots. Built for Tooltip; reused later by any component that describes another element
 * (Select, Combobox, form-error messages). Only what Tooltip uses is here.
 *
 * Scope rule (MDN, "Reflected element reference scope"): a reference may point to an element in
 * the same tree or an ancestor tree, never into a child or sibling shadow root. The description
 * element must therefore be in the trigger host's tree (or an ancestor of it), and the reference
 * is set on the trigger's inner focusable element, pointing outward.
 */

/**
 * Package-internal hook. A component whose focusable element is inside its shadow root
 * implements this symbol-keyed method to return the element that should carry the description
 * (Button: its inner `<button>`; Checkbox: its inner `<input>`), or several elements when one
 * description belongs to each (Multi-Thumb Slider: both thumbs, its spec decision K). Not
 * public API.
 */
export const descriptionTarget = Symbol('minnow.descriptionTarget');

interface DescriptionTargetProvider {
  [descriptionTarget](): Element | readonly Element[] | null;
}

/** Every element that should carry a description for `trigger` (empty before it renders). */
export function resolveDescriptionTargets(trigger: Element): Element[] {
  const provider = trigger as Partial<DescriptionTargetProvider>;
  if (typeof provider[descriptionTarget] !== 'function') return [trigger];
  const result = provider[descriptionTarget]();
  if (!result) return [];
  return Array.isArray(result) ? [...(result as readonly Element[])] : [result as Element];
}

/** The (first) element that should carry a description for `trigger`. */
export function resolveDescriptionTarget(trigger: Element): Element | null {
  return resolveDescriptionTargets(trigger)[0] ?? null;
}

/** Whether element reflection for descriptions is available (every target browser today). */
const reflectionSupported = (target: Element) => 'ariaDescribedByElements' in target;

/**
 * Adds `description` to each of the trigger's description targets, keeping existing
 * descriptions. Returns the targets it was added to (for `removeDescription`), empty if the
 * trigger has none yet (for example a component that has not rendered).
 */
export function addDescriptionToAll(trigger: Element, description: Element): Element[] {
  const targets = resolveDescriptionTargets(trigger);
  for (const target of targets) {
    if (reflectionSupported(target)) {
      const current = target.ariaDescribedByElements ?? [];
      if (!current.includes(description)) {
        target.ariaDescribedByElements = [...current, description];
      }
    } else {
      // Fallback (decision K): a string description where reflection is unsupported.
      target.ariaDescription = description.textContent?.trim() || null;
    }
  }
  return targets;
}

/**
 * Adds `description` like `addDescriptionToAll()`, returning the first target, or `null` if
 * there is none yet.
 */
export function addDescription(trigger: Element, description: Element): Element | null {
  return addDescriptionToAll(trigger, description)[0] ?? null;
}

/** Removes only `description` from `target`, leaving any other descriptions in place. */
export function removeDescription(target: Element, description: Element): void {
  if (reflectionSupported(target)) {
    const remaining = (target.ariaDescribedByElements ?? []).filter((e) => e !== description);
    target.ariaDescribedByElements = remaining.length ? remaining : null;
  } else {
    target.ariaDescription = null;
  }
}
