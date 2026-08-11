<p align="center">
  <img src="banner.svg" alt="Morser banner">
</p>

<h1 align="center">Morser</h1>

<p align="center">Morse Clap Translator</p>

## About

Morser translates claps into Morse code and then into text. It uses a Teachable Machine audio model and runs entirely in the browser. No data leaves your device.

## How it works

> [!NOTE]
> You can actually change the model, read the [model's README](model/README.md) here. The following are behavior of the default, provided model.

Claps are classified by the model into four symbols:

| Symbol | Meaning                                       |
| ------ | --------------------------------------------- |
| Dot    | Short clap, adds a dot to the current letter  |
| Dash   | Long clap, adds a dash to the current letter  |
| Space  | Ends the current letter                       |
| Slash  | Ends the current letter and adds a word space |

Recognized Morse sequences are mapped to letters A to Z and digits 0 to 9.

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
| Clear           | Clears the message                           |

## Settings

All settings can be adjusted live with the sliders.

| Setting              | Default | Description                                           |
| -------------------- | ------- | ----------------------------------------------------- |
| Confirm delay        | 100 ms  | How long a class must stay on top before it registers |
| Cooldown             | 250 ms  | Minimum time between two registered events            |
| Confidence threshold | 0.75    | Minimum model confidence for an event                 |

## Files

| Path          | Purpose                         |
| ------------- | ------------------------------- |
| `index.html`  | Page structure                  |
| `style.css`   | Styling                         |
| `script.js`   | App logic                       |
| `model/`      | Trained Teachable Machine model |
| `favicon.svg` | Logo and favicon                |

## License

BlueOak-1.0.0

## Repositories

- GitHub: https://github.com/razkar-studio/morser
- Codeberg: https://codeberg.org/razkar/morser
