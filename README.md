# Boozy Kitten 🐱💣 - Explosive Drinking Card Game

A mobile-first, turn-based multiplayer card game inspired by **Exploding Kittens**, specifically tailored for party drinking games! Built with React, TypeScript, Vite, Tailwind CSS, Web Audio API, and real-time P2P WebSockets ready for instant deployment on **Vercel**.

---

## 🌟 Key Features

- **📱 Mobile-First UX**: Responsive touch-first card carousel, haptic feedback animations, glassmorphism UI, and dark party mode aesthetics.
- **⚡ Zero-Config Realtime Multiplayer**: Uses WebRTC / PeerJS + BroadcastChannel with fallback, allowing multi-device real-time sync with **zero server cost** on Vercel.
- **🏠 Lobby System**: Create or Join lobbies effortlessly via 5-character Room Codes or shareable invite links with no passcode restrictions.
- **💣 Complete Kitten Deck Mechanics**:
  - **Boozy Kitten 😼💣**: The explosion card! Must defuse or drink your penalty and be eliminated!
  - **Sobriety Defuse 🧯💧**: Defuse an exploding kitten and re-insert it anywhere in the draw pile.
  - **Attack & Targeted Attack ⚡🎯**: Force opponents to take extra turns/drinks.
  - **Skip ⏭️**: End turn safely without drawing.
  - **See The Future 🔮**: Peek top 3 cards of the deck.
  - **Shuffle 🔀**: Re-mix the draw pile.
  - **Shot Trade / Favor 🤲**: Force opponents to hand over a card.
  - **Cat Card Pairs 🌮🐱**: Play pairs to steal random cards from opponents.
- **🎵 Zero-Dependency Web Audio Synth**: Custom synthesized sound FX for card draws, explosions, defuses, attacks, and drink chimes.
- **🍻 Party Mode Toggles**: Drinking penalty badges, shot leaderboards, and custom rulebook modal.

---

## 🚀 How to Deploy on Vercel

1. Push this repository to GitHub / GitLab / Bitbucket.
2. Import the repository in your [Vercel Dashboard](https://vercel.com).
3. Vercel automatically detects **Vite** configuration:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**! Your game will be live with full real-time P2P multiplayer support across all mobile devices.

---

## 💻 Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start dev server:
   ```bash
   npm run dev
   ```

3. Open `http://localhost:3000` in your browser. Open multiple tabs or mobile windows with the same Room Code to test multiplayer turn sync instantly!

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Vanilla CSS tokens & utilities, Tailwind CSS
- **Icons & Animation**: Lucide React, Canvas Confetti
- **Audio**: Web Audio API (Synthesizer Engine)
- **Networking**: WebRTC (PeerJS) & BroadcastChannel
