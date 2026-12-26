"use strict";

// ==========================================
// THE BUTTERFLY EFFECT
// SHARED PHYSICS ENGINE
// ==========================================

// SI units: meters, kilograms, seconds.
const g = 9.81;
const m1 = 1;
const m2 = 1;
const L1 = 1;
const L2 = 1;

const dt = 0.002;

function radians(degrees) {
  return degrees * Math.PI / 180;
}

function createWorld(angle1, angle2) {
  return [
    radians(angle1),
    radians(angle2),
    0,
    0
  ];
}

// State = [theta1, theta2, omega1, omega2]
// Point masses connected by massless rigid rods.

function derivatives(state) {
  const [a, b, av, bv] = state;

  const delta = a - b;
  const sinDelta = Math.sin(delta);
  const cosDelta = Math.cos(delta);

  const denominator =
    2 * m1 + m2 - m2 * Math.cos(2 * delta);

  const acceleration1 = (
    -g * (2 * m1 + m2) * Math.sin(a)
    -m2 * g * Math.sin(a - 2 * b)
    -2 * sinDelta * m2 *
      (bv * bv * L2 + av * av * L1 * cosDelta)
  ) / (L1 * denominator);

  const acceleration2 = (
    2 * sinDelta * (
      av * av * L1 * (m1 + m2)
      + g * (m1 + m2) * Math.cos(a)
      + bv * bv * L2 * m2 * cosDelta
    )
  ) / (L2 * denominator);

  return [av, bv, acceleration1, acceleration2];
}

function addScaled(state, derivative, factor) {
  return state.map((value, i) =>
    value + derivative[i] * factor
  );
}

// Fourth-order Runge-Kutta integration.

function rk4(state, step) {
  const k1 = derivatives(state);
  const k2 = derivatives(addScaled(state, k1, step / 2));
  const k3 = derivatives(addScaled(state, k2, step / 2));
  const k4 = derivatives(addScaled(state, k3, step));

  return state.map((value, i) =>
    value + step / 6 * (
      k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]
    )
  );
}

function positions(state) {
  const [a, b] = state;

  const x1 = L1 * Math.sin(a);
  const y1 = L1 * Math.cos(a);

  const x2 = x1 + L2 * Math.sin(b);
  const y2 = y1 + L2 * Math.cos(b);

  return { x1, y1, x2, y2 };
}

function bobDistance(stateA, stateB) {
  const a = positions(stateA);
  const b = positions(stateB);

  return Math.hypot(a.x2 - b.x2, a.y2 - b.y2);
}

function canvasPoint(x, y, originX, originY, scale) {
  return {
    x: originX + x * scale,
    y: originY + y * scale
  };
}

function drawPendulum(ctx, state, originX, originY, scale, color) {
  const pos = positions(state);

  const first = canvasPoint(
    pos.x1, pos.y1, originX, originY, scale
  );

  const second = canvasPoint(
    pos.x2, pos.y2, originX, originY, scale
  );

  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(first.x, first.y);
  ctx.lineTo(second.x, second.y);

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  for (const bob of [first, second]) {
    ctx.beginPath();
    ctx.arc(bob.x, bob.y, 10, 0, Math.PI * 2);

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.beginPath();
  ctx.arc(originX, originY, 6, 0, Math.PI * 2);
  ctx.fillStyle = "white";
  ctx.fill();
}

function drawTrail(ctx, trail, originX, originY, scale, color) {
  if (trail.length < 2) return;

  ctx.beginPath();

  trail.forEach((point, index) => {
    const p = canvasPoint(
      point[0], point[1], originX, originY, scale
    );

    if (index === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });

  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawGrid(ctx, width, height) {
  ctx.strokeStyle = "rgba(150,170,220,0.07)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y <= height; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

// ==========================================
// CHAPTER 1: ALMOST IDENTICAL
// ==========================================

const chaosCanvas = document.getElementById("chaosCanvas");
const chaosCtx = chaosCanvas.getContext("2d");

const differenceSlider = document.getElementById("difference");
const speedSlider = document.getElementById("speed");

const differenceOutput = document.getElementById("differenceOutput");
const speedOutput = document.getElementById("speedOutput");

const playChaos = document.getElementById("playChaos");
const resetChaos = document.getElementById("resetChaos");
const toggleTrails = document.getElementById("toggleTrails");

const chaosTime = document.getElementById("chaosTime");
const chaosDistance = document.getElementById("chaosDistance");
const chaosStatus = document.getElementById("chaosStatus");

const chaosOriginX = chaosCanvas.width / 2;
const chaosOriginY = 180;
const chaosScale = 120;

let worldA;
let worldB;

let trailA = [];
let trailB = [];

let chaosRunning = false;
let trailsVisible = true;

let chaosElapsed = 0;
let chaosAccumulator = 0;
let chaosLastTimestamp = null;

const MAX_TRAIL = 1200;

function resetChaosSimulation() {
  const difference = Number(differenceSlider.value);

  worldA = createWorld(120, 100);
  worldB = createWorld(120, 100 + difference);

  trailA = [];
  trailB = [];

  chaosRunning = false;
  chaosElapsed = 0;
  chaosAccumulator = 0;
  chaosLastTimestamp = null;

  playChaos.textContent = "▶ Play";

  updateChaosStats();
  drawChaos();
}

function advanceChaos() {
  worldA = rk4(worldA, dt);
  worldB = rk4(worldB, dt);

  chaosElapsed += dt;

  const a = positions(worldA);
  const b = positions(worldB);

  trailA.push([a.x2, a.y2]);
  trailB.push([b.x2, b.y2]);

  if (trailA.length > MAX_TRAIL) trailA.shift();
  if (trailB.length > MAX_TRAIL) trailB.shift();
}

function drawChaos() {
  chaosCtx.clearRect(
    0, 0, chaosCanvas.width, chaosCanvas.height
  );

  drawGrid(
    chaosCtx, chaosCanvas.width, chaosCanvas.height
  );

  if (trailsVisible) {
    drawTrail(
      chaosCtx, trailA,
      chaosOriginX, chaosOriginY, chaosScale,
      "#a78bfa"
    );

    drawTrail(
      chaosCtx, trailB,
      chaosOriginX, chaosOriginY, chaosScale,
      "#38bdf8"
    );
  }

  drawPendulum(
    chaosCtx, worldA,
    chaosOriginX, chaosOriginY, chaosScale,
    "#a78bfa"
  );

  drawPendulum(
    chaosCtx, worldB,
    chaosOriginX, chaosOriginY, chaosScale,
    "#38bdf8"
  );
}

function updateChaosStats() {
  const distance = bobDistance(worldA, worldB);

  chaosTime.textContent = chaosElapsed.toFixed(1) + " s";
  chaosDistance.textContent = distance.toFixed(3) + " m";

  if (!chaosRunning && chaosElapsed === 0) {
    chaosStatus.textContent = "Ready";
  } else if (!chaosRunning) {
    chaosStatus.textContent = "Paused";
  } else if (distance < 0.05) {
    chaosStatus.textContent = "In sync";
  } else if (distance < 0.5) {
    chaosStatus.textContent = "Diverging";
  } else {
    chaosStatus.textContent = "Separated";
  }
}

function animateChaos(timestamp) {
  if (chaosLastTimestamp === null) {
    chaosLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - chaosLastTimestamp) / 1000,
    0.05
  );

  chaosLastTimestamp = timestamp;

  if (chaosRunning) {
    chaosAccumulator += elapsed * Number(speedSlider.value);

    let steps = 0;

    while (chaosAccumulator >= dt && steps < 100) {
      advanceChaos();
      chaosAccumulator -= dt;
      steps++;
    }

    if (steps === 100) chaosAccumulator = 0;
  }

  drawChaos();
  updateChaosStats();

  requestAnimationFrame(animateChaos);
}

playChaos.addEventListener("click", () => {
  chaosRunning = !chaosRunning;
  playChaos.textContent = chaosRunning ? "⏸ Pause" : "▶ Play";
});

resetChaos.addEventListener("click", resetChaosSimulation);

toggleTrails.addEventListener("click", () => {
  trailsVisible = !trailsVisible;

  toggleTrails.textContent =
    trailsVisible ? "Hide trails" : "Show trails";
});

differenceSlider.addEventListener("input", () => {
  differenceOutput.textContent =
    Number(differenceSlider.value).toFixed(2) + "°";

  resetChaosSimulation();
});

speedSlider.addEventListener("input", () => {
  speedOutput.textContent =
    Number(speedSlider.value).toFixed(2) + "×";
});

// ==========================================
// CHAPTER 2: PREDICT THE FUTURE
// ==========================================

const predictionCanvas =
  document.getElementById("predictionCanvas");

const predictionCtx =
  predictionCanvas.getContext("2d");

const predictionDuration =
  document.getElementById("predictionDuration");

const durationOutput =
  document.getElementById("durationOutput");

const predictionTimeLabel =
  document.getElementById("predictionTimeLabel");

const revealFuture =
  document.getElementById("revealFuture");

const resetPredictionButton =
  document.getElementById("resetPrediction");

const predictionResult =
  document.getElementById("predictionResult");

const predictionOriginX = predictionCanvas.width / 2;
const predictionOriginY = 180;
const predictionScale = 120;

let predictionState;
let predictionPoint = null;

let predictionRunning = false;
let predictionFinished = false;

let predictionElapsed = 0;
let predictionAccumulator = 0;
let predictionLastTimestamp = null;

let predictionTrail = [];

function resetPredictionGame() {
  predictionState = createWorld(120, 100);

  predictionPoint = null;
  predictionRunning = false;
  predictionFinished = false;

  predictionElapsed = 0;
  predictionAccumulator = 0;
  predictionLastTimestamp = null;

  predictionTrail = [];

  revealFuture.disabled = false;
  predictionDuration.disabled = false;

  predictionResult.textContent =
    "Click the canvas to place your prediction.";

  drawPrediction();
}

function drawPrediction() {
  predictionCtx.clearRect(
    0, 0,
    predictionCanvas.width,
    predictionCanvas.height
  );

  drawGrid(
    predictionCtx,
    predictionCanvas.width,
    predictionCanvas.height
  );

  // Maximum reachable distance of the final bob.
  predictionCtx.beginPath();
  predictionCtx.arc(
    predictionOriginX,
    predictionOriginY,
    (L1 + L2) * predictionScale,
    0,
    Math.PI * 2
  );

  predictionCtx.strokeStyle = "rgba(167,139,250,0.35)";
  predictionCtx.lineWidth = 2;
  predictionCtx.setLineDash([7, 7]);
  predictionCtx.stroke();
  predictionCtx.setLineDash([]);

  drawTrail(
    predictionCtx,
    predictionTrail,
    predictionOriginX,
    predictionOriginY,
    predictionScale,
    "#a78bfa"
  );

  drawPendulum(
    predictionCtx,
    predictionState,
    predictionOriginX,
    predictionOriginY,
    predictionScale,
    "#a78bfa"
  );

  // Pink crosshair = visitor's prediction.
  if (predictionPoint) {
    const { x, y } = predictionPoint;

    predictionCtx.beginPath();
    predictionCtx.arc(x, y, 12, 0, Math.PI * 2);

    predictionCtx.strokeStyle = "#f9a8d4";
    predictionCtx.lineWidth = 3;
    predictionCtx.stroke();

    predictionCtx.beginPath();
    predictionCtx.moveTo(x - 18, y);
    predictionCtx.lineTo(x + 18, y);
    predictionCtx.moveTo(x, y - 18);
    predictionCtx.lineTo(x, y + 18);
    predictionCtx.stroke();
  }

  // Green marker = actual final position.
  if (predictionFinished) {
    const pos = positions(predictionState);

    const actual = canvasPoint(
      pos.x2, pos.y2,
      predictionOriginX,
      predictionOriginY,
      predictionScale
    );

    predictionCtx.beginPath();
    predictionCtx.arc(
      actual.x, actual.y, 15,
      0, Math.PI * 2
    );

    predictionCtx.strokeStyle = "#4ade80";
    predictionCtx.lineWidth = 4;
    predictionCtx.stroke();
  }
}

predictionCanvas.addEventListener("click", event => {
  if (predictionRunning || predictionFinished) return;

  const rect = predictionCanvas.getBoundingClientRect();

  const x =
    (event.clientX - rect.left) *
    predictionCanvas.width / rect.width;

  const y =
    (event.clientY - rect.top) *
    predictionCanvas.height / rect.height;

  const radius = Math.hypot(
    x - predictionOriginX,
    y - predictionOriginY
  );

  if (radius > (L1 + L2) * predictionScale) {
    predictionResult.textContent =
      "That point is outside the pendulum's reach. Try again!";
    return;
  }

  predictionPoint = { x, y };

  predictionResult.textContent =
    "Prediction placed! Press Reveal the future.";

  drawPrediction();
});

revealFuture.addEventListener("click", () => {
  if (predictionRunning || predictionFinished) return;

  if (!predictionPoint) {
    predictionResult.textContent =
      "First, click inside the dashed circle!";
    return;
  }

  predictionRunning = true;
  revealFuture.disabled = true;
  predictionDuration.disabled = true;

  predictionResult.textContent =
    "The future is unfolding...";
});

resetPredictionButton.addEventListener(
  "click",
  resetPredictionGame
);

predictionDuration.addEventListener("input", () => {
  const duration = predictionDuration.value;

  durationOutput.textContent = duration + " seconds";
  predictionTimeLabel.textContent = duration;

  resetPredictionGame();
});

function finishPrediction() {
  predictionRunning = false;
  predictionFinished = true;

  const pos = positions(predictionState);

  const actual = canvasPoint(
    pos.x2, pos.y2,
    predictionOriginX,
    predictionOriginY,
    predictionScale
  );

  const errorPixels = Math.hypot(
    actual.x - predictionPoint.x,
    actual.y - predictionPoint.y
  );

  const errorMeters = errorPixels / predictionScale;

  let message;

  if (errorMeters < 0.2) {
    message = "Incredible prediction!";
  } else if (errorMeters < 0.7) {
    message = "Pretty close!";
  } else {
    message = "The future surprised you!";
  }

  predictionResult.textContent =
    message + " You were " +
    errorMeters.toFixed(2) +
    " meters away from the actual position.";

  drawPrediction();
}

function animatePrediction(timestamp) {
  if (predictionLastTimestamp === null) {
    predictionLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - predictionLastTimestamp) / 1000,
    0.05
  );

  predictionLastTimestamp = timestamp;

  if (predictionRunning) {
    predictionAccumulator += elapsed * 3;

    let steps = 0;

    while (predictionAccumulator >= dt && steps < 150) {
      predictionState = rk4(predictionState, dt);

      predictionElapsed += dt;
      predictionAccumulator -= dt;
      steps++;

      const pos = positions(predictionState);

      predictionTrail.push([pos.x2, pos.y2]);

      if (predictionTrail.length > 1500) {
        predictionTrail.shift();
      }

      if (
        predictionElapsed + 0.000001 >=
        Number(predictionDuration.value)
      ) {
        finishPrediction();
        break;
      }
    }

    if (steps === 150) {
      predictionAccumulator = 0;
    }
  }

  drawPrediction();
  requestAnimationFrame(animatePrediction);
}

// ==========================================
// INITIALIZE BOTH CHAPTERS
// ==========================================

resetChaosSimulation();
resetPredictionGame();

requestAnimationFrame(animateChaos);
requestAnimationFrame(animatePrediction);
// ==========================================
// CHAPTER 3: THE POINT OF NO RETURN
// ==========================================

const divergenceCanvas =
  document.getElementById("divergenceCanvas");

const divergenceCtx =
  divergenceCanvas.getContext("2d");

const divergenceGraph =
  document.getElementById("divergenceGraph");

const graphCtx =
  divergenceGraph.getContext("2d");

const tinyDifferenceSlider =
  document.getElementById("tinyDifference");

const tinyDifferenceOutput =
  document.getElementById("tinyDifferenceOutput");

const startDivergenceButton =
  document.getElementById("startDivergence");

const resetDivergenceButton =
  document.getElementById("resetDivergence");

const divergenceTime =
  document.getElementById("divergenceTime");

const divergenceDistance =
  document.getElementById("divergenceDistance");

const divergenceStatus =
  document.getElementById("divergenceStatus");

const divergenceOriginX = divergenceCanvas.width / 2;
const divergenceOriginY = 160;
const divergenceScale = 110;

let divergenceA;
let divergenceB;

let divergenceRunning = false;
let divergenceElapsed = 0;
let divergenceAccumulator = 0;
let divergenceLastTimestamp = null;

let divergenceHistory = [];

function getTinyDifference() {
  return Math.pow(10, Number(tinyDifferenceSlider.value));
}

function resetDivergenceSimulation() {
  const difference = getTinyDifference();

  divergenceA = createWorld(120, 100);
  divergenceB = createWorld(120, 100 + difference);

  divergenceRunning = false;
  divergenceElapsed = 0;
  divergenceAccumulator = 0;
  divergenceLastTimestamp = null;

  divergenceHistory = [
    [0, bobDistance(divergenceA, divergenceB)]
  ];

  startDivergenceButton.textContent = "▶ Start experiment";

  divergenceTime.textContent = "0.0 s";

  divergenceDistance.textContent =
  distance < 0.000001 && distance > 0
    ? distance.toExponential(3) + " m"
    : distance.toFixed(6) + " m";

  divergenceStatus.textContent = "Waiting";

  drawDivergence();
  drawDivergenceGraph();
}

function advanceDivergence() {
  divergenceA = rk4(divergenceA, dt);
  divergenceB = rk4(divergenceB, dt);

  divergenceElapsed += dt;

  // Record one measurement every 0.05 simulated seconds.
  const lastPoint =
    divergenceHistory[divergenceHistory.length - 1];

  if (divergenceElapsed - lastPoint[0] >= 0.05) {
    divergenceHistory.push([
      divergenceElapsed,
      bobDistance(divergenceA, divergenceB)
    ]);
  }
}

function drawDivergence() {
  divergenceCtx.clearRect(
    0,
    0,
    divergenceCanvas.width,
    divergenceCanvas.height
  );

  drawGrid(
    divergenceCtx,
    divergenceCanvas.width,
    divergenceCanvas.height
  );

  drawPendulum(
    divergenceCtx,
    divergenceA,
    divergenceOriginX,
    divergenceOriginY,
    divergenceScale,
    "#a78bfa"
  );

  drawPendulum(
    divergenceCtx,
    divergenceB,
    divergenceOriginX,
    divergenceOriginY,
    divergenceScale,
    "#38bdf8"
  );
}

function drawDivergenceGraph() {
  const width = divergenceGraph.width;
  const height = divergenceGraph.height;

  const padding = 45;

  graphCtx.clearRect(0, 0, width, height);

  graphCtx.strokeStyle = "#46516c";
  graphCtx.lineWidth = 2;

  graphCtx.beginPath();
  graphCtx.moveTo(padding, 15);
  graphCtx.lineTo(padding, height - padding);
  graphCtx.lineTo(width - 15, height - padding);
  graphCtx.stroke();

  graphCtx.fillStyle = "#aab3cc";
  graphCtx.font = "14px Arial";

  graphCtx.fillText("Separation (m)", padding + 10, 25);
  graphCtx.fillText("Time (s)", width - 85, height - 12);

  // Maximum possible distance between final bobs is 4 meters.
  const maxDistance = 4;

  const maxTime = Math.max(20, divergenceElapsed);

  if (divergenceHistory.length < 2) return;

  graphCtx.beginPath();

  divergenceHistory.forEach((point, index) => {
    const x =
      padding +
      (point[0] / maxTime) *
      (width - padding - 20);

    const y =
      height - padding -
      (point[1] / maxDistance) *
      (height - padding - 20);

    if (index === 0) {
      graphCtx.moveTo(x, y);
    } else {
      graphCtx.lineTo(x, y);
    }
  });

  graphCtx.strokeStyle = "#f9a8d4";
  graphCtx.lineWidth = 3;
  graphCtx.stroke();
}

function updateDivergenceStats() {
  const distance = bobDistance(divergenceA, divergenceB);

  divergenceTime.textContent =
    divergenceElapsed.toFixed(1) + " s";

  divergenceDistance.textContent =
    distance.toFixed(6) + " m";

  if (!divergenceRunning && divergenceElapsed === 0) {
    divergenceStatus.textContent = "Waiting";
  } else if (!divergenceRunning) {
    divergenceStatus.textContent = "Paused";
  } else if (distance < 0.05) {
    divergenceStatus.textContent = "Nearly identical";
  } else if (distance < 0.5) {
    divergenceStatus.textContent = "Separating";
  } else {
    divergenceStatus.textContent = "Different futures!";
  }
}

function animateDivergence(timestamp) {
  if (divergenceLastTimestamp === null) {
    divergenceLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - divergenceLastTimestamp) / 1000,
    0.05
  );

  divergenceLastTimestamp = timestamp;

  if (divergenceRunning) {
    divergenceAccumulator += elapsed * 4;

    let steps = 0;

    while (divergenceAccumulator >= dt && steps < 200) {
      advanceDivergence();
      divergenceAccumulator -= dt;
      steps++;
    }

    if (steps === 200) {
      divergenceAccumulator = 0;
    }
  }

  drawDivergence();
  drawDivergenceGraph();
  updateDivergenceStats();

  requestAnimationFrame(animateDivergence);
}

startDivergenceButton.addEventListener("click", () => {
  divergenceRunning = !divergenceRunning;

  startDivergenceButton.textContent =
    divergenceRunning ? "⏸ Pause" : "▶ Continue";
});

resetDivergenceButton.addEventListener(
  "click",
  resetDivergenceSimulation
);

tinyDifferenceSlider.addEventListener("input", () => {
  const difference = getTinyDifference();

  tinyDifferenceOutput.textContent =
    difference.toFixed(6) + "°";

  resetDivergenceSimulation();
});

// ==========================================
// INITIALIZE CHAPTER 3
// ==========================================

resetDivergenceSimulation();
requestAnimationFrame(animateDivergence);
// ==========================================
// CHAPTER 4: MEASURING THE UNPREDICTABLE
// ==========================================

const precisionSlider =
  document.getElementById("precisionSlider");

const precisionOutput =
  document.getElementById("precisionOutput");

const thresholdSlider =
  document.getElementById("thresholdSlider");

const thresholdOutput =
  document.getElementById("thresholdOutput");

const runPrecisionButton =
  document.getElementById("runPrecision");

const resetPrecisionButton =
  document.getElementById("resetPrecision");

const precisionTime =
  document.getElementById("precisionTime");

const precisionError =
  document.getElementById("precisionError");

const predictionHorizon =
  document.getElementById("predictionHorizon");

const precisionMessage =
  document.getElementById("precisionMessage");

const precisionGraph =
  document.getElementById("precisionGraph");

const precisionCtx =
  precisionGraph.getContext("2d");

let precisionA;
let precisionB;

let precisionRunning = false;
let precisionElapsed = 0;
let precisionAccumulator = 0;
let precisionLastTimestamp = null;

let precisionHistory = [];
let horizonTime = null;

const PRECISION_MAX_TIME = 40;
const PRECISION_SPEED = 8;

function getPrecisionDifference() {
  return Math.pow(10, Number(precisionSlider.value));
}

function updatePrecisionLabels() {
  precisionOutput.textContent =
    getPrecisionDifference().toFixed(6) + "°";

  thresholdOutput.textContent =
    Number(thresholdSlider.value).toFixed(2) + " m";
}

function resetPrecisionExperiment() {
  const difference = getPrecisionDifference();

  precisionA = createWorld(120, 100);
  precisionB = createWorld(120, 100 + difference);

  precisionRunning = false;
  precisionElapsed = 0;
  precisionAccumulator = 0;
  precisionLastTimestamp = null;

  horizonTime = null;

  precisionHistory = [
    [0, bobDistance(precisionA, precisionB)]
  ];

  runPrecisionButton.textContent = "▶ Test prediction";
  runPrecisionButton.disabled = false;

  precisionTime.textContent = "0.0 s";

  precisionError.textContent =
    bobDistance(precisionA, precisionB).toFixed(6) + " m";

  predictionHorizon.textContent = "Not reached";

  precisionMessage.textContent =
    "Choose your settings and run the experiment.";

  updatePrecisionLabels();
  drawPrecisionGraph();
}

function advancePrecision() {
  precisionA = rk4(precisionA, dt);
  precisionB = rk4(precisionB, dt);

  precisionElapsed += dt;

  const distance = bobDistance(precisionA, precisionB);
  const threshold = Number(thresholdSlider.value);

  if (horizonTime === null && distance >= threshold) {
    horizonTime = precisionElapsed;
  }

  const lastPoint =
    precisionHistory[precisionHistory.length - 1];

  if (precisionElapsed - lastPoint[0] >= 0.05) {
    precisionHistory.push([precisionElapsed, distance]);
  }

  if (precisionElapsed >= PRECISION_MAX_TIME - 0.000001) {
    precisionRunning = false;
    runPrecisionButton.disabled = true;
    runPrecisionButton.textContent = "Experiment complete";

    if (horizonTime === null) {
      precisionMessage.textContent =
        "The error stayed below your chosen threshold " +
        "throughout the 40-second experiment.";
    } else {
      precisionMessage.textContent =
        "The two predictions first differed by at least " +
        threshold.toFixed(2) + " m after " +
        horizonTime.toFixed(2) +
        " simulated seconds. Try another precision!";
    }
  }
}

function drawPrecisionGraph() {
  const width = precisionGraph.width;
  const height = precisionGraph.height;

  const left = 65;
  const right = 20;
  const top = 25;
  const bottom = 50;

  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const maxDistance = 4;
  const threshold = Number(thresholdSlider.value);

  precisionCtx.clearRect(0, 0, width, height);

  precisionCtx.strokeStyle = "#46516c";
  precisionCtx.lineWidth = 2;

  precisionCtx.beginPath();
  precisionCtx.moveTo(left, top);
  precisionCtx.lineTo(left, height - bottom);
  precisionCtx.lineTo(width - right, height - bottom);
  precisionCtx.stroke();

  precisionCtx.fillStyle = "#aab3cc";
  precisionCtx.font = "14px Arial";

  precisionCtx.fillText("Error (m)", left + 10, 18);
  precisionCtx.fillText(
    "Time (s)",
    width - right - 75,
    height - 12
  );

  // Draw horizontal reference lines and labels.
  precisionCtx.font = "12px Arial";

  for (let value = 0; value <= 4; value++) {
    const y =
      height - bottom -
      (value / maxDistance) * plotHeight;

    precisionCtx.strokeStyle = "rgba(150,170,220,0.12)";
    precisionCtx.lineWidth = 1;

    precisionCtx.beginPath();
    precisionCtx.moveTo(left, y);
    precisionCtx.lineTo(width - right, y);
    precisionCtx.stroke();

    precisionCtx.fillStyle = "#aab3cc";
    precisionCtx.fillText(value.toFixed(0), left - 20, y + 4);
  }

  // Draw time labels.
  for (let time = 0; time <= PRECISION_MAX_TIME; time += 10) {
    const x =
      left +
      (time / PRECISION_MAX_TIME) * plotWidth;

    precisionCtx.fillStyle = "#aab3cc";
    precisionCtx.fillText(
      String(time),
      x - 7,
      height - bottom + 20
    );
  }
  const thresholdY =
    height - bottom -
    (threshold / maxDistance) * plotHeight;

  precisionCtx.beginPath();
  precisionCtx.moveTo(left, thresholdY);
  precisionCtx.lineTo(width - right, thresholdY);

  precisionCtx.strokeStyle = "#f9a8d4";
  precisionCtx.lineWidth = 2;
  precisionCtx.setLineDash([8, 6]);
  precisionCtx.stroke();
  precisionCtx.setLineDash([]);

  // Draw recorded error.
  if (precisionHistory.length > 1) {
    precisionCtx.beginPath();

    precisionHistory.forEach((point, index) => {
      const x =
        left +
        (point[0] / PRECISION_MAX_TIME) * plotWidth;

      const y =
        height - bottom -
        (point[1] / maxDistance) * plotHeight;

      if (index === 0) {
        precisionCtx.moveTo(x, y);
      } else {
        precisionCtx.lineTo(x, y);
      }
    });

    precisionCtx.strokeStyle = "#a78bfa";
    precisionCtx.lineWidth = 3;
    precisionCtx.stroke();
  }

  // Mark the first threshold crossing.
  if (horizonTime !== null) {
    const x =
      left +
      (horizonTime / PRECISION_MAX_TIME) * plotWidth;

    precisionCtx.beginPath();
    precisionCtx.moveTo(x, top);
    precisionCtx.lineTo(x, height - bottom);

    precisionCtx.strokeStyle = "#38bdf8";
    precisionCtx.lineWidth = 2;
    precisionCtx.setLineDash([4, 5]);
    precisionCtx.stroke();
    precisionCtx.setLineDash([]);
  }
}

function updatePrecisionStats() {
  const distance = bobDistance(precisionA, precisionB);

  precisionTime.textContent =
    precisionElapsed.toFixed(1) + " s";

  precisionError.textContent =
    distance.toFixed(6) + " m";

  predictionHorizon.textContent =
    horizonTime === null
      ? "Not reached"
      : horizonTime.toFixed(2) + " s";
}

function animatePrecision(timestamp) {
  if (precisionLastTimestamp === null) {
    precisionLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - precisionLastTimestamp) / 1000,
    0.05
  );

  precisionLastTimestamp = timestamp;

  if (precisionRunning) {
    precisionAccumulator += elapsed * PRECISION_SPEED;

    let steps = 0;

    while (
      precisionAccumulator >= dt &&
      steps < 250 &&
      precisionRunning
    ) {
      advancePrecision();
      precisionAccumulator -= dt;
      steps++;
    }

    if (steps === 250) {
      precisionAccumulator = 0;
    }
  }

  updatePrecisionStats();
  drawPrecisionGraph();

  requestAnimationFrame(animatePrecision);
}

runPrecisionButton.addEventListener("click", () => {
  if (runPrecisionButton.disabled) return;

  precisionRunning = !precisionRunning;

  runPrecisionButton.textContent =
    precisionRunning ? "⏸ Pause" : "▶ Continue";

  if (precisionRunning) {
    precisionMessage.textContent =
      "Testing how measurement uncertainty affects prediction...";
  }
});

resetPrecisionButton.addEventListener(
  "click",
  resetPrecisionExperiment
);

precisionSlider.addEventListener("input", () => {
  resetPrecisionExperiment();
});

thresholdSlider.addEventListener("input", () => {
  resetPrecisionExperiment();
});

// Initialize Chapter 4.
resetPrecisionExperiment();
requestAnimationFrame(animatePrecision);
// ==========================================
// CHAPTER 5: CHAOS ISN'T RANDOM
// ==========================================

// ------------------------------------------
// SHARED LOGISTIC MAP FUNCTION
// ------------------------------------------

function logisticNext(x, r) {
  return r * x * (1 - x);
}

// ------------------------------------------
// EXPERIMENT 1: THE CHAOS MACHINE
// ------------------------------------------

const chaosDial = document.getElementById("chaosDial");
const chaosDialOutput = document.getElementById("chaosDialOutput");

const logisticStart = document.getElementById("logisticStart");
const logisticStartOutput =
  document.getElementById("logisticStartOutput");

const logisticGraph = document.getElementById("logisticGraph");
const logisticCtx = logisticGraph.getContext("2d");

const runLogisticButton = document.getElementById("runLogistic");
const resetLogisticButton = document.getElementById("resetLogistic");

const logisticStep = document.getElementById("logisticStep");
const logisticValue = document.getElementById("logisticValue");
const logisticBehavior = document.getElementById("logisticBehavior");
const logisticMessage = document.getElementById("logisticMessage");

let logisticCurrent = 0.2;
let logisticHistory = [];
let logisticRunning = false;
let logisticLastTimestamp = null;
let logisticAccumulator = 0;

const LOGISTIC_MAX_STEPS = 100;
const LOGISTIC_STEP_INTERVAL = 0.12;

function getLogisticR() {
  return Number(chaosDial.value);
}

function classifyLogisticBehavior(r) {
  if (r < 3) {
    return "Fixed-point region";
  }

  if (r < 3.57) {
    return "Period-doubling region";
  }

  return "Complex / periodic windows";
}

function resetLogisticExperiment() {
  logisticCurrent = Number(logisticStart.value);
  logisticHistory = [logisticCurrent];

  logisticRunning = false;
  logisticLastTimestamp = null;
  logisticAccumulator = 0;

  chaosDialOutput.textContent = getLogisticR().toFixed(2);
  logisticStartOutput.textContent =
    logisticCurrent.toFixed(3);

  logisticStep.textContent = "0";
  logisticValue.textContent = logisticCurrent.toFixed(3);
  logisticBehavior.textContent = "Ready";

  runLogisticButton.disabled = false;
  runLogisticButton.textContent = "▶ Run the machine";

  logisticMessage.textContent =
    "Press Run the machine to begin.";

  drawLogisticGraph();
}

function advanceLogistic() {
  logisticCurrent = logisticNext(
    logisticCurrent,
    getLogisticR()
  );

  logisticHistory.push(logisticCurrent);

  logisticStep.textContent =
    String(logisticHistory.length - 1);

  logisticValue.textContent =
    logisticCurrent.toFixed(6);

  logisticBehavior.textContent =
    classifyLogisticBehavior(getLogisticR());

  if (logisticHistory.length - 1 >= LOGISTIC_MAX_STEPS) {
    logisticRunning = false;
    runLogisticButton.disabled = true;
    runLogisticButton.textContent = "Experiment complete";

    logisticMessage.textContent =
      "Experiment complete! Change the chaos dial " +
      "and see how the pattern changes.";
  }
}

function drawLogisticGraph() {
  const width = logisticGraph.width;
  const height = logisticGraph.height;

  const left = 55;
  const right = 25;
  const top = 25;
  const bottom = 50;

  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  logisticCtx.clearRect(0, 0, width, height);

  logisticCtx.strokeStyle = "#46516c";
  logisticCtx.lineWidth = 2;

  logisticCtx.beginPath();
  logisticCtx.moveTo(left, top);
  logisticCtx.lineTo(left, height - bottom);
  logisticCtx.lineTo(width - right, height - bottom);
  logisticCtx.stroke();

  logisticCtx.fillStyle = "#aab3cc";
  logisticCtx.font = "14px Arial";

  logisticCtx.fillText("Value", left + 8, 18);
  logisticCtx.fillText(
    "Iteration",
    width - right - 80,
    height - 12
  );

  // Reference grid.
  for (let value = 0; value <= 1.0001; value += 0.25) {
    const y =
      height - bottom - value * plotHeight;

    logisticCtx.strokeStyle =
      "rgba(150,170,220,0.12)";

    logisticCtx.lineWidth = 1;
    logisticCtx.beginPath();
    logisticCtx.moveTo(left, y);
    logisticCtx.lineTo(width - right, y);
    logisticCtx.stroke();

    logisticCtx.fillStyle = "#aab3cc";
    logisticCtx.font = "12px Arial";
    logisticCtx.fillText(
      value.toFixed(2),
      8,
      y + 4
    );
  }

  if (logisticHistory.length < 2) return;

  logisticCtx.beginPath();

  logisticHistory.forEach((value, index) => {
    const x =
      left +
      (index / LOGISTIC_MAX_STEPS) * plotWidth;

    const y =
      height - bottom - value * plotHeight;

    if (index === 0) {
      logisticCtx.moveTo(x, y);
    } else {
      logisticCtx.lineTo(x, y);
    }
  });

  logisticCtx.strokeStyle = "#a78bfa";
  logisticCtx.lineWidth = 2.5;
  logisticCtx.stroke();
}

function animateLogistic(timestamp) {
  if (logisticLastTimestamp === null) {
    logisticLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - logisticLastTimestamp) / 1000,
    0.05
  );

  logisticLastTimestamp = timestamp;

  if (logisticRunning) {
    logisticAccumulator += elapsed;

    while (
      logisticAccumulator >= LOGISTIC_STEP_INTERVAL &&
      logisticRunning
    ) {
      advanceLogistic();
      logisticAccumulator -= LOGISTIC_STEP_INTERVAL;
    }
  }

  drawLogisticGraph();
  requestAnimationFrame(animateLogistic);
}

runLogisticButton.addEventListener("click", () => {
  if (runLogisticButton.disabled) return;

  logisticRunning = !logisticRunning;

  runLogisticButton.textContent =
    logisticRunning ? "⏸ Pause" : "▶ Continue";

  if (logisticRunning) {
    logisticMessage.textContent =
      "Watch how the values evolve!";
  }
});

resetLogisticButton.addEventListener(
  "click",
  resetLogisticExperiment
);

chaosDial.addEventListener("input", resetLogisticExperiment);
logisticStart.addEventListener("input", resetLogisticExperiment);

// ------------------------------------------
// EXPERIMENT 2: TWO POSSIBLE FUTURES
// ------------------------------------------

const logisticCompare =
  document.getElementById("logisticCompare");

const compareCtx =
  logisticCompare.getContext("2d");

const compareLogisticButton =
  document.getElementById("compareLogistic");

const resetCompareButton =
  document.getElementById("resetCompare");

const compareMessage =
  document.getElementById("compareMessage");

let compareA = 0.2;
let compareB = 0.200001;

let compareHistoryA = [];
let compareHistoryB = [];

let compareRunning = false;
let compareLastTimestamp = null;
let compareAccumulator = 0;

const COMPARE_MAX_STEPS = 100;
const COMPARE_STEP_INTERVAL = 0.12;

function resetLogisticComparison() {
  compareA = 0.2;
  compareB = 0.200001;

  compareHistoryA = [compareA];
  compareHistoryB = [compareB];

  compareRunning = false;
  compareLastTimestamp = null;
  compareAccumulator = 0;

  compareLogisticButton.disabled = false;
  compareLogisticButton.textContent =
    "▶ Compare futures";

  compareMessage.textContent =
    "Press Compare futures to begin.";

  drawLogisticComparison();
}

function advanceComparison() {
  const r = getLogisticR();

  compareA = logisticNext(compareA, r);
  compareB = logisticNext(compareB, r);

  compareHistoryA.push(compareA);
  compareHistoryB.push(compareB);

  if (compareHistoryA.length - 1 >= COMPARE_MAX_STEPS) {
    compareRunning = false;
    compareLogisticButton.disabled = true;
    compareLogisticButton.textContent =
      "Experiment complete";

    const difference = Math.abs(compareA - compareB);

    compareMessage.textContent =
      "After 100 iterations, the two values differ by " +
      difference.toFixed(6) +
      ". Try changing the chaos dial and running again.";
  }
}

function drawLogisticComparison() {
  const width = logisticCompare.width;
  const height = logisticCompare.height;

  const left = 55;
  const right = 25;
  const top = 25;
  const bottom = 50;

  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  compareCtx.clearRect(0, 0, width, height);

  compareCtx.strokeStyle = "#46516c";
  compareCtx.lineWidth = 2;

  compareCtx.beginPath();
  compareCtx.moveTo(left, top);
  compareCtx.lineTo(left, height - bottom);
  compareCtx.lineTo(width - right, height - bottom);
  compareCtx.stroke();

  compareCtx.fillStyle = "#aab3cc";
  compareCtx.font = "14px Arial";

  compareCtx.fillText("Value", left + 8, 18);
  compareCtx.fillText(
    "Iteration",
    width - right - 80,
    height - 12
  );

  function drawSeries(history, color) {
    if (history.length < 2) return;

    compareCtx.beginPath();

    history.forEach((value, index) => {
      const x =
        left +
        (index / COMPARE_MAX_STEPS) * plotWidth;

      const y =
        height - bottom - value * plotHeight;

      if (index === 0) {
        compareCtx.moveTo(x, y);
      } else {
        compareCtx.lineTo(x, y);
      }
    });

    compareCtx.strokeStyle = color;
    compareCtx.lineWidth = 2.5;
    compareCtx.stroke();
  }

  drawSeries(compareHistoryA, "#a78bfa");
  drawSeries(compareHistoryB, "#38bdf8");
}

function animateComparison(timestamp) {
  if (compareLastTimestamp === null) {
    compareLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - compareLastTimestamp) / 1000,
    0.05
  );

  compareLastTimestamp = timestamp;

  if (compareRunning) {
    compareAccumulator += elapsed;

    while (
      compareAccumulator >= COMPARE_STEP_INTERVAL &&
      compareRunning
    ) {
      advanceComparison();
      compareAccumulator -= COMPARE_STEP_INTERVAL;
    }
  }

  drawLogisticComparison();
  requestAnimationFrame(animateComparison);
}

compareLogisticButton.addEventListener("click", () => {
  if (compareLogisticButton.disabled) return;

  compareRunning = !compareRunning;

  compareLogisticButton.textContent =
    compareRunning ? "⏸ Pause" : "▶ Continue";
});

resetCompareButton.addEventListener(
  "click",
  resetLogisticComparison
);

// ------------------------------------------
// EXPERIMENT 3: PREDICT THE NEXT VALUE
// ------------------------------------------

const currentNumber =
  document.getElementById("currentNumber");

const guessSlider =
  document.getElementById("guessSlider");

const guessOutput =
  document.getElementById("guessOutput");

const checkGuessButton =
  document.getElementById("checkGuess");

const nextChallengeButton =
  document.getElementById("nextChallenge");

const guessResult =
  document.getElementById("guessResult");

let challengeValue = 0.2;

function resetGuessChallenge() {
  challengeValue = 0.1 + Math.random() * 0.8;

  currentNumber.textContent =
    challengeValue.toFixed(6);

  guessSlider.value = "0.5";
  guessOutput.textContent = "0.500";

  checkGuessButton.disabled = false;

  guessResult.textContent =
    "Make your prediction!";
}

guessSlider.addEventListener("input", () => {
  guessOutput.textContent =
    Number(guessSlider.value).toFixed(3);
});

checkGuessButton.addEventListener("click", () => {
  const r = getLogisticR();

  const actual = logisticNext(challengeValue, r);
  const guess = Number(guessSlider.value);

  const error = Math.abs(actual - guess);

  let message;

  if (error < 0.01) {
    message = "Amazing prediction!";
  } else if (error < 0.05) {
    message = "Very close!";
  } else {
    message = "Not quite!";
  }

  guessResult.textContent =
    message +
    " The actual next value was " +
    actual.toFixed(6) +
    ". Your error was " +
    error.toFixed(6) + ".";

  checkGuessButton.disabled = true;
});

nextChallengeButton.addEventListener(
  "click",
  resetGuessChallenge
);

// ------------------------------------------
// INITIALIZE CHAPTER 5
// ------------------------------------------

resetLogisticExperiment();
resetLogisticComparison();
resetGuessChallenge();

requestAnimationFrame(animateLogistic);
requestAnimationFrame(animateComparison);
// ==========================================
// CHAPTER 6: CREATE YOUR OWN CHAOS
// ==========================================

const sandboxCanvas =
  document.getElementById("sandboxCanvas");

const sandboxCtx =
  sandboxCanvas.getContext("2d");

const sandboxIds = [
  "sandboxGravity",
  "sandboxMass1",
  "sandboxMass2",
  "sandboxLength1",
  "sandboxLength2",
  "sandboxAngle1",
  "sandboxAngle2",
  "sandboxDifference",
  "sandboxSpeed"
];

const sandboxInputs = {};

sandboxIds.forEach(id => {
  sandboxInputs[id] = document.getElementById(id);
});

const sandboxPlay =
  document.getElementById("sandboxPlay");

const sandboxReset =
  document.getElementById("sandboxReset");

const sandboxRandom =
  document.getElementById("sandboxRandom");

const sandboxTrailsButton =
  document.getElementById("sandboxTrails");

const sandboxTime =
  document.getElementById("sandboxTime");

const sandboxDistance =
  document.getElementById("sandboxDistance");

const sandboxStatus =
  document.getElementById("sandboxStatus");

const sandboxMessage =
  document.getElementById("sandboxMessage");

const SANDBOX_DT = 0.002;
const SANDBOX_MAX_TRAIL = 1000;

const sandboxOriginX = 450;
const sandboxOriginY = 300;

let sandboxA;
let sandboxB;
let sandboxParams;

let sandboxTrailA = [];
let sandboxTrailB = [];

let sandboxRunning = false;
let sandboxShowTrails = true;

let sandboxElapsed = 0;
let sandboxAccumulator = 0;
let sandboxLastTimestamp = null;

// ------------------------------------------
// READ PHYSICAL PARAMETERS
// ------------------------------------------

function getSandboxValue(id) {
  return Number(sandboxInputs[id].value);
}

function readSandboxParameters() {
  return {
    gravity: getSandboxValue("sandboxGravity"),
    mass1: getSandboxValue("sandboxMass1"),
    mass2: getSandboxValue("sandboxMass2"),
    length1: getSandboxValue("sandboxLength1"),
    length2: getSandboxValue("sandboxLength2")
  };
}

// ------------------------------------------
// GENERAL DOUBLE-PENDULUM PHYSICS
// ------------------------------------------

function sandboxDerivatives(state, p) {
  const [a, b, av, bv] = state;

  const delta = a - b;
  const sinDelta = Math.sin(delta);
  const cosDelta = Math.cos(delta);

  const denominator =
    2 * p.mass1 +
    p.mass2 -
    p.mass2 * Math.cos(2 * delta);

  const acceleration1 = (
    -p.gravity * (2 * p.mass1 + p.mass2) * Math.sin(a)
    -p.mass2 * p.gravity * Math.sin(a - 2 * b)
    -2 * sinDelta * p.mass2 * (
      bv * bv * p.length2 +
      av * av * p.length1 * cosDelta
    )
  ) / (p.length1 * denominator);

  const acceleration2 = (
    2 * sinDelta * (
      av * av * p.length1 * (p.mass1 + p.mass2)
      + p.gravity * (p.mass1 + p.mass2) * Math.cos(a)
      + bv * bv * p.length2 * p.mass2 * cosDelta
    )
  ) / (p.length2 * denominator);

  return [
    av,
    bv,
    acceleration1,
    acceleration2
  ];
}

function sandboxRK4(state, step, params) {
  const k1 = sandboxDerivatives(state, params);

  const k2 = sandboxDerivatives(
    addScaled(state, k1, step / 2),
    params
  );

  const k3 = sandboxDerivatives(
    addScaled(state, k2, step / 2),
    params
  );

  const k4 = sandboxDerivatives(
    addScaled(state, k3, step),
    params
  );

  return state.map((value, i) =>
    value + step / 6 * (
      k1[i] +
      2 * k2[i] +
      2 * k3[i] +
      k4[i]
    )
  );
}

// ------------------------------------------
// POSITIONS
// ------------------------------------------

function sandboxPositions(state, p) {
  const [a, b] = state;

  const x1 = p.length1 * Math.sin(a);
  const y1 = p.length1 * Math.cos(a);

  const x2 = x1 + p.length2 * Math.sin(b);
  const y2 = y1 + p.length2 * Math.cos(b);

  return { x1, y1, x2, y2 };
}

function sandboxBobDistance() {
  const a = sandboxPositions(sandboxA, sandboxParams);
  const b = sandboxPositions(sandboxB, sandboxParams);

  return Math.hypot(
    a.x2 - b.x2,
    a.y2 - b.y2
  );
}

function sandboxScale() {
  const totalLength =
    sandboxParams.length1 + sandboxParams.length2;

  return 245 / totalLength;
}

function sandboxPoint(x, y) {
  const scale = sandboxScale();

  return {
    x: sandboxOriginX + x * scale,
    y: sandboxOriginY + y * scale
  };
}

// ------------------------------------------
// RESET
// ------------------------------------------

function updateSandboxLabels() {
  const formats = {
    sandboxGravity: [2, " m/s²"],
    sandboxMass1: [1, " kg"],
    sandboxMass2: [1, " kg"],
    sandboxLength1: [1, " m"],
    sandboxLength2: [1, " m"],
    sandboxAngle1: [0, "°"],
    sandboxAngle2: [0, "°"],
    sandboxDifference: [2, "°"],
    sandboxSpeed: [2, "×"]
  };

  sandboxIds.forEach(id => {
    const [decimals, unit] = formats[id];

    document.getElementById(id + "Output").textContent =
      getSandboxValue(id).toFixed(decimals) + unit;
  });
}

function resetSandbox() {
  sandboxParams = readSandboxParameters();

  const angle1 = getSandboxValue("sandboxAngle1");
  const angle2 = getSandboxValue("sandboxAngle2");
  const difference = getSandboxValue("sandboxDifference");

  sandboxA = createWorld(angle1, angle2);
  sandboxB = createWorld(angle1, angle2 + difference);

  sandboxTrailA = [];
  sandboxTrailB = [];

  sandboxRunning = false;
  sandboxElapsed = 0;
  sandboxAccumulator = 0;
  sandboxLastTimestamp = null;

  sandboxPlay.textContent = "▶ Start experiment";

  sandboxMessage.textContent =
    "Your universe is ready. Press Start experiment!";

  updateSandboxLabels();
  updateSandboxStats();
  drawSandbox();
}

// ------------------------------------------
// SIMULATION
// ------------------------------------------

function advanceSandbox() {
  sandboxA = sandboxRK4(
    sandboxA,
    SANDBOX_DT,
    sandboxParams
  );

  sandboxB = sandboxRK4(
    sandboxB,
    SANDBOX_DT,
    sandboxParams
  );

  sandboxElapsed += SANDBOX_DT;

  const a = sandboxPositions(sandboxA, sandboxParams);
  const b = sandboxPositions(sandboxB, sandboxParams);

  sandboxTrailA.push([a.x2, a.y2]);
  sandboxTrailB.push([b.x2, b.y2]);

  if (sandboxTrailA.length > SANDBOX_MAX_TRAIL) {
    sandboxTrailA.shift();
  }

  if (sandboxTrailB.length > SANDBOX_MAX_TRAIL) {
    sandboxTrailB.shift();
  }
}

// ------------------------------------------
// DRAWING
// ------------------------------------------

function drawSandboxTrail(points, color) {
  if (points.length < 2) return;

  sandboxCtx.beginPath();

  points.forEach((point, index) => {
    const p = sandboxPoint(point[0], point[1]);

    if (index === 0) {
      sandboxCtx.moveTo(p.x, p.y);
    } else {
      sandboxCtx.lineTo(p.x, p.y);
    }
  });

  sandboxCtx.strokeStyle = color;
  sandboxCtx.lineWidth = 2;
  sandboxCtx.globalAlpha = 0.5;
  sandboxCtx.stroke();
  sandboxCtx.globalAlpha = 1;
}

function drawSandboxPendulum(state, color) {
  const pos = sandboxPositions(state, sandboxParams);

  const first = sandboxPoint(pos.x1, pos.y1);
  const second = sandboxPoint(pos.x2, pos.y2);

  sandboxCtx.beginPath();
  sandboxCtx.moveTo(sandboxOriginX, sandboxOriginY);
  sandboxCtx.lineTo(first.x, first.y);
  sandboxCtx.lineTo(second.x, second.y);

  sandboxCtx.strokeStyle = color;
  sandboxCtx.lineWidth = 3;
  sandboxCtx.stroke();

  const radius1 = 5 + Math.sqrt(sandboxParams.mass1) * 4;
  const radius2 = 5 + Math.sqrt(sandboxParams.mass2) * 4;

  [
    [first, radius1],
    [second, radius2]
  ].forEach(([point, radius]) => {
    sandboxCtx.beginPath();
    sandboxCtx.arc(
      point.x,
      point.y,
      radius,
      0,
      Math.PI * 2
    );

    sandboxCtx.fillStyle = color;
    sandboxCtx.shadowColor = color;
    sandboxCtx.shadowBlur = 16;
    sandboxCtx.fill();
    sandboxCtx.shadowBlur = 0;
  });
}

function drawSandbox() {
  sandboxCtx.clearRect(
    0,
    0,
    sandboxCanvas.width,
    sandboxCanvas.height
  );

  drawGrid(
    sandboxCtx,
    sandboxCanvas.width,
    sandboxCanvas.height
  );

  if (sandboxShowTrails) {
    drawSandboxTrail(sandboxTrailA, "#a78bfa");
    drawSandboxTrail(sandboxTrailB, "#38bdf8");
  }

  drawSandboxPendulum(sandboxA, "#a78bfa");
  drawSandboxPendulum(sandboxB, "#38bdf8");

  sandboxCtx.beginPath();
  sandboxCtx.arc(
    sandboxOriginX,
    sandboxOriginY,
    7,
    0,
    Math.PI * 2
  );

  sandboxCtx.fillStyle = "#ffffff";
  sandboxCtx.fill();
}

// ------------------------------------------
// STATISTICS
// ------------------------------------------

function updateSandboxStats() {
  const distance = sandboxBobDistance();

  sandboxTime.textContent =
    sandboxElapsed.toFixed(1) + " s";

  sandboxDistance.textContent =
    distance.toFixed(3) + " m";

  if (!sandboxRunning && sandboxElapsed === 0) {
    sandboxStatus.textContent = "Ready";
  } else if (!sandboxRunning) {
    sandboxStatus.textContent = "Paused";
  } else if (distance < 0.05) {
    sandboxStatus.textContent = "Nearly identical";
  } else if (distance < 0.5) {
    sandboxStatus.textContent = "Separating";
  } else {
    sandboxStatus.textContent = "Different futures!";
  }
}

// ------------------------------------------
// ANIMATION
// ------------------------------------------

function animateSandbox(timestamp) {
  if (sandboxLastTimestamp === null) {
    sandboxLastTimestamp = timestamp;
  }

  const elapsed = Math.min(
    (timestamp - sandboxLastTimestamp) / 1000,
    0.05
  );

  sandboxLastTimestamp = timestamp;

  if (sandboxRunning) {
    sandboxAccumulator +=
      elapsed * getSandboxValue("sandboxSpeed");

    let steps = 0;

    while (
      sandboxAccumulator >= SANDBOX_DT &&
      steps < 150
    ) {
      advanceSandbox();
      sandboxAccumulator -= SANDBOX_DT;
      steps++;
    }

    if (steps === 150) {
      sandboxAccumulator = 0;
    }
  }

  drawSandbox();
  updateSandboxStats();

  requestAnimationFrame(animateSandbox);
}

// ------------------------------------------
// CONTROLS
// ------------------------------------------

sandboxPlay.addEventListener("click", () => {
  sandboxRunning = !sandboxRunning;

  sandboxPlay.textContent =
    sandboxRunning ? "⏸ Pause" : "▶ Continue";

  sandboxMessage.textContent = sandboxRunning
    ? "Your universe is evolving. Watch closely!"
    : "Simulation paused. Examine your results.";
});

sandboxReset.addEventListener("click", resetSandbox);

sandboxTrailsButton.addEventListener("click", () => {
  sandboxShowTrails = !sandboxShowTrails;

  sandboxTrailsButton.textContent =
    sandboxShowTrails ? "Hide trails" : "Show trails";

  drawSandbox();
});

sandboxIds.forEach(id => {
  sandboxInputs[id].addEventListener("input", () => {
    updateSandboxLabels();

    if (id !== "sandboxSpeed") {
      resetSandbox();
    }
  });
});

// ------------------------------------------
// RANDOM EXPERIMENT GENERATOR
// ------------------------------------------

function sandboxRandomRange(min, max) {
  return min + Math.random() * (max - min);
}

function randomizeSandbox() {
  sandboxIds.forEach(id => {
    if (id === "sandboxSpeed") return;

    const input = sandboxInputs[id];

    const min = Number(input.min);
    const max = Number(input.max);
    const step = Number(input.step) || 1;

    const randomValue = sandboxRandomRange(min, max);

    const rounded =
      min + Math.round((randomValue - min) / step) * step;

    input.value = Math.max(
      min,
      Math.min(max, rounded)
    );
  });

  resetSandbox();

  sandboxMessage.textContent =
    "A new universe has been generated! " +
    "Predict what might happen, then press Start experiment.";
}

sandboxRandom.addEventListener("click", randomizeSandbox);

// ------------------------------------------
// INITIALIZE CHAPTER 6
// ------------------------------------------

resetSandbox();
requestAnimationFrame(animateSandbox);
// ==========================================
// FINAL VISUAL POLISH
// ==========================================

const readingProgress =
  document.getElementById("readingProgress");

const readingProgressFill =
  document.getElementById("readingProgressFill");

const chapterLinks =
  document.querySelectorAll(".chapter-nav a");

const chapters =
  document.querySelectorAll(".chapter");

const prefersReducedMotion =
  window.matchMedia("(prefers-reduced-motion: reduce)");

function updateReadingProgress() {
  const scrollTop =
    window.scrollY || document.documentElement.scrollTop;

  const scrollableHeight =
    document.documentElement.scrollHeight -
    window.innerHeight;

  const progress = scrollableHeight > 0
    ? Math.min(100, Math.max(0,
        (scrollTop / scrollableHeight) * 100
      ))
    : 100;

  readingProgressFill.style.width = progress + "%";

  readingProgress.setAttribute(
    "aria-valuenow",
    Math.round(progress)
  );
}

function updateActiveChapter() {
  let activeId = null;

  chapters.forEach(chapter => {
    const rect = chapter.getBoundingClientRect();

    if (rect.top <= window.innerHeight * 0.4) {
      activeId = chapter.id;
    }
  });

  chapterLinks.forEach(link => {
    const isActive =
      link.dataset.chapter === activeId;

    link.classList.toggle("active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function initializeChapterReveals() {
  if (
    prefersReducedMotion.matches ||
    !("IntersectionObserver" in window)
  ) {
    return;
  }

  document.body.classList.add("js-reveal");

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.05,
      rootMargin: "0px 0px 50px 0px"
    }
  );

  chapters.forEach(chapter => {
    observer.observe(chapter);
  });
}

let scrollUpdatePending = false;

function handlePageScroll() {
  if (scrollUpdatePending) return;

  scrollUpdatePending = true;

  requestAnimationFrame(() => {
    updateReadingProgress();
    updateActiveChapter();
    scrollUpdatePending = false;
  });
}

window.addEventListener("scroll", handlePageScroll, {
  passive: true
});

window.addEventListener("resize", handlePageScroll);

initializeChapterReveals();
updateReadingProgress();
updateActiveChapter();