<script lang="ts">
  import { Button, Icon, Select } from "m3-svelte";
  import iconSwap from "@ktibow/iconset-material-symbols/swap-horiz";
  import { maxSize, minSize } from "#lib/settings.ts";
  import { sizes } from "#lib/sizes.ts";
  import type { Studio } from "#lib/studio.svelte.ts";

  let { studio }: { studio: Studio } = $props();
  const { width, height } = $derived(studio.settings);

  const key = $derived(`${width}x${height}`);
  const presets = Object.entries(sizes).flatMap(([group, list]) => [
    { text: group, value: group, disabled: true },
    ...list.map(([name, w, h]) => ({ text: `${name}: ${w} × ${h}`, value: `${w}x${h}` })),
  ]);
  const options = $derived(
    presets.some((p) => p.value == key)
      ? presets
      : [{ text: `Custom: ${width} × ${height}`, value: key }, ...presets],
  );
  const pick = (value: string) => {
    const [w, h] = value.split("x");
    studio.setSize(+w, +h);
  };
</script>

{#snippet side(label: string, value: number, set: (n: number) => void)}
  <label>
    <span class="sr-only">{label}</span>
    <input
      type="number"
      inputmode="numeric"
      min={minSize}
      max={maxSize}
      {value}
      onchange={(e) => {
        if (e.currentTarget.value) set(+e.currentTarget.value);
        // Show what it became, which isn't always what was typed.
        e.currentTarget.value = String(label == "Width" ? width : height);
      }}
    />
  </label>
{/snippet}

<Select label="Canvas" {options} width="100%" bind:value={() => key, pick} />
<div class="sides">
  {@render side("Width", width, (n) => studio.setSize(n, height))}
  <Button
    variant="text"
    iconType="full"
    title="Swap width and height"
    aria-label="Swap width and height"
    onclick={() => studio.setSize(height, width)}
  >
    <Icon icon={iconSwap} />
  </Button>
  {@render side("Height", height, (n) => studio.setSize(width, n))}
</div>

<style>
  .sides {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  label {
    flex: 1;
  }
  input {
    width: 100%;
    height: 2.5rem;
    padding: 0 0.75rem;
    border: none;
    border-radius: var(--m3-shape-small);
    background-color: var(--m3c-surface-container-highest);
    color: var(--m3c-on-surface);
    text-align: center;
    appearance: textfield;
    font-variant-numeric: tabular-nums;
    @apply --m3-body-medium;
  }
  input::-webkit-inner-spin-button {
    display: none;
  }
</style>
