let recognizer;
let listening = false;
let letterBuffer = "";
let morseOutput = "";
let textOutput = "";
let history = [];

let pendingClass = null;
let pendingSince = 0;
let lastEventTime = 0;
let letterTimeoutHandle = null;

let CONFIRM_MS = 100;
let COOLDOWN_MS = 250;
let PROB_THRESHOLD = 0.75;
let LETTER_TIMEOUT_MS = 1200;
let AUTO_TIMEOUT_ENABLED = true;

const MORSE_TO_LETTER = {
    ".-": "A",
    "-...": "B",
    "-.-.": "C",
    "-..": "D",
    ".": "E",
    "..-.": "F",
    "--.": "G",
    "....": "H",
    "..": "I",
    ".---": "J",
    "-.-": "K",
    ".-..": "L",
    "--": "M",
    "-.": "N",
    "---": "O",
    ".--.": "P",
    "--.-": "Q",
    ".-.": "R",
    "...": "S",
    "-": "T",
    "..-": "U",
    "...-": "V",
    ".--": "W",
    "-..-": "X",
    "-.--": "Y",
    "--..": "Z",
    "-----": "0",
    ".----": "1",
    "..---": "2",
    "...--": "3",
    "....-": "4",
    ".....": "5",
    "-....": "6",
    "--...": "7",
    "---..": "8",
    "----.": "9",
};

function armLetterTimeout() {
    clearLetterTimeout();
    if (!AUTO_TIMEOUT_ENABLED) return;
    letterTimeoutHandle = setTimeout(() => {
        if (letterBuffer.length > 0) {
            finishLetter({ auto: true });
        }
    }, LETTER_TIMEOUT_MS);
}

function clearLetterTimeout() {
    if (letterTimeoutHandle) {
        clearTimeout(letterTimeoutHandle);
        letterTimeoutHandle = null;
    }
}

function finishLetter(opts = {}) {
    clearLetterTimeout();
    if (letterBuffer.length === 0) return;
    const letter = MORSE_TO_LETTER[letterBuffer] || "?";
    const consumedMorse = letterBuffer;
    textOutput += letter;
    morseOutput += consumedMorse + " ";
    history.push({
        type: "letter",
        morse: consumedMorse,
        letter,
        auto: !!opts.auto,
    });
    letterBuffer = "";
    logEvent(
        opts.auto
            ? `Auto-finished letter "${letter}" after silence`
            : `Letter "${letter}"`,
    );
}

function handleClassEvent(className) {
    switch (className) {
        case "Dot":
            letterBuffer += ".";
            history.push({ type: "symbol", symbol: "." });
            armLetterTimeout();
            logEvent("Dot");
            break;
        case "Dash":
            letterBuffer += "-";
            history.push({ type: "symbol", symbol: "-" });
            armLetterTimeout();
            logEvent("Dash");
            break;
        case "Space":
            finishLetter();
            break;
        case "Slash":
            finishLetter();
            textOutput += " ";
            morseOutput += "/ ";
            history.push({ type: "wordspace" });
            logEvent("Word space");
            break;
        case "Background Noise":
            break;
    }
    updateDisplay();
}

function undoLast() {
    const last = history.pop();
    if (!last) return;
    clearLetterTimeout();
    if (last.type === "symbol") {
        letterBuffer = letterBuffer.slice(0, -1);
        if (letterBuffer.length > 0) armLetterTimeout();
    } else if (last.type === "letter") {
        textOutput = textOutput.slice(0, -1);
        morseOutput = morseOutput.slice(0, -(last.morse.length + 1));
        letterBuffer = last.morse;
        armLetterTimeout();
    } else if (last.type === "wordspace") {
        textOutput = textOutput.slice(0, -1);
        morseOutput = morseOutput.slice(0, -2);
    }
    logEvent("Undo");
    updateDisplay();
}

function updateDisplay() {
    document.getElementById("morse-out").innerText =
        morseOutput + letterBuffer || "—";
    document.getElementById("text-out").innerText = textOutput || "—";
    document.getElementById("undo-btn").disabled = history.length === 0;
    document.getElementById("copy-btn").disabled = textOutput.length === 0;
}

function stopAndFinish() {
    finishLetter();
    if (recognizer && listening) recognizer.stopListening();
    listening = false;
    updateDisplay();
    setStatus("stopped", "Stopped");
}

function clearMessage() {
    clearLetterTimeout();
    letterBuffer = "";
    morseOutput = "";
    textOutput = "";
    history = [];
    updateDisplay();
    clearLog();
}

async function copyText() {
    const btn = document.getElementById("copy-btn");
    try {
        await navigator.clipboard.writeText(textOutput);
        const original = btn.innerText;
        btn.innerText = "Copied";
        setTimeout(() => {
            btn.innerText = original;
        }, 1200);
    } catch (err) {
        console.error(err);
        setStatus("error", "Copy failed, clipboard unavailable");
    }
}

function logEvent(text) {
    const list = document.getElementById("history-log");
    if (!list) return;
    const row = document.createElement("div");
    row.className = "log-row";
    const time = new Date().toLocaleTimeString([], { hour12: false });
    row.innerHTML = `<span class="log-time">${time}</span><span class="log-text">${text}</span>`;
    list.prepend(row);
    const empty = list.querySelector(".log-empty");
    if (empty) empty.remove();
    while (list.children.length > 50) {
        list.removeChild(list.lastChild);
    }
}

function clearLog() {
    const list = document.getElementById("history-log");
    if (!list) return;
    list.innerHTML = '<p class="log-empty">No events yet.</p>';
}

function setStatus(state, text) {
    const status = document.getElementById("status");
    status.classList.remove("listening", "stopped", "error", "loading");
    if (state) status.classList.add(state);
    status.innerText = text;
}

function clamp(value, min, max) {
    if (isNaN(value)) return min;
    return Math.min(max, Math.max(min, value));
}

function setupControls() {
    const confirmSlider = document.getElementById("confirm-slider");
    const cooldownSlider = document.getElementById("cooldown-slider");
    const thresholdSlider = document.getElementById("threshold-slider");
    const timeoutSlider = document.getElementById("timeout-slider");
    const confirmValue = document.getElementById("confirm-value");
    const cooldownValue = document.getElementById("cooldown-value");
    const thresholdValue = document.getElementById("threshold-value");
    const timeoutValue = document.getElementById("timeout-value");
    const autoTimeoutToggle = document.getElementById("auto-timeout-toggle");

    confirmSlider.addEventListener("input", () => {
        CONFIRM_MS = Number(confirmSlider.value);
        confirmValue.value = CONFIRM_MS;
    });
    confirmValue.addEventListener("change", () => {
        CONFIRM_MS = clamp(Number(confirmValue.value), 0, 500);
        confirmSlider.value = CONFIRM_MS;
        confirmValue.value = CONFIRM_MS;
    });

    cooldownSlider.addEventListener("input", () => {
        COOLDOWN_MS = Number(cooldownSlider.value);
        cooldownValue.value = COOLDOWN_MS;
    });
    cooldownValue.addEventListener("change", () => {
        COOLDOWN_MS = clamp(Number(cooldownValue.value), 0, 1000);
        cooldownSlider.value = COOLDOWN_MS;
        cooldownValue.value = COOLDOWN_MS;
    });

    thresholdSlider.addEventListener("input", () => {
        PROB_THRESHOLD = Number(thresholdSlider.value) / 100;
        thresholdValue.value = PROB_THRESHOLD.toFixed(2);
    });
    thresholdValue.addEventListener("change", () => {
        PROB_THRESHOLD = clamp(Number(thresholdValue.value), 0, 1);
        thresholdSlider.value = Math.round(PROB_THRESHOLD * 100);
        thresholdValue.value = PROB_THRESHOLD.toFixed(2);
    });

    timeoutSlider.addEventListener("input", () => {
        LETTER_TIMEOUT_MS = Number(timeoutSlider.value);
        timeoutValue.value = LETTER_TIMEOUT_MS;
    });
    timeoutValue.addEventListener("change", () => {
        LETTER_TIMEOUT_MS = clamp(Number(timeoutValue.value), 300, 5000);
        timeoutSlider.value = LETTER_TIMEOUT_MS;
        timeoutValue.value = LETTER_TIMEOUT_MS;
    });

    autoTimeoutToggle.addEventListener("change", () => {
        AUTO_TIMEOUT_ENABLED = autoTimeoutToggle.checked;
        timeoutSlider.disabled = !AUTO_TIMEOUT_ENABLED;
        timeoutValue.disabled = !AUTO_TIMEOUT_ENABLED;
        if (!AUTO_TIMEOUT_ENABLED) clearLetterTimeout();
        else if (letterBuffer.length > 0) armLetterTimeout();
    });

    document.getElementById("undo-btn").addEventListener("click", undoLast);
    document.getElementById("copy-btn").addEventListener("click", copyText);
    document.getElementById("start-btn").addEventListener("click", init);
    document
        .getElementById("finish-btn")
        .addEventListener("click", stopAndFinish);
    document
        .getElementById("clear-btn")
        .addEventListener("click", clearMessage);
}

async function createModel() {
    const base = window.location.href.replace(/index\.html.*$/, "");
    const checkpointURL = base + "model/model.json";
    const metadataURL = base + "model/metadata.json";
    const rec = speechCommands.create(
        "BROWSER_FFT",
        undefined,
        checkpointURL,
        metadataURL,
    );
    await rec.ensureModelLoaded();
    return rec;
}

async function init() {
    if (listening) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus("error", "Microphone access isn't supported in this browser");
        return;
    }
    if (!window.isSecureContext) {
        setStatus("error", "Needs HTTPS (or localhost) for microphone access");
        return;
    }

    setStatus("loading", "Loading model…");
    document.getElementById("start-btn").disabled = true;

    try {
        recognizer = await createModel();
    } catch (err) {
        console.error(err);
        setStatus(
            "error",
            "Couldn't load the model, check model/ files and try again",
        );
        document.getElementById("start-btn").disabled = false;
        return;
    }

    const classLabels = recognizer.wordLabels();
    const labelContainer = document.getElementById("label-container");
    labelContainer.innerHTML = "";
    const meters = {};
    for (const label of classLabels) {
        const row = document.createElement("div");
        row.className = "meter-row";
        const name = document.createElement("span");
        name.className = "meter-label";
        name.innerText = label;
        const track = document.createElement("div");
        track.className = "meter-track";
        const fill = document.createElement("div");
        fill.className = "meter-fill";
        track.appendChild(fill);
        row.appendChild(name);
        row.appendChild(track);
        labelContainer.appendChild(row);
        meters[label] = fill;
    }

    try {
        recognizer.listen(
            (result) => {
                const scores = result.scores;
                let maxScore = 0;
                let topClass = "Background Noise";
                for (let i = 0; i < classLabels.length; i++) {
                    const label = classLabels[i];
                    const score = scores[i];
                    if (meters[label])
                        meters[label].style.width =
                            (score * 100).toFixed(0) + "%";
                    if (score > maxScore) {
                        maxScore = score;
                        topClass = label;
                    }
                }

                if (maxScore < PROB_THRESHOLD) return;

                const now = Date.now();
                if (topClass !== pendingClass) {
                    pendingClass = topClass;
                    pendingSince = now;
                }
                const heldLongEnough = now - pendingSince >= CONFIRM_MS;
                const cooledDown = now - lastEventTime >= COOLDOWN_MS;

                if (
                    topClass !== "Background Noise" &&
                    heldLongEnough &&
                    cooledDown
                ) {
                    handleClassEvent(topClass);
                    lastEventTime = now;
                    pendingSince = now;
                }
            },
            {
                includeSpectrogram: false,
                probabilityThreshold: 0,
                invokeCallbackOnNoiseAndUnknown: true,
                overlapFactor: 0.5,
            },
        );
    } catch (err) {
        console.error(err);
        setStatus("error", "Microphone access denied or unavailable");
        document.getElementById("start-btn").disabled = false;
        return;
    }

    listening = true;
    document.getElementById("start-btn").disabled = false;
    setStatus("listening", "Listening…");
}

document.addEventListener("DOMContentLoaded", () => {
    setupControls();
    updateDisplay();
    clearLog();
});
