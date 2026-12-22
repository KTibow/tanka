<script lang="ts">
  import { Button, ConnectedButtons, Icon, snackbar } from "m3-svelte";
  import iconDownload from "@ktibow/iconset-material-symbols/download";
  import { canExport, download, pictureIn, toCss, toPng } from "#lib/export.ts";
  import type { Studio } from "#lib/studio.svelte.ts";

  let { studio }: { studio: Studio } = $props();
  const { width, height } = $derived(studio.settings);

  const hasSvg = $derived(!pictureIn(studio.svg));

  let wantedScale = $state(1);
  const scale = $derived(
    [4, 3, 2, 1].find((s) => s <= wantedScale && canExport(width, height, s)) ?? 1,
  );
  const name = $derived(`tanka-${studio.generator.id}-${studio.settings.seed}`);

  const saveSvg = () => download(new Blob([studio.svg], { type: "image/svg+xml" }), name + ".svg");
  const png = () => toPng(studio.svg, width, height, scale);
  const savePng = async () => {
    try {
      download(await png(), name + ".png");
    } catch {
      snackbar("This browser couldn't make a PNG that large. Try a smaller scale.");
    }
  };

  export const save = () => (hasSvg ? saveSvg() : savePng());

  const copy = async (what: string, write: () => Promise<void>) => {
    try {
      await write();
      snackbar(what + " copied");
    } catch {
      snackbar(`This browser wouldn't copy the ${what}`);
    }
  };
  const copyText = (what: string, text: string) =>
    copy(what, () => navigator.clipboard.writeText(text));
  // Safari only allows this if the item is made right away and filled in later.
  const copyPng = () =>
    copy("PNG", () => navigator.clipboard.write([new ClipboardItem({ "image/png": png() })]));
</script>

<div class="scale">
  <span id="scale-label">PNG size <output>{width * scale} × {height * scale}</output></span>
  <ConnectedButtons>
    {#each [1, 2, 3, 4] as s (s)}
      <Button variant="tonal" size="xs" square label>
        <input
          type="radio"
          name="scale"
          disabled={!canExport(width, height, s)}
          checked={s == scale}
          onchange={() => (wantedScale = s)}
        />{s}×
      </Button>
    {/each}
  </ConnectedButtons>
</div>
<div class="buttons">
  {#if hasSvg}
    <Button iconType="left" onclick={saveSvg}><Icon icon={iconDownload} /> SVG</Button>
  {/if}
  <Button iconType="left" onclick={savePng}><Icon icon={iconDownload} /> PNG</Button>
</div>
<div class="buttons copies">
  <span>Copy</span>
  {#if hasSvg}
    <Button variant="tonal" aria-label="Copy SVG" onclick={() => copyText("SVG", studio.svg)}>
      SVG
    </Button>
  {/if}
  <Button variant="tonal" aria-label="Copy PNG" onclick={copyPng}>PNG</Button>
  <Button
    variant="tonal"
    aria-label="Copy CSS"
    onclick={() => copyText("CSS", toCss(studio.svg, width, height))}
  >
    CSS
  </Button>
</div>

<style>
  .scale {
    display: flex;
    align-items: center;
    justify-content: space-between;
    @apply --m3-label-large;
  }
  output {
    display: block;
    color: var(--m3c-on-surface-variant);
    font-variant-numeric: tabular-nums;
    @apply --m3-body-small;
  }
  .buttons {
    display: flex;
    gap: 0.5rem;
  }
  .buttons > :global(*) {
    flex: 1;
    white-space: nowrap;
  }
  .copies {
    align-items: center;
    @apply --m3-label-large;
  }
  .copies > span {
    flex: none;
    padding-inline-end: 0.5rem;
  }
</style>
