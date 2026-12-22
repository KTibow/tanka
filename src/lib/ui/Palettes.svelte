<script lang="ts">
  import { palettes } from "#lib/gen/palettes.ts";
  import { roles } from "#lib/settings.ts";
  import type { Studio } from "#lib/studio.svelte.ts";

  let { studio }: { studio: Studio } = $props();
</script>

<div class="chips" role="group" aria-label="Palettes">
  {#each palettes as palette (palette.name)}
    {const { bg, from, to } = $derived(palette)}
    <button
      title={palette.name}
      aria-label={palette.name}
      aria-pressed={roles.every((role) => studio.settings.colors[role] == palette[role])}
      onclick={() => studio.setColors({ bg, from, to })}
      style:background="linear-gradient(to right, {bg} 34%, {from} 34% 67%, {to} 67%)"
    ></button>
  {/each}
</div>

<style>
  .chips {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.5rem;
  }
  button {
    height: 2rem;
    padding: 0;
    border: 1px solid var(--m3c-outline-variant);
    border-radius: var(--m3-shape-small);
    cursor: pointer;
  }
  button[aria-pressed="true"] {
    outline: 2px solid var(--m3c-primary);
    outline-offset: 2px;
  }
</style>
