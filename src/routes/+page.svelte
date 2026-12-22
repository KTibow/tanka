<script lang="ts">
  import { untrack } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { Button, Dialog, Icon, snackbar } from "m3-svelte";
  import iconShuffle from "@ktibow/iconset-material-symbols/casino-outline";
  import iconColors from "@ktibow/iconset-material-symbols/palette-outline";
  import iconSurprise from "@ktibow/iconset-material-symbols/auto-awesome-outline";
  import iconUndo from "@ktibow/iconset-material-symbols/undo";
  import iconRedo from "@ktibow/iconset-material-symbols/redo";
  import iconLink from "@ktibow/iconset-material-symbols/link";
  import iconKeys from "@ktibow/iconset-material-symbols/keyboard-outline";
  import iconAuto from "@ktibow/iconset-material-symbols/contrast";
  import iconLight from "@ktibow/iconset-material-symbols/light-mode-outline";
  import iconDark from "@ktibow/iconset-material-symbols/dark-mode-outline";
  import iconLock from "@ktibow/iconset-material-symbols/lock";
  import iconUnlock from "@ktibow/iconset-material-symbols/lock-open-outline";
  import iconReset from "@ktibow/iconset-material-symbols/restart-alt";
  import { Studio } from "#lib/studio.svelte.ts";
  import { toDesign } from "#lib/settings.ts";
  import Export from "#lib/ui/Export.svelte";
  import Gallery from "#lib/ui/Gallery.svelte";
  import Palettes from "#lib/ui/Palettes.svelte";
  import Setting from "#lib/ui/Setting.svelte";
  import SizeFields from "#lib/ui/SizeFields.svelte";

  const studio = new Studio(untrack(() => new URLSearchParams(page.url.search)));
  const { width, height, colors } = $derived(studio.settings);
  const params = $derived(toDesign(studio.settings).params);

  // The link follows the design. Browsers limit how often it may change, so it waits for a pause.
  $effect(() => {
    const url = "?" + studio.query;
    const timer = setTimeout(() => goto(url, { shallow: true, replace: true }), 250);
    return () => clearTimeout(timer);
  });
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL("?" + studio.query, location.href).href);
      snackbar("Link copied");
    } catch {
      snackbar("This browser wouldn't copy it. The link is in the address bar.");
    }
  };

  // The interface takes its color from the design.
  $effect(() => document.documentElement.style.setProperty("--m3v-source", colors.from));

  const themes = ["", "light", "dark"] as const;
  const themeNames = { "": "Match system", light: "Light", dark: "Dark" };
  let theme = $state(themes.find((t) => t == document.documentElement.dataset.theme) ?? "");
  const nextTheme = () => {
    theme = themes[(themes.indexOf(theme) + 1) % themes.length];
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.tankaTheme = theme;
    } catch {
      // Private windows may not store it, and it still works until the page closes.
    }
  };

  const groups = $derived.by(() => {
    const all = Object.entries(studio.generator.controls).filter(
      ([, c]) => c.when?.(params) ?? true,
    );
    const isColor = ([, c]: (typeof all)[number]) => c.type == "color" || c.group == "color";
    return {
      layout: all.filter(([, c]) => c.group == "layout"),
      color: all.filter(isColor),
      shape: all.filter((entry) => !isColor(entry) && entry[1].group != "layout"),
    };
  });

  let showKeys = $state(false);
  let exporter: Export;
  const keys: [key: string, name: string, run: () => void][] = [
    ["Space", "Shuffle the shape", () => studio.shuffle()],
    ["C", "Shuffle the colors", () => studio.shuffleColors()],
    ["R", "Surprise me: new shape, settings and colors", () => studio.surprise()],
    ["L", "Lock the colors", () => (studio.lockColors = !studio.lockColors)],
    ["J", "Next generator", () => studio.step(1)],
    ["K", "Previous generator", () => studio.step(-1)],
    ["S", "Save as SVG, or as PNG if it has none", () => exporter.save()],
    ["?", "Show these shortcuts", () => (showKeys = true)],
  ];
  const onkeydown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isTyping = target.matches(
      "input:not([type=range], [type=radio], [type=checkbox]), select",
    );
    if (isTyping || e.altKey || showKeys) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() == "z") e.shiftKey ? studio.redo() : studio.undo();
      else if (e.key == "y") studio.redo();
      else return;
      return e.preventDefault();
    }
    // Space already means something on a button or a checkbox.
    if (e.key == " " && target.matches("button, a, label, input:not([type=range])")) return;
    const found = keys.find(([key]) => key == (e.key == " " ? "Space" : e.key.toUpperCase()));
    if (!found) return;
    e.preventDefault();
    found[2]();
  };
</script>

<svelte:window {onkeydown} />

{#snippet iconButton(icon: typeof iconUndo, label: string, onclick: () => void, disabled = false)}
  <Button variant="text" iconType="full" title={label} aria-label={label} {onclick} {disabled}>
    <Icon {icon} />
  </Button>
{/snippet}

<div class="app">
  <header>
    <h1>Tanka</h1>
    {@render iconButton(iconLink, "Copy link to this design", copyLink)}
    <span class="keys">
      {@render iconButton(iconKeys, "Keyboard shortcuts", () => (showKeys = true))}
    </span>
    {@render iconButton(
      { "": iconAuto, light: iconLight, dark: iconDark }[theme],
      "Theme: " + themeNames[theme],
      nextTheme,
    )}
  </header>
  <div class="gallery"><Gallery {studio} /></div>

  <main>
    <div class="stage">
      <div
        class="art"
        role="img"
        aria-label="{studio.generator.name}, {width} by {height}"
        style:--ratio={width / height}
      >
        {@html studio.svg}
      </div>
    </div>
    <div class="toolbar">
      {@render iconButton(iconUndo, "Undo", () => studio.undo(), !studio.canUndo)}
      <Button iconType="left" size="m" onclick={() => studio.shuffle()}>
        <Icon icon={iconShuffle} /> Shuffle
      </Button>
      <Button
        variant="tonal"
        size="m"
        iconType="full"
        title="Shuffle colors"
        aria-label="Shuffle colors"
        onclick={() => studio.shuffleColors()}
      >
        <Icon icon={iconColors} />
      </Button>
      <Button
        variant="tonal"
        size="m"
        iconType="full"
        title="Surprise me"
        aria-label="Surprise me: new shape, settings and colors"
        onclick={() => studio.surprise()}
      >
        <Icon icon={iconSurprise} />
      </Button>
      {@render iconButton(iconRedo, "Redo", () => studio.redo(), !studio.canRedo)}
    </div>
  </main>

  <aside aria-label="Settings">
    <div class="settings">
      <section>
        <SizeFields {studio} />
      </section>
      {#if groups.layout.length}
        <section>
          {#each groups.layout as [key, control] (studio.generator.id + key)}
            <Setting {control} value={params[key]} onchange={(v) => studio.setParam(key, v)} />
          {/each}
        </section>
      {/if}
      <section>
        <div class="heading">
          <h2>Shape</h2>
          {@render iconButton(iconReset, "Reset these settings", () => studio.reset())}
        </div>
        {#each groups.shape as [key, control] (studio.generator.id + key)}
          <Setting {control} value={params[key]} onchange={(v) => studio.setParam(key, v)} />
        {/each}
      </section>
      <section>
        <div class="heading">
          <h2>Color</h2>
          {@render iconButton(
            studio.lockColors ? iconLock : iconUnlock,
            studio.lockColors
              ? "Let surprises change the colors"
              : "Keep these colors in surprises",
            () => (studio.lockColors = !studio.lockColors),
          )}
        </div>
        <Palettes {studio} />
        {#each groups.color as [key, control] (studio.generator.id + key)}
          <Setting
            {control}
            value={params[key]}
            onchange={(v) =>
              control.type == "color"
                ? studio.setColors({ [control.role]: v })
                : studio.setParam(key, v)}
          />
        {/each}
      </section>
    </div>
    <section class="export">
      <Export {studio} bind:this={exporter} />
    </section>
  </aside>
</div>

<Dialog headline="Keyboard shortcuts" bind:open={showKeys}>
  <dl>
    {#each keys as [key, name] (key)}
      <dt><kbd>{key}</kbd></dt>
      <dd>{name}</dd>
    {/each}
    <dt><kbd>Ctrl</kbd> <kbd>Z</kbd></dt>
    <dd>Undo, and with Shift, redo</dd>
  </dl>
  {#snippet buttons()}
    <Button variant="text" onclick={() => (showKeys = false)}>Close</Button>
  {/snippet}
</Dialog>

<style>
  .app {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  header {
    display: flex;
    align-items: center;
    padding: 0.5rem 0.5rem 0 1rem;
  }
  h1 {
    flex: 1;
    @apply --m3-title-large;
  }
  h2 {
    @apply --m3-title-medium;
  }
  .keys {
    display: none;
  }
  .gallery {
    min-height: 0;
  }

  main {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    background-color: var(--m3c-surface);
  }
  .stage {
    display: grid;
    place-items: center;
    height: 38svh;
    margin: 0.5rem 1rem 0;
    container-type: size;
  }
  .art {
    width: min(100cqw, 100cqh * var(--ratio));
    aspect-ratio: var(--ratio);
    border-radius: var(--m3-shape-medium);
    overflow: hidden;
    /* Shows through where there is no background. */
    background: repeating-conic-gradient(#8883 0 25%, #8881 0 50%) 0 0 / 1.25rem 1.25rem;
  }
  .art > :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem;
  }

  .settings {
    display: contents;
  }
  aside {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.25rem 1rem max(1rem, env(safe-area-inset-bottom));
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: var(--m3-shape-large);
    background-color: var(--m3c-surface-container-low);
  }
  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-block: -0.5rem;
    margin-inline-end: -0.5rem;
  }

  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.75rem 1rem;
    margin: 0;
  }
  dd {
    margin: 0;
  }
  kbd {
    padding: 0.125rem 0.5rem;
    border-radius: var(--m3-shape-extra-small);
    background-color: var(--m3c-surface-container-highest);
    color: var(--m3c-on-surface);
    @apply --m3-label-large;
  }

  @media (width >= 60rem) {
    .app {
      grid-template: auto minmax(0, 1fr) / 13rem minmax(0, 1fr) 21rem;
      grid-template-areas: "header main aside" "gallery main aside";
      height: 100dvh;
    }
    header {
      grid-area: header;
      padding-bottom: 0.5rem;
    }
    .keys {
      display: contents;
    }
    .gallery {
      grid-area: gallery;
      display: grid;
    }
    main {
      grid-area: main;
      position: static;
      min-height: 0;
    }
    .stage {
      flex: 1;
      height: auto;
      margin: 1.5rem 1rem 0;
    }
    .toolbar {
      padding: 1rem;
    }
    aside {
      grid-area: aside;
      min-height: 0;
      padding: 0.75rem 0.75rem 0.75rem 0;
    }
    .settings {
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 0.5rem;
      min-height: 0;
      overflow: auto;
      border-radius: var(--m3-shape-large) var(--m3-shape-large) 0 0;
      scrollbar-width: thin;
      /* Fades out at the bottom, so it's clear there is more. The padding is what fades at the end. */
      padding-bottom: 2rem;
      mask-image: linear-gradient(to top, transparent, #000 3rem);
    }
    .settings > section {
      flex: none;
    }
  }
</style>
