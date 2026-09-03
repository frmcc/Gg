# Sky Team Round Timer

A dramatic, cockpit-styled countdown for each round of the board game **Sky Team**. One file, no build step, no dependencies: open `index.html` in a browser and press **Start**.

> Unofficial fan-made tool. Sky Team is by Luc Rémond, published by Scorpion Masqué. This project is not affiliated with or endorsed by the publisher.

## What it does

- **Per-round countdown** that opens at the rulebook's 60 seconds per round, with a settable length (presets from 0:30 to 5:00, or any custom minutes and seconds, adjustable in 15-second steps from the main screen).
- **Round tracker** for the 7-round descent (configurable), with an altitude readout that steps down 1,000 ft per round until the runway.
- **Escalating drama**: the ring and status shift from cyan to amber at 30 seconds and red at 10, the artificial horizon banks harder as time runs out, and the screen pulses red on final approach.
- **Sound, all synthesized in the browser** (no audio files): a soft tick each second, cabin chimes at one minute and thirty seconds, a rising countdown for the last ten seconds, a low engine ambience that rises with the pressure, and a GPWS-style "whoop whoop, pull up" alarm when time runs out.
- **Voice callouts** using the browser's built-in speech: "Cleared for approach", "One minute", "Thirty seconds", "Ten seconds", "Terrain, terrain, pull up", "Round three", "Touchdown".
- **Overtime counter** after the alarm so you can see how late the placement was, plus a landing screen after the final round.
- **Table-friendly**: fullscreen mode, keeps the screen awake while a round runs, works on phones and tablets, remembers your settings and the current round on the device.

## Controls

| Key | Action |
| --- | --- |
| Space | Start / pause |
| R | Reset the round |
| N | Next round (or "Landed" on the final round) |
| F | Fullscreen |
| M | Mute |
| S | Settings |
| Esc | Silence the alarm, close settings |

Tap the big digits while the timer is on standby to open the round-length settings.

## Hosting

It is a static page, so anything that serves files works:

- Open `sky-team-timer/index.html` directly from disk.
- Serve the folder with any static server (for example `npx serve sky-team-timer`).
- Publish the folder with GitHub Pages or Netlify.

Fonts load from Google Fonts when online and fall back to system fonts offline. Everything else is inlined in `index.html`.

## Notes on sound

- Browsers only allow audio after a user gesture, so sound starts with your first press of **Start** (or **Test sound** in settings).
- On iPhone and iPad the hardware silent switch also mutes web audio.
- Voice callouts use the voices installed on your device, so they sound different from browser to browser. They can be turned off in settings.
- Keep the tab visible for the sharpest timing. Background tabs are throttled by the browser; the timer stays accurate, but sounds can land late.
