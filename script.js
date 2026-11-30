const MODEL_URL = "./model/";

const startBtn = document.getElementById("start-btn");
const webcam = document.getElementById("webcam");
const messageEl = document.getElementById("message");
const wordEl = document.getElementById("word");

let model = null;
let cameraStarted = false;
let stream = null;

let scanning = false;
let frozen = false;

let stableClass = null;
let stableCount = 0;

const MIN_CONFIDENCE = 0.75;
const REQUIRED_FRAMES = 5;

async function loadModel() {
  if (model) return model;

  const modelURL = MODEL_URL + "model.json";
  const metadataURL = MODEL_URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  return model;
}

async function startCamera() {
  stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment"
    }
  });

  webcam.srcObject = stream;
  await webcam.play();
}

async function startApp() {
  try {
    await loadModel();
    await startCamera();

    cameraStarted = true;
    scanning = true;
    frozen = false;

    startBtn.disabled = true;
    messageEl.textContent = "Enséñame una fruta";
    wordEl.textContent = "";

    requestAnimationFrame(loop);
  } catch (error) {
    console.error(error);

    messageEl.textContent =
      "La cámara no funciona. Pide ayuda a un adulto.";

    wordEl.textContent = "";
    startBtn.style.display = "none";
  }
}

function resetAndScanAgain() {
  frozen = false;
  scanning = true;

  stableClass = null;
  stableCount = 0;

  wordEl.textContent = "";
  messageEl.textContent = "Enséñame una fruta";

  startBtn.disabled = true;
  startBtn.textContent = "Empezar";

  requestAnimationFrame(loop);
}

function showWord(word) {
  frozen = true;
  scanning = false;

  wordEl.textContent = word;
  messageEl.textContent = "";

  startBtn.disabled = false;
  startBtn.textContent = "Otra fruta";
}

async function loop() {
  if (!scanning || frozen) {
    return;
  }

  const predictions = await model.predict(webcam);

  const fruitPredictions = predictions.filter(
    (p) => p.className !== "Background"
  );

  let best = null;

  for (const prediction of fruitPredictions) {
    if (!best || prediction.probability > best.probability) {
      best = prediction;
    }
  }

  if (best && best.probability >= MIN_CONFIDENCE) {
    if (stableClass === best.className) {
      stableCount++;
    } else {
      stableClass = best.className;
      stableCount = 1;
    }

    if (stableCount >= REQUIRED_FRAMES) {
      showWord(best.className);
      return;
    }
  } else {
    stableClass = null;
    stableCount = 0;
  }

  requestAnimationFrame(loop);
}

startBtn.addEventListener("click", async () => {
  if (!cameraStarted) {
    await startApp();
  } else {
    resetAndScanAgain();
  }
});
