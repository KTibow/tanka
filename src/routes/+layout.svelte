<script lang="ts">
  import "../app.css";
  import type { Snippet } from "svelte";
  import { Snackbar } from "m3-svelte";

  let { children }: { children: Snippet } = $props();
</script>

{@render children()}
<Snackbar />
