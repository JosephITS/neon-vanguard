# Neon Vanguard v3

A mobile-first, infinite open-world 360° neon synthwave roguelike arcade survival game playable offline at native 60–120+ FPS in any phone or desktop browser (PWA).

## What's New in v3

- **Infinite Open-World Space & Cosmic Sectors** — Arena walls are gone! Fly endlessly in any direction across procedurally hashed sectors (`SEC X,Y`) spanning 5 distinct cosmic biomes (*Obsidian Void*, *Crimson Nebula Drift*, *Emerald Ion Belt*, *Amber Asteroid Field*, *Violet Singularity Rift*) with deep-parallax shaded planets, ringed moons, nebula clouds, destructible asteroids, and **Derelict Supply Vaults** to capture for bonus credits and tactical pickups. Venturing deeper from `(0, 0)` scales up your **Deep-Space Credit Multiplier** (up to `×2.2 ✦`) alongside enemy intensity.
- **Offline On-the-Spot AI Synthesis (Zero API / 0ms)** — Every level-up draft (and every reroll) procedurally synthesizes a brand-new **✦ AI SYNTH** or high-stakes **✦ AI MUTATION** perk tailored to your build with real stat synergies and combat procs (`onKill`, `onCrit`, `onDash`, `periodic`). Every 2 waves, the AI also analyzes your playstyle and evolves unique **AI-Evolved Enemy Species** with tactical mutations (*Blink*, *Mortar*, *Shielded*, *Split*, *Flank Volley*, *Berserk*).
- **Enemy Swarm Fusion** — Starting on Wave 2, nearby hostiles tether together and fuse into formidable composite super-ships (*Swarm Chimera*, *Prism Matrix*, *Titan Juggernaut*, *Apex Hybrid*). Break the fusion link early or destroy fused titans for massive XP and credit payouts.
- **Detailed Shaded Ships & Multi-Stage Realistic Explosions** — Upgraded 2-tone beveled metallic-neon armor shading, engine nozzles, wing gun barrels with muzzle flashes, hull damage scorches/smoke, and layered thermal-flash + fireball + smoke + tumbling metallic debris explosions — all rendered with **zero `ctx.shadowBlur`** for silky-smooth mobile performance.
- **Uncapped 120+ FPS Native Refresh Rate** — Runs uncapped at native display refresh rates (120Hz/144Hz on modern phones & monitors) with **Auto (Native Hz)**, **High Detail**, and **120 FPS Turbo** graphics modes plus a color-coded live FPS counter.
- **Auto-Pick Perks Switch** — Toggle **Auto-Pick Perks (No Pause)** in the Pause menu or Guide/Perf tab to automatically draft the highest-synergy perk (prioritizing survival when HP is low) without interrupting 120 FPS flow.
- **Pause-Menu "Self-Destruct & Bank Credits"** — Need to wrap up a great run? Open Pause and 2-tap **💥 SELF-DESTRUCT & BANK (+XX ✦)** to detonate your ship dramatically and safely save all earned credits, score, milestone unlocks, and Top 10 leaderboard progress.
- **Interactive Craft Customizer & Offline PWA** — Customize all 6 ships with 6 wing styles and 4-zone neon paint jobs (`neon_vanguard_save_v1` 100% backwards-compatible), backed by throttled Web Audio SFX and a network-first offline service worker (`neon-vanguard-v3`).

## Controls

- **Mobile**: Touch & drag anywhere to fly in 360° with the floating thumbstick • Tap **DASH** to boost through danger.
- **Desktop**: `WASD` / Arrow Keys to fly • `Space` to Dash • `1` / `2` / `3` to draft perks • `P` / `Esc` to pause.

## Running Locally

Serve the folder over HTTP (required for ES modules and PWA service worker caching):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser. You can also deploy via **GitHub Pages** (`Settings → Pages → Deploy from branch → main`) to install and play directly on your phone.
