let density = 0.5;
const GRID_SIZE = 512;

const buffer = [[], []];
let activeBuffer = 0;

let canvas;
let ctx;
let isRunning = false;
let animationId = null;

const initializeBuffer = () => {
  for (let i = 0; i < GRID_SIZE; i++) {
    buffer[0][i] = [];
    buffer[1][i] = [];
  }
};

initializeBuffer();

onmessage = (e) => {
  if (e.data.canvas) {
    canvas = e.data.canvas;
    ctx = canvas.getContext("2d");
    ctx.fillStyle = "red";
    randomizeBoard(activeBuffer, density);
    draw(ctx, activeBuffer, false);
  }
  if (e.data.command === "stop") {
    isRunning = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }
  if (e.data.command === "start") {
    if (!isRunning) {
      isRunning = true;
      startRenderLoop();
    }
  }
  if (e.data.command === "reset") {
    density = e.data.density;
    randomizeBoard(activeBuffer, density);
    draw(ctx, activeBuffer, false);
  }
};

const startRenderLoop = () => {
  function render(time) {
    if (isRunning) {
      calculateNextState(activeBuffer);
      draw(ctx, activeBuffer, true);
      activeBuffer = activeBuffer === 0 ? 1 : 0;
      animationId = requestAnimationFrame(render);
    }
  }
  
  if (!animationId) {
    animationId = requestAnimationFrame(render);
  }
};

const randomizeBoard = (activeBuffer, density) => {
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      buffer[activeBuffer][i][j] = Math.random() < density ? 1 : 0;
    }
  }
};

const draw = (ctx, activeBuffer, diff = false) => {
  const imageData = ctx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);
  const data = imageData.data;
  const nextBuffer = activeBuffer === 0 ? 1 : 0;

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const index = (y * GRID_SIZE + x) * 4;
      const current = buffer[activeBuffer][x][y];
      const next = buffer[nextBuffer][x][y];

      if (!diff) {
        // Full redraw - always set all pixels
        if (current === 1) {
          data[index] = 255;     // Red
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 255;
        } else {
          data[index] = 0;
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 0;
        }
      } else if (current !== next) {
        // Differential rendering - only update changed pixels
        if (next === 1) {
          data[index] = 255;
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 255;
        } else {
          data[index] = 0;
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
};

const calculateNextState = (activeBuffer) => {
  const getNeighbors = (x, y, activeBuffer) => {
    let neighbors = 0;
    for (let i = -1; i < 2; i++) {
      for (let j = -1; j < 2; j++) {
        if (i === 0 && j === 0) {
          continue;
        }
        const xIndex = (x + i + GRID_SIZE) % GRID_SIZE;
        const yIndex = (y + j + GRID_SIZE) % GRID_SIZE;
        neighbors += buffer[activeBuffer][xIndex][yIndex];
      }
    }
    return neighbors;
  };

  const nextBuffer = activeBuffer === 0 ? 1 : 0;
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      const neighbors = getNeighbors(i, j, activeBuffer);
      const cell = buffer[activeBuffer][i][j];
      if (cell === 1) {
        if (neighbors < 2 || neighbors > 3) {
          buffer[nextBuffer][i][j] = 0;
        } else {
          buffer[nextBuffer][i][j] = 1;
        }
      } else {
        if (neighbors === 3) {
          buffer[nextBuffer][i][j] = 1;
        } else {
          buffer[nextBuffer][i][j] = 0;
        }
      }
    }
  }
};
