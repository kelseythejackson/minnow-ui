/**
 * Form actions for form-associated custom elements whose native control lives in a shadow
 * root and therefore has no form owner (CLAUDE.md section 5, Button row).
 *
 * Shared by components that submit or reset their form: Button now, and text-entry
 * components that handle Enter themselves.
 */

/**
 * Submits the element's form like a native submit button would, including validation and the
 * `submit` event. When `name` is non-empty, `name=value` is added to the form data for this
 * submission only, by setting the element's form value around `requestSubmit()`.
 *
 * Limits (see button.spec.md, Flagged risks): `SubmitEvent.submitter` is `null`, and `form*`
 * attribute overrides are not supported.
 *
 * @param internals The element's `ElementInternals`. The entry name comes from the host's
 *   `name` attribute, so `name` must be reflected to that attribute.
 */
export function submitForm(internals: ElementInternals, name: string, value: string): void {
  const form = internals.form;
  if (!form) return;

  const includeValue = name !== '';
  if (includeValue) internals.setFormValue(value);
  try {
    form.requestSubmit();
  } finally {
    if (includeValue) internals.setFormValue(null);
  }
}

/** Resets the element's form like a native reset button would. */
export function resetForm(internals: ElementInternals): void {
  internals.form?.reset();
}
