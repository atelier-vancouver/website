import type { Deck, Note, Slide } from "./decks";

// What the slideshow shows before it has ever reached the published decks. The live ones are
// edited on admin.atelier.place/slides; host-discord-bot started their history from this same
// content (src/admin/default-decks.ts).

const note = (text = "", size: Note["size"] = 3): Note => ({
  label: "",
  text,
  size,
});

function deck(
  id: string,
  place: string,
  welcome: string,
  hosts: string[],
  topLeft: Note,
): Deck {
  const hostNote = note(`# Hosts\n${hosts.join("\n")}`, 2);
  const slide = (
    id: string,
    name: string,
    content: Pick<Slide, "layout" | "text"> & Partial<Slide>,
    bottomRight: Note,
  ): Slide => ({
    id,
    name,
    minutes: 10,
    ...content,
    corners: {
      topLeft: { ...topLeft, label: ":time:" },
      topRight: { ...note(), label: place },
      bottomLeft: hostNote,
      bottomRight,
    },
  });
  const demos = note(
    "Talk to a host for demos (short 2-min max show and tell)",
    2,
  );
  return {
    id,
    name: id,
    slides: [
      slide(
        "welcome",
        "Welcome",
        { layout: "question", text: "[TODO]" },
        note(welcome),
      ),
      slide(
        "intro",
        "Intros",
        { layout: "question", text: "[TODO]" },
        note(
          "# Intro\n1. Name\n1. What are you working on?\n1. Question of the day",
          2,
        ),
      ),
      slide(
        "work session1",
        "Focus 01",
        { layout: "timer", text: "Break Starts", minutes: 55 },
        demos,
      ),
      slide(
        "break",
        "Break",
        { layout: "timer", text: "Break Ends", minutes: 10 },
        demos,
      ),
      slide(
        "work session2",
        "Focus 02",
        { layout: "timer", text: "Demos Start", minutes: 50 },
        demos,
      ),
      slide(
        "demos",
        "Demos",
        { layout: "text", text: "Gather around for demos!" },
        demos,
      ),
      slide(
        "donations",
        "Donate",
        {
          layout: "text",
          text: "Donate at\natelier.place/donate",
          image: { src: "builtin:donate-qr", width: "20rem", invert: true },
        },
        demos,
      ),
      slide(
        "merch",
        "Merch",
        {
          layout: "text",
          text: "",
          image: { src: "builtin:merch", width: "44.7rem" },
        },
        demos,
      ),
      slide(
        "luma cover",
        "Luma",
        {
          layout: "text",
          text: "Link in Luma description",
          image: {
            src: "builtin:luma",
            width: "50%",
            frame: true,
            above: true,
          },
        },
        note(),
      ),
      slide("group photo logo", "Photo", { layout: "logo", text: "" }, note()),
      slide(
        "see you",
        "Goodbye",
        {
          layout: "text",
          text: "Thank you for coming!\n\nSee you next Tuesday/Sunday",
        },
        {
          ...note("Donate at\natelier.place/donate", 1),
          image: { src: "builtin:donate-qr", width: "14.5rem", invert: true },
        },
      ),
    ],
  };
}

export const defaultDecks = (): Deck[] => [
  deck(
    "UBC",
    "UBC",
    "Welcome to Atelier ❤️",
    ["Alex", "Shradha", "Iris", "Ray"],
    note(),
  ),
  deck(
    "Weeknights",
    "V2 House",
    "Welcome to Atelier Weeknights ❤️",
    ["Jonah", "Shradha", "Alex", "Rae", "Iris", "Ray"],
    {
      ...note("# WIFI\nTELUS3176\nH46MdfvtvJK4", 1),
      image: { src: "builtin:wifi-qr", width: "11.5rem", invert: true },
    },
  ),
];
