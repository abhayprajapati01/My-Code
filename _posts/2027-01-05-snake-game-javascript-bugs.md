---
title: "My 70-line Snake game had two bugs. Here's how to find and fix them"
description: "My JavaScript Snake game could kill you for pressing keys quickly and hide food under the snake. The cause, the proof and the fix for both bugs."
tags: [javascript, programming, game-development, debugging, beginners]
seo_title: "Snake game in JavaScript, with 2 common bugs fixed"
keywords: ["snake game javascript", "snake game bug reverse direction", "javascript game for beginners", "snake food spawns on snake", "html canvas snake game"]
image: /assets/blog/snake-game-javascript-bugs-cover.jpg
image_alt: "A light blue Nokia 3310 3G phone on a wooden table"
section: career
faq:
  - q: "Why does my snake die when I press two keys quickly?"
    a: "Both keys are handled before the snake moves, so the second one can turn it back into its own body. Store the turns in a list and use one per move."
  - q: "How do I stop food from appearing on the snake?"
    a: "Make a list of the empty squares and choose the food position from that list."
---

Snake is a great first game to build. My version is just under 70 lines of JavaScript, and [the code is on GitHub](https://github.com/abhaypry/Snake-Game). It looks finished: the snake moves, eats and grows.

It also has **two bugs**. Both are common in beginner versions of Snake, so yours may have them too.

![My Snake game with the food drawn on top of the snake's body](/assets/blog/snake-game-food-bug.png)

*I set this position up by hand to show the second bug: the red food is sitting on the snake.*

## How the game works

The board is 400 by 400 pixels, split into squares of 20. That makes 20 by 20, or **400 squares**. The snake is a list of positions, and a timer moves it every **150 milliseconds**.

To move, the game adds a new head at the front of the list and removes the last piece. If the head lands on food, it keeps the last piece, so the snake grows by one.

## Bug 1: pressing keys quickly kills you

The snake must never turn straight back into itself. My code tries to stop that:

```js
if (event.key === "ArrowLeft" && direction !== "RIGHT") direction = "LEFT";
```

That looks right. Now imagine the snake is moving right, and you press **Up** then **Left** very quickly, both within the same 150 milliseconds:

1. Up is allowed, because the snake is going right. `direction` becomes `UP`.
2. Left is allowed, because `direction` is now `UP`. It becomes `LEFT`.
3. The timer fires. The snake has not moved up at all. It turns left, into its own neck.

Game over, and you did nothing wrong.

With a snake three squares long, this ended the game straight away. With one move between the two key presses, nothing bad happened. That's why the bug is easy to miss: you only meet it when you play fast.

### The fix

The check compares against a direction the snake **hasn't used yet**. Instead, save each turn in a short list and use one per move:

```js
const KEYS = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT" };
const OPPOSITE = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };
let turns = [];

document.addEventListener("keydown", event => {
  const next = KEYS[event.key];
  if (!next) return;
  const last = turns.length ? turns[turns.length - 1] : direction;
  if (next !== last && next !== OPPOSITE[last] && turns.length < 2) turns.push(next);
});
```

Then put this at the start of `moveSnake()`:

```js
if (turns.length) direction = turns.shift();
```

Now Up then Left makes the snake go up one square and then left, which is what the player wanted. The limit of two stops a long queue from building up when someone mashes the keys.

Remember to empty the list when the game restarts, or an old key press will steer the new snake.

## Bug 2: food appears on the snake

The food gets a random square:

```js
food = { x: Math.floor(Math.random() * 20) * 20, y: Math.floor(Math.random() * 20) * 20 };
```

Nothing checks whether the snake is already there. At the start you hardly notice. As the snake grows, it gets worse. I had the game place food 20,000 times at each length:

| Snake length | Food landed on the snake |
|---|---|
| 10 | 2.7% |
| 40 | 10.2% |
| 100 | 25.2% |
| 200 | 49.8% |

This matches simple maths. A snake covering 100 of 400 squares gets hit about a quarter of the time.

### The fix

You could keep picking random squares until one is free, but that gets slow when the board is nearly full. Choosing from the free squares always works the first time:

```js
function placeFood() {
  const free = [];
  for (let x = 0; x < canvas.width; x += 20)
    for (let y = 0; y < canvas.height; y += 20)
      if (!snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
  return free[Math.floor(Math.random() * free.length)];
}
```

After this change the same test gave **0%** at every length.

If the snake fills the board, `free` is empty and the function returns nothing. That means the player has won, so add a check for it.

## How to test a game without playing it

You can't press two keys within 150 milliseconds on purpose and be sure you did it. A test can. Mine loads the game's script with a fake screen, calls the key handler twice, and then runs one tick of the timer by hand.

The idea works for any timed bug: **take control of the clock**. Call the update function yourself instead of waiting for the timer.

## Try these next

1. Add a "You win" message for a full board.
2. Make the timer a little faster every five points.
3. Save the best score with `localStorage`.
4. Add swipe controls for phones.

The GitHub copy still had the old code when I wrote this on 1 January 2027. Try fixing it yourself before you copy my answer.

*Related: [how to undo mistakes in Git](/blog/git-commands-for-beginners/) and [my DSA roadmap](/blog/dsa-roadmap-beginners/).*

*How this was made: the game is mine. I used Claude, an AI tool, to run the tests and help draft this post.*

---

*Sources: [the game's code](https://github.com/abhaypry/Snake-Game), [MDN on setInterval](https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval), [MDN on keydown](https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event).*

*Cover photo: [Nokia 3310 3G (20180116)](<https://commons.wikimedia.org/w/index.php?curid=65577308>) by Santeri Viinamäki, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons. Cropped.*
