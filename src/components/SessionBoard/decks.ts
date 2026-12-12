import { computed, ref } from "vue";
import donateQrUrl from "@/assets/images/opencollective-qr.svg?url";
import grainImageUrl from "@/assets/images/session-board/grain.png?url";
import logoImageUrl from "@/assets/images/session-board/logo.svg?url";
import lumaHeaderImageUrl from "./assets/luma-header.png?url";
import merchImageUrl from "./assets/merch.png?url";
import { defaultDecks } from "./default-decks";
import wifiQrUrl from "./wifi-qr-code.svg?url";

// The decks edited on admin.atelier.place/slides. These types mirror src/admin/slides.ts in
// host-discord-bot.

export interface SlideImage {
  src: string;
  width: string;
  invert?: boolean;
  frame?: boolean;
  above?: boolean;
}
export interface Note {
  label: string;
  text: string;
  size: 1 | 2 | 3;
  image?: SlideImage;
}
export interface Slide {
  id: string;
  name: string;
  layout: "question" | "timer" | "text" | "logo";
  text: string;
  minutes: number;
  image?: SlideImage;
  corners: Record<"topLeft" | "topRight" | "bottomLeft" | "bottomRight", Note>;
}
export interface Deck {
  id: string;
  name: string;
  slides: Slide[];
}

const CACHE_KEY = "session-decks";
function cachedDecks(): Deck[] | undefined {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}

// Starts with the last decks this browser saw (or the bundled ones), so a session can run
// with no connection, then switches to the published ones.
export const decks = ref<Deck[]>(cachedDecks() ?? defaultDecks());
export async function loadDecks() {
  try {
    const response = await fetch("/api/slides", {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw new Error(`Slides unavailable (${response.status})`);
    const value: { decks: Deck[] } = await response.json();
    if (!value.decks.length) return;
    decks.value = value.decks;
    localStorage.setItem(CACHE_KEY, JSON.stringify(value.decks));
  } catch (error) {
    console.warn("Using saved slides.", error);
  }
}

// UBC meets on weekends, Weeknights on weekdays.
export const defaultDeck = computed(() => {
  const isWeekend = [0, 6].includes(new Date().getDay());
  const id = isWeekend ? "UBC" : "Weeknights";
  return decks.value.find((d) => d.id === id) ?? decks.value[0];
});

const builtins: Record<string, string> = {
  "builtin:donate-qr": donateQrUrl,
  "builtin:wifi-qr": wifiQrUrl,
  "builtin:merch": merchImageUrl,
  "builtin:luma": lumaHeaderImageUrl,
};
function imageHtml(image: SlideImage) {
  const src =
    builtins[image.src] ??
    `/api/slides/images/${image.src.replace("upload:", "")}`;
  const classes = [
    "slide-image",
    image.invert && "invert",
    image.frame && "frame",
    image.above && "above",
  ];
  return `<img class="${classes.filter(Boolean).join(" ")}" style="width: ${image.width}" src="${src}" alt="" />`;
}

const logoHtml = `
<div style="background-color: var(--session-bg, #f6f2ee); position: absolute; inset: 0; z-index: 10; align-content: center;">
  <img src="${grainImageUrl}" alt="" style="position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; mix-blend-mode: soft-light; opacity: var(--session-grain-opacity, 1); display: block; object-fit: cover;" />
  <img src="${logoImageUrl}" alt="" style="display: block; height: auto; width: calc(100% - 5rem); margin: 0 auto; filter: var(--session-logo-filter, none);" />
</div>`;

// Notes are Markdown, where raw HTML is allowed.
export const noteMarkdown = (note: Note) =>
  [note.text, note.image && imageHtml(note.image)].filter(Boolean).join("\n\n");

export function centerHtml(slide: Slide, markdown: (text: string) => string) {
  if (slide.layout === "logo") return logoHtml;
  const image = slide.image ? imageHtml(slide.image) : "";
  const text = markdown(slide.text);
  return slide.image?.above ? image + text : text + image;
}
