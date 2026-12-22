<script lang="ts">
  import { parseHex } from "#lib/gen/color.ts";

  let {
    label,
    value,
    onchange,
  }: { label: string; value: string; onchange: (value: string) => void } = $props();

  let typed: string | undefined = $state();
  const type = (text: string) => {
    typed = text;
    const color = parseHex(text);
    // Three digits are often the start of six, so they wait until the field is left.
    if (color && text.trim().replace("#", "").length == 6) onchange(color);
  };
  const leave = () => {
    const color = typed && parseHex(typed);
    if (color) onchange(color);
    typed = undefined;
  };
</script>

<div class="field">
  <span>{label}</span>
  <input
    class="hex"
    type="text"
    spellcheck="false"
    autocomplete="off"
    maxlength="9"
    aria-label="{label} hex code"
    aria-invalid={typed != undefined && !parseHex(typed)}
    value={typed ?? value}
    oninput={(e) => type(e.currentTarget.value)}
    onfocus={(e) => e.currentTarget.select()}
    onblur={leave}
    onkeydown={(e) => e.key == "Enter" && leave()}
  />
  <input
    class="swatch"
    type="color"
    aria-label={label}
    {value}
    oninput={(e) => onchange(e.currentTarget.value)}
  />
</div>

<style>
  .field {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  span {
    flex: 1;
    @apply --m3-label-large;
  }
  .hex {
    width: 6rem;
    height: 2.5rem;
    padding: 0 0.75rem;
    border: none;
    border-radius: var(--m3-shape-small);
    background-color: var(--m3c-surface-container-highest);
    color: var(--m3c-on-surface);
    @apply --m3-body-medium;
    font-variant-numeric: tabular-nums;
  }
  .hex[aria-invalid="true"] {
    outline: 2px solid var(--m3c-error);
  }
  .swatch {
    appearance: none;
    width: 3rem;
    height: 2.5rem;
    padding: 0;
    border: 1px solid var(--m3c-outline-variant);
    border-radius: var(--m3-shape-small);
    background: none;
    overflow: hidden;
    cursor: pointer;
  }
  .swatch::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  .swatch::-webkit-color-swatch,
  .swatch::-moz-color-swatch {
    border: none;
    border-radius: 0;
  }
</style>
