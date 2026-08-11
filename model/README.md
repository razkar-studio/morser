# Model for Morser

Morser classifies short audio clips into one of five classes using a [Teachable Machine](https://teachablemachine.withgoogle.com/train/audio) audio model, run in-browser via `@tensorflow-models/speech-commands`. This repo ships a default model trained on claps, but you can retrain it for any sound: snaps, whistles, voice, a physical clicker, etc.

## Required classes

The app expects **exactly these five class names**, spelled and capitalized as shown:

| Class              | Meaning in the app                            |
| ------------------ | --------------------------------------------- |
| `Dot`              | Adds a dot to the current letter              |
| `Dash`             | Adds a dash to the current letter             |
| `Space`            | Ends the current letter                       |
| `Slash`            | Ends the current letter and adds a word space |
| `Background Noise` | Ignored, silence / ambient sound              |

`script.js` reads class names from `metadata.json` (`wordLabels`) and matches them by exact string against `handleClassEvent()`. If you rename a class, update the `switch` statement in `handleClassEvent` in `script.js` to match, or the app will silently ignore that class.

## Default model behavior

The provided model was trained on:

- **Dot**, a single short clap
- **Dash**, a longer/louder clap
- **Slash**, a sharp double-sound gesture
- **Space**, a distinct clap variant (e.g. cupped-hand clap)
- **Background Noise**, silence and room tone

Because these are acoustically close, threshold and timing tuning (in the app's Timing panel) matters more than for very distinct sounds. If you're getting misfires, raising **Confidence threshold** or **Confirm delay** is usually the fastest fix, see [Tuning recognition](#tuning-recognition) below.

## Training your own model

1. Go to [Teachable Machine → Audio Project](https://teachablemachine.withgoogle.com/train/audio).
2. Create five classes, named **exactly** `Dot`, `Dash`, `Space`, `Slash`, `Background Noise`.
3. For each class, record at least 20–30 samples (8 seconds of audio per batch, record several batches). More samples and more acoustic variety (different volumes, slightly different mic distances) make the model more robust.
    - Keep `Background Noise` genuinely representative of your real environment, record some silence, some room hum, incidental sounds you don't want to trigger on.
    - Make each gesture as physically distinct as possible. Sounds that are similar in pitch and duration (e.g. two claps that only differ in loudness) are harder for the model to separate reliably than sounds that differ in both timbre and length.
4. Click **Train Model**. Training runs locally in your browser tab.
5. Once training finishes, use the **Preview** panel to sanity-check live, watch the confidence bars while making each gesture.
6. Click **Export Model → Tensorflow.js → Download**. This produces a `.zip` containing `model.json`, `weights.bin`, and `metadata.json`.
7. Replace the three files in this `model/` directory with the downloaded ones, keeping the same filenames.
8. Reload the app. Open the browser console if something fails to load, `script.js` logs model load errors there.

## Tuning recognition

All three of these live in the app's **Timing** panel and can be adjusted without retraining:

| Setting              | What it trades off                                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Confidence threshold | Higher = fewer false positives, but you may need to gesture more clearly/loudly.                                                              |
| Confirm delay        | Higher = the model must "settle" on a class longer before it counts, reduces flicker between similar-sounding classes at the cost of latency. |
| Cooldown             | Higher = harder to accidentally register two events from one physical gesture (e.g. an echo).                                                 |
| Letter auto-finish   | How long to wait in silence before automatically ending the current letter, independent of the model, purely a UX timeout.                    |

If the model frequently confuses two classes, that's a training-data problem, not a tuning problem, go back and record more, more varied samples for those two classes specifically.

## Files

| File            | Purpose                                                        |
| --------------- | -------------------------------------------------------------- |
| `model.json`    | Model architecture + weight manifest                           |
| `weights.bin`   | Trained weights                                                |
| `metadata.json` | Class labels (`wordLabels`) and Teachable Machine version info |

## Multiple profiles

If you want to switch between gesture sets (e.g. a "claps" profile and a "voice" profile) without retraining every time, keep each exported model in its own subfolder (`model/claps/`, `model/voice/`) and point `createModel()` in `script.js` at the folder you want active. There's currently no in-app switcher, this is a manual swap of the `checkpointURL`/`metadataURL` base path.
