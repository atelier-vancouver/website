import { computed } from "vue";
import { useUrlSearchParams } from "@vueuse/core";
import {
  centerHtml,
  decks,
  defaultDeck,
  noteMarkdown,
  type Deck,
  type Slide,
} from "./decks";
import { markdown } from "./markdown";

// What is on screen: the current slide of a published deck, plus whatever the host changed
// live. Only the live changes are kept in the URL, so editing a deck on the dashboard updates
// every link to it.

const rawParams = useUrlSearchParams<{
  preset?: string; // deck id
  presetStage?: string; // slide id

  topLeftText?: string;
  topRightText?: string;
  bottomLeftText?: string;
  bottomRightText?: string;

  mainContentState?: "timer" | "text" | "qotd";

  qotd?: string;

  countdownTitle?: string;
  countdownToTime?: string;

  centerText?: string;

  topLeftNotes?: string;
  topLeftNotesSize?: string;
  showTopLeftNotes?: string;

  topRightNotes?: string;
  topRightNotesSize?: string;
  showTopRightNotes?: string;

  bottomLeftNotes?: string;
  bottomLeftNotesSize?: string;
  showBottomLeftNotes?: string;

  bottomRightNotes?: string;
  bottomRightNotesSize?: string;
  showBottomRightNotes?: string;
}>("hash-params", {
  writeMode: "push",
});

export const currentDeck = computed(
  () => decks.value.find((d) => d.id === rawParams.preset) ?? defaultDeck.value,
);
export const currentIndex = computed(() =>
  Math.max(
    0,
    currentDeck.value.slides.findIndex((s) => s.id === rawParams.presetStage),
  ),
);
export const currentSlide = computed(
  () => currentDeck.value.slides[currentIndex.value],
);

type Time = { hour: number; minute: number };
interface Fields {
  topLeftText: string;
  topRightText: string;
  bottomLeftText: string;
  bottomRightText: string;
  mainContentState: "timer" | "text" | "qotd";
  qotd: string;
  countdownTitle: string;
  countdownToTime: Time;
  centerText: string;
  topLeftNotes: string;
  topLeftNotesSize: number;
  showTopLeftNotes: boolean;
  topRightNotes: string;
  topRightNotesSize: number;
  showTopRightNotes: boolean;
  bottomLeftNotes: string;
  bottomLeftNotesSize: number;
  showBottomLeftNotes: boolean;
  bottomRightNotes: string;
  bottomRightNotesSize: number;
  showBottomRightNotes: boolean;
}

// The part of the center each layout fills.
function centerFields(slide: Slide): Partial<Fields> {
  if (slide.layout === "question") return { qotd: slide.text };
  if (slide.layout === "timer") return { countdownTitle: slide.text };
  return { centerText: centerHtml(slide, markdown) };
}

// A slide's content before live changes. The question, timer title and text that its layout
// doesn't use come from the slides before it, so switching layouts live has a starting point.
function fieldsOf(deck: Deck, index: number): Fields {
  const slide = deck.slides[index];
  const { topLeft, topRight, bottomLeft, bottomRight } = slide.corners;
  return {
    qotd: "",
    countdownTitle: "",
    centerText: "",
    ...Object.assign({}, ...deck.slides.slice(0, index + 1).map(centerFields)),
    mainContentState: (
      { question: "qotd", timer: "timer", text: "text", logo: "text" } as const
    )[slide.layout],
    countdownToTime: timeIn(slide.minutes),
    topLeftText: topLeft.label,
    topLeftNotes: noteMarkdown(topLeft),
    topLeftNotesSize: topLeft.size,
    showTopLeftNotes: true,
    topRightText: topRight.label,
    topRightNotes: noteMarkdown(topRight),
    topRightNotesSize: topRight.size,
    showTopRightNotes: true,
    bottomLeftText: bottomLeft.label,
    bottomLeftNotes: noteMarkdown(bottomLeft),
    bottomLeftNotesSize: bottomLeft.size,
    showBottomLeftNotes: true,
    bottomRightText: bottomRight.label,
    bottomRightNotes: noteMarkdown(bottomRight),
    bottomRightNotesSize: bottomRight.size,
    showBottomRightNotes: true,
  };
}
const published = computed(() =>
  fieldsOf(currentDeck.value, currentIndex.value),
);

function field<Key extends keyof Fields>(
  key: Key,
  fromRaw: (raw: string) => Fields[Key],
  toRaw: (value: Fields[Key]) => string = String,
) {
  return computed<Fields[Key]>({
    get: () => {
      const raw = rawParams[key];
      return raw === undefined ? published.value[key] : fromRaw(raw);
    },
    set: (value) => {
      const raw = toRaw(value);
      // Back to the published content: nothing to keep in the URL.
      const isPublished = raw === toRaw(published.value[key]);
      (rawParams as Record<string, string | undefined>)[key] =
        isPublished && key !== "countdownToTime" ? undefined : raw;
    },
  });
}
const text = (raw: string) => raw;
const bool = (raw: string) => raw === "true";

export const topLeftText = field("topLeftText", text);
export const topRightText = field("topRightText", text);
export const bottomLeftText = field("bottomLeftText", text);
export const bottomRightText = field("bottomRightText", text);

export const mainContentState = field(
  "mainContentState",
  (raw) => raw as Fields["mainContentState"],
);
export const qotd = field("qotd", text);
export const countdownTitle = field("countdownTitle", text);
export const countdownToTime = field(
  "countdownToTime",
  (raw) => {
    const [hour, minute] = raw.split(":").map((part) => Number(part) || 0);
    return { hour, minute: minute ?? 0 };
  },
  ({ hour, minute }) => `${hour}:${String(minute).padStart(2, "0")}`,
);
export const centerText = field("centerText", text);

export const topLeftNotes = field("topLeftNotes", text);
export const topLeftNotesSize = field("topLeftNotesSize", Number);
export const showTopLeftNotes = field("showTopLeftNotes", bool);
export const topRightNotes = field("topRightNotes", text);
export const topRightNotesSize = field("topRightNotesSize", Number);
export const showTopRightNotes = field("showTopRightNotes", bool);
export const bottomLeftNotes = field("bottomLeftNotes", text);
export const bottomLeftNotesSize = field("bottomLeftNotesSize", Number);
export const showBottomLeftNotes = field("showBottomLeftNotes", bool);
export const bottomRightNotes = field("bottomRightNotes", text);
export const bottomRightNotesSize = field("bottomRightNotesSize", Number);
export const showBottomRightNotes = field("showBottomRightNotes", bool);

// Opens a deck from its first slide, dropping every live change.
export function openDeck(deck: Deck) {
  for (const key of Object.keys(rawParams)) {
    (rawParams as Record<string, string | undefined>)[key] = undefined;
  }
  rawParams.preset = deck.id;
  enter(deck, 0);
}

// Moves to a slide of the current deck. Live changes carry over (a question typed on Welcome
// stays for Intros) until a slide publishes something different in the same spot.
export function openSlide(index: number) {
  const deck = currentDeck.value;
  if (!deck.slides[index]) return;
  const before = fieldsOf(deck, currentIndex.value);
  const after = fieldsOf(deck, index);
  for (const key of Object.keys(after) as (keyof Fields)[]) {
    if (key === "mainContentState" || before[key] !== after[key]) {
      rawParams[key] = undefined;
    }
  }
  for (const corner of [
    "TopLeft",
    "TopRight",
    "BottomLeft",
    "BottomRight",
  ] as const) {
    const notes = `${corner[0].toLowerCase()}${corner.slice(1)}Notes` as
      | "topLeftNotes"
      | "topRightNotes"
      | "bottomLeftNotes"
      | "bottomRightNotes";
    // A new note is shown even if the last one was hidden.
    if (before[notes] !== after[notes]) {
      rawParams[`show${corner}Notes`] = undefined;
    }
  }
  rawParams.preset = deck.id;
  enter(deck, index);
}

function enter(deck: Deck, index: number) {
  const slide = deck.slides[index];
  rawParams.presetStage = slide.id;
  rawParams.countdownToTime = undefined;
  startTimer();
}
// Timers start when their slide opens. The end time goes in the URL, so reloading keeps it.
export function startTimer() {
  if (currentSlide.value.layout !== "timer" || rawParams.countdownToTime)
    return;
  countdownToTime.value = timeIn(currentSlide.value.minutes);
}

// Counted from the nearest five minutes.
function timeIn(minutes: number): Time {
  const end = new Date();
  end.setMinutes(Math.round(end.getMinutes() / 5) * 5 + minutes);
  return { hour: end.getHours(), minute: end.getMinutes() };
}
