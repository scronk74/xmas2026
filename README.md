# The Claus Job

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

## Testing

The real codes are in place, so the old testing link no longer unlocks anything. Open the admin link from the locally printed cheat sheet on two iPhones, with silent mode off. It adds a skip button to every game. To clear a phone, open the site with `#reset` on the end.

A small, one-Christmas puzzle site. Plain HTML, CSS and JavaScript, served by GitHub Pages.

## If you're one of the agents

Nice try. There are no answers or hiding spots in here, only ciphertext. Go look behind something.

## How it works

- Real content lives in a gitignored `secrets/` folder and is never committed.
- Each puzzle is encrypted with the code on its hidden card. Each reveal needs that code plus the right answer.
- Progress is saved only on the phone. There is no server, tracking, or third-party code.

## The honest tradeoff

Some puzzles check every guess, so once unlocked, the answer is in that phone's memory. That's fine: the goal is no spoilers *before* reaching a stop. This stops snooping. It isn't bank security.

## Working on it

Run `npm install` once. After any change, run `npm run build` (encrypts content, writes the local print sheets, refreshes cache versions), then `npm test`. Codes are generated once and kept; only `node tools/build.mjs --rotate` replaces them, which makes printed cards useless.

Fonts are self-hosted under the SIL Open Font License; licenses are in `assets/fonts/`.
