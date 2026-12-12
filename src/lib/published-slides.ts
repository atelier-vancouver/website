import { env } from "cloudflare:workers";

// host-discord-bot's PublicSlides entrypoint, reached through the SLIDES service binding.
interface PublicSlides {
  decks(): Promise<unknown[]>;
  image(id: string): Promise<{ type: string; data: string } | null>;
}
export const publishedSlides = () =>
  (env as unknown as { SLIDES: PublicSlides }).SLIDES;
