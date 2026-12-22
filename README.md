# Neon Vanguard

A mobile-first, 360° neon synthwave roguelike arcade survival game playable offline in any phone or desktop browser (PWA).

## Features

- **6 Unlockable Crafts** — Start with the **Star Dart** spaceship and unlock the **Aero Viper** (stealth jet), **Saucer X-9** (UFO), **Sky Fortress** (gunship aircraft), **Phantom X** (hyper jet), and **Astral Dreadnought** (mythic UFO-cruiser) using earned Credits (`✦`) or gameplay milestones.
- **360° Arena Combat & Auto-Fire** — Touch and drag anywhere on mobile (or use `WASD` / Arrow Keys on desktop) to steer with a floating virtual thumbstick, tap **DASH** (`Space`) for an invulnerable boost, and weave through enemy swarms while your craft auto-aims and fires.
- **15 Stackable Roguelike Perks** — Collect XP shards from defeated enemies to level up and draft perks including *Split Volley*, *Orbital Saw Drones*, *Homing Micro-Missiles*, *Arc Chain Lightning*, *Cryo Nova Pulse*, *Ricochet Matrix*, *EMP Afterburner*, *Siphon Reactor*, and *Tail Defense Turret*.
- **Escalating Waves & Boss Fights** — Battle diverse enemy classes (Scouts, Vipers, Plasma Saucers, Armored Cruisers, Kamikaze Splitters) and massive Wave Bosses every 3 waves.
- **100% Local & Offline-Ready** — Zero external dependencies, built-in Web Audio synthesizer SFX, PWA service worker, and automatic `localStorage` saves for unlocked ships, credits, stats, and your personal Top 10 leaderboard.

## Running Locally

Open `index.html` directly in your browser, or serve the folder over HTTP to enable PWA offline caching and "Add to Home Screen":

```bash
python3 -m http.server 8080
```

You can also enable **GitHub Pages** on this repository (`Settings → Pages → Deploy from branch → main`) to play directly on any phone browser.
