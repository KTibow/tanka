# Tanka

Makes SVG backgrounds in the browser: blobs, waves, layers, gradients, low poly grids and scatters. Use it at <https://kendell.dev/tanka/>.

![Tanka showing layered waves, with the generators on the left and the settings on the right](screenshot.png)

To run it yourself:

```sh
pnpm install
pnpm dev
```

`pnpm check` and `pnpm test` check it, and `pnpm build` makes a static site in `build/`. Set `BASE_PATH=/tanka` when it will be served from a folder.

[NOTES.md](NOTES.md) explains how to add a generator.

Tanka is inspired by haikei, which went offline, and is not affiliated with it.
