# Neon Vanguard v4

A mobile-first, infinite open-world 360° neon synthwave roguelike arcade survival game playable offline at native 60–120+ FPS in any phone or desktop browser (PWA).

## What's New in v4

- **8 Unique Aircraft Kits & Hold-to-Nitro** — Every ship now has a signature main weapon and active system:
  - **Star Dart**: Twin Pulse Blasters + **Hold-to-Nitro** afterburner (refills immediately on release).
  - **Aero Viper**: **Auto-Lock Seeker Missiles** with live diamond target reticles + **Flame Nitro**.
  - **Saucer X-9**: **Continuous Plasma Laser Beam** + 3.6s Gravity Wave AoE + **Phase Warp** blink.
  - **Sky Fortress**: Explosive Flak + **Built-In Healer Drone** + bullet-clearing **EMP Pulse**.
  - **Phantom X**: Instant **Piercing Hyper-Rail Laser Lance** + **Phase-Shift Nitro**.
  - **Astral Dreadnought**: Tri-Nova + periodic **Cosmic Wave AoE** + 360° **Nova Surge**.
  - **Solaris Apex** *(Mythic Vault — 500K ✦)*: **Twin Prismatic Continuous Lasers** + Built-In Healer Drone + **Solar Flare Nitro**.
  - **Chronos Sovereign** *(Mythic Vault — 2.5M ✦)*: **Auto-Lock Void Lance + Dual Quantum Beams** + Built-In Healer Drone + 3.2s Rift Wave AoE + **Chronos Time-Slow Nitro**.
- **Full-Fledged 4-Category Mega Shop (`🛒 SHOP`)** — Spend Credits from 600 ✦ starter upgrades up to 5,000,000 ✦ endgame prestige:
  - **⚡ Core Upgrades**: 8 permanent multi-rank stat trees including Titanium Hull Plating, Plasma Core Overclock, Nitro Injector, Quantum Credit Extractor, Tactical Reroll Matrix, Aegis Pre-Charger, Magnet Coil, and **Emergency Revive Core (Second Wind Revives)**.
  - **🔮 Combat Relics**: 6 equippable run-defining relics (up to 2 active simultaneously), from *Bounty Chip* and *Autonomous Medic Pod* to *Lucky Dice*, *Vampire Fang*, *Overlord's Crown*, and the *3.5M ✦ Singularity Engine*.
  - **🎨 Trails & Style**: 6 Thruster Trails, 3 Exotic Unlockable Wing Geometries (*Seraphim*, *Reaper Scythe*, *Quantum Crown*), 3 Exotic Paint Finishes, and the **5,000,000 ✦ Galactic Sovereign Aura** (`[SOVEREIGN]` Leaderboard badge + orbital crown).
  - **👑 Mythic Vault**: Unlock *Solaris Apex* and *Chronos Sovereign* with live canvas previews.
- **Wild RNG Perk Draft Events & Balanced Late-Game** — Level-ups dynamically roll across 6 themed draft events (*Tactical Upgrade*, *✦ AI Anomaly*, *👑 All-Epic Jackpot*, *⚠ Corrupted Overclock*, *✦ Full AI Synthesis Surge*, and *⚡ Chaos Wildcard*). Enforced `STAT_CAPS`, steeper late-game XP scaling, adaptive enemy `powerScale`, boss per-hit damage caps, and Shield-Breaker bolts keep deep runs intense and tactical.
- **Clean Mobile-First HUD & Pause Build Inspector** — Zero top-HUD banner overlap (banners flow cleanly below sector/buff/boss bars), a strictly 1-row compact perk strip with grouped `✦ AI ×N` / `☢ ×N` / `+N` badges, a live `♥ ×N` Second Wind indicator, an SVG circular fuel/cooldown ring around the bottom-right Nitro/Ability button, and a collapsible **📋 Active Build** drawer inside Pause.
- **Zero `shadowBlur` Performance & Offline PWA** — Backwards-compatible `neon_vanguard_save_v1` persistence, uncapped native refresh rate (60–120+ FPS), throttled Web Audio SFX, and a network-first offline service worker (`neon-vanguard-v4`).

## Controls

- **Mobile**: Touch & drag anywhere to fly in 360° with the floating thumbstick • **Hold** bottom-right button for **NITRO / SOLAR / CHRONO** (release to refill immediately) or **Tap** for **WARP / PULSE / SURGE**.
- **Desktop**: `WASD` / Arrow Keys to fly • Hold or Tap `Space` / `Shift` for Nitro / Active Ability • `1` / `2` / `3` to draft perks • `P` / `Esc` to pause.

## Running Locally

Serve the folder over HTTP (required for ES modules and PWA service worker caching):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser. You can also deploy via **GitHub Pages** (`Settings → Pages → Deploy from branch → main`) to install and play directly on your phone.
