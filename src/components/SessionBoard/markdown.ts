import showdown from "showdown";

// Same options as SlideView.tsx in host-discord-bot, so the dashboard previews match.
const converter = new showdown.Converter({
  simpleLineBreaks: true,
  noHeaderId: true,
});
export const markdown = (text: string) => converter.makeHtml(text);
