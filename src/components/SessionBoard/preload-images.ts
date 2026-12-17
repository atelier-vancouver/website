import { centerHtml, noteMarkdown, type Deck, type Slide } from "./decks";
import { markdown } from "./markdown";

// Fetches every slide image ahead of time, one at a time in the order the slides will be
// shown, so changing slides never waits on the network.

function slideImages(slide: Slide) {
  const html = [
    centerHtml(slide, markdown),
    ...Object.values(slide.corners).map((note) => markdown(noteMarkdown(note))),
  ].join("");
  const doc = new DOMParser().parseFromString(html, "text/html");
  return [...doc.images].map(
    (img) => new URL(img.getAttribute("src") ?? "", location.href).href,
  );
}

// The slides after the current one, then the ones before it, then the other decks.
function viewingOrder(decks: Deck[], deck: Deck, index: number) {
  return [
    ...deck.slides.slice(index + 1),
    ...deck.slides.slice(0, index).reverse(),
    ...decks.filter((d) => d !== deck).flatMap((d) => d.slides),
  ];
}

// Kept so the decoded images stay in memory for the whole session.
const loaded = new Map<string, HTMLImageElement>();

let run = 0;
export async function preloadSlideImages(
  decks: Deck[],
  deck: Deck,
  index: number,
) {
  const id = ++run;
  const urls = viewingOrder(decks, deck, index).flatMap(slideImages);
  for (const url of urls) {
    if (id !== run) return; // newer decks took over
    if (loaded.has(url)) continue;
    const img = new Image();
    img.src = url;
    loaded.set(url, img);
    try {
      await img.decode();
    } catch {
      loaded.delete(url); // try again next time
    }
  }
}

// Resolves once the images shown on the page have loaded (or failed), or after 5 seconds.
// Hidden lazy images (like the night light) never load, so they don't count.
export function imagesLoaded(root: ParentNode) {
  const pending = [...root.querySelectorAll("img")]
    .filter((img) => !img.complete && img.checkVisibility())
    .map(
      (img) =>
        new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }),
    );
  return Promise.race([
    Promise.all(pending),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ]);
}
