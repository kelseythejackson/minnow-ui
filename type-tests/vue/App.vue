<script setup lang="ts">
import type { MinnowOpenEventDetail } from 'minnow';

function onOpen(event: CustomEvent<MinnowOpenEventDetail>): boolean {
  return event.detail.open;
}
</script>

<template>
  <minnow-select label="Size" :required="true" :hide-label="true" @minnow-open="onOpen">
    <minnow-option value="s">Small</minnow-option>
  </minnow-select>
  <minnow-tree selection="single" @minnow-select="(e) => e.detail.item.level" />
  <minnow-slider label="Volume" :value="5" />
  <!-- @vue-expect-error not 'none' | 'single' | 'multiple' -->
  <minnow-tree selection="several" />
  <!-- @vue-expect-error a slider's value is a number -->
  <minnow-slider value="5" />
  <!-- @vue-expect-error the open contract's detail has no 'nope' -->
  <minnow-select @minnow-open="(e) => e.detail.nope" />
</template>
