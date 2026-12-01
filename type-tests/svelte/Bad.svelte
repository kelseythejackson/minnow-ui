<script lang="ts">
  let count: number = $state(0);
</script>

<minnow-tree selection="several"></minnow-tree>
<minnow-slider value="5"></minnow-slider>
<minnow-select onminnow-open={(e) => e.detail.nope}></minnow-select>
<minnow-select onminnow-open={(e) => (count = e.detail.open)}></minnow-select>
