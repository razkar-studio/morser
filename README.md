<p align="center">
  <img src="banner.svg" alt="Morser banner">
</p>
<h1 align="center">Morser</h1>
<p align="center">Morse Clap Translator</p>

## About

Morser translates claps into Morse code and then into text. It uses a Teachable Machine audio model and runs entirely in the browser. No data leaves your device.

## How it works

> [!NOTE]
> You can change the model, read the [model's README](model/README.md) for a retraining guide. The following describes the behavior of the default, provided model.

Claps are classified by the model into four symbols:

| Symbol | Meaning                                       |
| ------ | --------------------------------------------- |
| Dot    | Short clap, adds a dot to the current letter  |
| Dash   | Long clap, adds a dash to the current letter  |
| Space  | Ends the current letter                       |
| Slash  | Ends the current letter and adds a word space |

Recognized Morse sequences are mapped to letters A to Z and digits 0 to 9. Unrecognized sequences show as `?`.

If you pause mid-letter too long, the app finishes the letter automatically. See Letter auto-finish below.

## Getting started

Serve the project folder with any static file server and open `index.html`, for example:

```
python3 -m http.server
```

The page must be served over HTTP or HTTPS. Opening it directly as a local file blocks microphone access.

Allow microphone access when prompted.

## Controls

| Button          | Action                                       |
| --------------- | -------------------------------------------- |
| Start Listening | Loads the model and starts classifying claps |
| Finish          | Ends the current letter and stops listening  |
| Clear           | Clears the message and the history log       |
| Undo last       | Steps back one symbol, letter, or word space |
| Copy text       | Copies the decoded text to your clipboard    |

## Settings

All settings can be adjusted live, mid session, without reloading.

| Setting              | Default | Description                                                        |
| -------------------- | ------- | ------------------------------------------------------------------ |
| Confirm delay        | 100 ms  | How long a class must stay on top before it registers              |
| Cooldown             | 250 ms  | Minimum time between two registered events                         |
| Confidence threshold | 0.75    | Minimum model confidence for an event                              |
| Letter auto-finish   | 1200 ms | Ends the current letter after this much silence, can be turned off |

## History log

Every registered event (dot, dash, space, slash, undo, auto-finish) is logged with a timestamp in the History panel. The log clears when you clear the message.

## Robustness

- If the microphone is unavailable, blocked, or the page isn't served over a secure context, the status line states the reason instead of failing silently.
- If the model files fail to load, the app reports it and re-enables the Start button so you can retry.
- A letter left open, for example a dot clapped but no closing Space, doesn't get stuck. It finishes automatically after the configured silence timeout.
- Undo reverses one clap, letter, or word space at a time, not just the last character.

## Files

| Path          | Purpose                                              |
| ------------- | ---------------------------------------------------- |
| `index.html`  | Page structure                                       |
| `style.css`   | Styling                                              |
| `script.js`   | App logic                                            |
| `model/`      | Trained Teachable Machine model and retraining guide |
| `favicon.svg` | Logo and favicon                                     |

## License

BlueOak-1.0.0

## Repositories

- GitHub: https://github.com/razkar-studio/morser
- Codeberg: https://codeberg.org/razkar/morser
