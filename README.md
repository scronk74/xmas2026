# The Claus Job

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

## Test it

All four games are playable, with made-up content and fake hiding spots.

| What | Link |
|---|---|
| **1. Unlock every game** (open on both phones) | [https://scronk74.github.io/xmas2026/#test](https://scronk74.github.io/xmas2026/#test) |
| **2. Start over** (clears that phone) | [https://scronk74.github.io/xmas2026/#reset](https://scronk74.github.io/xmas2026/#reset) |

1. Open link 1 on two iPhones, with silent mode off.
2. Tap the same ornament on both phones, then **Accept the job**.
3. Each of you picks a different role. Talk, and don't peek at each other's screens.
4. Stuck, or just looking around? Scroll down and tap **Testing: skip this part**.
5. After a game, tap **Testing: play this one again** to replay it.

| Game | What you do | Watch for |
|---|---|---|
| Security Camera | Watch your tape, ask about your partner’s, then compare the two | Did you both catch what disappeared? |
| Laser Shaft | Aim a laser together, then one lowers Ace in the dark while the other has the map | Do both phones agree when a laser blinks off? Does tilt feel right? |
| The Disguise | One describes an elf, the other builds it | Too easy or too hard? |
| Defuse the Fruitcake | One has the cake, the other has the manual. Then trade | Is there enough time? Does the star line up at the end? |

After each win, go back to the vault to see its bolt slide open. The fourth one opens the door.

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
