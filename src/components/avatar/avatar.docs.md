# Avatar

`<minnow-avatar>` is a small round (or rounded-square) picture of a person, a team, or an account.
It shows a photo when there is one, the person's initials while the photo loads or when there
isn't one, and a person icon when there are no initials. It can carry a [Badge](/components/badge/)
for a presence dot or an unread count.

An avatar is an image with one name, `label`, read the same way whether the photo has loaded,
failed, or is still on its way. Without `label` it is decorative and hidden from screen readers:
use that when the person's name is already written next to it. An avatar takes no focus and does
nothing when pressed; put it in a link or button, which it then names.

Specification and design decisions: [`avatar.spec.md`](./avatar.spec.md). Visual specification:
[`avatar.visual.md`](./avatar.visual.md).

## Usage

With a bundler:

```js
import 'minnow/avatar'; // registers <minnow-avatar>
```

```html
<minnow-avatar label="Ana Silva" src="/people/ana-silva.jpg"></minnow-avatar>
```

Until the photo loads, and if it fails, the avatar shows "AS", taken from `label`. Screen readers
read "Ana Silva, image" in every case.

### Avatar or something else?

- **Avatar** for a person's or team's picture that needs a fallback, initials, or a badge.
- **A native `<img>`** with the [frame utilities](/utilities/#frame) (`mn-frame mn-frame--1x1
mn-rounded--full`) for a round picture that will always load and needs no fallback.
- **[Badge](/components/badge/)** on its own for a status with no picture.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it. The examples draw
their pictures as inline SVG, so they work without image files; with photos, give `src` a URL as in
Usage.

## Examples

### Initials

Without `src`, the avatar shows initials from `label`: the first letter of the first and last
words, upper-cased for the page's language. A one-word name gives one letter. Set `initials` to
choose them yourself.

```html
<!-- example: initials -->
<p class="mn-cluster">
  <minnow-avatar label="Ana Silva"></minnow-avatar>
  <minnow-avatar label="Bo Li"></minnow-avatar>
  <minnow-avatar label="Kim"></minnow-avatar>
  <minnow-avatar label="María José García" initials="MJ"></minnow-avatar>
</p>
```

Initials are built from whole characters, so accented letters, scripts without spaces ("李" for
李小龙), and emoji are never cut in half. Keep `initials` to one or two characters.

### Photos

`src` is the photo's URL; `srcset` gives a sharper one for high-density screens. The photo fades in
over the initials once it has loaded (instantly with reduced motion), and is cropped to fill the
shape.

```html
<!-- example: photos -->
<p class="mn-cluster">
  <minnow-avatar
    label="Ana Silva"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
  ></minnow-avatar>
  <minnow-avatar
    label="Bo Li"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23dbe3f4'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%233451a1'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23f1c9a5'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%231d1d1f'/%3E%3C/svg%3E"
  ></minnow-avatar>
</p>
```

`loading="lazy"` waits until the avatar is near the screen, as on a native `<img>`; use it for
long lists. `referrerpolicy` is passed to the image too.

### When the photo fails

If the photo can't load, the initials stay and the broken image is never drawn. With no `label`
or `initials`, a person icon is shown instead.

```html
<!-- example: when-the-photo-fails -->
<p class="mn-cluster">
  <minnow-avatar label="Ana Silva" src="https://example.invalid/ana.jpg"></minnow-avatar>
  <minnow-avatar src="https://example.invalid/unknown.jpg"></minnow-avatar>
</p>
```

### Decorative, next to a name

When the name is written beside the avatar, leave `label` off, so the name isn't read twice. Set
`initials` if you still want letters.

```html
<!-- example: decorative-next-to-a-name -->
<p class="mn-cluster">
  <minnow-avatar
    initials="AS"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
  ></minnow-avatar>
  <span>Ana Silva</span>
</p>
```

### Shapes

`shape="square"` draws a rounded square, the usual shape for teams, organizations, and
workspaces.

```html
<!-- example: shapes -->
<p class="mn-cluster">
  <minnow-avatar label="Design team" shape="square"></minnow-avatar>
  <minnow-avatar
    label="Acme Corporation"
    shape="square"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%231c43b3'/%3E%3Cpath d='M22 56l18-32 18 32z' fill='%23ffffff'/%3E%3C/svg%3E"
  ></minnow-avatar>
</p>
```

### Sizes

The size comes from `--minnow-avatar-size` (40px by default). Initials and the icon scale with it;
initials never go below 12px.

```html
<!-- example: sizes -->
<p class="mn-cluster">
  <minnow-avatar label="Ana Silva" style="--minnow-avatar-size: 24px"></minnow-avatar>
  <minnow-avatar label="Ana Silva" style="--minnow-avatar-size: 32px"></minnow-avatar>
  <minnow-avatar label="Ana Silva"></minnow-avatar>
  <minnow-avatar label="Ana Silva" style="--minnow-avatar-size: 56px"></minnow-avatar>
  <minnow-avatar
    label="Ana Silva"
    style="--minnow-avatar-size: 80px"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
  ></minnow-avatar>
</p>
```

### Presence and counts

Put a [Badge](/components/badge/) in the `badge` slot. The avatar places it on the shape's edge,
with an outline in the page colour so it stands out from the photo. Write it without `corner`,
and give a dot words with `label`. The badge is read after the avatar's name ("Ana Silva, Online").

```html
<!-- example: presence-and-counts -->
<p class="mn-cluster">
  <minnow-avatar
    label="Ana Silva"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
  >
    <minnow-badge slot="badge" dot variant="success" label="Online"></minnow-badge>
  </minnow-avatar>
  <minnow-avatar label="Design team" shape="square">
    <minnow-badge slot="badge" dot variant="warning" label="Away"></minnow-badge>
  </minnow-avatar>
  <minnow-avatar label="Bo Li" style="--minnow-avatar-size: 56px">
    <minnow-badge slot="badge" variant="danger" solid count="125" label="125 unread"></minnow-badge>
  </minnow-avatar>
</p>
```

A count covers part of a small avatar: keep counts to avatars of 40px or more, and dots for smaller
ones.

### In a link or a button

Wrap the avatar to make it do something. The avatar's `label` becomes part of the control's name,
so write it to read well there ("Account: Ana Silva"). Inside a [Button](/components/button/), set
`--minnow-avatar-size: 1.5em` so the button keeps its height at every size.

```html
<!-- example: in-a-link-or-a-button -->
<p class="mn-cluster">
  <a href="#profile" class="mn-rounded--full">
    <minnow-avatar
      label="Profile: Ana Silva"
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
    ></minnow-avatar>
  </a>
  <minnow-button size="s">
    <minnow-avatar
      style="--minnow-avatar-size: 1.5em"
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23dbe3f4'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%233451a1'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23f1c9a5'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%231d1d1f'/%3E%3C/svg%3E"
    ></minnow-avatar>
    Bo Li
  </minnow-button>
  <minnow-button>
    <minnow-avatar
      slot="start"
      label="Account: Ana Silva"
      style="--minnow-avatar-size: 1.5em"
    ></minnow-avatar>
  </minnow-button>
</p>
```

In the second button the name is written out, so the avatar is decorative. The link draws its
focus ring around the avatar; give it a full radius (`mn-rounded--full`) so the ring follows the
circle.

### Your own icon

The `icon` slot shows your own icon in place of initials from `label`, or of the built-in person
icon: a robot for a bot account, a building for a company. `label` still names the avatar, and
`initials`, if you set it, wins over the icon. Hide the icon from screen readers.

```html
<!-- example: your-own-icon -->
<minnow-avatar label="Build bot">
  <svg
    slot="icon"
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linejoin="round"
  >
    <rect x="3" y="5" width="10" height="8" rx="2" />
    <path d="M8 2.5V5M6 9h.01M10 9h.01" />
  </svg>
</minnow-avatar>
```

### Following the load

The avatar fires `load` and `error` when its photo loads or fails, like a native `<img>` (they
don't bubble). `status` is `empty`, `loading`, `loaded`, or `error`, and the same names are
custom states for CSS (`minnow-avatar:state(error)`).

```html
<!-- example: following-the-load -->
<minnow-avatar id="watched" label="Bo Li"></minnow-avatar>
<minnow-button id="load-photo">Load the photo</minnow-button>
<minnow-button id="break-photo">Load a broken photo</minnow-button>
<p id="load-status" role="status">Status: empty</p>
<script>
  const avatar = document.querySelector('#watched');
  const status = document.querySelector('#load-status');
  const show = () => (status.textContent = `Status: ${avatar.status}`);
  avatar.addEventListener('load', show);
  avatar.addEventListener('error', show);
  document.querySelector('#load-photo').addEventListener('click', async () => {
    avatar.src =
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23dbe3f4'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%233451a1'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23f1c9a5'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%231d1d1f'/%3E%3C/svg%3E";
    await avatar.updateComplete;
    show();
  });
  document.querySelector('#break-photo').addEventListener('click', async () => {
    avatar.src = 'https://example.invalid/bo.jpg';
    await avatar.updateComplete;
    show();
  });
</script>
```

### A group of people

There's no group element: a row of avatars is a list, and an overlap is a few lines of CSS. Name
each person, end with a "+3" avatar for the rest, and draw a ring in the page colour so the
overlapping circles stay apart.

```html
<!-- example: a-group-of-people -->
<style>
  .people {
    display: flex;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .people li + li {
    margin-inline-start: calc(-1 * var(--minnow-space-2));
  }
  .people minnow-avatar {
    --minnow-avatar-border-color: var(--minnow-color-surface);
    --minnow-avatar-border-width: 2px;
  }
</style>
<ul class="people" role="list" aria-label="Editors">
  <li>
    <minnow-avatar
      label="Ana Silva"
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23cfe5da'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%231f6f52'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23c68863'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%233b2a20'/%3E%3C/svg%3E"
    ></minnow-avatar>
  </li>
  <li>
    <minnow-avatar
      label="Bo Li"
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23dbe3f4'/%3E%3Cpath d='M12 80c0-17 12-26 28-26s28 9 28 26z' fill='%233451a1'/%3E%3Ccircle cx='40' cy='34' r='15' fill='%23f1c9a5'/%3E%3Cpath d='M24 32c0-11 7-17 16-17s16 6 16 17c-5-6-11-8-16-8s-11 2-16 8z' fill='%231d1d1f'/%3E%3C/svg%3E"
    ></minnow-avatar>
  </li>
  <li><minnow-avatar label="Kim Park"></minnow-avatar></li>
  <li><minnow-avatar label="3 more people" initials="+3"></minnow-avatar></li>
</ul>
```

### Languages and right-to-left

Initials are upper-cased for the avatar's language (Turkish "i" becomes "İ"), and a badge moves to
the other side in right-to-left.

```html
<!-- example: languages-and-right-to-left -->
<p class="mn-cluster">
  <minnow-avatar lang="tr" label="ilkay ışık"></minnow-avatar>
  <minnow-avatar lang="zh" label="李小龙"></minnow-avatar>
  <span dir="rtl" lang="ar">
    <minnow-avatar label="ليلى حسن">
      <minnow-badge slot="badge" dot variant="success" label="متصلة"></minnow-badge>
    </minnow-avatar>
  </span>
</p>
```

### Theming with tokens

To give each person a colour, set `--minnow-avatar-bg` and `--minnow-avatar-fg` per avatar, and
check that the initials keep 4.5:1 against the fill.

```html
<!-- example: theming-with-tokens -->
<style>
  .avatar-green {
    --minnow-avatar-bg: var(--minnow-color-success-bg);
    --minnow-avatar-fg: var(--minnow-color-success-fg);
  }
  .avatar-blue {
    --minnow-avatar-bg: var(--minnow-color-info-bg);
    --minnow-avatar-fg: var(--minnow-color-info-fg);
  }
</style>
<p class="mn-cluster">
  <minnow-avatar class="avatar-green" label="Ana Silva"></minnow-avatar>
  <minnow-avatar class="avatar-blue" label="Bo Li"></minnow-avatar>
</p>
```

## Keyboard

None. An avatar isn't a Tab stop and handles no keys. Inside a link or button, that control's
keys apply.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property         | Attribute        | Type                   | Default    | Description                                                                    |
| ---------------- | ---------------- | ---------------------- | ---------- | ------------------------------------------------------------------------------ |
| `label`          | `label`          | `string`               | none       | The name, read once in every state. None or empty: decorative.                 |
| `src`            | `src`            | `string`               | none       | Photo URL. Reflects.                                                           |
| `srcset`         | `srcset`         | `string`               | none       | Density candidates (`1x`, `2x`). Reflects.                                     |
| `loading`        | `loading`        | `'eager' \| 'lazy'`    | `'eager'`  | As native `img.loading`. Reflects.                                             |
| `referrerPolicy` | `referrerpolicy` | `ReferrerPolicy`       | none       | As native `img.referrerPolicy`. Reflects.                                      |
| `initials`       | `initials`       | `string`               | none       | Fallback text, shown as given. None: from `label`.                             |
| `shape`          | `shape`          | `'circle' \| 'square'` | `'circle'` | Circle or rounded square. Reflects.                                            |
| `status`         | none             | read-only              |            | `'empty' \| 'loading' \| 'loaded' \| 'error'`; read it after `updateComplete`. |

Events: `load` and `error` (`Event`, not bubbling, as native). Slots: `icon` (replaces initials from
`label` and the person icon), `badge` (one `minnow-badge`). Parts: `base`, `image`, `initials`, `icon`, `badge`. Custom
states: `:state(empty)`, `:state(loading)`, `:state(loaded)`, `:state(error)`.

## Accessibility notes

- **One name in every state:** `label` names the avatar as an image whether the photo has loaded,
  failed, or is loading. The photo, initials, and icon inside are never read on their own, so
  nothing is read twice and a broken photo never reads its file name.
- **Decorative when the name is beside it:** leave `label` off and the avatar is hidden from
  screen readers.
- **In a control, the avatar names it:** a link holding only an avatar is named by its `label`
  ("Profile: Ana Silva"); a button with a written name and a decorative avatar reads only the
  written name.
- **Badges are read after the name** ("Ana Silva, Online"). Give every dot a `label`, so the
  meaning isn't colour alone.
- **Contrast:** initials are at least 12.02:1 against the fill, in both themes. A presence dot is
  at least 4.58:1 against the fill and 5.48:1 against the page.
- **Forced colors:** the fill becomes the window colour with a visible edge; photos keep their
  colours.
- **Motion:** the photo's fade-in is instant with reduced motion.

## Known limits

- **The photo isn't in `document.images`,** and it's drawn in the avatar's shadow root. Use a
  native `<img>` with the frame utilities if a script or crawler needs a real image element.
- **No `sizes`, `crossorigin`, or `decoding`;** avatars are a fixed size, so density `srcset` is
  enough.
- **Before the script loads,** nothing shows. Reserve the space so the page doesn't shift:
  `minnow-avatar:not(:defined) { display: inline-block; inline-size: var(--minnow-avatar-size, 2.5rem); aspect-ratio: 1; }`
- **No group element:** a row of avatars is a list with the recipe above.
- **A slotted icon must be hidden** (`aria-hidden="true"`): a decorative avatar can't hide slotted
  content for you in every browser.

## Do and don't

- **Do** give `label` the person's or team's name, and leave it off when the name is written beside
  the avatar.
- **Do** write a link's or icon button's avatar `label` to read as the control's name.
- **Do** set `--minnow-avatar-size: 1.5em` for an avatar inside a button.
- **Don't** make the avatar itself pressable with a click listener: wrap it in a link or button.
- **Don't** use colour to tell people apart without their names or initials.
- **Don't** put a count on an avatar smaller than 40px.
