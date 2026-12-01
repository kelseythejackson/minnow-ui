<script lang="ts">
  let open = $state(false);
</script>

<minnow-select label="Size" required hideLabel onminnow-open={(e) => (open = e.detail.open)}>
  <minnow-option value="s">Small</minnow-option>
</minnow-select>
<minnow-tree selection="single" onminnow-select={(e) => e.detail.item.level}></minnow-tree>
<minnow-slider label="Volume" value={5}></minnow-slider>
<p>{open}</p>
