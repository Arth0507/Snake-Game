const startOverlay = document.getElementById('startOverlay');
const startBtn = document.getElementById('startBtn');
const diffSelect = document.getElementById('difficulty');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highEl = document.getElementById('highScore');
const dirButtons = document.querySelectorAll('.dir-btn');

function sizeCanvas() {
    const maxW = Math.min(window.innerWidth * 0.78, 900);
    const maxH = Math.min(window.innerHeight * 0.78, 760);
    const size = Math.min(maxW, maxH);
    canvas.width = Math.floor(size);
    canvas.height = Math.floor(size);
}

sizeCanvas();
window.addEventListener('resize', () => {
    sizeCanvas();
    buildGrid();
});

let cols = 0;
let rows = 0;
let cell = 32;

function buildGrid() {
    cell = 32;
    cols = Math.floor(canvas.width / cell);
    rows = Math.floor(canvas.height / cell);

    if (cols < 12) cols = 12;
    if (rows < 12) rows = 12;

    canvas.width = cols * cell;
    canvas.height = rows * cell;
}

buildGrid();

let innerWalls = [];

function generateWalls() {
    innerWalls = [];

    function placeLine(x, y, length, dir) {
        for (let i = 0; i < length; i++) {
            innerWalls.push({ x: x + (dir === 'h' ? i : 0), y: y + (dir === 'v' ? i : 0) });
        }
    }

    placeLine(Math.floor(cols * 0.08), Math.floor(rows * 0.12), Math.floor(rows * 0.14), 'v');
    placeLine(Math.floor(cols * 0.6), Math.floor(rows * 0.08), Math.floor(rows * 0.18), 'v');
    placeLine(Math.floor(cols * 0.3), Math.floor(rows * 0.35), Math.floor(cols * 0.18), 'h');
    placeLine(Math.floor(cols * 0.18), Math.floor(rows * 0.75), Math.floor(cols * 0.14), 'h');
    placeLine(Math.floor(cols * 0.65), Math.floor(rows * 0.55), Math.floor(cols * 0.06), 'v');

    const baseX = Math.floor(cols * 0.72);
    const baseY = Math.floor(rows * 0.66);
    placeLine(baseX, baseY, 4, 'v');
    placeLine(baseX - 2, baseY + 2, 5, 'h');
}

generateWalls();

let snake = [];
let prevPositions = [];
let direction = { x: 0, y: 0 };
let nextDirection = { x: 0, y: 0 };
let food = null;
let colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#65a30d'];
let score = 0;
let highScore = Number(localStorage.getItem('innocent_high')) || 0;
highEl.textContent = highScore;

let speedStepsPerSec = 8;
let stepMs = 1000 / speedStepsPerSec;
let accumulated = 0;
let lastTime = 0;
let isRunning = false;
let hasFirstInput = false;
let rafId = null;

function randColor() {
    return colors[Math.floor(Math.random() * colors.length)];
}

function cellToPixel(cx, cy) {
    return { px: cx * cell + cell / 2, py: cy * cell + cell / 2 };
}

function resetGame() {
    const startX = Math.floor(cols / 2);
    const startY = Math.floor(rows / 2);

    snake = [{ x: startX, y: startY, color: '#10b981' }];
    prevPositions = [{ x: startX, y: startY }];
    direction = { x: 0, y: 0 };
    nextDirection = { x: 0, y: 0 };
    hasFirstInput = false;
    score = 0;
    scoreEl.textContent = score;

    placeFood();
}

function placeFood() {
    for (let tries = 0; tries < 1000; tries++) {
        const fx = Math.floor(Math.random() * cols);
        const fy = Math.floor(Math.random() * rows);

        const onWall = innerWalls.some(w => w.x === fx && w.y === fy);
        const onSnake = snake.some(s => s.x === fx && s.y === fy);

        if (!onWall && !onSnake) {
            food = { x: fx, y: fy, color: randColor() };
            return;
        }
    }

    food = { x: 1, y: 1, color: randColor() };
}

function doStep() {
    if (!(nextDirection.x === -direction.x && nextDirection.y === -direction.y)) {
        direction = { ...nextDirection };
    }

    if (!hasFirstInput || (direction.x === 0 && direction.y === 0)) {
        prevPositions = snake.map(s => ({ ...s }));
        return;
    }

    let head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    head.x = (head.x + cols) % cols;
    head.y = (head.y + rows) % rows;

    if (innerWalls.some(w => w.x === head.x && w.y === head.y)) { endGame(); return; }
    if (snake.some((s, i) => i > 0 && s.x === head.x && s.y === head.y)) { endGame(); return; }

    prevPositions = snake.map(s => ({ ...s }));

    if (food && head.x === food.x && head.y === food.y) {
        snake.unshift({ x: head.x, y: head.y, color: food.color });
        score++;
        scoreEl.textContent = score;

        if (score > highScore) {
            highScore = score;
            localStorage.setItem('innocent_high', highScore);
            highEl.textContent = highScore;
        }

        placeFood();

        if (score % 6 === 0) {
            speedStepsPerSec = Math.min(18, speedStepsPerSec + 1);
            stepMs = 1000 / speedStepsPerSec;
        }
    } else {
        snake.unshift({ x: head.x, y: head.y, color: snake[0].color });
        snake.pop();
    }
}

function drawTile(x, y, w, h, type = 'brown') {
    const px = x * cell;
    const py = y * cell;
    ctx.save();

    if (type === 'brown') {
        ctx.fillStyle = '#6b3b2b';
        ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
        ctx.fillStyle = '#4b2a20';
        for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++)
            ctx.fillRect(px + 6 + ix * (w / 2), py + 6 + iy * (h / 2), 8, 8);
    } else if (type === 'green') {
        ctx.fillStyle = '#3d8a6b';
        ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
        ctx.fillStyle = '#2e6b4f';
        ctx.fillRect(px + 6, py + 6, w - 12, h - 12);
    } else if (type === 'outer') {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(px, py, w, h);
    }

    ctx.restore();
}

function drawFrame() {
    for (let x = 0; x < cols; x++) {
        drawTile(x, 0, cell, cell, 'outer');
        drawTile(x, rows - 1, cell, cell, 'outer');
    }
    for (let y = 0; y < rows; y++) {
        drawTile(0, y, cell, cell, 'outer');
        drawTile(cols - 1, y, cell, cell, 'outer');
    }
}

function drawInnerWalls() {
    innerWalls.forEach(w => {
        const kind = (w.x % 7 === 0 && w.y % 3 === 0) ? 'green' : 'brown';
        drawTile(w.x, w.y, cell, cell, kind);
    });
}

function drawFood() {
    if (!food) return;
    const pos = cellToPixel(food.x, food.y);
    ctx.beginPath();
    ctx.arc(pos.px, pos.py, cell * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = food.color;
    ctx.shadowColor = food.color;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawSnake(interp) {
    snake.forEach((cur, i) => {
        const prev = prevPositions[i] || cur;
        let ix = prev.x + (cur.x - prev.x) * interp;
        let iy = prev.y + (cur.y - prev.y) * interp;

        if (Math.abs(cur.x - prev.x) > cols / 2) {
            ix = cur.x > prev.x ? prev.x + ((cur.x - cols) - prev.x) * interp : prev.x + ((cur.x + cols) - prev.x) * interp;
        }
        if (Math.abs(cur.y - prev.y) > rows / 2) {
            iy = cur.y > prev.y ? prev.y + ((cur.y - rows) - prev.y) * interp : prev.y + ((cur.y + rows) - prev.y) * interp;
        }

        const px = ix * cell + cell / 2;
        const py = iy * cell + cell / 2;
        const radius = Math.max(6, cell * 0.44);

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = cur.color || '#10b981';
        ctx.shadowColor = cur.color || '#10b981';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.stroke();
    });
}

function render(now) {
    if (!lastTime) lastTime = now;
    const delta = now - lastTime;
    lastTime = now;
    accumulated += delta;

    while (accumulated >= stepMs) {
        doStep();
        accumulated -= stepMs;
    }

    const interp = Math.min(1, accumulated / stepMs);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawFrame();
    drawInnerWalls();
    drawFood();
    drawSnake(interp);

    if (isRunning) rafId = requestAnimationFrame(render);
}

function endGame() {
    isRunning = false;
    cancelAnimationFrame(rafId);
    alert('Game Over — Score: ' + score);
    startOverlay.style.display = 'flex';
}

function startGame() {
    speedStepsPerSec = Number(diffSelect.value);
    stepMs = 1000 / speedStepsPerSec;
    buildGrid();
    generateWalls();
    resetGame();
    startOverlay.style.display = 'none';

    if (!isRunning) {
        isRunning = true;
        lastTime = 0;
        accumulated = 0;
        rafId = requestAnimationFrame(render);
    }
}

function inputDirection(dirName) {
    const map = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
    };
    const v = map[dirName];
    if (!v) return;
    hasFirstInput = true;
    nextDirection = v;
}

window.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') inputDirection('up');
    if (e.key === 'ArrowDown') inputDirection('down');
    if (e.key === 'ArrowLeft') inputDirection('left');
    if (e.key === 'ArrowRight') inputDirection('right');
});

dirButtons.forEach(b => {
    b.addEventListener('touchstart', ev => { ev.preventDefault(); inputDirection(b.dataset.dir); }, { passive: false });
    b.addEventListener('mousedown', () => inputDirection(b.dataset.dir));
});

startBtn.addEventListener('click', () => startGame());

(function init() {
    sizeCanvas();
    buildGrid();
    generateWalls();
    resetGame();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawFrame();
    drawInnerWalls();
    drawFood();
    drawSnake(1);
})();
