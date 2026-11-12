## Summary

<!-- What changed and why. Link the component spec (src/components/<name>/<name>.spec.md) if this is a component PR. -->

## Definition of done and PR checklist (CLAUDE.md section 8)

A component is done when all 10 stages meet their criteria and this checklist passes:

- [ ] Spec links the APG pattern; deviations are listed with reasons
- [ ] Semantics follow the placement rule; no unnecessary ARIA
- [ ] Every APG key is implemented and tested
- [ ] Focus is visible, never lost, and restored where required
- [ ] axe passes for every state and variant in Chromium, Firefox, WebKit
- [ ] Screen reader results recorded for the full matrix
- [ ] Only tokens in styles; parts documented; forced-colors, RTL, reduced motion checked
- [ ] Works in plain HTML with no framework; form behavior tested if applicable
- [ ] JSDoc complete; manifest regenerated; docs page has examples for all states
- [ ] No breaking change to public API, parts, or tokens without a changelog entry
- [ ] Section 5 updated with any new difficulty
