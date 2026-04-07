import test from "node:test";
import assert from "node:assert/strict";

import {
  createInitialState,
  createRng,
  queueDirection,
  randomFreeCell,
  restartGame,
  stepGame
} from "../src/game.js";

test("snake moves one cell in the queued direction", () => {
  const state = {
    ...createInitialState({
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 }
      ],
      food: { x: 10, y: 10 },
      direction: "right"
    }),
    paused: false,
    started: true
  };

  const nextState = stepGame(state, createRng(1));

  assert.deepEqual(nextState.snake, [
    { x: 5, y: 4 },
    { x: 4, y: 4 },
    { x: 3, y: 4 }
  ]);
  assert.equal(nextState.score, 0);
});

test("snake grows and increments score when it eats food", () => {
  const state = {
    ...createInitialState({
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 }
      ],
      food: { x: 5, y: 4 },
      direction: "right"
    }),
    paused: false,
    started: true
  };

  const nextState = stepGame(state, () => 0);

  assert.equal(nextState.score, 1);
  assert.equal(nextState.snake.length, 4);
  assert.deepEqual(nextState.snake[0], { x: 5, y: 4 });
  assert.notDeepEqual(nextState.food, { x: 5, y: 4 });
});

test("wall collisions end the game", () => {
  const state = {
    ...createInitialState({
      size: 6,
      snake: [
        { x: 5, y: 2 },
        { x: 4, y: 2 },
        { x: 3, y: 2 }
      ],
      food: { x: 0, y: 0 },
      direction: "right"
    }),
    paused: false,
    started: true
  };

  const nextState = stepGame(state, createRng(2));

  assert.equal(nextState.gameOver, true);
  assert.equal(nextState.paused, true);
});

test("self collisions end the game", () => {
  const state = {
    ...createInitialState({
      size: 8,
      snake: [
        { x: 3, y: 3 },
        { x: 2, y: 3 },
        { x: 2, y: 4 },
        { x: 3, y: 4 },
        { x: 4, y: 4 },
        { x: 4, y: 3 }
      ],
      food: { x: 7, y: 7 },
      direction: "down"
    }),
    paused: false,
    started: true
  };

  const nextState = stepGame(state, createRng(3));

  assert.equal(nextState.gameOver, true);
});

test("food placement only uses unoccupied cells", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 }
  ];

  const food = randomFreeCell(snake, 2, () => 0);

  assert.deepEqual(food, { x: 1, y: 1 });
});

test("opposite direction input is ignored while moving", () => {
  const state = createInitialState({
    snake: [
      { x: 4, y: 4 },
      { x: 3, y: 4 },
      { x: 2, y: 4 }
    ],
    food: { x: 8, y: 8 },
    direction: "right"
  });

  const nextState = queueDirection(state, "left");

  assert.equal(nextState.queuedDirection, "right");
});

test("restart returns a fresh paused game state", () => {
  const state = restartGame({
    size: 10,
    rng: createRng(5)
  });

  assert.equal(state.score, 0);
  assert.equal(state.gameOver, false);
  assert.equal(state.paused, true);
  assert.equal(state.started, false);
});
