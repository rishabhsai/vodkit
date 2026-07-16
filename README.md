# VODkit

A small, local-first web tool for turning Twitch chat exports into styled YouTube YTT subtitle files.

**Live site:** [vodkit.vercel.app](https://vodkit.vercel.app)

## What it does

- Reads TwitchDownloader-style JSON entirely in the browser.
- Previews the chat at any point in the VOD timeline.
- Preserves Twitch username colors or applies one custom color.
- Controls text color, background color and opacity, text size, placement, line count, wrapping, and global timing offset.
- Downloads a styled `.ytt` file for YouTube Studio.

No chat files are uploaded or stored.

## Local development

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Supported input

VODkit accepts JSON with a `comments` or `Comments` array. It supports the common TwitchDownloader snake_case fields as well as Twitch camelCase chat fields.

## Credits

The YTT workflow was informed by the open-source [TwitchChatOffset](https://github.com/saulm314/TwitchChatOffset) project and the wider ecosystem of Twitch chat exporters.
