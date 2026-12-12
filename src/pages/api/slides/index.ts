import type { APIRoute } from "astro";
import { publishedSlides } from "@/lib/published-slides";

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const decks = await publishedSlides().decks();
    return Response.json(
      { decks },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    // The slideshow falls back to the last decks it saw.
    console.error("Slides unavailable", error);
    return Response.json({ error: "Slides unavailable" }, { status: 503 });
  }
};
