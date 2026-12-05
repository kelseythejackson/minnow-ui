# Test checklist

Tests live in `src/components/<name>/<name>.test.ts` and run in Chromium, Firefox, and WebKit
(`npm test`). Each audit finding that changes code gets at least one test that would have failed
before the fix. CLAUDE.md section 5's testing row lists engine quirks; read it before writing
tests that use the keyboard, the mouse, media emulation, or colors.

## Unit

- [ ] Registers: `customElements.get('minnow-<name>')` is the class.
- [ ] Every property: default value, attribute ↔ property mapping, reflection (or none).
- [ ] Every enum value renders its own look; an unknown value falls back and warns once;
      aliases render the same as their short names.
- [ ] Read-only properties can't be set (or setting is ignored).
- [ ] Every custom event: fires on the user action (real `sendMouse` / `sendKeys`), with the
      right `detail`, `bubbles`, `composed`, `cancelable`; doesn't fire for code changes or
      while disabled.
- [ ] Native parity, compared with the native element in the same engine where engines differ:
  - [ ] `preventDefault()` on the trigger in a page listener cancels the action (on the
        element, and on an ancestor).
  - [ ] A stopped (`stopPropagation`) trigger still acts.
  - [ ] `el.click()` acts, synchronously, with one `click` reaching page listeners.
  - [ ] `<label for>` focuses and activates.
  - [ ] Page listeners see each native event once (`click`, `focus`, `blur`, `keydown`).
- [ ] Form: value in `new FormData(form)`, reset, restore, `<fieldset disabled>`, Enter /
      implicit submission, validity messages anchored to the visible control.
- [ ] Slots: empty adornment containers hidden; state right on first paint (insert and check
      before `slotchange`).
- [ ] Tokens: a component token wins over the fallback; the private variant property doesn't
      beat an author's component token on the element.
- [ ] Sizes: computed `min-block-size`, padding, and font size per step; the smallest step still
      measures 24×24 or more.

## Accessibility

- [ ] axe passes for every state and every variant, size, and boolean appearance attribute
      (one entry each in the axe states list).
- [ ] Name, role, and state: Chromium's tree via CDP; `aria-current`, `aria-valuetext`,
      `aria-posinset`, `aria-setsize`, and `aria-sort` are asserted in the DOM instead (CDP
      doesn't report them).
- [ ] One test per row of the APG keyboard table, with real key events.
- [ ] Focus: `el.focus()` reaches the main control; Tab order; focus moves to the documented
      target when content closes or is removed; `:focus-visible` ring with 3:1 contrast.
- [ ] Contrast: text 4.5:1 and non-text 3:1 for every state and variant, computed from the
      rendered colors (set the motion duration to `0s` first, so transitions don't hide the new
      color).
- [ ] Forced colors (where the engine supports emulation): edges visible, `box-shadow: none`,
      state not shown by color alone.
- [ ] Right-to-left: adornments and arrows mirror.
- [ ] Reduced motion: durations 0s or motion swapped for a fade.
- [ ] Stage 9 manual pass still to do: NVDA + Firefox, VoiceOver + Safari, one mobile pairing.

## Habits that keep the suite reliable

- Compare strings, numbers, or booleans, never DOM nodes (a failing node comparison stalls the
  file with no report). Join several values into one string to assert them together.
- Load `tokens.css` once per file when sizes or colors come from tokens.
- Aim `sendMouse` at an element's centre and wait two frames after it.
- Raise `this.timeout()` for tests that wait on real timers near mocha's 2s.
- A behavior that differs by engine is asserted as native parity, not as one hard-coded result.
