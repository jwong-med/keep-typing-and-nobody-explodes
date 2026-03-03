# Keep Typing and Nobody Explodes

A typing game where you must maintain a target words-per-minute (WPM) speed to keep a bomb's fuse from burning down. Drop below the target and the fuse starts shrinking. Let it run out and... boom.

## How to Play

1. Click **Start Typing** — a 3-second countdown begins
2. Type anything in the editor to maintain your WPM above the target
3. If your WPM drops below the target, the fuse starts burning
4. Keep typing above the target to pause the fuse (it won't regenerate)
5. Survive the full timer to win — or let the fuse run out and explode

## Settings

Click the gear icon to adjust:

- **Timer** — game duration (1–60 minutes, default 5)
- **Fuse** — how long the fuse lasts when burning (10–60 seconds, default 30)
- **Target WPM** — speed to maintain (10–100, default 25)
- **Font size** — editor text size (10–32px)
- **Font** — Newsreader, Inter, or Geist Mono
- **Theme** — Light or Dark

## Deploy

No build step or dependencies — just static HTML, CSS, and JS.

**GitHub Pages:** Push to GitHub, go to Settings > Pages, set source to your branch. Your game will be live at `https://<username>.github.io/<repo-name>`.

**Netlify:** Drag and drop the repo folder at [app.netlify.com/drop](https://app.netlify.com/drop).

**Run locally:**

```
open index.html
```

Or with a local server:

```
python3 -m http.server 8080
```

## Files

```
index.html   — page structure and layout
styles.css   — styling and theming (light/dark)
game.js      — game logic, timer, WPM calculation, fuse mechanics
```

## License

MIT
