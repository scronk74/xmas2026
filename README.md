# The Claus Job

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

## Test it

All seven games are playable, with made-up content and fake hiding spots.

| What | Link |
|---|---|
| **1. Unlock every game** (open on both phones) | [https://scronk74.github.io/xmas2026/#test](https://scronk74.github.io/xmas2026/#test) |
| **2. Start over** (clears that phone) | [https://scronk74.github.io/xmas2026/#reset](https://scronk74.github.io/xmas2026/#reset) |

1. Open link 1 on two iPhones, with silent mode off.
2. Tap the same ornament on both phones, then **Accept the job**.
3. Each of you picks a different role. Talk, and don't peek at each other's screens.
4. Stuck, or just looking around? Scroll down and tap **Testing: skip this part**.
5. After a game, tap **Testing: play this one again** to replay it.

| Order | Game | What you do | Watch for |
|---|---|---|---|
| 1 | Security Camera | Watch your tape, then answer questions about your partner's | Is there enough time to look? |
| 2 | Sort the Loot | Each phone can read half the labels. Find four groups of four | Is reading them out fun or a chore? |
| 3 | Mission Control | One runs the house, the other has the map. Call each other or shout | Is it worth keeping? |
| 4 | Laser Shaft | Aim a laser together, then each lower Ace by tilting | Does tilt feel right? |
| 5 | The Disguise | One describes an elf, the other builds it | Too easy or too hard? |
| 6 | Two Buttons | Take turns reading and pressing patterns, then press together five times | Do both phones say "Now!" at the same moment? |
| 7 | Defuse the Fruitcake | One has the cake, the other has the manual. Five minutes | Is five minutes right? Does the star line up at the end? |

Mission Control's rooms and answers are invented, so use its **Peek** button instead of taping up cards.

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
