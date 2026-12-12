import type { APIRoute } from "astro";
import { publishedSlides } from "@/lib/published-slides";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const image = await publishedSlides().image(params.id ?? "");
  if (!image) return new Response("Not found", { status: 404 });
  const bytes = Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      "Content-Type": image.type,
      // Each upload has its own id, so it never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
