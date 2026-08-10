let recognizer;
let letterBuffer = "";
let morseOutput = "";
let textOutput = "";

let pendingClass = null;
let pendingSince = 0;
let lastEventTime = 0;

let CONFIRM_MS = 100;
let COOLDOWN_MS = 250;
let PROB_THRESHOLD = 0.75;

const MORSE_TO_LETTER = {
  ".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E",
  "..-.": "F", "--.": "G", "....": "H", "..": "I", ".---": "J",
  "-.-": "K", ".-..": "L", "--": "M", "-.": "N", "---": "O",
  ".--.": "P", "--.-": "Q", ".-.": "R", "...": "S", "-": "T",
  "..-": "U", "...-": "V", ".--": "W", "-..-": "X", "-.--": "Y",
  "--..": "Z",
  "-----": "0", ".----": "1", "..---": "2", "...--": "3", "....-": "4",
  ".....": "5", "-....": "6", "--...": "7", "---..": "8", "----.": "9"
};

function finishLetter() {
  if (letterBuffer.length === 0) return;
  const letter = MORSE_TO_LETTER[letterBuffer] || "?";
  textOutput += letter;
  morseOutput += letterBuffer + " ";
  letterBuffer = "";
}

function handleClassEvent(className) {
  switch (className) {
    case "Dot":
      letterBuffer += ".";
      break;
    case "Dash":
      letterBuffer += "-";
      break;
    case "Space":
      finishLetter();
      break;
    case "Slash":
      finishLetter();
      textOutput += " ";
      morseOutput += "/ ";
      break;
    case "Background Noise":
      break;
  }
  updateDisplay();
}

function updateDisplay() {
  document.getElementById("morse-out").innerText = morseOutput + letterBuffer;
  document.getElementById("text-out").innerText = textOutput;
}

function stopAndFinish() {
  finishLetter();
  if (recognizer) recognizer.stopListening();
  updateDisplay();
  const status = document.getElementById("status");
  status.classList.remove("listening");
  status.innerText = "Stopped";
}

function clearMessage() {
  letterBuffer = "";
  morseOutput = "";
  textOutput = "";
  updateDisplay();
}

function clamp(value, min, max) {
  if (isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function setupControls() {
  const confirmSlider = document.getElementById("confirm-slider");
  const cooldownSlider = document.getElementById("cooldown-slider");
  const thresholdSlider = document.getElementById("threshold-slider");
  const confirmValue = document.getElementById("confirm-value");
  const cooldownValue = document.getElementById("cooldown-value");
  const thresholdValue = document.getElementById("threshold-value");

  confirmSlider.addEventListener("input", () => {
    CONFIRM_MS = Number(confirmSlider.value);
    confirmValue.value = CONFIRM_MS;
  });

  confirmValue.addEventListener("input", () => {
    CONFIRM_MS = clamp(Number(confirmValue.value), 0, 500);
    confirmSlider.value = CONFIRM_MS;
    confirmValue.value = CONFIRM_MS;
  });

  cooldownSlider.addEventListener("input", () => {
    COOLDOWN_MS = Number(cooldownSlider.value);
    cooldownValue.value = COOLDOWN_MS;
  });

  cooldownValue.addEventListener("input", () => {
    COOLDOWN_MS = clamp(Number(cooldownValue.value), 0, 1000);
    cooldownSlider.value = COOLDOWN_MS;
    cooldownValue.value = COOLDOWN_MS;
  });

  thresholdSlider.addEventListener("input", () => {
    PROB_THRESHOLD = Number(thresholdSlider.value) / 100;
    thresholdValue.value = PROB_THRESHOLD.toFixed(2);
  });

  thresholdValue.addEventListener("input", () => {
    PROB_THRESHOLD = clamp(Number(thresholdValue.value), 0, 1);
    thresholdSlider.value = Math.round(PROB_THRESHOLD * 100);
    thresholdValue.value = PROB_THRESHOLD.toFixed(2);
  });
}

async function createModel() {
  const base = window.location.href.replace(/index\.html$/, "");
  const checkpointURL = base + "model/model.json";
  const metadataURL = base + "model/metadata.json";
  recognizer = speechCommands.create("BROWSER_FFT", undefined, checkpointURL, metadataURL);
  await recognizer.ensureModelLoaded();
  return recognizer;
}

async function init() {
  const status = document.getElementById("status");
  status.classList.add("listening");
  status.innerText = "Loading model…";
  try {
    recognizer = await createModel();
  } catch (err) {
    status.classList.remove("listening");
    status.innerText = "Failed to load model";
    console.error(err);
    return;
  }
  status.innerText = "Listening…";
  const classLabels = recognizer.wordLabels();
  const labelContainer = document.getElementById("label-container");
  for (let i = 0; i < classLabels.length; i++) {
    labelContainer.appendChild(document.createElement("div"));
  }

  recognizer.listen(result => {
    const scores = result.scores;

    for (let i = 0; i < classLabels.length; i++) {
      labelContainer.childNodes[i].innerHTML =
        classLabels[i] + ": " + scores[i].toFixed(2);
    }

    let maxScore = 0;
    let topClass = "Background Noise";
    for (let i = 0; i < classLabels.length; i++) {
      if (scores[i] > maxScore) {
        maxScore = scores[i];
        topClass = classLabels[i];
      }
    }

    if (maxScore < PROB_THRESHOLD) {
      return;
    }

    const now = Date.now();

    if (topClass !== pendingClass) {
      pendingClass = topClass;
      pendingSince = now;
    }

    const heldLongEnough = (now - pendingSince) >= CONFIRM_MS;
    const cooledDown = (now - lastEventTime) >= COOLDOWN_MS;

    if (topClass !== "Background Noise" && heldLongEnough && cooledDown) {
      handleClassEvent(topClass);
      lastEventTime = now;
      pendingSince = now;
    }

  }, {
    includeSpectrogram: false,
    probabilityThreshold: 0,
    invokeCallbackOnNoiseAndUnknown: true,
    overlapFactor: 0.50
  });
}

setupControls();