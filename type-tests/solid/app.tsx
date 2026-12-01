import type {} from 'minnow/solid';

export const good = (
  <div>
    <minnow-select
      label="Size"
      required
      hide-label
      onMinnow-open={(e) => {
        const open: boolean = e.detail.open;
        return open;
      }}
      onInput={(e) => e.type}
    >
      <minnow-option value="s">Small</minnow-option>
    </minnow-select>
    <minnow-tree selection="single" onMinnow-select={(e) => e.detail.item.level} />
    <minnow-treegrid onMinnow-activate={(e) => e.detail.cell} />
    <minnow-link current="auto" new-tab-label="(new tab)">
      <a href="/">Home</a>
    </minnow-link>
    <minnow-slider label="Volume" value={5} prop:value={5} min={0} max={10} />
    <minnow-dialog label="Settings" onMinnow-close={(e) => e.detail.returnValue} />
  </div>
);

// @ts-expect-error: not 'none' | 'single' | 'multiple'
export const badValue = <minnow-tree selection="several" />;

// @ts-expect-error: the open contract's detail has no 'nope'
export const badDetail = <minnow-select onMinnow-open={(e) => e.detail.nope} />;

// @ts-expect-error: a slider's value is a number
export const badType = <minnow-slider prop:value="5" />;

// @ts-expect-error: no such element
export const badTag = <minnow-nope />;
