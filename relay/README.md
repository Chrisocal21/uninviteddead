# The relay

Two people who are not at the same computer need something in the middle that passes their messages on. This is it: a small program on Cloudflare, about 60 lines.

**Status: written and tested in code. Not deployed yet, and never tried on Cloudflare itself.** Chris said yes to putting it up on his account (Dec 30, 2026, 5:19 PM).

## What it does

- One room for each code, two seats. A third one is told that two are there already.
- It passes on what one player says to the other. It does not look inside and keeps nothing: no accounts, no names, no save.
- It only answers the game's own addresses (`ORIGINS` in `wrangler.jsonc`), only short messages, and only so many a second.
- An open room sleeps between messages, so waiting costs next to nothing.

## What it costs

Each player sends at most 10 packets a second, and 2 a second while standing still. Worked out in [PLAYING_TOGETHER.md](../docs/PLAYING_TOGETHER.md): two players about 18 hours a day on the free plan. Not measured.

## Putting it up

1. In this folder: `npx wrangler@latest login`, then `npx wrangler@latest deploy`. It prints an address that ends in `workers.dev`.
2. Put that address, with `wss://` in front, into `RELAY` in `game/src/net/address.ts`, and push.
3. Two people open `uninviteddead.vercel.app/?room=` with the same code behind it: 4 to 8 letters and numbers. Never write a real code into this repo, it is public.

To take it down again: `npx wrangler@latest delete`.

The settings follow Cloudflare's pages on [WebSockets that sleep](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/) and [limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), read Dec 30, 2026. The limits need Wrangler 4.36 or newer.
