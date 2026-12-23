import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  // The Atelier account, so a deploy can't land in another one.
  accountId: "0c077ae3f272f2ed746c5150347f38e6",
  worker: {
    name: "atelier-website",
    compatibilityDate: "2026-05-23",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    // A Worker with a domain loses its workers.dev address unless it asks to
    // keep it.
    workersDev: true,
    observability: { enabled: true },
    domains: ["atelier.place"],
    env: {
      ASSETS: bindings.assets(),
      // The decks edited on admin.atelier.place/slides, from the atelier-bot
      // Worker (host-discord-bot). Deploy that Worker first when its
      // PublicSlides entrypoint changes.
      SLIDES: bindings.worker({
        worker: "atelier-bot",
        exportName: "PublicSlides",
      }),
    },
  },
});
