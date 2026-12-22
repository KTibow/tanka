<script lang="ts">
  import { generators, render } from "#lib/gen/index.ts";
  import { toDataUrl } from "#lib/export.ts";
  import { toDesign } from "#lib/settings.ts";
  import type { Studio } from "#lib/studio.svelte.ts";

  let { studio }: { studio: Studio } = $props();

  // Thumbnails wait for a pause, so they never slow a slider down.
  const draw = () =>
    generators.map(({ id }) =>
      toDataUrl(render(toDesign({ ...studio.peek(id), width: 900, height: 600 }))),
    );
  let thumbnails = $state.raw(draw());
  $effect(() => {
    void studio.settings;
    const timer = setTimeout(() => (thumbnails = draw()), 200);
    return () => clearTimeout(timer);
  });

  const reveal = (current: boolean) => (node: HTMLElement) => {
    if (current) node.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
</script>

<nav aria-label="Generators">
  {#each generators as { id, name }, i (id)}
    {const current = $derived(id == studio.generator.id)}
    <button
      class="m3-layer"
      aria-current={current}
      onclick={() => studio.open(id)}
      {@attach reveal(current)}
    >
      <img src={thumbnails[i]} alt="" width="900" height="600" />
      <span>{name}</span>
    </button>
  {/each}
</nav>

<style>
  nav {
    display: flex;
    gap: 0.5rem;
    overflow: auto;
    padding: 0.5rem 1rem;
    scrollbar-width: none;
  }
  button {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: none;
    gap: 0.375rem;
    width: 7rem;
    padding: 0.375rem;
    border: none;
    border-radius: var(--m3-shape-medium);
    background: none;
    color: var(--m3c-on-surface-variant);
    text-align: start;
    cursor: pointer;
    @apply --m3-label-medium;
  }
  button[aria-current="true"] {
    background-color: var(--m3c-secondary-container);
    color: var(--m3c-on-secondary-container);
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--m3-shape-small);
  }
  span {
    padding-inline: 0.25rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (width >= 60rem) {
    nav {
      flex-direction: column;
      padding: 0 0.75rem 0.75rem;
      scrollbar-width: thin;
    }
    button {
      width: 100%;
    }
    span {
      @apply --m3-label-large;
      padding-block-end: 0.125rem;
    }
  }
</style>
