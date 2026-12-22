# Neon Vanguard v2

A mobile-first, 360° neon synthwave roguelike arcade survival game playable offline in any phone or desktop browser (PWA).

## What's New in v2

- **Interactive Craft Customizer** — Personalize every unlocked craft in the Hangar with a live animated preview:
  - **6 Wing Configurations**: *Swept Ace*, *Stealth Delta*, *Forward-Swept*, *Quad Strike*, *Halo Ring*, and *Heavy VTOL*.
  - **4-Zone Color Studio**: Independently color **Hull**, **Wings**, **Cockpit**, and **Glow/Thrusters** using tap-friendly neon swatches, an unlimited custom color picker, or 6 curated paint presets — saved per ship locally.
- **24+ Stackable Perks & Risk/Reward Overclocks** — Draft classic upgrades alongside new tactical systems (*Orbital Sweep Laser*, *Tesla Shock Mines*, *Singularity Launcher*, *Aegis Energy Shield*, *Autonomous Wingman*, *Phantom Dash Decoy*) plus high-stakes **⚠ Corrupted Overclock** mods that grant massive power with bold trade-offs (*Glass Cannon Core*, *Berserker Overdrive*, *Siege Munitions*, *Singularity Greed*, *Blood Reactor*, *Unstable Capacitor*).
- **In-Arena Tactical Pickups** — Hunt elites and bosses for *Magnet Storm*, *Overdrive Frenzy*, *EMP Nova Core*, and *Hull Repair Crates*.
- **5 Distinct Multi-Phase Bosses & 8 Enemy Classes** — Face iconic bosses every 3 waves (*Skyraider Carrier*, *Omega Mothership*, *Void Leviathan*, *Aegis Dreadnought*, *Astral Overlord*) with telegraphed laser beams, articulated segments, and minion bays, alongside 8 enemy classes including rail-telegraph Snipers and dashing Lancers.
- **High-Contrast Collectibles & Calm Space Backdrop** — Deep obsidian-indigo space with dim parallax stars and pre-rendered dark-haloed energy gems, gold coins, repair crates, and radar-pulsing tactical orbs so pickups pop clearly in intense combat.
- **Mobile 60–120 FPS Engine** — Zero runtime `ctx.shadowBlur`, pre-baked offscreen sprite stamps, spatial hash grid collision queries, transform-based GPU HUD bars, and selectable **Auto / High / Max FPS** graphics modes plus optional **FPS Counter**.
- **100% Local & Offline-Ready PWA** — Zero external dependencies, built-in throttled Web Audio synthesizer SFX, network-first offline service worker, and backwards-compatible `localStorage` persistence for credits, unlocks, ship paint jobs, stats, and your personal Top 10 leaderboard.

## Controls

- **Mobile**: Touch & drag anywhere to fly in 360° with the floating thumbstick • Tap **DASH** to boost through danger.
- **Desktop**: `WASD` / Arrow Keys to fly • `Space` to Dash • `1` / `2` / `3` to draft perks • `P` / `Esc` to pause.

## Running Locally

Serve the folder over HTTP (required for ES modules and PWA service worker caching):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser. You can also deploy via **GitHub Pages** (`Settings → Pages → Deploy from branch → main`) to install and play directly on your phone.
