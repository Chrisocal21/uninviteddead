# The relay

Two people who are not at the same computer need something in the middle that passes their messages on. This is it: a small program on Cloudflare, about 60 lines.

**Status: up since Dec 30, 2026, 5:41 PM,** on Chris's own Cloudflare account, at its one plain address (`RELAY` in `game/src/net/address.ts`). Checked there over real connections: two seats, a third is turned away, other sites are refused, a seat is free again when somebody goes. A message through it took about 40 ms from the laptop.

## What it does

- One room for each code, two seats. A third one is told that two are there already, and gets in as soon as one is free.
- **After a break in the Wi-Fi** a page gets its own seat back at once. A seat that has been silent for 15 seconds goes to whoever wants it. The game notices a dead line after about 10 seconds and opens a new one by itself. Tried in the game: 8 seconds without a line and nobody noticed, 20 seconds and both were told, then found each other again.
- It passes on what one player says to the other. It does not look inside and keeps nothing: no accounts, no names, no save.
- It only answers the game's own addresses (`ORIGINS` in `wrangler.jsonc`), only short messages, and only so many a second.
- An open room sleeps between messages, so waiting costs next to nothing.

## What it costs

Each player sends at most 10 packets a second, and 2 a second while standing still. Worked out in [PLAYING_TOGETHER.md](../docs/PLAYING_TOGETHER.md): two players about 18 hours a day on the free plan. Not measured.

## Putting it up

1. In this folder: `npx wrangler@latest login`, then `npx wrangler@latest deploy`. It prints an address that ends in `workers.dev`. After a change in `src/`, only the second one. Always `@latest`: an older one does not know the date in `wrangler.jsonc`.
   To try it on this computer first: `npx wrangler@latest dev --port 8787 --var "ORIGINS:http://localhost:3000"`, with `ws://localhost:8787` in `RELAY` for as long as you try.
2. Only when the address is a new one: put it, with `wss://` in front, into `RELAY` in `game/src/net/address.ts`, and push.
3. Two people open `uninviteddead.vercel.app/?room=` with the same code behind it: 4 to 8 letters and numbers. Never write a real code into this repo, it is public.

To take it down again: `npx wrangler@latest delete`.

The settings follow Cloudflare's pages on [WebSockets that sleep](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/) and [limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), read Dec 30, 2026. The limits need Wrangler 4.36 or newer.
