# The Claus Job

A small, one-Christmas puzzle hunt for two players on two iPhones. Plain HTML, CSS and JavaScript, served by GitHub Pages.

**[Open The Claus Job](https://scronk74.github.io/xmas2026/)**

## Links

| What | Where |
|---|---|
| The game | https://scronk74.github.io/xmas2026/ |
| **Play any game without a card** (admin link: everything unlocked, with skip and replay buttons) | https://scronk74.github.io/xmas2026/#admin=CAROL-PEANUT-COMET-BONFIRE-62 |
| Clear a phone and start over | https://scronk74.github.io/xmas2026/#reset, then tap the reset button twice |
| Code | https://github.com/scronk74/xmas2026 |
| Is the latest version live yet? | https://github.com/scronk74/xmas2026/deployments |

These are on the owner's computer only, never in this repo. Open them in a browser:

| What | File |
|---|---|
| Cards to print, one per game | `print/qr-sheet.html` |
| Cheat sheet with every code | `print/cheat-sheet.html` |
| Walkthrough of every screen, with spoilers | `print/walkthrough.html` |

## How a hunt runs

1. The players get a card and scan its QR code on both phones. That unlocks one game. If it won't scan, they tap that game's ornament and type the code on the card.
2. They read the briefing, pick different roles and play. Every game needs both phones and a lot of talking.
3. Winning slides back one bolt on the vault and gives them a riddle, then a hint, then the exact place to look.
4. After all four games the vault door opens.

| Game | What they do |
|---|---|
| Security Camera | Watch different tapes, then answer questions about each other's |
| Laser Shaft | One turns mirrors, the other reads the blueprint |
| The Disguise | Describe and rebuild faces, then pick the impostor from a lineup |
| The Drop | Tilt the phone to lower Ace past lasers, first lit, then in the dark |

## Testing

Open the admin link above on both phones, with silent mode off. It unlocks every game and adds skip and replay buttons. Clear both phones with the reset link before the real thing, or everything stays unlocked.

If a player is completely stuck, tap "Emergency exit" inside that game and type the master code from the cheat sheet. It goes straight to the reveal.

## If you're one of the agents

Nice try. Go look behind something.

## How it works

- Real content lives in a gitignored `secrets/` folder and is never committed.
- Each puzzle is encrypted with the code on its hidden card. Each reveal needs that code plus the right answer.
- Progress is saved only on the phone. There is no server, tracking, or third-party code.

## The honest tradeoff

Some puzzles check every guess, so once unlocked, the answer is in that phone's memory. That's fine: the goal is no spoilers *before* reaching a stop. The admin link opens everything, so this prevents accidental spoilers. It isn't bank security.

## Working on it

Run `npm install` once. After any change, run `npm run build` (encrypts content, writes the local print sheets, refreshes cache versions), then `npm test`. Codes are generated once and kept; only `node tools/build.mjs --rotate` replaces them, which makes printed cards useless.

Fonts are self-hosted under the SIL Open Font License; licenses are in `assets/fonts/`.
