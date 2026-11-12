/**
 * Whether an element is disabled by an ancestor `<fieldset disabled>`, ignoring the element's
 * own `disabled` attribute. Follows the HTML rule: descendants of a disabled fieldset are
 * disabled, except those inside that fieldset's first `<legend>` child.
 *
 * Form-associated components use this instead of storing the `formDisabledCallback`
 * argument, because the platform's value also includes the host's own `disabled` attribute.
 * Lit reflects that attribute after `render()`, so a callback fired by the reflection would
 * arrive too late for the current render and be dropped. Compute this in `willUpdate()` and
 * call `requestUpdate()` from `formDisabledCallback()` instead.
 */
export function isDisabledByFieldset(element: Element): boolean {
  for (
    let fieldset = element.parentElement?.closest('fieldset');
    fieldset;
    fieldset = fieldset.parentElement?.closest('fieldset')
  ) {
    if (!fieldset.disabled) continue;
    const legend = fieldset.querySelector(':scope > legend');
    if (!legend?.contains(element)) return true;
  }
  return false;
}
