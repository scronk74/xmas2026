# The Claus Job

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

## Test it

These links open a practice version with made-up elves and a fake hiding spot.

| What | Link |
|---|---|
| **1. Play The Disguise** (open on both phones) | [https://scronk74.github.io/xmas2026/#u=disguise.TEST-DISGUISE](https://scronk74.github.io/xmas2026/#u=disguise.TEST-DISGUISE) |
| **2. Start over** (clears that phone) | [https://scronk74.github.io/xmas2026/#reset](https://scronk74.github.io/xmas2026/#reset) |
| See the tree | [https://scronk74.github.io/xmas2026/](https://scronk74.github.io/xmas2026/) |
| Game ideas to review | [https://scronk74.github.io/xmas2026/games.html](https://scronk74.github.io/xmas2026/games.html) |

1. Open link 1 on two iPhones and tap **Accept the job** on both.
2. On one phone, tap **I'll describe first**. On the other, tap **I'll build first**.
3. Play to the end, where Ace is unmasked and a fake hiding spot appears.
4. To play again, open link 2 on each phone and tap **Reset this phone** twice.

Only one phone? Use a computer as the second one.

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
