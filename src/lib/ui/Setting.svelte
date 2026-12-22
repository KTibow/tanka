<script lang="ts">
  import { Slider, Switch } from "m3-svelte";
  import type { Control, Value } from "#lib/gen/types.ts";
  import Choice from "./Choice.svelte";
  import ColorField from "./ColorField.svelte";

  let {
    control,
    value,
    onchange,
  }: { control: Control; value: Value; onchange: (value: Value) => void } = $props();

  // 0 to 1 reads better as a percentage.
  const isShare = $derived(control.type == "range" && control.min >= 0 && control.max <= 1);
  const text = $derived(isShare ? Math.round(+value * 100) + "%" : String(value));
</script>

{#if control.type == "range"}
  <div class="range">
    <div class="heading"><span>{control.label}</span><output>{text}</output></div>
    <Slider
      bind:value={() => +value, onchange}
      min={control.min}
      max={control.max}
      step={control.step}
      showValue={false}
      aria-label={control.label}
      aria-valuetext={text}
    />
  </div>
{:else if control.type == "toggle"}
  <label class="toggle">
    <span>{control.label}</span>
    <Switch bind:checked={() => !!value, onchange} />
  </label>
{:else if control.type == "color"}
  <ColorField label={control.label} value={String(value)} {onchange} />
{:else}
  <Choice {control} value={String(value)} {onchange} />
{/if}

<style>
  .heading,
  .toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    @apply --m3-label-large;
  }
  output {
    color: var(--m3c-on-surface-variant);
    font-variant-numeric: tabular-nums;
  }
  .toggle {
    min-height: 2.5rem;
    cursor: pointer;
  }
</style>
