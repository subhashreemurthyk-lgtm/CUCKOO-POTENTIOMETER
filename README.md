# G1068 Cuckoo Potentiometer

An interactive HTML5 Canvas horological-oscilloscope rhythm & calibration game built with vanilla HTML, CSS, JavaScript, and procedural Web Audio synthesis.

## Features
- **Tactile Instrument Canvas**: Custom-drawn walnut & brushed brass chassis, exposed clockwork gears, BPM-synced swinging pendulum, hinged cuckoo doorway with pop-out mechanical bird, recessed phosphor CRT oscilloscope, rotary potentiometer knob (`0.00 kΩ – 10.00 kΩ`), and thermal vacuum-tube overload gauge.
- **Dual Calibration Mechanics**:
  - **Discrete Pulses**: Align the rotary dial to incoming cyan resistance nodes before they cross the Escapement Gate.
  - **Sustained Harmonic Waves**: Track curving signal envelopes continuously to build bonus resonance and cool the thermal coil.
  - **Hourly Cuckoo Escapement Events**: Every 12 wound pulses completes an hour on the brass clockface, popping the G1068 cuckoo bird out for a high-value chime strike!
- **Procedural Web Audio Synthesizer**: Real-time tick-tock escapement clicks, potentiometer detents, pitched harmonic locks, sustained resonance tone, and two-note mechanical cuckoo bird calls—no external audio files required.
- **3 Difficulty Tiers + Free-Tune Bench**: Choose *Apprentice*, *Horologist*, or *Master*, or experiment freely without overload in *Free-Tune Bench*.

## Controls
- **Turn Potentiometer**: Click & drag radially on the dial (or drag anywhere on the faceplate), Mouse Wheel, or `A`/`D` / `←`/`→`
- **Fine Tune**: Hold `Shift` while dragging, scrolling, or pressing keys
- **Strike Cuckoo Chime**: `Space` or click the **CUCKOO CHIME** lever button
- **Pause / Resume**: `P` or `Esc`
- **Toggle Audio**: `M`
- **Operating Manual**: `H`

## Project Structure
- `index.html` — Entry page, instrument stage, overlays, and manual modal
- `css/style.css` — Responsive vintage console styling
- `js/audio.js` — Web Audio API procedural sound engine
- `js/entities.js` — Difficulty presets, `PulseNode`, `CuckooEvent`, `Particle`, and `FloatingText`
- `js/background.js` — Procedural antique clockmaker attic background (wood planks, rafters, gears, pendulums, cuckoo clocks)
- `js/renderer.js` — Responsive HiDPI HTML5 Canvas 2D instrument renderer
- `js/game.js` — Core `requestAnimationFrame` loop, input handling, scoring, and state management

## Running Locally
Open `index.html` directly in a modern browser, or serve the folder over HTTP:

```bash
python -m http.server 8080
```
