<script lang="ts">
  import { Button, ConnectedButtons } from "m3-svelte";
  import type { Choice } from "#lib/gen/types.ts";

  let {
    control,
    value,
    onchange,
  }: { control: Choice; value: string; onchange: (value: string) => void } = $props();
  const id = $props.id();
  const labelId = id + "-label";
</script>

{#snippet icon(path: string)}
  <svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><path d={path} fill="currentColor" /></svg>
{/snippet}

<div role="radiogroup" aria-labelledby={labelId}>
  <span class="label" id={labelId}>{control.label}</span>
  {#if control.options.length <= 4}
    <div class="row">
      <ConnectedButtons>
        {#each control.options as option (option.value)}
          <Button variant="tonal" square label title={option.path && option.label}>
            <input
              type="radio"
              name={id}
              checked={option.value == value}
              onchange={() => onchange(option.value)}
              aria-label={option.label}
            />
            {#if option.path}{@render icon(option.path)}{:else}{option.label}{/if}
          </Button>
        {/each}
      </ConnectedButtons>
    </div>
  {:else}
    <div class={["grid", control.options.length == 9 && "anchors"]}>
      {#each control.options as option (option.value)}
        <label class="m3-layer" title={option.label}>
          <input
            class="sr-only"
            type="radio"
            name={id}
            checked={option.value == value}
            onchange={() => onchange(option.value)}
            aria-label={option.label}
          />
          {@render icon(option.path ?? "M-.25-.25H.25V.25H-.25Z")}
        </label>
      {/each}
    </div>
  {/if}
</div>

<style>
  .label {
    display: block;
    margin-bottom: 0.5rem;
    @apply --m3-label-large;
  }
  svg {
    width: 1.25rem;
    height: 1.25rem;
    overflow: visible;
  }
  .row > :global(*) {
    width: 100%;
  }
  .row > :global(* > *) {
    flex: 1;
    padding-inline: 0.5rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.25rem;
  }
  .grid label {
    position: relative;
    display: grid;
    place-items: center;
    height: 2.5rem;
    border-radius: var(--m3-shape-small);
    background-color: var(--m3c-surface-container-highest);
    color: var(--m3c-on-surface-variant);
    cursor: pointer;
  }
  .grid label:has(:checked) {
    background-color: var(--m3c-secondary);
    color: var(--m3c-on-secondary);
  }
  .grid label:has(:focus-visible) {
    outline: 3px solid var(--m3c-secondary);
    outline-offset: 2px;
  }
  .anchors {
    grid-template-columns: repeat(3, 1fr);
    max-width: 12rem;
  }
  .anchors label {
    height: 2rem;
  }
</style>
