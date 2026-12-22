import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { functionsMixins } from "vite-plugin-functions-mixins";
import { defineConfig } from "vitest/config";

export default defineConfig({
  build: { cssTarget: "esnext" },
  plugins: [
    sveltekit({
      adapter: adapter(),
      compilerOptions: { runes: true },
      // BASE_PATH is the folder the site is served from, like /tanka on GitHub Pages.
      paths: { base: (process.env.BASE_PATH ?? "") as "" | `/${string}`, relative: true },
    }),
    functionsMixins({ deps: ["m3-svelte"] }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
});
