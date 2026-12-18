# Emberfall Duel

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sensuals/emberfall-duel-01/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sensuals/emberfall-duel-01/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Entered in [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000)
on make.fun. A complete, original card game that plays offline in a desktop browser.
Play creature cards into three lanes, break the guard in each lane, and
bring the Ember King's 20 life to zero before yours runs out.

## How to play

- Each turn you draw a card and your mana grows (up to 6).
- Click a card in your hand, then click an empty lane to play it.
  Keyboard works too: 1-5 picks a card, Q / W / E picks a lane.
- Cards already on the table attack once per turn: press Space to attack
  with all of them, or click one ready card. A card hits the enemy card
  in its lane, or the enemy hero when that lane is open.
- Four suits, four tricks: Ember burns, Tide heals and draws, Thorn
  shields, Star strengthens its allies.
- Enter ends your turn. The Ember King plays his own hand and attacks back.
- Win by dropping the Ember King to 0 life. Lose the same way.

## Run it

Serve the folder with any static server and open `game/index.html`, or:

```sh
node serve.ts
# open http://localhost:8080
```

No network requests, no build step, no dependencies. Sound is synthesized
with WebAudio; the speaker button mutes it.

## Tests

```sh
node tests/simulate.mjs
```

plays 300 AI-versus-AI games through the same battle rules the browser
uses and checks every game ends with a winner.
