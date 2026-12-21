# The Claus Job

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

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

Run `node tools/stamp.mjs` before committing changes to CSS, JS or data. It refreshes the cache-busting version in `index.html`.

Fonts are self-hosted under the SIL Open Font License; licenses are in `assets/fonts/`.
