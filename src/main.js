import {
  GRID_SIZE,
  createInitialState,
  createRng,
  queueDirection,
  restartGame,
  stepGame,
  togglePause
} from "./game.js";

const TICK_MS = 140;
const STORAGE_KEY = "classic-snake-best-score";
const CELL_SIZE = 20;

const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const scoreElement = document.querySelector("#score");
const bestScoreElement = document.querySelector("#best-score");
const messageElement = document.querySelector("#message");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const directionButtons = document.querySelectorAll("[data-direction]");

canvas.width = GRID_SIZE * CELL_SIZE;
canvas.height = GRID_SIZE * CELL_SIZE;

const rng = createRng(Date.now());
let state = createInitialState({ size: GRID_SIZE, rng });
let bestScore = Number.parseInt(window.localStorage.getItem(STORAGE_KEY) ?? "0", 10) || 0;

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    window.localStorage.setItem(STORAGE_KEY, String(bestScore));
  }
}

function updateStatus() {
  scoreElement.textContent = String(state.score);
  bestScoreElement.textContent = String(bestScore);

  if (state.gameOver) {
    messageElement.textContent = "Game over. Press Restart to try again.";
    pauseButton.textContent = "Pause";
    return;
  }

  if (state.won) {
    messageElement.textContent = "You filled the board. Press Restart to play again.";
    pauseButton.textContent = "Pause";
    return;
  }

  if (!state.started) {
    messageElement.textContent =
      "Press an arrow key or WASD to start. Eat food, avoid walls and yourself.";
    pauseButton.textContent = "Pause";
    return;
  }

  if (state.paused) {
    messageElement.textContent = "Paused. Press Pause again or use a direction key to continue.";
    pauseButton.textContent = "Resume";
    return;
  }

  messageElement.textContent = "Use arrow keys, WASD, or the buttons below.";
  pauseButton.textContent = "Pause";
}

function drawBoard() {
  context.clearRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#f7f4ea";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "#d8d0bc";
  context.lineWidth = 1;

  for (let index = 0; index <= GRID_SIZE; index += 1) {
    const offset = index * CELL_SIZE;
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset, canvas.height);
    context.stroke();

    context.beginPath();
    context.moveTo(0, offset);
    context.lineTo(canvas.width, offset);
    context.stroke();
  }

  if (state.food) {
    context.fillStyle = "#c84b31";
    context.fillRect(
      state.food.x * CELL_SIZE + 3,
      state.food.y * CELL_SIZE + 3,
      CELL_SIZE - 6,
      CELL_SIZE - 6
    );
  }

  state.snake.forEach((segment, index) => {
    context.fillStyle = index === 0 ? "#213d1d" : "#355f2e";
    context.fillRect(
      segment.x * CELL_SIZE + 2,
      segment.y * CELL_SIZE + 2,
      CELL_SIZE - 4,
      CELL_SIZE - 4
    );
  });
}

function render() {
  updateBestScore();
  updateStatus();
  drawBoard();
}

function startIfNeeded() {
  if (!state.started) {
    state = {
      ...state,
      started: true,
      paused: false
    };
  } else if (state.paused && !state.gameOver) {
    state = {
      ...state,
      paused: false
    };
  }
}

function handleDirection(direction) {
  if (state.gameOver || state.won) {
    return;
  }

  state = queueDirection(state, direction);
  startIfNeeded();
  render();
}

const keyToDirection = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  a: "left",
  s: "down",
  d: "right",
  W: "up",
  A: "left",
  S: "down",
  D: "right"
};

window.addEventListener("keydown", (event) => {
  const direction = keyToDirection[event.key];
  if (direction) {
    event.preventDefault();
    handleDirection(direction);
    return;
  }

  if (event.key === " ") {
    event.preventDefault();
    state = togglePause(state);
    render();
  }
});

pauseButton.addEventListener("click", () => {
  state = togglePause(state);
  render();
});

restartButton.addEventListener("click", () => {
  state = restartGame({ size: GRID_SIZE, rng });
  render();
});

directionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    handleDirection(button.dataset.direction);
  });
});

window.setInterval(() => {
  const nextState = stepGame(state, rng);
  if (nextState !== state) {
    state = nextState;
    render();
  }
}, TICK_MS);

render();
