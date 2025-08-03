let density = 0.5;
const GRID_SIZE = 512;

// Use TypedArrays for 50% memory reduction and better performance
const buffer = [
  new Uint8Array(GRID_SIZE * GRID_SIZE),
  new Uint8Array(GRID_SIZE * GRID_SIZE)
];
let activeBuffer = 0;

let canvas;
let ctx;
let isRunning = false;
let animationId = null;

// No need for initializeBuffer with TypedArrays - they're already initialized to 0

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
  const bufferArray = buffer[activeBuffer];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    bufferArray[i] = Math.random() < density ? 1 : 0;
  }
};

const draw = (ctx, activeBuffer, diff = false) => {
  const imageData = ctx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);
  const data = imageData.data;
  const currentBuffer = buffer[activeBuffer];
  const nextBuffer = buffer[activeBuffer === 0 ? 1 : 0];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const bufferIndex = y * GRID_SIZE + x;
      const imageIndex = bufferIndex * 4;
      const current = currentBuffer[bufferIndex];
      const next = nextBuffer[bufferIndex];

      if (!diff) {
        // Full redraw - always set all pixels
        if (current === 1) {
          data[imageIndex] = 255;     // Red
          data[imageIndex + 1] = 0;
          data[imageIndex + 2] = 0;
          data[imageIndex + 3] = 255;
        } else {
          data[imageIndex] = 0;
          data[imageIndex + 1] = 0;
          data[imageIndex + 2] = 0;
          data[imageIndex + 3] = 0;
        }
      } else if (current !== next) {
        // Differential rendering - only update changed pixels
        if (next === 1) {
          data[imageIndex] = 255;
          data[imageIndex + 1] = 0;
          data[imageIndex + 2] = 0;
          data[imageIndex + 3] = 255;
        } else {
          data[imageIndex] = 0;
          data[imageIndex + 1] = 0;
          data[imageIndex + 2] = 0;
          data[imageIndex + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
};

const calculateNextState = (activeBuffer) => {
  const getNeighbors = (x, y, currentBuffer) => {
    let neighbors = 0;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (i === 0 && j === 0) {
          continue;
        }
        const nx = (x + i + GRID_SIZE) % GRID_SIZE;
        const ny = (y + j + GRID_SIZE) % GRID_SIZE;
        const neighborIndex = ny * GRID_SIZE + nx;
        neighbors += currentBuffer[neighborIndex];
      }
    }
    return neighbors;
  };

  const currentBuffer = buffer[activeBuffer];
  const nextBuffer = buffer[activeBuffer === 0 ? 1 : 0];
  
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const index = y * GRID_SIZE + x;
      const neighbors = getNeighbors(x, y, currentBuffer);
      const cell = currentBuffer[index];
      
      if (cell === 1) {
        if (neighbors < 2 || neighbors > 3) {
          nextBuffer[index] = 0;
        } else {
          nextBuffer[index] = 1;
        }
      } else {
        if (neighbors === 3) {
          nextBuffer[index] = 1;
        } else {
          nextBuffer[index] = 0;
        }
      }
    }
  }
};
