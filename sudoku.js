"use strict";

const SIZE = 9;
const BOX = 3;

/** @type {number[][]} */
let solution = [];
/** @type {boolean[][]} true = given at start */
let fixed = [];
/** @type {number[][]} current player values 0 = empty */
let board = [];

let selected = { r: 0, c: 0 };

const gridEl = document.getElementById("grid");
const statusEl = document.getElementById("status");
const difficultyEl = document.getElementById("difficulty");
const heartEls = Array.from(document.querySelectorAll(".heart"));
const tipBtn = document.getElementById("tipBtn");

let hearts = 3;
let tips = 3;
let gameOver = false;
let gameWon = false;
let lastPenaltyKey = "";
let lastPenaltyAt = 0;

const winOverlay = document.getElementById("winOverlay");
const loseOverlay = document.getElementById("loseOverlay");
const winMessageEl = document.getElementById("winMessage");
const loseMessageEl = document.getElementById("loseMessage");
const winNewGameBtn = document.getElementById("winNewGameBtn");
const loseNewGameBtn = document.getElementById("loseNewGameBtn");

function hideOverlays() {
  if (winOverlay) {
    winOverlay.classList.add("hidden");
    winOverlay.setAttribute("aria-hidden", "true");
  }
  if (loseOverlay) {
    loseOverlay.classList.add("hidden");
    loseOverlay.setAttribute("aria-hidden", "true");
  }
}

function showWin() {
  if (gameWon || gameOver) return;
  gameWon = true;
  gameOver = true;
  if (winOverlay) {
    winOverlay.classList.remove("hidden");
    winOverlay.setAttribute("aria-hidden", "false");
  }
  if (winMessageEl) winMessageEl.textContent = "Perfect — that is the correct solution.";
  updateTipsUI();
}

function showLose() {
  if (gameWon) return;
  gameWon = false;
  gameOver = true;
  if (loseOverlay) {
    loseOverlay.classList.remove("hidden");
    loseOverlay.setAttribute("aria-hidden", "false");
  }
  if (loseMessageEl) loseMessageEl.textContent = "You lost all hearts. Try again!";
  updateTipsUI();
}

function updateTipsUI() {
  if (!tipBtn) return;
  tipBtn.disabled = gameOver || tips <= 0;
  tipBtn.textContent = `Tip (${tips})`;
}

function updateHeartsUI() {
  heartEls.forEach((el) => {
    const i = parseInt(el.dataset.heart || "0", 10);
    if (Number.isNaN(i)) return;
    el.classList.toggle("lost", i >= hearts);
  });
}

function loseHeart(reason, penaltyKey) {
  if (gameOver) return;
  const now = Date.now();

  // Prevent rapid repeat penalties from the same exact action.
  if (penaltyKey && penaltyKey === lastPenaltyKey && now - lastPenaltyAt < 800) {
    return;
  }

  hearts = Math.max(0, hearts - 1);
  lastPenaltyKey = penaltyKey || "";
  lastPenaltyAt = now;
  updateHeartsUI();

  setStatus(reason || "Wrong move!", "err");

  if (hearts <= 0) {
    gameOver = true;
    setStatus("Game over — you lost all hearts. Start a new game.", "err");
    updateTipsUI();
    showLose();
  }
}

document.getElementById("newGame").addEventListener("click", () => newGame());
document.getElementById("checkBtn").addEventListener("click", checkBoard);
document.getElementById("solveBtn").addEventListener("click", revealSolution);

document.addEventListener("keydown", onKeyDown);

function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function copyBoard(src) {
  return src.map((row) => row.slice());
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValidCell(board, r, c, num) {
  for (let i = 0; i < SIZE; i++) {
    if (board[r][i] === num || board[i][c] === num) return false;
  }
  const br = Math.floor(r / BOX) * BOX;
  const bc = Math.floor(c / BOX) * BOX;
  for (let i = 0; i < BOX; i++) {
    for (let j = 0; j < BOX; j++) {
      if (board[br + i][bc + j] === num) return false;
    }
  }
  return true;
}

function findEmpty(board) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) return [r, c];
    }
  }
  return null;
}

/** Solve board in-place; returns true if solvable. */
function solve(board) {
  const pos = findEmpty(board);
  if (!pos) return true;
  const [r, c] = pos;
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (const num of nums) {
    if (isValidCell(board, r, c, num)) {
      board[r][c] = num;
      if (solve(board)) return true;
      board[r][c] = 0;
    }
  }
  return false;
}

/** Count solutions up to limit (for uniqueness check). */
function countSolutions(b, limit = 2) {
  const pos = findEmpty(b);
  if (!pos) return 1;
  const [r, c] = pos;
  let n = 0;
  for (let num = 1; num <= 9; num++) {
    if (isValidCell(b, r, c, num)) {
      b[r][c] = num;
      n += countSolutions(b, limit - n);
      b[r][c] = 0;
      if (n >= limit) return n;
    }
  }
  return n;
}

function fillDiagonalBoxes(b) {
  for (let k = 0; k < SIZE; k += BOX) {
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let i = 0;
    for (let r = 0; r < BOX; r++) {
      for (let c = 0; c < BOX; c++) {
        b[k + r][k + c] = nums[i++];
      }
    }
  }
}

function generateSolved() {
  const b = emptyBoard();
  fillDiagonalBoxes(b);
  if (!solve(b)) throw new Error("Failed to generate board");
  return b;
}

function clueCount(diff) {
  if (diff === "easy") return 45;
  if (diff === "hard") return 26;
  return 32;
}

function makePuzzle(solved, targetEmpty) {
  const puzzle = copyBoard(solved);
  const positions = shuffle(
    Array.from({ length: SIZE * SIZE }, (_, i) => [Math.floor(i / SIZE), i % SIZE])
  );
  let removed = 0;
  const wantRemove = 81 - targetEmpty;

  for (const [r, c] of positions) {
    if (removed >= wantRemove) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;
    const test = copyBoard(puzzle);
    const n = countSolutions(test, 2);
    if (n !== 1) {
      puzzle[r][c] = backup;
    } else {
      removed++;
    }
  }
  return puzzle;
}

function setStatus(text, cls) {
  statusEl.textContent = text;
  statusEl.className = "status" + (cls ? " " + cls : "");
}

function thickBorders(i) {
  const r = Math.floor(i / SIZE);
  const c = i % SIZE;
  return {
    thickRight: c === 2 || c === 5,
    thickBottom: r === 2 || r === 5
  };
}

function render() {
  gridEl.innerHTML = "";
  for (let i = 0; i < SIZE * SIZE; i++) {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    const { thickRight, thickBottom } = thickBorders(i);
    if (thickRight) cell.classList.add("thick-right");
    if (thickBottom) cell.classList.add("thick-bottom");
    if (fixed[r][c]) cell.classList.add("fixed");
    const v = board[r][c];
    cell.textContent = v ? String(v) : "";
    cell.dataset.r = String(r);
    cell.dataset.c = String(c);
    if (r === selected.r && c === selected.c) cell.classList.add("selected");
    highlightRelated(r, c, cell);
    if (hasConflict(r, c) && board[r][c] !== 0 && !fixed[r][c]) cell.classList.add("error");
    cell.addEventListener("click", () => {
      selected = { r, c };
      render();
    });
    gridEl.appendChild(cell);
  }
}

function highlightRelated(sr, sc, cellEl) {
  if (sr === selected.r && sc === selected.c) return;
  const sameRow = sr === selected.r;
  const sameCol = sc === selected.c;
  const sameBox =
    Math.floor(sr / BOX) === Math.floor(selected.r / BOX) &&
    Math.floor(sc / BOX) === Math.floor(selected.c / BOX);
  if (sameRow || sameCol || sameBox) cellEl.classList.add("focus-region");
}

function hasConflict(r, c) {
  const num = board[r][c];
  if (num === 0) return false;
  for (let i = 0; i < SIZE; i++) {
    if (i !== c && board[r][i] === num) return true;
    if (i !== r && board[i][c] === num) return true;
  }
  const br = Math.floor(r / BOX) * BOX;
  const bc = Math.floor(c / BOX) * BOX;
  for (let i = 0; i < BOX; i++) {
    for (let j = 0; j < BOX; j++) {
      const rr = br + i;
      const cc = bc + j;
      if ((rr !== r || cc !== c) && board[rr][cc] === num) return true;
    }
  }
  return false;
}

function onKeyDown(e) {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  const { r, c } = selected;
  if (gameOver) return;

  if (fixed[r][c]) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      moveSelection(e.key);
      e.preventDefault();
      render();
    }
    return;
  }

  if (e.key >= "1" && e.key <= "9") {
    const entered = parseInt(e.key, 10);
    const prev = board[r][c];
    board[r][c] = entered;
    e.preventDefault();
    setStatus("");
    render();

    // Penalize only when the entered number violates Sudoku constraints.
    if (hasConflict(r, c)) {
      // Avoid taking hearts again if the player repeats the same value in the same cell.
      if (prev !== entered) {
        const penaltyKey = `${r},${c},${entered}`;
        loseHeart("Wrong move! -1 heart.", penaltyKey);
      }
      // Keep the wrong number visible so the player can see what they chose wrong.
      return;
    }

    if (isCompleteAndCorrect()) {
      setStatus("You solved it!", "ok");
      showWin();
    }
    return;
  }

  if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
    board[r][c] = 0;
    e.preventDefault();
    setStatus("");
    render();
    return;
  }

  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    moveSelection(e.key);
    e.preventDefault();
    render();
  }
}

function moveSelection(key) {
  if (key === "ArrowUp") selected.r = Math.max(0, selected.r - 1);
  if (key === "ArrowDown") selected.r = Math.min(SIZE - 1, selected.r + 1);
  if (key === "ArrowLeft") selected.c = Math.max(0, selected.c - 1);
  if (key === "ArrowRight") selected.c = Math.min(SIZE - 1, selected.c + 1);
}

function isCompleteAndCorrect() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

function checkBoard() {
  if (gameOver) return;

  let empty = false;
  let conflict = false;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) empty = true;
      if (board[r][c] !== 0 && hasConflict(r, c)) conflict = true;
    }
  }
  if (conflict) {
    setStatus("Some numbers clash with Sudoku rules (same row, column, or box).", "err");
    render();
    return;
  }
  if (empty) {
    setStatus("No clashes so far, but the grid is not full yet.", "");
    return;
  }
  if (isCompleteAndCorrect()) {
    setStatus("Perfect — that is the correct solution.", "ok");
    showWin();
  }
  else setStatus("Grid is full but does not match the solution — try again or use Reveal.", "err");
}

function revealSolution() {
  if (gameOver) return;
  board = copyBoard(solution);
  setStatus("Solution revealed.", "");
  render();
  showWin();
}

function newGame() {
  setStatus("Generating puzzle…", "");
  const diff = difficultyEl.value;
  const clues = clueCount(diff);

  setTimeout(() => {
    try {
      solution = generateSolved();
      const puzzle = makePuzzle(solution, clues);
      board = copyBoard(puzzle);
      fixed = board.map((row) => row.map((v) => v !== 0));
      setStatus("New puzzle ready. Good luck!");
      selected = { r: 0, c: 0 };
      hearts = 3;
      tips = 3;
      gameWon = false;
      gameOver = false;
      lastPenaltyKey = "";
      lastPenaltyAt = 0;
      updateHeartsUI();
      updateTipsUI();
      hideOverlays();
      render();
    } catch (err) {
      console.error(err);
      setStatus("Could not build a puzzle — try New game again.", "err");
    }
  }, 30);
}

function useTip() {
  if (gameOver) return;
  if (!solution || !solution.length) return;
  if (tips <= 0) return;

  const { r, c } = selected;
  if (fixed[r][c]) {
    setStatus("That cell is fixed — no tip needed.", "");
    return;
  }

  const correct = solution[r][c];
  board[r][c] = correct;
  tips = Math.max(0, tips - 1);
  updateTipsUI();
  setStatus("Tip used — revealed the correct number for the selected cell.", "");
  render();

  if (isCompleteAndCorrect()) {
    setStatus("You solved it!", "ok");
    showWin();
  }
}

if (tipBtn) {
  tipBtn.addEventListener("click", useTip);
}

if (winNewGameBtn) winNewGameBtn.addEventListener("click", () => newGame());
if (loseNewGameBtn) loseNewGameBtn.addEventListener("click", () => newGame());

hideOverlays();
updateHeartsUI();
updateTipsUI();
newGame();
