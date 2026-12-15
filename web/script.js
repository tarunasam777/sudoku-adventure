// ========================================
// SUDOKU ADVENTURE
// Random Sudoku + Mirror + Hot/Cold
// Hidden Cells + Evolving + Chain
// Hint System + Difficulty + Number Highlighting
// Game Over + Manual Solution Reveal
// In-Game Rules + Welcome and Intro Rules Screens
// Back to Rules + Pause / Resume Game
// Sound Effects System + Keyboard Controls
// ========================================

// ========================================
// SCREEN NAVIGATION
// ========================================
const welcomeScreen = document.getElementById("welcome-screen");
const introRulesScreen = document.getElementById("intro-rules-screen");
const gameScreen = document.getElementById("game-screen");

const welcomeNextButton = document.getElementById("welcome-next-button");
const startGameButton = document.getElementById("start-game-button");
const rulesBackButton = document.getElementById("rules-back-button");
const backToRulesButton = document.getElementById("back-to-rules-button");
const pauseGameButton = document.getElementById("pause-game-button");
const soundToggleButton = document.getElementById("sound-toggle-button");

let gameStarted = false;

// ========================================
// SOUND EFFECT SYSTEM
// ========================================
let soundEnabled = true;
let audioContext = null;

function initializeAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
    }
}

function playTone(
    frequency,
    duration = 0.15,
    type = "sine",
    volume = 0.12,
    delay = 0
) {
    if (!soundEnabled) return;

    initializeAudio();

    if (!audioContext) return;

    const startTime = audioContext.currentTime + delay;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(
        volume,
        startTime + 0.015
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
}

function playSound(sound) {
    if (!soundEnabled) return;

    switch (sound) {
        case "click":
            playTone(550, 0.07, "sine", 0.045);
            break;

        case "correct":
            playTone(660, 0.12, "sine", 0.12);
            playTone(880, 0.16, "sine", 0.12, 0.12);
            break;

        case "wrong":
            playTone(190, 0.25, "triangle", 0.15);
            break;

        case "hint":
            playTone(520, 0.12, "sine", 0.12);
            playTone(780, 0.18, "sine", 0.12, 0.13);
            break;

        case "win":
            playTone(523, 0.18, "sine", 0.12);
            playTone(659, 0.18, "sine", 0.12, 0.18);
            playTone(784, 0.18, "sine", 0.12, 0.36);
            playTone(1047, 0.4, "sine", 0.14, 0.54);
            break;

        case "gameover":
            playTone(400, 0.25, "triangle", 0.14);
            playTone(300, 0.3, "triangle", 0.14, 0.26);
            playTone(180, 0.45, "triangle", 0.14, 0.56);
            break;

        case "pause":
            playTone(350, 0.12, "sine", 0.1);
            break;

        case "resume":
            playTone(650, 0.15, "sine", 0.1);
            break;
    }
}

// Enable audio after a user interaction.
document.addEventListener("click", initializeAudio, true);

// General button click sound.
document.addEventListener("click", event => {
    if (event.target.closest("button")) {
        playSound("click");
    }
});

// Sound ON / OFF
function updateSoundButton() {
    if (!soundToggleButton) return;

    soundToggleButton.textContent = soundEnabled
        ? "🔊 Sound ON"
        : "🔇 Sound OFF";

    soundToggleButton.classList.toggle(
        "sound-off",
        !soundEnabled
    );

    soundToggleButton.setAttribute(
        "aria-pressed",
        String(soundEnabled)
    );
}

function toggleSound() {
    soundEnabled = !soundEnabled;

    updateSoundButton();

    if (soundEnabled) {
        playSound("hint");
    }
}

if (soundToggleButton) {
    soundToggleButton.addEventListener("click", toggleSound);
    updateSoundButton();
}

// ========================================
// SCREEN FUNCTIONS
// ========================================
function showWelcomeScreen() {
    if (welcomeScreen) welcomeScreen.hidden = false;
    if (introRulesScreen) introRulesScreen.hidden = true;
    if (gameScreen) gameScreen.hidden = true;

    stopTimer();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function showIntroRulesScreen() {
    stopTimer();

    if (welcomeScreen) welcomeScreen.hidden = true;
    if (introRulesScreen) introRulesScreen.hidden = false;
    if (gameScreen) gameScreen.hidden = true;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function startGameFromIntro() {
    if (welcomeScreen) welcomeScreen.hidden = true;
    if (introRulesScreen) introRulesScreen.hidden = true;
    if (gameScreen) gameScreen.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (!gameStarted) {
        gameStarted = true;
        newGame();
    } else {
        if (!gameIsOver && !isPaused && timerInterval === null) {
            timerInterval = setInterval(() => {
                seconds++;
                updateTimer();
            }, 1000);
        }

        createBoard();
    }
}

if (welcomeNextButton) {
    welcomeNextButton.addEventListener("click", showIntroRulesScreen);
}

if (startGameButton) {
    startGameButton.addEventListener("click", startGameFromIntro);
}

if (rulesBackButton) {
    rulesBackButton.addEventListener("click", showWelcomeScreen);
}

if (backToRulesButton) {
    backToRulesButton.addEventListener("click", showIntroRulesScreen);
}

// ========================================
// GAME STATE
// ========================================
let puzzle = [];
let solution = [];
let currentBoard = [];

let selectedRow = -1;
let selectedCol = -1;

let lives = 3;
let score = 0;

let gameIsOver = false;
let solutionShown = false;
let isPaused = false;

// ========================================
// HINT SYSTEM
// ========================================
let hints = 3;
const MAX_HINTS = 3;

// ========================================
// MIRROR
// ========================================
const MIRROR_PAIRS = 6;
let mirrorPairs = [];

// ========================================
// HIDDEN CELLS
// ========================================
const HIDDEN_CELLS = 5;
let hiddenCells = new Set();

// ========================================
// EVOLVING
// ========================================
const EVOLVE_AFTER_MOVES = 3;
let successfulMoves = 0;
let evolutionCount = 0;

// ========================================
// CHAIN
// ========================================
const CHAIN_LENGTH = 5;
let chainCells = [];
let currentChain = 0;

// ========================================
// TIMER
// ========================================
let seconds = 0;
let timerInterval = null;

// ========================================
// HTML ELEMENTS
// ========================================
const sudokuBoard = document.getElementById("sudoku-board");

const livesElement = document.getElementById("lives");
const scoreElement = document.getElementById("score");
const hintsElement = document.getElementById("hints");
const timerElement = document.getElementById("timer");

const newGameButton = document.getElementById("new-game-button");
const hintButton = document.getElementById("hint-button");
const messageElement = document.getElementById("message");
const difficultyElement = document.getElementById("difficulty");
const showSolutionButton = document.getElementById("show-solution-button");

const rulesButton = document.getElementById("rules-button");
const rulesPanel = document.getElementById("rules-panel");
const closeRulesButton = document.getElementById("close-rules-button");

// ========================================
// IN-GAME RULES PANEL
// ========================================
function openRules() {
    if (!rulesPanel || !rulesButton) return;

    rulesPanel.hidden = false;
    rulesButton.setAttribute("aria-expanded", "true");
    rulesButton.textContent = "📖 Hide Rules";

    rulesPanel.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

function closeRules() {
    if (!rulesPanel || !rulesButton) return;

    rulesPanel.hidden = true;
    rulesButton.setAttribute("aria-expanded", "false");
    rulesButton.textContent = "📖 Rules";
}

function toggleRules() {
    if (!rulesPanel) return;

    if (rulesPanel.hidden) {
        openRules();
    } else {
        closeRules();
    }
}

if (rulesButton) {
    rulesButton.addEventListener("click", toggleRules);
}

if (closeRulesButton) {
    closeRulesButton.addEventListener("click", closeRules);
}

// ========================================
// CREATE EMPTY BOARD
// ========================================
function createEmptyBoard() {
    return Array.from({ length: 9 }, () => Array(9).fill(0));
}

// ========================================
// SHUFFLE
// ========================================
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
}

// ========================================
// VALIDATE SUDOKU MOVE
// ========================================
function isValid(board, row, col, number) {
    for (let c = 0; c < 9; c++) {
        if (board[row][c] === number && c !== col) {
            return false;
        }
    }

    for (let r = 0; r < 9; r++) {
        if (board[r][col] === number && r !== row) {
            return false;
        }
    }

    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;

    for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
            if (
                board[r][c] === number &&
                (r !== row || c !== col)
            ) {
                return false;
            }
        }
    }

    return true;
}

// ========================================
// SOLVE SUDOKU
// ========================================
function solveSudoku(board) {
    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (board[row][col] === 0) {
                const numbers = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);

                for (const number of numbers) {
                    if (isValid(board, row, col, number)) {
                        board[row][col] = number;

                        if (solveSudoku(board)) {
                            return true;
                        }

                        board[row][col] = 0;
                    }
                }

                return false;
            }
        }
    }

    return true;
}

// ========================================
// COUNT SUDOKU SOLUTIONS
// ========================================
function countSolutions(board, limit = 2) {
    let row = -1;
    let col = -1;

    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (board[r][c] === 0) {
                row = r;
                col = c;
                break;
            }
        }

        if (row !== -1) break;
    }

    if (row === -1) return 1;

    let count = 0;

    for (let number = 1; number <= 9; number++) {
        if (isValid(board, row, col, number)) {
            board[row][col] = number;

            count += countSolutions(board, limit);

            board[row][col] = 0;

            if (count >= limit) return count;
        }
    }

    return count;
}

// ========================================
// GENERATE PUZZLE
// Always preserves exactly one solution.
// ========================================
function generatePuzzle() {
    solution = createEmptyBoard();

    if (!solveSudoku(solution)) {
        throw new Error("Unable to generate a Sudoku solution.");
    }

    let cellsToRemove = 40;
    const difficulty = difficultyElement
        ? difficultyElement.value
        : "medium";

    if (difficulty === "easy") {
        cellsToRemove = 30;
    } else if (difficulty === "hard") {
        cellsToRemove = 50;
    }

    puzzle = solution.map(row => [...row]);

    const positions = [];

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            positions.push({ row, col });
        }
    }

    shuffle(positions);

    let removed = 0;

    for (const position of positions) {
        if (removed >= cellsToRemove) break;

        const { row, col } = position;
        const oldValue = puzzle[row][col];

        puzzle[row][col] = 0;

        const testBoard = puzzle.map(r => [...r]);
        const numberOfSolutions = countSolutions(testBoard, 2);

        if (numberOfSolutions === 1) {
            removed++;
        } else {
            puzzle[row][col] = oldValue;
        }
    }

    currentBoard = puzzle.map(row => [...row]);
}

// ========================================
// CREATE HIDDEN CELLS
// ========================================
function createHiddenCells() {
    hiddenCells = new Set();

    const emptyCells = [];

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (puzzle[row][col] === 0) {
                emptyCells.push({ row, col });
            }
        }
    }

    shuffle(emptyCells);

    for (const cell of emptyCells.slice(0, HIDDEN_CELLS)) {
        hiddenCells.add(`${cell.row},${cell.col}`);
    }
}

// ========================================
// CHECK HIDDEN CELL
// ========================================
function isHiddenCell(row, col) {
    return hiddenCells.has(`${row},${col}`);
}

// ========================================
// CREATE MIRROR PAIRS
// ========================================
function createMirrorPairs() {
    mirrorPairs = [];

    const possiblePairs = [];

    for (let row1 = 0; row1 < 9; row1++) {
        for (let col1 = 0; col1 < 9; col1++) {
            for (let row2 = 0; row2 < 9; row2++) {
                for (let col2 = 0; col2 < 9; col2++) {
                    if (row1 === row2 && col1 === col2) continue;

                    if (row1 * 9 + col1 >= row2 * 9 + col2) {
                        continue;
                    }

                    const value1 = solution[row1][col1];
                    const value2 = solution[row2][col2];

                    if (value1 + value2 === 10) {
                        possiblePairs.push([
                            row1,
                            col1,
                            row2,
                            col2
                        ]);
                    }
                }
            }
        }
    }

    shuffle(possiblePairs);

    const usedCells = new Set();

    for (const pair of possiblePairs) {
        if (mirrorPairs.length >= MIRROR_PAIRS) break;

        const cell1 = `${pair[0]},${pair[1]}`;
        const cell2 = `${pair[2]},${pair[3]}`;

        if (usedCells.has(cell1) || usedCells.has(cell2)) {
            continue;
        }

        mirrorPairs.push(pair);

        usedCells.add(cell1);
        usedCells.add(cell2);
    }
}

// ========================================
// FIND MIRROR PARTNER
// ========================================
function getMirrorPartner(row, col) {
    for (const pair of mirrorPairs) {
        if (pair[0] === row && pair[1] === col) {
            return { row: pair[2], col: pair[3] };
        }

        if (pair[2] === row && pair[3] === col) {
            return { row: pair[0], col: pair[1] };
        }
    }

    return null;
}

// ========================================
// CHECK MIRROR CELL
// ========================================
function isMirrorCell(row, col) {
    return getMirrorPartner(row, col) !== null;
}

// ========================================
// CHECK MIRROR RULE
// ========================================
function checkMirrorRule(row, col, number) {
    const partner = getMirrorPartner(row, col);

    if (!partner) return true;

    const partnerValue = currentBoard[partner.row][partner.col];

    if (partnerValue !== 0) {
        return number + partnerValue === 10;
    }

    return number + solution[partner.row][partner.col] === 10;
}

// ========================================
// MIRROR HIGHLIGHT
// ========================================
function updateMirrorHighlight() {
    const cells = document.querySelectorAll(".sudoku-cell");

    cells.forEach(cell => {
        cell.classList.remove("mirror-partner");
    });

    if (selectedRow === -1 || selectedCol === -1) return;

    const partner = getMirrorPartner(selectedRow, selectedCol);

    if (!partner) return;

    const partnerIndex = partner.row * 9 + partner.col;

    if (cells[partnerIndex]) {
        cells[partnerIndex].classList.add("mirror-partner");
    }
}

// ========================================
// NUMBER HIGHLIGHT
// ========================================
function updateNumberHighlight() {
    const cells = document.querySelectorAll(".sudoku-cell");

    cells.forEach(cell => {
        cell.classList.remove("same-number");
    });

    if (selectedRow === -1 || selectedCol === -1) return;

    const selectedNumber = currentBoard[selectedRow][selectedCol];

    if (selectedNumber === 0) return;

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (currentBoard[row][col] === selectedNumber) {
                const index = row * 9 + col;

                if (cells[index]) {
                    cells[index].classList.add("same-number");
                }
            }
        }
    }
}

// ========================================
// HOT / COLD
// ========================================
function getHotColdMessage(row, col, number) {
    const correctNumber = solution[row][col];
    const difference = Math.abs(number - correctNumber);

    if (difference === 1) {
        return {
            text: "🔥 Very hot! You're extremely close!",
            className: "hot-message"
        };
    }

    if (difference <= 3) {
        return {
            text: "🌡️ Warm! You're getting close!",
            className: "warm-message"
        };
    }

    return {
        text: "❄️ Cold! Try a different number.",
        className: "cold-message"
    };
}

// ========================================
// CREATE CHAIN
// ========================================
function createChain() {
    chainCells = [];
    currentChain = 0;

    const possibleCells = [];

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (puzzle[row][col] !== 0) continue;
            if (isMirrorCell(row, col)) continue;

            possibleCells.push({ row, col });
        }
    }

    shuffle(possibleCells);

    for (const cell of possibleCells) {
        if (chainCells.length >= CHAIN_LENGTH) break;

        chainCells.push({
            row: cell.row,
            col: cell.col
        });
    }
}

// ========================================
// GET CHAIN INDEX
// ========================================
function getChainIndex(row, col) {
    for (let i = 0; i < chainCells.length; i++) {
        if (!chainCells[i]) continue;

        if (
            chainCells[i].row === row &&
            chainCells[i].col === col
        ) {
            return i;
        }
    }

    return -1;
}

// ========================================
// CHECK CHAIN LOCK
// ========================================
function isChainLocked(row, col) {
    const chainIndex = getChainIndex(row, col);

    if (chainIndex === -1) return false;

    return chainIndex !== currentChain;
}

// ========================================
// CHAIN MESSAGE
// ========================================
function getChainMessage() {
    if (currentChain >= chainCells.length) {
        return "🔗 Chain completed!";
    }

    return `🔗 Chain ${currentChain + 1} unlocked! Find the highlighted Chain cell.`;
}

// ========================================
// UPDATE CHAIN COORDINATES AFTER EVOLUTION
// ========================================
function updateChainCoordinates(row1, row2) {
    chainCells = chainCells.map(cell => {
        if (!cell) return cell;

        let row = cell.row;

        if (row === row1) {
            row = row2;
        } else if (row === row2) {
            row = row1;
        }

        return { row, col: cell.col };
    });
}

// ========================================
// REPAIR CHAIN AFTER EVOLUTION
// ========================================
function repairChainAfterEvolution() {
    const repairedChain = [];
    const usedCells = new Set();

    for (let i = 0; i < currentChain; i++) {
        if (chainCells[i]) {
            repairedChain.push({ ...chainCells[i] });
        }
    }

    repairedChain.forEach(cell => {
        usedCells.add(`${cell.row},${cell.col}`);
    });

    if (currentChain < CHAIN_LENGTH) {
        const currentCell = chainCells[currentChain];

        if (currentCell) {
            const { row, col } = currentCell;
            const solutionValue = solution[row][col];

            const valid =
                puzzle[row][col] === 0 &&
                currentBoard[row][col] === 0 &&
                !isMirrorCell(row, col) &&
                isValid(currentBoard, row, col, solutionValue);

            if (valid) {
                repairedChain.push({ row, col });
                usedCells.add(`${row},${col}`);
            }
        }
    }

    const possibleCells = [];

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            const key = `${row},${col}`;

            if (usedCells.has(key)) continue;
            if (puzzle[row][col] !== 0) continue;
            if (currentBoard[row][col] !== 0) continue;
            if (isMirrorCell(row, col)) continue;

            if (!isValid(currentBoard, row, col, solution[row][col])) {
                continue;
            }

            possibleCells.push({ row, col });
        }
    }

    shuffle(possibleCells);

    for (const cell of possibleCells) {
        if (repairedChain.length >= CHAIN_LENGTH) break;

        const key = `${cell.row},${cell.col}`;

        if (usedCells.has(key)) continue;

        repairedChain.push({ ...cell });
        usedCells.add(key);
    }

    chainCells = repairedChain;
    currentChain = Math.min(currentChain, chainCells.length);
}

// ========================================
// UPDATE CHAIN VISUALS
// ========================================
function updateChainVisuals() {
    const cells = document.querySelectorAll(".sudoku-cell");

    cells.forEach(cell => {
        cell.classList.remove("current-chain-cell");
    });

    if (gameIsOver) return;
    if (currentChain >= chainCells.length) return;

    const currentCell = chainCells[currentChain];

    if (!currentCell) return;

    const boardIndex = currentCell.row * 9 + currentCell.col;

    if (cells[boardIndex]) {
        cells[boardIndex].classList.add("current-chain-cell");
    }
}

// ========================================
// EVOLVE BOARD
// ========================================
function evolveBoard() {
    const band = Math.floor(Math.random() * 3);
    const startRow = band * 3;

    const rows = [startRow, startRow + 1, startRow + 2];

    shuffle(rows);

    const row1 = rows[0];
    const row2 = rows[1];

    [solution[row1], solution[row2]] = [
        solution[row2],
        solution[row1]
    ];

    [puzzle[row1], puzzle[row2]] = [
        puzzle[row2],
        puzzle[row1]
    ];

    [currentBoard[row1], currentBoard[row2]] = [
        currentBoard[row2],
        currentBoard[row1]
    ];

    mirrorPairs = mirrorPairs.map(pair => [
        pair[0] === row1 ? row2 : pair[0] === row2 ? row1 : pair[0],
        pair[1],
        pair[2] === row1 ? row2 : pair[2] === row2 ? row1 : pair[2],
        pair[3]
    ]);

    const updatedHiddenCells = new Set();

    hiddenCells.forEach(cell => {
        const parts = cell.split(",");
        let row = Number(parts[0]);
        const col = Number(parts[1]);

        if (row === row1) {
            row = row2;
        } else if (row === row2) {
            row = row1;
        }

        updatedHiddenCells.add(`${row},${col}`);
    });

    hiddenCells = updatedHiddenCells;

    updateChainCoordinates(row1, row2);
    repairChainAfterEvolution();

    evolutionCount++;

    selectedRow = -1;
    selectedCol = -1;

    createBoard();

    showMessage(`🧬 Sudoku evolved! Evolution ${evolutionCount}`);
}

// ========================================
// CHECK FOR EVOLUTION
// ========================================
function checkEvolution() {
    if (successfulMoves >= EVOLVE_AFTER_MOVES) {
        successfulMoves = 0;
        evolveBoard();
    }
}

// ========================================
// TIMER
// ========================================
function startTimer() {
    stopTimer();

    seconds = 0;
    updateTimer();

    timerInterval = setInterval(() => {
        seconds++;
        updateTimer();
    }, 1000);
}

function updateTimer() {
    if (!timerElement) return;

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    timerElement.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0");
}

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ========================================
// PAUSE / RESUME GAME
// ========================================
function pauseGame() {
    if (gameIsOver || isPaused) return;

    isPaused = true;
    stopTimer();

    playSound("pause");

    if (pauseGameButton) {
        pauseGameButton.textContent = "▶️ Resume Game";
    }

    showMessage("⏸ Game Paused! Click Resume Game to continue.");
}

function resumeGame() {
    if (gameIsOver || !isPaused) return;

    isPaused = false;

    playSound("resume");

    if (pauseGameButton) {
        pauseGameButton.textContent = "⏸ Pause Game";
    }

    if (timerInterval === null) {
        timerInterval = setInterval(() => {
            seconds++;
            updateTimer();
        }, 1000);
    }

    showMessage("▶️ Game Resumed! Good luck!");
}

function togglePauseGame() {
    if (isPaused) {
        resumeGame();
    } else {
        pauseGame();
    }
}

if (pauseGameButton) {
    pauseGameButton.addEventListener("click", togglePauseGame);
}

// ========================================
// CREATE BOARD
// ========================================
function createBoard() {
    if (!sudokuBoard) return;

    sudokuBoard.innerHTML = "";

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            const cell = document.createElement("div");

            cell.classList.add("sudoku-cell");

            const value = currentBoard[row][col];

            if (value !== 0) {
                cell.textContent = value;
            }

            const hidden = isHiddenCell(row, col);

            if (hidden) {
                cell.classList.add("hidden-cell");
            }

            const mirror = isMirrorCell(row, col);

            if (mirror) {
                cell.classList.add("mirror-cell");
            }

            if (hidden && mirror) {
                cell.classList.add("hidden-mirror-cell");
            }

            if (puzzle[row][col] !== 0) {
                cell.classList.add("given");
            } else {
                cell.classList.add("player-number");
            }

            if (solutionShown && puzzle[row][col] === 0) {
                cell.textContent = solution[row][col];

                cell.classList.remove("player-number");
                cell.classList.add("solution-reveal");
            }

            cell.addEventListener("click", () => {
                selectCell(row, col);
            });

            sudokuBoard.appendChild(cell);
        }
    }

    updateSelectedCell();
    updateChainVisuals();
}

// ========================================
// SELECT CELL
// ========================================
function selectCell(row, col) {
    if (isPaused) return;

    if (gameIsOver) {
        showMessage("💔 Game Over! Click New Game to play again.");
        return;
    }

    selectedRow = row;
    selectedCol = col;

    updateSelectedCell();

    if (puzzle[row][col] !== 0) {
        showMessage(`🔢 Selected number: ${currentBoard[row][col]}`);
        return;
    }

    const chainIndex = getChainIndex(row, col);

    if (chainIndex !== -1) {
        if (chainIndex === currentChain) {
            showMessage(getChainMessage());
        } else if (chainIndex > currentChain) {
            showMessage(`🔒 Chain locked! Complete Chain ${currentChain + 1} first.`);
        } else {
            showMessage(`✅ Chain ${chainIndex + 1} already completed.`);
        }

        return;
    }

    if (isMirrorCell(row, col)) {
        showMessage("🪞 Mirror cell! Its pair must add up to 10.");
    } else {
        showMessage(`Selected Row ${row + 1}, Column ${col + 1}`);
    }
}

// ========================================
// UPDATE SELECTED CELL
// ========================================
function updateSelectedCell() {
    const cells = document.querySelectorAll(".sudoku-cell");

    cells.forEach(cell => {
        cell.classList.remove("selected");
    });

    if (selectedRow === -1 || selectedCol === -1) {
        updateMirrorHighlight();
        updateNumberHighlight();
        return;
    }

    const index = selectedRow * 9 + selectedCol;

    if (cells[index]) {
        cells[index].classList.add("selected");
    }

    updateMirrorHighlight();
    updateNumberHighlight();
}

// ========================================
// ENTER NUMBER
// ========================================
function enterNumber(number) {
    if (isPaused) return;

    if (gameIsOver) {
        showMessage("💔 Game Over! Click New Game to play again.");
        return;
    }

    if (!Number.isInteger(number) || number < 1 || number > 9) {
        return;
    }

    if (selectedRow === -1 || selectedCol === -1) {
        showMessage("👉 Select a cell first.");
        return;
    }

    if (puzzle[selectedRow][selectedCol] !== 0) {
        showMessage("🔒 You cannot change a fixed number.");
        return;
    }

    const row = selectedRow;
    const col = selectedCol;

    const chainIndex = getChainIndex(row, col);

    if (chainIndex !== -1 && chainIndex !== currentChain) {
        if (chainIndex > currentChain) {
            showMessage(`🔒 Chain locked! Complete Chain ${currentChain + 1} first.`);
        } else {
            showMessage("✅ This Chain cell is already completed.");
        }

        return;
    }

    const oldValue = currentBoard[row][col];

    currentBoard[row][col] = 0;

    if (!isValid(currentBoard, row, col, number)) {
        currentBoard[row][col] = oldValue;

        playSound("wrong");

        lives--;
        score = Math.max(0, score - 5);

        updateGameInfo();

        showMessage("❌ Invalid Sudoku move!");

        if (lives <= 0) {
            gameOver();
        }

        return;
    }

    if (!checkMirrorRule(row, col, number)) {
        currentBoard[row][col] = oldValue;

        showConditionWarning();
        return;
    }

    if (
        chainIndex === currentChain &&
        number !== solution[row][col]
    ) {
        currentBoard[row][col] = oldValue;

        showConditionWarning();
        return;
    }

    currentBoard[row][col] = number;

    if (number === solution[row][col]) {
        playSound("correct");
    } else {
        playSound("wrong");
    }

    successfulMoves++;

    if (chainIndex === currentChain) {
        currentChain++;
        score += 20;

        if (currentChain >= chainCells.length) {
            showMessage("🔗 Chain completed! +20 points");
        } else {
            showMessage(
                `🔗 Chain ${chainIndex + 1} completed! ` +
                `Chain ${currentChain + 1} unlocked! +20 points`
            );
        }
    } else if (isHiddenCell(row, col)) {
        if (number === solution[row][col]) {
            score += 30;
            showMessage("🕵️ Hidden cell discovered! +30 points");
        } else {
            const hotCold = getHotColdMessage(row, col, number);

            if (messageElement) {
                messageElement.textContent = hotCold.text;
                messageElement.className = hotCold.className;
            }
        }
    } else if (number === solution[row][col]) {
        score += 10;
        showMessage("✅ Correct! +10 points");
    } else {
        const hotCold = getHotColdMessage(row, col, number);

        if (messageElement) {
            messageElement.textContent = hotCold.text;
            messageElement.className = hotCold.className;
        }
    }

    updateGameInfo();
    createBoard();
    updateSelectedCell();

    checkEvolution();
    checkWin();
}

// ========================================
// ERASE NUMBER
// ========================================
function eraseNumber() {
    if (isPaused) return;

    if (gameIsOver) {
        showMessage("💔 Game Over! Click New Game to play again.");
        return;
    }

    if (selectedRow === -1 || selectedCol === -1) {
        showMessage("👉 Select a cell first.");
        return;
    }

    if (puzzle[selectedRow][selectedCol] !== 0) {
        showMessage("🔒 You cannot erase a fixed number.");
        return;
    }

    const chainIndex = getChainIndex(selectedRow, selectedCol);

    if (chainIndex !== -1 && chainIndex < currentChain) {
        showMessage("✅ This Chain cell is already completed.");
        return;
    }

    currentBoard[selectedRow][selectedCol] = 0;

    createBoard();
    updateSelectedCell();

    showMessage("Number erased.");
}

// ========================================
// HINT SYSTEM
// ========================================
function giveHint() {
    if (isPaused) return;

    if (gameIsOver) {
        showMessage("💔 Game Over! Click New Game to play again.");
        return;
    }

    if (hints <= 0) {
        showMessage("❌ No hints remaining!");
        return;
    }

    if (selectedRow === -1 || selectedCol === -1) {
        showMessage("💡 Select an empty cell first.");
        return;
    }

    const row = selectedRow;
    const col = selectedCol;

    if (puzzle[row][col] !== 0) {
        showMessage("💡 Select an empty cell first.");
        return;
    }

    if (currentBoard[row][col] !== 0) {
        showMessage("💡 Erase the number first to use a hint.");
        return;
    }

    const chainIndex = getChainIndex(row, col);

    if (chainIndex !== -1 && chainIndex !== currentChain) {
        showMessage(`🔒 Complete Chain ${currentChain + 1} first.`);
        return;
    }

    const correctNumber = solution[row][col];

    if (!isValid(currentBoard, row, col, correctNumber)) {
        showMessage(
            "⚠️ Hint unavailable: this number conflicts with the current Sudoku board."
        );
        return;
    }

    if (!checkMirrorRule(row, col, correctNumber)) {
        showMessage(
            "🪞 Hint unavailable: this number breaks the Mirror rule."
        );
        return;
    }

    currentBoard[row][col] = correctNumber;

    playSound("hint");

    hints--;
    score = Math.max(0, score - 10);

    successfulMoves++;

    if (chainIndex === currentChain) {
        currentChain++;
        score += 20;

        if (currentChain >= chainCells.length) {
            showMessage("💡 Hint used! Chain completed! +20 Chain points");
        } else {
            showMessage("💡 Hint used! +20 Chain points. Next Chain unlocked!");
        }
    } else if (isHiddenCell(row, col)) {
        score += 30;
        showMessage("💡 Hint used! Hidden cell discovered! +30 points");
    } else {
        showMessage(`💡 Hint used! The answer is ${correctNumber}`);
    }

    updateGameInfo();

    createBoard();
    updateSelectedCell();

    checkEvolution();
    checkWin();
}

// ========================================
// CHECK WIN
// ========================================
function checkWin() {
    if (gameIsOver) return;

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (currentBoard[row][col] === 0) return;

            if (currentBoard[row][col] !== solution[row][col]) {
                return;
            }
        }
    }

    gameIsOver = true;
    isPaused = false;
    stopTimer();

    playSound("win");

    if (pauseGameButton) {
        pauseGameButton.textContent = "⏸ Pause Game";
    }

    selectedRow = -1;
    selectedCol = -1;

    showMessage("🏆 YOU WON! 🎉 Sudoku completed!");

    if (messageElement) {
        messageElement.classList.add("win-message");
    }

    createBoard();
    showWinCelebration();
}

// ========================================
// GAME OVER
// ========================================
function gameOver() {
    if (gameIsOver) return;

    gameIsOver = true;
    solutionShown = false;
    isPaused = false;

    playSound("gameover");

    if (pauseGameButton) {
        pauseGameButton.textContent = "⏸ Pause Game";
    }

    stopTimer();

    selectedRow = -1;
    selectedCol = -1;

    updateGameInfo();
    createBoard();

    showMessage("💔 Game Over! You ran out of lives.");

    if (showSolutionButton) {
        showSolutionButton.style.display = "inline-block";
        showSolutionButton.disabled = false;
    }
}

// ========================================
// SHOW SOLUTION
// ========================================
function showSolution() {
    if (!gameIsOver) return;

    solutionShown = true;
    currentBoard = solution.map(row => [...row]);

    selectedRow = -1;
    selectedCol = -1;

    createBoard();

    showMessage("📖 Solution revealed. Click New Game to play again.");

    if (showSolutionButton) {
        showSolutionButton.disabled = true;
        showSolutionButton.style.display = "none";
    }
}

// ========================================
// CLEAR WIN CELEBRATION
// ========================================
function clearWinCelebration() {
    const board = document.getElementById("sudoku-board");

    if (board) {
        board.classList.remove("win-celebration");

        board.querySelectorAll(".win-sparkle").forEach(sparkle => {
            sparkle.remove();
        });
    }

    document.querySelectorAll(".win-trophy").forEach(trophy => {
        trophy.remove();
    });

    if (messageElement) {
        messageElement.classList.remove("win-message");
    }
}

// ========================================
// NEW GAME
// ========================================
function newGame() {
    clearWinCelebration();
    stopTimer();

    gameIsOver = false;
    solutionShown = false;
    isPaused = false;

    if (pauseGameButton) {
        pauseGameButton.textContent = "⏸ Pause Game";
    }

    if (showSolutionButton) {
        showSolutionButton.style.display = "none";
        showSolutionButton.disabled = false;
    }

    generatePuzzle();

    createMirrorPairs();
    createHiddenCells();
    createChain();

    successfulMoves = 0;
    evolutionCount = 0;

    selectedRow = -1;
    selectedCol = -1;

    lives = 3;
    score = 0;
    hints = MAX_HINTS;

    updateGameInfo();
    createBoard();

    showMessage(
        "🔄 New Sudoku with Mirror, Hidden, Evolving & Chain rules!"
    );

    startTimer();
}

// ========================================
// PHYSICAL KEYBOARD CONTROLS
// ========================================
document.addEventListener("keydown", event => {
    const activeElement = document.activeElement;

    // Do not interfere with text fields or dropdowns.
    if (
        activeElement &&
        (
            activeElement.tagName === "INPUT" ||
            activeElement.tagName === "TEXTAREA" ||
            activeElement.tagName === "SELECT" ||
            activeElement.isContentEditable
        )
    ) {
        return;
    }

    // Keyboard controls work only when the game is visible.
    if (!gameScreen || gameScreen.hidden) return;

    // Prevent game actions while paused or after game over.
    if (isPaused || gameIsOver) return;

    // Number keys 1–9.
    if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        enterNumber(Number(event.key));
        return;
    }

    // Erase with Backspace or Delete.
    if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        eraseNumber();
        return;
    }

    // Hint with H.
    if (event.key.toLowerCase() === "h") {
        event.preventDefault();
        giveHint();
        return;
    }

    // Navigate using arrow keys.
    const arrowKeys = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];

    if (arrowKeys.includes(event.key)) {
        event.preventDefault();

        if (selectedRow === -1 || selectedCol === -1) {
            selectCell(0, 0);
            return;
        }

        let row = selectedRow;
        let col = selectedCol;

        switch (event.key) {
            case "ArrowUp":
                row = Math.max(0, row - 1);
                break;

            case "ArrowDown":
                row = Math.min(8, row + 1);
                break;

            case "ArrowLeft":
                col = Math.max(0, col - 1);
                break;

            case "ArrowRight":
                col = Math.min(8, col + 1);
                break;
        }

        selectCell(row, col);
    }
});

// ========================================
// NUMBER BUTTONS
// ========================================
const numberButtons = document.querySelectorAll(".number-button");

numberButtons.forEach(button => {
    button.addEventListener("click", () => {
        const number = Number(button.textContent);
        enterNumber(number);
    });
});

// ========================================
// ERASE BUTTON
// ========================================
const eraseButton = document.querySelector(".erase-button");

if (eraseButton) {
    eraseButton.addEventListener("click", eraseNumber);
}

// ========================================
// NEW GAME BUTTON
// ========================================
if (newGameButton) {
    newGameButton.addEventListener("click", newGame);
}

// ========================================
// HINT BUTTON
// ========================================
if (hintButton) {
    hintButton.addEventListener("click", giveHint);
}

// ========================================
// SHOW SOLUTION BUTTON
// ========================================
if (showSolutionButton) {
    showSolutionButton.addEventListener("click", showSolution);
    showSolutionButton.style.display = "none";
}

// ========================================
// DIFFICULTY CHANGE
// ========================================
if (difficultyElement) {
    difficultyElement.addEventListener("change", () => {
        if (gameStarted) {
            newGame();
        }
    });
}

// ========================================
// UPDATE GAME INFO
// ========================================
function updateGameInfo() {
    if (livesElement) livesElement.textContent = lives;
    if (scoreElement) scoreElement.textContent = score;
    if (hintsElement) hintsElement.textContent = hints;
}

// ========================================
// MESSAGE
// ========================================
function showMessage(message) {
    if (!messageElement) return;

    if (conditionWarningTimer !== null) {
        clearTimeout(conditionWarningTimer);
        conditionWarningTimer = null;
    }

    messageElement.textContent = message;
    messageElement.className = "";
}

// ========================================
// ANIMATED CONDITION WARNING
// ========================================
let conditionWarningTimer = null;

function showConditionWarning() {
    if (!messageElement) return;

    playSound("wrong");

    if (conditionWarningTimer !== null) {
        clearTimeout(conditionWarningTimer);
        conditionWarningTimer = null;
    }

    const words = [
        "Enter",
        "exact",
        "number",
        "to",
        "satisfy",
        "condition"
    ];

    messageElement.replaceChildren();
    messageElement.className = "condition-warning";

    words.forEach((word, index) => {
        const span = document.createElement("span");

        span.className = "condition-warning-word";
        span.textContent = word;
        span.style.setProperty("--word-index", index);

        messageElement.appendChild(span);
    });

    conditionWarningTimer = setTimeout(() => {
        if (messageElement) {
            messageElement.replaceChildren();
            messageElement.className = "";
        }

        conditionWarningTimer = null;
    }, 3000);
}

// ========================================
// INITIAL PAGE STATE
// ========================================
stopTimer();

if (rulesPanel) {
    rulesPanel.hidden = true;
}

if (rulesButton) {
    rulesButton.setAttribute("aria-expanded", "false");
    rulesButton.textContent = "📖 Rules";
}

if (pauseGameButton) {
    pauseGameButton.textContent = "⏸ Pause Game";
}

updateSoundButton();

showWelcomeScreen();

// ========================================
// WIN CELEBRATION
// ========================================
function showWinCelebration() {
    const board = document.getElementById("sudoku-board");

    if (!board) return;

    board.classList.add("win-celebration");

    document.querySelectorAll(".win-trophy").forEach(trophy => {
        trophy.remove();
    });

    const trophy = document.createElement("div");

    trophy.className = "win-trophy";
    trophy.textContent = "🏆";
    trophy.setAttribute("aria-label", "Congratulations, you won!");

    board.parentNode.insertBefore(trophy, board);

    for (let i = 0; i < 24; i++) {
        const sparkle = document.createElement("span");

        sparkle.className = "win-sparkle";
        sparkle.textContent = ["✨", "⭐", "✦", "🌟"][i % 4];

        sparkle.style.left = `${Math.random() * 94 + 2}%`;
        sparkle.style.top = `${Math.random() * 90 + 2}%`;
        sparkle.style.animationDelay = `${Math.random() * 0.7}s`;

        board.appendChild(sparkle);

        sparkle.addEventListener("animationend", () => {
            sparkle.remove();
        }, { once: true });
    }
}