# `minnow-video` specification

**Status:** Stage 1–2 draft, 2026-12-03. Decisions A–L await a reviewer; nothing is built.
**Mockup:** Figma file `3k4cr3KEEKRXvJGkdKIYk5`, page "Video – spec mockup" (rows 01–08 and a summary).
**Approval:** none yet (required before Stage 3).
**Requested:** 2026-12-03 ("spec out a video web component … how multiple videos become a
playlist … do not add it to the backlog"). **Not in the backlog** (`docs/backlog.md`, CLAUDE.md
section 9), at the requester's instruction.

> **Conflict to flag (CLAUDE.md section 1, Non-goals).** "Re-implementing a native element that
> already behaves consistently and needs no extra features" is a non-goal, and Video is not on the
> exceptions list (Link, Table, Input, Textarea, Progress, File Upload). This spec names the gap it
> fills over a native `<video controls>` (section "The gap over a native video") so a reviewer can
> decide. **If approved, section 1 needs a dated exception for Video before Stage 3.** This draft
> does not edit CLAUDE.md.

Nothing in this draft was **measured**. Engine behavior stated from sources or prior knowledge is
marked **verify** until Stage 1's measurements are done with Playwright in Chromium, Firefox, and
WebKit (and on iOS Safari by hand, since Playwright's WebKit is not iOS).

## APG pattern link

- **No APG pattern.** The [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) has no
  media player. As Card, Comparison, and Progress do (CLAUDE.md 3.1), this spec links the patterns
  its parts follow and lists what it does not do.
- **Parts and the patterns they follow:**
  - Play / pause, mute, captions, full screen, transcript, skip buttons:
    [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) (toggle buttons for mute and
    captions use `aria-pressed`; play / pause changes its name instead, as APG allows).
  - Seek and volume: [Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/), on a native
    `<input type="range">` (Minnow's Slider, `slider.spec.md`, and `src/internal/range.ts`).
  - Settings (speed, captions language, caption size, audio description, chapters):
    [Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) with a submenu per
    setting, each of `menuitemradio` items (Minnow's Menu Button and Menubar's `minnow-menu`). Five
    flat radio groups in one menu were too tall above a 540px video (found in the Figma mockup).
  - Transcript: [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).
  - Playlist list: a native list of buttons with `aria-current` (decision I); APG
    [Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) is the alternative.
  - Status messages (shortcut feedback, "Now playing"): Minnow's live-region rule from Copy Button
    and Alert.
- **WCAG 2.2 success criteria this component is built around:** 1.2.1, 1.2.2 (captions), 1.2.3 and
  1.2.5 (audio description), 1.2.8 (transcript, AAA, offered), 1.4.2 (audio control), 1.4.3 and
  1.4.11 (contrast of controls over video), 1.4.4 (caption text resizes), 1.4.10 (reflow), 2.1.1
  (keyboard), 2.1.4 (character key shortcuts), 2.2.2 (pause, stop, hide), 2.4.7 and 2.4.13
  (focus visible), 2.5.8 (target size; Loft uses 44px), 3.2.5 (change on request: no
  auto-advance by default), 4.1.2 (name, role, value).
- **References to read in Stage 1:**
  [HTML, media elements](https://html.spec.whatwg.org/multipage/media.html),
  [WebVTT](https://www.w3.org/TR/webvtt1/),
  [MDN, `<video>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video),
  [MDN, Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API),
  [WAI, Making audio and video media accessible](https://www.w3.org/WAI/media/av/), and Able
  Player (an accessible open-source player) for prior art on transcripts and description tracks.

## What exists (to measure in Stage 1)

- **A native `<video controls>`** gives play / pause, seek, volume, full screen, captions (from
  `<track kind="captions">`), and picture-in-picture in most engines. Each engine draws and
  labels its own controls, and they differ (**verify** each item below):
  - Keyboard: which keys work, and whether they need focus on the video or on a control.
    Firefox's controls are reachable by Tab; Chromium's and Safari's partly.
  - Caption rendering and styling: `::cue` allows only a few properties (color, background,
    font); Safari honors the OS caption preferences, the others don't.
  - Caption menu: Chromium shows one only with more than one track (**verify**).
  - Seek value text: what each engine's slider announces.
  - Localization: follows the browser's language, not the page's.
  - Control colors and sizes: not themeable; some targets below 44px.
- **What no engine does:** voice a `kind="descriptions"` text track; offer a transcript; play a
  list of videos; show chapters from `kind="chapters"`; remember a viewer's caption choice
  across videos.
- **Platform rules that shape the design:**
  - Autoplay with sound is blocked by every engine; muted autoplay is allowed.
  - iPhone Safari: no Fullscreen API on elements (only `video.webkitEnterFullscreen()`, which
    shows the native player); `volume` is read-only (always 1); inline play needs `playsinline`
    (**verify**, iPadOS differs).
  - Firefox: no picture-in-picture API for pages (its own toggle only) (**verify**).
  - Media events (`play`, `pause`, `timeupdate`, …) don't bubble and aren't composed.
  - The HTML parser keeps `<source>` and `<track>` anywhere in body, but they only work as
    children of a media element (**verify** that a `<video>` inside a custom element is parsed
    normally; it should be, since a custom element is an ordinary element to the parser).
- **In Minnow already:** Button, Slider and the range model (`src/internal/range.ts`), Menu
  Button with `menuitemradio`, Disclosure and the open contract, Progress (ring, for buffering),
  Alert, Copy Button's live-region rule, the locale registry (`src/internal/localize.ts`), Link's
  and Table's light-DOM wrapping rules, Carousel's `cause` rule for timed actions.

## The gap over a native video

| Gap                      | Native `<video controls>`                                                         | What Minnow adds                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Same controls everywhere | Each engine's own controls, keys, names, and sizes                                | One control bar: native buttons and ranges, 44px targets, the same keys in every engine                             |
| Themeable                | Not stylable                                                                      | Tokens and parts, light, dark, and forced colors                                                                    |
| Localized                | The browser's language                                                            | The page's language through the locale registry                                                                     |
| Spoken seek position     | Varies; often a bare number or percentage                                         | `aria-valuetext` "1 minute 23 seconds of 4 minutes 56 seconds"                                                      |
| Captions people can read | `::cue` only; controls can cover cues; no size choice except Safari's OS settings | Cues drawn above the controls, resizable from a settings menu, contrast from tokens (decision D)                    |
| Audio description        | A `descriptions` track is ignored                                                 | Text descriptions read through a polite live region; or a described version switched in place (decision F)          |
| Transcript               | None                                                                              | A transcript slot with a disclosure button in the bar (decision G)                                                  |
| Chapters                 | `kind="chapters"` is ignored                                                      | Chapter marks on the seek bar, chapter names in its value text, a chapter menu (decision H)                         |
| Playlists                | None                                                                              | `<minnow-video-playlist>`: several videos become one player with a list, next and previous, and opt-in auto-advance |
| Remembered preferences   | None                                                                              | Captions on/off, language, size, and speed carried across videos and visits (decision K)                            |
| Safe autoplay            | Allowed muted, ignores reduced motion                                             | Autoplay only muted, never under `prefers-reduced-motion`, always with a pause button (decision J)                  |

Without captions, description, transcript, chapters, and playlists this would be a restyled
native player and fail the section 1 test. With them it fills gaps every product hits, and the
WCAG media criteria (1.2.x) are the reason.

## Roles, states, and properties

| Item                      | Value(s)                                                                                                                                                                                        | Set on                                                           | Driven by                                               | Requirement               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------- | ------------------------- |
| Player                    | `group`, named by the label ("Reading tide tables")                                                                                                                                             | Shadow `<div part="base" role="group">`, `aria-labelledby` label | `label` / `label` slot; else the term `video` ("Video") | 4.1.2                     |
| The video                 | Native `<video>` (the author's), no `controls` while upgraded                                                                                                                                   | Author's light-DOM `<video>`, slotted                            | Decision B                                              | Native first              |
| Control bar               | `group`, named "Video controls" (term)                                                                                                                                                          | Shadow `<div part="controls" role="group">`                      | Always                                                  |                           |
| Play / pause              | `<button>`, name "Play" / "Pause" (changes), no `aria-pressed`                                                                                                                                  | Shadow `<button part="play-button">`                             | `video.paused`                                          | APG Button                |
| Seek                      | Native range, `min` 0, `max` duration (s), `aria-valuetext` (time, then chapter)                                                                                                                | Shadow `<input type="range" part="seek">`, name "Seek" (term)    | `currentTime`, `duration`, chapters                     | APG Slider; 4.1.2         |
| Time                      | Visible "1:23 / 4:56", `aria-hidden` (the seek's value text says it)                                                                                                                            | Shadow `<span part="time">`                                      | `currentTime`, `duration`                               | No duplicate announcement |
| Mute                      | `<button aria-pressed>`, name "Mute" (constant)                                                                                                                                                 | Shadow `<button part="mute-button">`                             | `video.muted`                                           | APG Button (toggle)       |
| Volume                    | Native range 0–100, `aria-valuetext` "60%"; not rendered where `volume` is read-only                                                                                                            | Shadow `<input type="range" part="volume">`, name "Volume"       | `video.volume`                                          | APG Slider                |
| Captions                  | `<button aria-pressed>`, name "Captions"; disabled (`aria-disabled`) with no track                                                                                                              | Shadow `<button part="captions-button">`                         | A captions/subtitles track `showing` (Minnow-drawn)     | 1.2.2                     |
| Settings                  | Menu button; one `menuitem` per setting (Speed, Captions, Caption size, Audio description, Chapters) showing its current value, each opening a submenu (`minnow-menu`) of `menuitemradio` items | Shadow `<minnow-menu-button part="settings">`                    | Rates, tracks, `described-src`                          | APG Menu Button           |
| Transcript                | `<button aria-expanded aria-controls>`, name "Transcript"                                                                                                                                       | Shadow `<button part="transcript-button">` → shadow panel        | `transcriptOpen`                                        | APG Disclosure; 1.2.8     |
| Full screen               | `<button>`, name "Full screen" / "Exit full screen"                                                                                                                                             | Shadow `<button part="fullscreen-button">`                       | `document.fullscreenElement === host`                   | APG Button                |
| Picture in picture        | `<button>`, name "Picture in picture" / "Exit picture in picture"; absent if unsupported                                                                                                        | Shadow `<button part="pip-button">`                              | `document.pictureInPictureElement`                      | APG Button                |
| Big play overlay          | Pointer only: `aria-hidden`, `tabindex="-1"` (the bar's play button is the keyboard route)                                                                                                      | Shadow `<button part="overlay-play">`                            | Paused at the start (poster showing)                    | No duplicate Tab stop     |
| Captions display          | Drawn cue text, `aria-hidden` (sighted viewers read it; the audio is heard)                                                                                                                     | Shadow `<div part="captions">`                                   | Active cues of the showing track                        | 1.2.2                     |
| Description announcements | Polite live region, text of `descriptions` cues                                                                                                                                                 | Shadow `<div role="status">`, visually hidden                    | Decision F                                              | 1.2.3 / 1.2.5             |
| Status                    | Polite live region: shortcut feedback ("Muted", "Back 10 seconds"), "Loading" after 2s, playlist "Now playing"                                                                                  | Shadow `<div role="status">` (the same region)                   | Decision E                                              | 4.1.3                     |
| Buffering                 | `<minnow-progress shape="ring" hide-label>`, decorative (`aria-hidden`); the status says "Loading"                                                                                              | Shadow, `part="loading"`                                         | `waiting` / `canplay`                                   |                           |
| Error                     | Alert with the term `videoError` ("This video can't be played.") or the `error` slot                                                                                                            | Shadow `<minnow-alert part="error">`                             | `video.error`                                           | 4.1.3                     |
| Host semantics            | No `role` / `aria-*` attributes on the host                                                                                                                                                     | Host                                                             | CLAUDE.md 3.3                                           |                           |

**Playlist** (`minnow-video-playlist`):

| Item           | Value(s)                                                                                                            | Set on                                                          | Driven by                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------- |
| Playlist       | `region`, named by its label ("Intro to tides, playlist")                                                           | Shadow `<section part="base" aria-labelledby>`                  | `label` / `label` slot          |
| List           | Native `<ol part="list">`, named by the label; count "2 of 5" visible                                               | Shadow                                                          | The child videos                |
| Item           | `<button part="item">` in each `<li>`, name "3. Reading tide tables, 4 minutes 12 seconds"                          | Shadow                                                          | Each child's label and duration |
| Current item   | `aria-current="true"` on the button, plus visible "Now playing" text (not color alone)                              | Shadow button                                                   | `currentIndex`                  |
| Watched        | Visible check icon plus "Watched" text in the item's name                                                           | Shadow                                                          | A video that reached `ended`    |
| Previous, Next | `<button>`s in the current player's bar, "Previous video" / "Next video"; `aria-disabled` at the ends unless `loop` | The current `minnow-video`'s shadow bar (package-internal hook) | `currentIndex`, `loop`          |
| Auto-advance   | Countdown panel: "Next: Reading tide tables in 5 seconds", Cancel, Play now; announced once                         | Shadow `part="countdown"` over the player                       | `autoAdvance`, `ended`          |

## Keyboard

No APG keyboard table exists for a media player. The keys below are each control's own APG keys
(native buttons and ranges) plus shortcuts that most players share (YouTube, Vimeo, Able
Player), so people who know one player know this one. The shortcuts are documented extras
(CLAUDE.md 3.4): their reason is that a viewer shouldn't need to Tab to the play button to pause.

**Scope:** shortcuts work only while focus is inside the player (WCAG 2.1.4's "active only on
focus" exception), never while focus is in a text field, the settings menu, or the transcript, and
never with Control, Alt, or Meta held. `no-shortcuts` turns them off. Screen readers in browse mode
take single letters for their own navigation, so the buttons stay the main route; the docs say so.

| Key                   | Where                                       | Action                                                                  | Provided natively?                     | Test (planned)            |
| --------------------- | ------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------- | ------------------------- |
| Tab / Shift + Tab     | Player                                      | Moves through the bar's controls in order                               | Yes                                    | Tab order matches visuals |
| Space, Enter          | A button                                    | Activates it                                                            | Yes                                    | Each button               |
| Space, K              | Anywhere in the player but a button or menu | Play / pause                                                            | No                                     | `keydown` Space, K        |
| Left / Right Arrow    | Seek                                        | Back / forward 5 seconds (`seek-step`); mirrored in right-to-left       | Range moves by `step` (Minnow handles) | Both directions, RTL      |
| Page Down / Page Up   | Seek                                        | Back / forward 10% of the duration                                      | No (one step natively; Slider row)     | Both                      |
| Home / End            | Seek                                        | Start / last frame                                                      | Yes (range min/max)                    | Both                      |
| J / L                 | Player                                      | Back / forward 10 seconds (`skip-step`), announced                      | No                                     | Both, status text         |
| Up / Down Arrow       | Volume                                      | Volume ±5%                                                              | Range step (Minnow sets `step` 5)      | Both                      |
| M                     | Player                                      | Mute / unmute, announced                                                | No                                     | Status text               |
| C                     | Player                                      | Captions on / off, announced; nothing with no track                     | No                                     | Both                      |
| F                     | Player                                      | Full screen / exit                                                      | No                                     | Request called            |
| Escape                | Full screen                                 | Exits full screen                                                       | Yes (browser)                          | Manual (Stage 9)          |
| Escape                | Settings menu                               | Closes a submenu (focus to its item), else the menu (focus to Settings) | Menu Button, Menubar's menus           | Their tests               |
| Shift + . / Shift + , | Player                                      | Speed up / down one rate, announced                                     | No                                     | Both                      |
| Shift + N / Shift + P | Player in a playlist                        | Next / previous video, announced ("Now playing 3 of 5: …")              | No                                     | Both                      |
| Arrow keys, Home, End | Playlist list                               | None (Tab between items; decision I)                                    | n/a                                    | Keys left alone           |

## Focus rules

- Focusable: the bar's native controls, the transcript button and panel's content, the settings
  menu button. The `<video>` itself is not a Tab stop (no `controls`); a click on it toggles play
  (pointer convenience; the play button is the keyboard route).
- **Controls are visible whenever focus is in the player.** Auto-hide (only with `overlay-controls`
  or in full screen) runs only while playing, after 3s with no pointer movement, and never while
  focus is inside, the pointer is over the bar, or a menu is open. Any key inside the player shows
  them again.
- Full screen: focus stays on the full-screen button; on exit, focus returns to it.
- Settings menu: Menu Button's rules (focus returns to the settings button on close).
- Transcript: opening doesn't move focus; closing with focus inside moves it to the transcript
  button (open contract).
- **Playlist:** when the current video changes, the old player is hidden. If focus was in it, focus
  moves to the same control in the new player (the play button by default); if focus was on a
  list item, it stays there. Auto-advance never moves focus.
- Indicator: `:focus-visible` ring from `--minnow-video-focus-ring-color` (falls back to the focus
  ring token); on the dark bar it must reach 3:1 against both the bar and the video behind an
  overlay bar, so the ring is doubled (ring plus a 1px inner contrast ring, decision L).

## Flagged risks

| Source                        | Difficulty                                                                                                    | Mitigation                                                                                                                                                                                                   | Status     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| All                           | IDREFs can't cross shadow boundaries                                                                          | Every reference is shadow-to-shadow (label, transcript panel, status); the author's video needs none                                                                                                         | Designed   |
| Link / Table rows             | Writing onto the author's light-DOM element                                                                   | Only the approved writes (decision B list); each taken back on disconnect only if Minnow wrote it; synced in `connectedCallback` as well as `updated()`                                                      | Designed   |
| new                           | Media events don't bubble or compose                                                                          | The video is the author's light-DOM element, so pages listen on it directly; Minnow re-emits nothing                                                                                                         | Designed   |
| new (**verify**)              | iPhone Safari has no element full screen; `webkitEnterFullscreen()` shows native controls and native captions | Fall back to it; before entering, set the chosen track's `mode` to `showing` so native captions match; restore on `webkitendfullscreen`                                                                      | **verify** |
| new (**verify**)              | iPhone Safari's `volume` is read-only                                                                         | Detect (set and read back) and don't render the volume range; mute still works                                                                                                                               | **verify** |
| new                           | A focused seek range whose value changes every `timeupdate` may be read again and again                       | While playing and the seek has focus, the drawn fill keeps moving (`--_fill`) but the range's `value` and `aria-valuetext` update only on user change, pause, or once every 10s; Stage 9 checks each pairing | **verify** |
| new                           | Minnow-drawn captions lose Safari's OS caption preferences                                                    | In-player caption size and background settings (decision D); docs name the trade; native rendering is the alternative                                                                                        | Decision D |
| new                           | WebVTT positioning (`line`, `position`, `align`, regions) is large                                            | Support `line` (top or bottom), `align`, and text; ignore regions and vertical text, documented; cue text rendered as text (no HTML), `<v>` voice spans as text                                              | Designed   |
| new                           | Screen readers' browse mode takes single-letter keys                                                          | Buttons are the primary route; shortcuts documented as a convenience                                                                                                                                         | Documented |
| new                           | Description cues spoken while the video's audio plays may talk over dialogue                                  | Decision F: an option to pause during each description (`describe-pause`), off by default; Stage 9 judges                                                                                                    | **verify** |
| new                           | Autoplay with sound is blocked; an author's `autoplay` on `<video>` starts before Minnow upgrades             | Minnow's `autoplay` on the host plays muted and never under reduced motion; an `autoplay` on the `<video>` itself warns once and is forced muted                                                             | Designed   |
| new                           | A dark overlay bar over a bright video can fail contrast                                                      | The bar's background is opaque by default (`--minnow-video-controls-bg`), a scrim gradient only with `overlay-controls`, and controls never sit over video unbacked                                          | Designed   |
| Open-state components         | Transcript and settings menu open and close                                                                   | Transcript uses the open contract (`transcriptOpen`); the menu is Menu Button's                                                                                                                              | Designed   |
| Slider row                    | Range engine differences (Page keys, RTL arrows, Safari focus)                                                | Use `rangeKeyDelta()` from `src/internal/range.ts`; compare with a native range per engine                                                                                                                   | Designed   |
| All (shadow stylesheet media) | WebKit keeps an old media result in a disconnected sheet                                                      | Reduced-motion tests keep one instance connected                                                                                                                                                             | Designed   |
| Forced colors                 | Video frames and drawn fills vanish or invert                                                                 | Bar `Canvas` / `CanvasText`, seek fill `Highlight`, focus `Highlight`; captions `Canvas` on `CanvasText`… tested where `forced-color-adjust` exists                                                          | Designed   |
| new                           | Playlist with many `<video>` elements could load many files                                                   | Hidden players are paused; docs tell authors to set `preload="none"` on all but the first; decision I's alternative (data items) for long lists                                                              | Designed   |
| All (child upgrade order)     | The playlist reads its children in `connectedCallback`                                                        | `customElements.upgrade(this)` first                                                                                                                                                                         | Designed   |
| new                           | Live streams (`duration` is `Infinity`)                                                                       | Out of scope (decision A): seek disabled, time shows "Live"                                                                                                                                                  | Documented |

## Semantics placement

- **The author's `<video>` stays in the light DOM** (decision B), wrapped as Table and Link wrap
  theirs. It keeps its native role, `<source>` and `<track>` children, and `document`-level
  queries; with no JavaScript, or before definition, it is an ordinary `<video controls>`.
- **Approved writes onto the author's `<video>`** (each taken back on disconnect only if Minnow
  made it): remove `controls`; add `playsinline`; set `muted` (property) for autoplay; set each
  text track's `mode` (`hidden` while Minnow draws captions, `showing` for iPhone full screen); and,
  for the audio-described version, `src` (decision F). Nothing else.
- **No native element for the player:** the shadow `base` is a `role="group"` named by the label
  (section 3.3's composite branch: the ARIA element is in the shadow root, not on the host). Its
  flat-tree children include the slotted video, so the video sits inside the named group.
- **Controls are native** shadow `<button>`s and `<input type="range">`s (branch A); the settings
  menu is a shadow `<minnow-menu-button>`.
- **Names** all come from the locale registry and reference same-tree elements; no IDREF crosses a
  boundary.
- **Playlist:** a shadow `<section>` named by its label and a native `<ol>` of buttons, generated
  from its `<minnow-video>` children, which are slotted into a player slot and shown one at a time
  (a custom state hides the others, as Carousel's slides).

## Reviewer decisions

Recommended option in bold.

- **A. Scope.**
  - **Recommended:** on-demand video with captions, subtitles, descriptions, chapters, transcript,
    speed, full screen, picture in picture, and playlists. Out: live streams (seek disabled, "Live"
    shown), quality or bitrate menus (adaptive streaming is the author's library's job), audio-only
    (a `minnow-audio` could share the controller later), thumbnails on seek hover, casting.
  - Alternative: player only now; playlist, chapters, and descriptions later.
- **B. Where the `<video>` lives.**
  - **Recommended:** the author's `<video>` in light DOM, slotted (the Table and Link model).
    Works without JavaScript, keeps `<track>` native, media events reachable, any streaming library
    (hls.js, dash.js) can attach to it.
  - Alternative: a shadow `<video>` built from `src` and `poster` attributes, with tracks copied
    from light-DOM `<track>` children: no light-DOM writes, but nothing works before the script
    runs, and streaming libraries need the shadow element.
- **C. Control bar order and keyboard model.**
  - **Recommended:** each control a Tab stop, in visual order: play, seek, time, mute, volume,
    (`start` slot), captions, transcript, settings, picture in picture, full screen, (`end` slot);
    previous and next around play in a playlist. Below the video by default.
  - Alternative: a Toolbar (one Tab stop, arrows between controls). Fewer stops, but the seek and
    volume ranges keep their arrows, so moving between controls would need Tab anyway; mixed models
    confuse.
- **D. Captions rendering.**
  - **Recommended:** Minnow draws cues (`mode = "hidden"`, `cuechange`) into `part="captions"`,
    above the control bar, with settings for size (100%, 150%, 200%) and background (solid,
    translucent). Consistent everywhere, never covered by controls, resizable (1.4.4).
  - Alternative: native rendering (`mode = "showing"`) styled with `::cue`: honors Safari's OS
    caption preferences, but the overlay bar can cover cues, and size can't be changed in Chromium
    or Firefox.
- **E. Announcements.**
  - **Recommended:** one polite status region. Announced: results of shortcuts (focus didn't land
    on the control that changed), "Loading" when buffering lasts 2s, playlist changes, the
    auto-advance countdown once at its start. Not announced: button presses (the button's own
    name or `aria-pressed` change is read), time passing. Copy Button's clear-then-set rule.
  - Alternative: no status region; shortcuts change state silently.
- **F. Audio description.**
  - **Recommended:** both routes, offered under "Audio description" in settings and as a button
    when available: (1) a `<track kind="descriptions">`: each cue's text is placed in the status
    region (screen readers speak it; sighted users can show it as text with `describe-visible`);
    `describe-pause` pauses the video for each cue until spoken (a fixed reading time from the cue's
    length, since speech end can't be detected). (2) `described-src`: a second recording with
    described audio; switching swaps `src` and keeps the time.
  - Alternative: only `described-src` (the most reliable, as text cues depend on the screen reader).
- **G. Transcript.**
  - **Recommended:** a `transcript` slot for author markup (headings, speaker names, links), shown
    below or beside the video by a Transcript disclosure button. Minnow doesn't generate it.
  - Alternative: an interactive transcript generated from the captions track, highlighting the
    current cue and seeking on click (Able Player): more work, and captions are not a full
    transcript (no descriptions of visuals).
- **H. Chapters.**
  - **Recommended:** a `<track kind="chapters">` gives tick marks on the seek bar (`aria-hidden`),
    the current chapter's name after the time in the seek's value text ("1 minute 23 seconds of 4
    minutes 56 seconds, Chapter 2: Spring tides"), and a Chapters group in settings that seeks.
  - Alternative: no chapter support.
- **I. Playlist shape.**
  - **Recommended:** several `<minnow-video>` children inside `<minnow-video-playlist>`. The
    playlist shows one player at a time and builds the list from each child's label, poster, and
    duration. The list is a native `<ol>` of buttons with `aria-current="true"` on the current
    one (plus "Now playing" text). A Tab stop per item; fine for the 3–20 videos playlists usually
    hold.
  - Alternative: one player with `<minnow-video-item>` data children (src, poster, tracks) that the
    playlist swaps into the player's `<video>`: one video element for long lists, but more to learn.
  - Alternative list: an APG Listbox (one Tab stop, arrows), better for long lists, but selection
    semantics for "play this" is unusual.
- **J. Autoplay and motion.**
  - **Recommended:** `autoplay` on the host plays muted, only when `prefers-reduced-motion` isn't
    `reduce`, and shows the play button in its paused label ("Pause") so it can be stopped (2.2.2).
    The auto-advance countdown is text, not an animated ring, under reduced motion.
  - Alternative: leave autoplay to the native attribute.
- **K. Remembered preferences.**
  - **Recommended:** captions on/off, caption language, caption size, and speed are shared by every
    player on the page and stored in `localStorage` (`minnow-video`), read and written in
    try/catch; `no-remember` opts out per element. A viewer who turned captions on once shouldn't
    have to again.
  - Alternative: no memory; each video starts from its attributes.
- **L. Look.**
  - **Recommended:** the bar is a dark band (surface-inverse, text-inverse) below the video, 44px
    controls, the seek fill action-colored with a buffered segment in a lighter tone, chapter ticks
    as gaps in the track. The focus ring is doubled (focus color plus an inner text-inverse ring) so
    it reaches 3:1 on the dark bar and on video. `overlay-controls` moves the bar over the video
    bottom with a scrim and auto-hide.
  - Alternative: a light bar matching the page surface.

### Deviations

| Decision                                          | Reason                                                                         | Source            |
| ------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------- |
| Single-key shortcuts beyond the parts' APG keys   | Common player convention; active only on focus (WCAG 2.1.4); can be turned off | Decision C; WCAG  |
| Captions drawn by Minnow, not the engine          | Consistent, resizable, never covered (decision D)                              | WCAG 1.2.2, 1.4.4 |
| The big play overlay is hidden from AT and Tab    | It duplicates the bar's play button                                            | Decision C        |
| Seek value updates held while focused and playing | Avoids repeated announcements                                                  | Flagged risk      |

## API (draft, awaiting approval)

### Markup

```html
<!-- One video -->
<minnow-video label="Reading tide tables">
  <video src="tides.mp4" poster="tides.jpg" preload="metadata" controls>
    <track kind="captions" src="tides.en.vtt" srclang="en" label="English" default />
    <track kind="captions" src="tides.es.vtt" srclang="es" label="Español" />
    <track kind="descriptions" src="tides.desc.en.vtt" srclang="en" />
    <track kind="chapters" src="tides.chapters.vtt" srclang="en" />
  </video>
  <div slot="transcript">
    <h3>Transcript</h3>
    <p><b>Narrator:</b> Every harbor publishes a tide table…</p>
  </div>
</minnow-video>

<!-- Several videos become a playlist -->
<minnow-video-playlist label="Intro to tides">
  <minnow-video label="What makes a tide">
    <video src="01.mp4" poster="01.jpg" preload="metadata" controls>…</video>
  </minnow-video>
  <minnow-video label="Reading tide tables">
    <video src="02.mp4" poster="02.jpg" preload="none" controls>…</video>
  </minnow-video>
  <minnow-video label="Spring and neap tides">
    <video src="03.mp4" poster="03.jpg" preload="none" controls>…</video>
  </minnow-video>
</minnow-video-playlist>
```

How multiple videos become a playlist:

1. The playlist calls `customElements.upgrade(this)`, then collects its `minnow-video` children in
   order (other children are ignored, with one console warning). It uses manual slot assignment, so
   no `slot` attributes are written onto the author's elements.
2. Each child is told through a package-internal hook (`playlistMember`) its index, the count, and
   whether it is current. The current one renders; the others take `:state(inactive)` (`display:
none`), are paused, and drop out of the Tab order.
3. The list is built from each child's label (`label` or the `label` slot's text), its video's
   `poster`, and its `duration` once metadata loads ("–:––" before).
4. The current player's bar gains Previous and Next buttons; Shift + N / P work.
5. A video ending: it's marked watched; with `auto-advance`, a 5-second countdown (Cancel, Play
   now) starts, then the next one plays. Without it, the player shows "Next: <title>" with a Play
   button and waits. With `loop`, the last goes to the first.
6. Selecting fires `minnow-select` (`cause: 'user'` or `'auto-advance'`, Carousel's rule) and
   announces "Now playing 3 of 5: Spring and neap tides".
7. Preferences (decision K) carry from one video to the next: captions stay on, speed stays set.

### `minnow-video` properties and attributes

| Property          | Attribute          | Type                                   | Default                        | Reflects | Native equivalent            | Description                                                                                      |
| ----------------- | ------------------ | -------------------------------------- | ------------------------------ | -------- | ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `label`           | `label`            | `string \| undefined`                  | `undefined`                    | No       | none                         | The title shown above the video and the player's name; the `label` slot wins (section 6, Labels) |
| `hideLabel`       | `hide-label`       | `boolean`                              | `false`                        | Yes      | none                         | Hides the title visually; it stays the name                                                      |
| `video`           | none               | `HTMLVideoElement \| null` (read-only) | n/a                            | n/a      | n/a                          | The author's `<video>`, for media APIs (`play()`, `currentTime`, events)                         |
| `autoplay`        | `autoplay`         | `boolean`                              | `false`                        | Yes      | `video.autoplay`             | Plays muted on load, unless reduced motion (decision J)                                          |
| `captions`        | `captions`         | `boolean`                              | `false`                        | Yes      | none                         | Captions on at start (a remembered choice wins); reflects the viewer's toggle                    |
| `captionsLang`    | `captions-lang`    | `string \| undefined`                  | `undefined`                    | No       | `track.srclang`              | Preferred caption language; else the `default` track, else the page's language                   |
| `captionSize`     | `caption-size`     | `'100' \| '150' \| '200'`              | `'100'`                        | Yes      | none                         | Caption text size (percent of `--minnow-video-caption-font-size`)                                |
| `transcriptOpen`  | `transcript-open`  | `boolean`                              | `false`                        | Yes      | none                         | The transcript panel's open state (open contract: `showTranscript()`, `hideTranscript()`)        |
| `describedSrc`    | `described-src`    | `string \| undefined`                  | `undefined`                    | No       | none                         | URL of a version with audio description (decision F)                                             |
| `describeVisible` | `describe-visible` | `boolean`                              | `false`                        | Yes      | none                         | Shows description cues as text too                                                               |
| `describePause`   | `describe-pause`   | `boolean`                              | `false`                        | Yes      | none                         | Pauses during each description cue                                                               |
| `playbackRates`   | `playback-rates`   | `number[]`                             | `[0.5, 0.75, 1, 1.25, 1.5, 2]` | No       | none                         | Speeds offered; the attribute is space-separated                                                 |
| `seekStep`        | `seek-step`        | `number`                               | `5`                            | No       | none                         | Seconds for the seek's arrow keys                                                                |
| `skipStep`        | `skip-step`        | `number`                               | `10`                           | No       | none                         | Seconds for J / L and Page keys' minimum                                                         |
| `overlayControls` | `overlay-controls` | `boolean`                              | `false`                        | Yes      | none                         | Bar over the video's bottom, auto-hidden while playing (focus rules)                             |
| `noShortcuts`     | `no-shortcuts`     | `boolean`                              | `false`                        | Yes      | none                         | Turns off the single-key shortcuts                                                               |
| `noRemember`      | `no-remember`      | `boolean`                              | `false`                        | Yes      | none                         | Doesn't read or store preferences (decision K)                                                   |
| `fullscreen`      | none               | `boolean` (read-only)                  | `false`                        | n/a      | `document.fullscreenElement` | Whether the player is full screen                                                                |

Methods: `toggleFullscreen(force?)`, `showCaptions(lang?)`, `hideCaptions()`, `showTranscript()`,
`hideTranscript()`, `toggleTranscript(force?)`. Playback is the native video's (`player.video.play()`).

States (`:state()` on the host): `playing`, `paused`, `buffering`, `ended`, `fullscreen`,
`captions`, `controls-hidden`, `error`, `inactive` (in a playlist).

### `minnow-video-playlist` properties and attributes

| Property       | Attribute      | Type                            | Default     | Reflects | Description                                                                                     |
| -------------- | -------------- | ------------------------------- | ----------- | -------- | ----------------------------------------------------------------------------------------------- |
| `label`        | `label`        | `string \| undefined`           | `undefined` | No       | The playlist's heading and name; `label` slot wins                                              |
| `currentIndex` | `current`      | `number`                        | `0`         | Yes      | The current video's index                                                                       |
| `autoAdvance`  | `auto-advance` | `boolean`                       | `false`     | Yes      | Plays the next video after a 5s countdown (decision I, WCAG 3.2.5)                              |
| `loop`         | `loop`         | `boolean`                       | `false`     | Yes      | Wraps from last to first                                                                        |
| `layout`       | `layout`       | `'auto' \| 'beside' \| 'below'` | `'auto'`    | Yes      | List beside the player when the playlist is at least `40rem` wide (container query), else below |
| `listHidden`   | `list-hidden`  | `boolean`                       | `false`     | Yes      | Hides the list (the bar's Previous and Next remain)                                             |
| `videos`       | none           | `MinnowVideo[]` (read-only)     | `[]`        | n/a      | The child players in order                                                                      |

Methods: `next()`, `previous()`, `select(index)` (no events, section 6).

### Events

| Event                                                                        | On       | Detail                                                                   | Cancelable  | Fired when                                                            |
| ---------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------- |
| `minnow-select`                                                              | Playlist | `{ index: number; video: MinnowVideo; cause: 'user' \| 'auto-advance' }` | No          | The viewer picks a video, uses Previous / Next, or auto-advance moves |
| `minnow-before-open` / `minnow-open`, `minnow-before-close` / `minnow-close` | Video    | `{ open }`                                                               | before: yes | The viewer opens or closes the transcript (open contract)             |

Native media events (`play`, `pause`, `timeupdate`, `ended`, `volumechange`, `ratechange`, …) fire
on the author's `<video>` as always; text track changes fire `change` on `video.textTracks`; full
screen fires `fullscreenchange` (bubbles to the document). Minnow re-emits none of them.
`minnow-select`'s detail type is exported as `MinnowVideoSelectEventDetail` (the map entry belongs
to Tabs, section 5's event typing row).

### Built-in text

| Term                                                                   | English                                                                  | Used for                                                | Override                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------ |
| `video`                                                                | "Video"                                                                  | The player's name with no label                         | `label`                  |
| `videoControls`                                                        | "Video controls"                                                         | The bar's group name                                    | none                     |
| `play` / `pause`                                                       | "Play" / "Pause"                                                         | Play button                                             | none                     |
| `seek`                                                                 | "Seek"                                                                   | Seek range name                                         | none                     |
| `timeOf`                                                               | `(current, total) => "1 minute 23 seconds of 4 minutes 56 seconds"`      | Seek value text (`Intl.DurationFormat` where available) | `timeFormatter` property |
| `mute`                                                                 | "Mute"                                                                   | Mute toggle                                             | none                     |
| `volume`                                                               | "Volume"                                                                 | Volume range                                            | none                     |
| `captions`                                                             | "Captions"                                                               | Captions toggle, menu group                             | none                     |
| `captionsOff`                                                          | "Off"                                                                    | Captions menu                                           | none                     |
| `captionSize`                                                          | "Caption size"                                                           | Settings group                                          | none                     |
| `speed`                                                                | "Speed"; `normalSpeed` "Normal"                                          | Settings group                                          | none                     |
| `settings`                                                             | "Settings"                                                               | Settings button                                         | none                     |
| `transcript`                                                           | "Transcript"                                                             | Transcript button                                       | none                     |
| `audioDescription`                                                     | "Audio description"                                                      | Settings group and button                               | none                     |
| `chapters`                                                             | "Chapters"                                                               | Settings group                                          | none                     |
| `fullScreen` / `exitFullScreen`                                        | "Full screen" / "Exit full screen"                                       | Full-screen button                                      | none                     |
| `pictureInPicture` / `exitPictureInPicture`                            | "Picture in picture" / "Exit picture in picture"                         | PiP button                                              | none                     |
| `skippedBack` / `skippedForward`                                       | `(s) => "Back 10 seconds"` / `"Forward 10 seconds"`                      | Status after J / L                                      | none                     |
| `muted` / `unmuted`, `captionsOn` / `captionsOffStatus`, `speedStatus` | "Muted", "Unmuted", "Captions on", "Captions off", `(r) => "Speed 1.5×"` | Status after shortcuts                                  | none                     |
| `videoError`                                                           | "This video can't be played."                                            | Error alert                                             | `error` slot             |
| `live`                                                                 | "Live"                                                                   | Time display for live streams                           | none                     |
| `previousVideo` / `nextVideo`                                          | "Previous video" / "Next video"                                          | Playlist buttons                                        | none                     |
| `nowPlaying`                                                           | `(i, n, title) => "Now playing 3 of 5: Spring and neap tides"`           | Status, list item text                                  | none                     |
| `nextIn`                                                               | `(title, s) => "Next: Spring and neap tides in 5 seconds"`               | Countdown                                               | none                     |
| `cancel` / `playNow`                                                   | "Cancel" / "Play now"                                                    | Countdown buttons                                       | none                     |
| `watched`                                                              | "Watched"                                                                | List item                                               | none                     |
| `playlistCount`                                                        | `(i, n) => "2 of 5"`                                                     | List header                                             | none                     |

Added to `MinnowTranslationTerms`, the built-in English, and `docs/localization.spec.md` when built.

### Slots

**`minnow-video`**

| Slot         | Purpose                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| (default)    | The author's `<video>`, with its `<source>` and `<track>` children. Exactly one; others are ignored, warned |
| `label`      | The title as markup; wins over `label`; names the player                                                    |
| `transcript` | The transcript, shown in the transcript panel; the Transcript button appears only when it has content       |
| `start`      | Extra controls in the bar before captions (a Download link, a Share button)                                 |
| `end`        | Extra controls at the bar's end, before full screen                                                         |
| `error`      | A custom error message (a link to download the file instead)                                                |

**`minnow-video-playlist`**

| Slot      | Purpose                                           |
| --------- | ------------------------------------------------- |
| (default) | The `minnow-video` children, in play order        |
| `label`   | The playlist heading as markup; wins over `label` |

### Parts

**`minnow-video`**

| Part                             | Element                | Description                                         |
| -------------------------------- | ---------------------- | --------------------------------------------------- |
| `base`                           | `<div role="group">`   | Wraps everything; the named player                  |
| `label`                          | `<div>`                | The title above the video (`label` slot)            |
| `media`                          | `<div>`                | The frame around the video slot, captions, overlays |
| `overlay-play`                   | `<button>`             | The big play button over the poster (pointer only)  |
| `captions`                       | `<div>`                | The caption area                                    |
| `cue`                            | `<span>`               | One cue's text                                      |
| `description`                    | `<div>`                | Description text, with `describe-visible`           |
| `loading`                        | `<minnow-progress>`    | The buffering ring                                  |
| `error`                          | `<minnow-alert>`       | The error message                                   |
| `controls`                       | `<div role="group">`   | The control bar                                     |
| `play-button`                    | `<button>`             | Play / pause                                        |
| `previous-button`, `next-button` | `<button>`             | In a playlist only                                  |
| `seek`                           | `<input type="range">` | The seek range (drawn track and thumb, as Slider)   |
| `buffered`                       | `<div>`                | The buffered segment behind the seek fill           |
| `chapter-mark`                   | `<span>`               | A chapter tick on the seek track                    |
| `time`                           | `<span>`               | "1:23 / 4:56"                                       |
| `mute-button`                    | `<button>`             | Mute toggle                                         |
| `volume`                         | `<input type="range">` | Volume range                                        |
| `captions-button`                | `<button>`             | Captions toggle                                     |
| `transcript-button`              | `<button>`             | Transcript disclosure                               |
| `settings`                       | `<minnow-menu-button>` | Settings menu                                       |
| `pip-button`                     | `<button>`             | Picture in picture                                  |
| `fullscreen-button`              | `<button>`             | Full screen                                         |
| `transcript`                     | `<div>`                | The transcript panel around the `transcript` slot   |

**`minnow-video-playlist`**

| Part                                 | Element        | Description                                                                          |
| ------------------------------------ | -------------- | ------------------------------------------------------------------------------------ |
| `base`                               | `<section>`    | Wraps the player and the list                                                        |
| `player`                             | `<div>`        | Wraps the slotted current video                                                      |
| `header`                             | `<div>`        | Label and count                                                                      |
| `label`                              | `<div>`        | The heading text (no heading element; authors give a level through the `label` slot) |
| `count`                              | `<span>`       | "2 of 5"                                                                             |
| `list`                               | `<ol>`         | The list                                                                             |
| `item`                               | `<button>`     | One entry (`:state`-free: `[aria-current]` styles current)                           |
| `item-poster`                        | `<img alt="">` | The thumbnail (decorative; the title names the item)                                 |
| `item-title`                         | `<span>`       | Title                                                                                |
| `item-duration`                      | `<span>`       | Duration                                                                             |
| `item-status`                        | `<span>`       | "Now playing" or "Watched", with icon                                                |
| `countdown`                          | `<div>`        | The auto-advance panel                                                               |
| `countdown-cancel`, `countdown-play` | `<button>`     | Its buttons                                                                          |

### Tokens (CSS custom properties)

| Component token                              | Semantic fallback                                                                    | Used for                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `--minnow-video-bg`                          | `--minnow-color-surface-inverse`                                                     | The frame behind letterboxed video                             |
| `--minnow-video-radius`                      | `--minnow-radius-box`                                                                | The player's corners                                           |
| `--minnow-video-aspect-ratio`                | `16 / 9` (a ratio, not a color or size)                                              | The frame before metadata loads                                |
| `--minnow-video-controls-bg`                 | `--minnow-color-surface-inverse`                                                     | The bar                                                        |
| `--minnow-video-controls-fg`                 | `--minnow-color-text-inverse`                                                        | Icons and time text                                            |
| `--minnow-video-controls-gap`                | `--minnow-space-1`                                                                   | Between controls                                               |
| `--minnow-video-controls-padding`            | `--minnow-space-2`                                                                   | Bar padding                                                    |
| `--minnow-video-control-size`                | `--minnow-control-size`                                                              | Button and range height (44px in Loft)                         |
| `--minnow-video-control-bg-hover`            | new `--minnow-color-surface-inverse-hover` (proposed; no inverse hover token exists) | Button hover                                                   |
| `--minnow-video-seek-track`                  | `--minnow-color-border`                                                              | Seek track                                                     |
| `--minnow-video-seek-buffered`               | `--minnow-color-border-subtle`                                                       | Buffered segment                                               |
| `--minnow-video-seek-fill`                   | `--minnow-color-action-bg`                                                           | Played part and thumb                                          |
| `--minnow-video-seek-thickness`              | `--minnow-space-1`                                                                   | Track height                                                   |
| `--minnow-video-focus-ring-color`            | `--minnow-focus-ring-color`                                                          | Outer ring                                                     |
| `--minnow-video-focus-ring-inner-color`      | `--minnow-color-text-inverse`                                                        | Inner contrast ring (decision L)                               |
| `--minnow-video-caption-font-size`           | `--minnow-type-body-lg-font-size`                                                    | Cue text at 100%                                               |
| `--minnow-video-caption-line-height`         | `--minnow-type-body-lg-line-height`                                                  | Cue line height                                                |
| `--minnow-video-caption-fg`                  | `--minnow-color-text-inverse`                                                        | Cue text                                                       |
| `--minnow-video-caption-bg`                  | `--minnow-color-surface-inverse`                                                     | Cue background (solid; translucent setting lowers its opacity) |
| `--minnow-video-caption-inset`               | `--minnow-space-4`                                                                   | Distance from the frame's edge                                 |
| `--minnow-video-label-font-size`             | `--minnow-type-title-md-font-size`                                                   | Title above the video                                          |
| `--minnow-video-time-font-size`              | `--minnow-type-label-md-font-size`                                                   | Time text (tabular figures)                                    |
| `--minnow-video-overlay-play-size`           | new `--minnow-size-video-play` (4rem, proposed)                                      | Big play button                                                |
| `--minnow-video-transition-duration`         | `--minnow-motion-duration-medium`                                                    | Bar fade; `0s` under reduced motion                            |
| `--minnow-video-controls-hide-delay`         | `3s` (a time, documented)                                                            | Auto-hide delay with `overlay-controls`                        |
| `--minnow-video-playlist-list-inline-size`   | `--minnow-size-listbox`                                                              | List width when beside                                         |
| `--minnow-video-playlist-gap`                | `--minnow-space-4`                                                                   | Between player and list                                        |
| `--minnow-video-playlist-item-bg-current`    | `--minnow-color-selected-bg`                                                         | Current item                                                   |
| `--minnow-video-playlist-item-fg-current`    | `--minnow-color-selected-fg`                                                         | Current item text                                              |
| `--minnow-video-playlist-item-bg-hover`      | `--minnow-color-surface-hover`                                                       | Item hover                                                     |
| `--minnow-video-playlist-poster-inline-size` | new `--minnow-size-video-poster` (7.5rem, proposed)                                  | Thumbnail width                                                |

Forced colors: bar `Canvas` / `CanvasText` with a `CanvasText` border; seek fill and thumb
`Highlight`; focus `Highlight`; captions `CanvasText` on `Canvas`; current item `Highlight` /
`HighlightText` with `forced-color-adjust: none` on the row (the section 5 forced-colors row).
Right-to-left: the bar's order mirrors, the seek's fill grows from the inline start, J and Left
still go back in time (time, not direction), and the skip icons don't mirror (**verify** with RTL
readers; YouTube doesn't mirror them).

### Form behavior

- Form-associated: no. A video has no value to submit.

## Screen reader results

Stage 9. To record for: the player's name and group; each button's name and `aria-pressed`
change; the seek's value text while paused, while dragging, and while playing with focus on it;
description cues; shortcut status messages; playlist list items, `aria-current`, and "Now
playing"; the auto-advance countdown.

| Scenario     | NVDA + Firefox | VoiceOver + Safari (macOS) | VoiceOver + Safari (iOS) |
| ------------ | -------------- | -------------------------- | ------------------------ |
| Name         |                |                            |                          |
| Role         |                |                            |                          |
| State        |                |                            |                          |
| State change |                |                            |                          |

## Cross-browser results

Stage 9.

| Check                  | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ---------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states   |        |      |         |                |              |
| Keyboard and shortcuts |        |      |         |                |              |
| Focus visible          |        |      |         |                |              |
| Captions and settings  |        |      |         |                |              |
| Full screen            |        |      |         |                |              |
| Picture in picture     |        |      |         |                |              |
| Forced colors          |        |      |         |                |              |
| RTL                    |        |      |         |                |              |
| 200% zoom / reflow     |        |      |         |                |              |
| Reduced motion         |        |      |         |                |              |
| Playlist               |        |      |         |                |              |

Defects and workarounds: none yet.
