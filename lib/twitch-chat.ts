export type ChatPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type ChatMessage = {
  id: string;
  time: number;
  username: string;
  text: string;
  color?: string;
};

export type ChatSettings = {
  useTwitchColors: boolean;
  showUsernames: boolean;
  usernameColor: string;
  textColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  fontSize: number;
  maxLines: number;
  maxCharacters: number;
  position: ChatPosition;
  offset: number;
};

type UnknownRecord = Record<string, unknown>;

type DisplayLine = {
  username?: string;
  text: string;
  color: string;
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const demoMessages: ChatMessage[] = [
  { id: "demo-1", time: 0.7, username: "bytebender", text: "wait this is actually clean", color: "#22C55E" },
  { id: "demo-2", time: 3.2, username: "pixelwitch", text: "the chat is a caption track?", color: "#60A5FA" },
  { id: "demo-3", time: 6.8, username: "shipfast", text: "so viewers can turn it off too", color: "#C084FC" },
  { id: "demo-4", time: 10.1, username: "nullish", text: "W open source", color: "#FB923C" },
  { id: "demo-5", time: 14.6, username: "syntaxerror", text: "the username colors survived", color: "#F472B6" },
  { id: "demo-6", time: 18.4, username: "localhost", text: "ship it", color: "#2DD4BF" },
];

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstString(...values: unknown[]): string | undefined {
  return values.find((value): value is string => typeof value === "string" && value.trim().length > 0)?.trim();
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function getFragmentsText(message: UnknownRecord): string | undefined {
  const fragments = message.fragments;
  if (!Array.isArray(fragments)) return undefined;

  const text = fragments
    .map((fragment) => (isRecord(fragment) && typeof fragment.text === "string" ? fragment.text : ""))
    .join("")
    .trim();

  return text || undefined;
}

export function parseTwitchChat(input: unknown): ChatMessage[] {
  const root = isRecord(input) ? input : undefined;
  const rawComments = Array.isArray(input)
    ? input
    : Array.isArray(root?.comments)
      ? root.comments
      : Array.isArray(root?.Comments)
        ? root.Comments
        : undefined;

  if (!rawComments) {
    throw new Error("No comments array found. Export the chat as TwitchDownloader JSON and try again.");
  }

  const messages = rawComments.flatMap((rawComment, index): ChatMessage[] => {
    if (!isRecord(rawComment)) return [];

    const commenter = isRecord(rawComment.commenter) ? rawComment.commenter : {};
    const message = isRecord(rawComment.message) ? rawComment.message : {};
    const time = firstNumber(
      rawComment.content_offset_seconds,
      rawComment.contentOffsetSeconds,
      rawComment.content_offset,
      rawComment.offset,
    );
    const username = firstString(
      commenter.display_name,
      commenter.displayName,
      commenter.name,
      commenter.login,
      rawComment.username,
      rawComment.user_name,
    );
    const text = firstString(
      message.body,
      getFragmentsText(message),
      rawComment.body,
      rawComment.text,
      rawComment.content,
    );
    const rawColor = firstString(
      message.user_color,
      message.userColor,
      commenter.color,
      rawComment.user_color,
    );

    if (time === undefined || !username || !text) return [];

    return [{
      id: firstString(rawComment._id, rawComment.id) ?? `message-${index}`,
      time: Math.max(0, time),
      username,
      text: text.replace(/\s+/g, " "),
      color: rawColor && HEX_COLOR.test(rawColor) ? rawColor.toUpperCase() : undefined,
    }];
  });

  messages.sort((a, b) => a.time - b.time);

  if (messages.length === 0) {
    throw new Error("The file has comments, but none contain a timestamp, username, and message body.");
  }

  return messages;
}

export function effectiveUsernameColor(message: ChatMessage, settings: ChatSettings): string {
  if (!settings.useTwitchColors) return normaliseColor(settings.usernameColor, "#A7F32B");
  return message.color && HEX_COLOR.test(message.color) ? message.color : colorFromUsername(message.username);
}

export function getVisibleMessages(
  messages: ChatMessage[],
  currentTime: number,
  settings: ChatSettings,
): ChatMessage[] {
  return messages
    .filter((message) => message.time + settings.offset <= currentTime)
    .slice(-settings.maxLines);
}

export function generateYtt(messages: ChatMessage[], settings: ChatSettings): string {
  const adjustedMessages = messages
    .map((message) => ({ ...message, adjustedTime: message.time + settings.offset }))
    .filter((message) => message.adjustedTime >= 0)
    .sort((a, b) => a.adjustedTime - b.adjustedTime);

  if (adjustedMessages.length === 0) {
    throw new Error("The current offset moves every chat message before the beginning of the video.");
  }

  const colors = new Map<string, number>();
  for (const message of adjustedMessages) {
    const color = effectiveUsernameColor(message, settings);
    if (!colors.has(color)) colors.set(color, colors.size + 1);
  }

  const textColor = normaliseColor(settings.textColor, "#FFFFFF");
  const backgroundColor = normaliseColor(settings.backgroundColor, "#000000");
  const backgroundOpacity = Math.min(254, Math.round((settings.backgroundOpacity / 100) * 254));
  const position = positionAttributes(settings.position);
  const justification = settings.position.endsWith("right") ? "1" : "0";

  const penAttributes = (id: number, foreground: string) =>
    `    <pen id="${id}" fc="${foreground}" fo="254" bc="${backgroundColor}" bo="${backgroundOpacity}" ec="#000000" et="4" fs="3" sz="${settings.fontSize}"/>`;

  const head = [
    "  <head>",
    penAttributes(0, textColor),
    ...Array.from(colors, ([color, id]) => penAttributes(id, color)),
    `    <ws id="1" ju="${justification}"/>`,
    `    <wp id="1" ap="${position.ap}" ah="${position.ah}" av="${position.av}"/>`,
    "  </head>",
  ].join("\n");

  const groups = new Map<number, typeof adjustedMessages>();
  for (const message of adjustedMessages) {
    const start = Math.round(message.adjustedTime * 1000);
    const group = groups.get(start) ?? [];
    group.push(message);
    groups.set(start, group);
  }

  const starts = Array.from(groups.keys()).sort((a, b) => a - b);
  const visibleLines: DisplayLine[] = [];
  const paragraphs: string[] = [];

  starts.forEach((start, index) => {
    for (const message of groups.get(start) ?? []) {
      visibleLines.push(...wrapMessage(message, settings));
    }

    const lines = visibleLines.slice(-settings.maxLines);
    const nextStart = starts[index + 1];
    const duration = nextStart === undefined ? 5000 : Math.max(1, nextStart - start);
    const spans = lines.map((line) => lineToYtt(line, colors, settings)).join("");
    paragraphs.push(`    <p t="${start}" d="${duration}" wp="1" ws="1" p="0">${spans}</p>`);
  });

  return [
    "<?xml version=\"1.0\" encoding=\"utf-8\"?>",
    "<timedtext format=\"3\">",
    head,
    "  <body>",
    ...paragraphs,
    "  </body>",
    "</timedtext>",
    "",
  ].join("\n");
}

function lineToYtt(
  line: DisplayLine,
  colors: Map<string, number>,
  settings: ChatSettings,
): string {
  if (!settings.showUsernames || !line.username) {
    return `<s>${escapeXml(line.text)}</s>\n`;
  }

  const pen = colors.get(line.color) ?? 0;
  const username = `<s p="${pen}">${escapeXml(`${line.username}: `)}</s>`;
  const message = line.text ? `\u200b<s>${escapeXml(line.text)}</s>` : "";
  return `${username}${message}\n`;
}

function wrapMessage(message: ChatMessage, settings: ChatSettings): DisplayLine[] {
  const color = effectiveUsernameColor(message, settings);
  if (!settings.showUsernames) {
    return wrapText(message.text, settings.maxCharacters).map((text) => ({ text, color }));
  }

  const prefixLength = message.username.length + 2;
  const firstCapacity = Math.max(0, settings.maxCharacters - prefixLength);
  const firstAndRest = wrapTextWithFirstCapacity(message.text, firstCapacity, settings.maxCharacters);

  return firstAndRest.map((text, index) => ({
    username: index === 0 ? message.username : undefined,
    text,
    color,
  }));
}

function wrapTextWithFirstCapacity(text: string, firstCapacity: number, maxCharacters: number): string[] {
  if (firstCapacity < 4) return ["", ...wrapText(text, maxCharacters)];

  const first = takeLine(text, firstCapacity);
  if (!first.rest) return [first.line];
  return [first.line, ...wrapText(first.rest, maxCharacters)];
}

function wrapText(text: string, maxCharacters: number): string[] {
  const lines: string[] = [];
  let rest = text.trim();

  while (rest) {
    const next = takeLine(rest, maxCharacters);
    lines.push(next.line);
    rest = next.rest;
  }

  return lines.length ? lines : [""];
}

function takeLine(text: string, capacity: number): { line: string; rest: string } {
  const trimmed = text.trim();
  if (trimmed.length <= capacity) return { line: trimmed, rest: "" };

  const candidate = trimmed.slice(0, capacity + 1);
  const breakAt = candidate.lastIndexOf(" ");
  const end = breakAt > 0 ? breakAt : capacity;
  return {
    line: trimmed.slice(0, end).trim(),
    rest: trimmed.slice(end).trim(),
  };
}

function positionAttributes(position: ChatPosition): { ap: string; ah: string; av: string } {
  switch (position) {
    case "top-left": return { ap: "0", ah: "4", av: "5" };
    case "top-right": return { ap: "2", ah: "96", av: "5" };
    case "bottom-left": return { ap: "6", ah: "4", av: "95" };
    case "bottom-right": return { ap: "8", ah: "96", av: "95" };
  }
}

function normaliseColor(color: string, fallback: string): string {
  return HEX_COLOR.test(color) ? color.toUpperCase() : fallback;
}

function colorFromUsername(username: string): string {
  let hash = 0;
  for (let index = 0; index < username.length; index += 1) {
    hash = username.charCodeAt(index) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  return hslToHex(hue, 68, 62);
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = l - chroma / 2;
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hue < 60) [red, green] = [chroma, x];
  else if (hue < 120) [red, green] = [x, chroma];
  else if (hue < 180) [green, blue] = [chroma, x];
  else if (hue < 240) [green, blue] = [x, chroma];
  else if (hue < 300) [red, blue] = [x, chroma];
  else [red, blue] = [chroma, x];

  return `#${[red, green, blue]
    .map((channel) => Math.round((channel + match) * 255).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function formatTimestamp(seconds: number): string {
  const value = Math.max(0, Math.round(seconds));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const remainingSeconds = value % 60;

  return [hours, minutes, remainingSeconds]
    .map((part) => part.toString().padStart(2, "0"))
    .join(":");
}
