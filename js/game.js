/**
 * Main controller for G1068 Cuckoo Potentiometer.
 * Coordinates the animation loop, user input, procedural wave scheduling,
 * hourly cuckoo events, scoring, and UI overlays.
 */
class CuckooPotentiometerGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new GameRenderer(this.canvas);
    this.audio = new AudioEngine();

    this.storageKey = "g1068_cuckoo_best_v1";
    this.bestScore = this.loadBestScore();
    this.selectedDifficulty = "horologist";

    // Overlay & button elements
    this.overlays = {
      start: document.getElementById("overlay-start"),
      pause: document.getElementById("overlay-pause"),
      gameover: document.getElementById("overlay-gameover"),
      manual: document.getElementById("overlay-manual"),
      exit: document.getElementById("overlay-exit")
    };

    this.ui = {
      btnStart: document.getElementById("btn-start"),
      btnSandbox: document.getElementById("btn-sandbox"),
      btnStartInstructions: document.getElementById("btn-start-instructions"),
      btnStartSound: document.getElementById("btn-start-sound"),
      btnExit: document.getElementById("btn-exit"),
      btnReenter: document.getElementById("btn-reenter"),
      btnPause: document.getElementById("btn-pause"),
      btnMute: document.getElementById("btn-mute"),
      btnManual: document.getElementById("btn-manual"),
      btnCloseManual: document.getElementById("btn-close-manual"),
      btnResume: document.getElementById("btn-resume"),
      btnRestartPause: document.getElementById("btn-restart-pause"),
      btnQuit: document.getElementById("btn-quit"),
      btnRetry: document.getElementById("btn-retry"),
      btnMenu: document.getElementById("btn-menu"),
      startBest: document.getElementById("start-best-score"),
      goScore: document.getElementById("go-score"),
      goBest: document.getElementById("go-best"),
      goCombo: document.getElementById("go-combo"),
      goHours: document.getElementById("go-hours"),
      goExact: document.getElementById("go-exact"),
      goAccuracy: document.getElementById("go-accuracy"),
      goReason: document.getElementById("gameover-reason")
    };

    this.keys = new Set();
    this.pointer = {
      active: false,
      mode: "drag", // "radial" | "drag"
      lastX: 0,
      lastY: 0,
      pointerId: null
    };

    this.mode = "menu"; // "menu" | "playing" | "paused" | "gameover"
    this.manualOpen = false;
    this.previousModeBeforeManual = "menu";

    this.state = this.createInitialState(false);
    this.lastTimestamp = 0;

    this.bindUI();
    this.bindInput();
    this.handleResize();
    this.ui.startBest.textContent = this.bestScore.toLocaleString();

    requestAnimationFrame((ts) => this.loop(ts));
  }

  createInitialState(sandbox = false) {
    const cfg = DIFFICULTIES[this.selectedDifficulty] || DIFFICULTIES.horologist;
    const supplyVoltage = 12.0;
    const totalResistanceKOhm = 10.0;
    const initialDiv = calculateVoltageDivision(0.5, supplyVoltage, totalResistanceKOhm);
    const beginnerTol = Math.max(0.055, Math.min(0.085, cfg.tunedTol * 0.95));

    return {
      sandbox,
      cfg,
      time: 0,
      dial: 0.5,
      supplyVoltage,
      totalResistanceKOhm,
      voltageDivision: initialDiv,
      currentFreq: this.audio.normToFreq(0.5),
      score: 0,
      combo: 0,
      maxCombo: 0,
      comboMultiplier: 1,
      overload: 0,
      bpm: cfg.baseBpm,
      beatPhase: 0,
      beatIndex: 0,
      spawnBeatCooldown: 1,
      gearAngle: 0,
      level: 1,
      phase: 1,
      phasesPerLevel: 3,
      levelMaxTime: sandbox ? 60 : 90,
      levelTimer: sandbox ? 60 : 90,
      motorAVoltage: initialDiv.voltageA,
      motorBVoltage: initialDiv.voltageB,
      beginner: {
        active: !sandbox,
        stepIndex: 0,
        totalSteps: 6,
        holdProgress: 0,
        holdRequired: 0.75,
        inZone: false,
        tol: beginnerTol,
        voltageTol: beginnerTol * supplyVoltage,
        targets: [
          { dialTarget: 0.35, label: "Power Motor B", entryAwarded: false },
          { dialTarget: 0.50, label: "Equal Balance", entryAwarded: false },
          { dialTarget: 0.70, label: "Drive Motor A", entryAwarded: false },
          { dialTarget: 0.25, label: "High Load Motor B", entryAwarded: false },
          { dialTarget: 0.80, label: "Surge Motor A", entryAwarded: false },
          { dialTarget: 0.50, label: "Final Equal Balance", entryAwarded: false }
        ],
        motorAAngle: 0,
        motorBAngle: 0
      },
      hoursWound: 0,
      pulsesInHour: 0,
      exactCount: 0,
      totalResolved: 0,
      totalHits: 0,
      cuckoosCaught: 0,
      tol: cfg.tunedTol,
      pulses: [],
      cuckoo: null,
      wiperHover: false,
      wiperDragging: false,
      particles: [],
      floatingTexts: [],
      shake: 0
    };
  }

  loadBestScore() {
    try {
      const val = Number(localStorage.getItem(this.storageKey) || "0");
      return Number.isFinite(val) ? val : 0;
    } catch {
      return 0;
    }
  }

  saveBestScore(score) {
    if (score <= this.bestScore) return;
    this.bestScore = Math.floor(score);
    this.ui.startBest.textContent = this.bestScore.toLocaleString();
    try {
      localStorage.setItem(this.storageKey, String(this.bestScore));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  bindUI() {
    // Difficulty selection
    const diffBtns = document.querySelectorAll(".diff-btn");
    diffBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        diffBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.selectedDifficulty = btn.dataset.diff;
      });
    });

    this.ui.btnStart.addEventListener("click", () => this.startGame(false));
    this.ui.btnSandbox.addEventListener("click", () => this.startGame(true));
    if (this.ui.btnStartInstructions) {
      this.ui.btnStartInstructions.addEventListener("click", () => this.toggleManual(true));
    }
    if (this.ui.btnStartSound) {
      this.ui.btnStartSound.addEventListener("click", () => this.toggleSound());
    }
    if (this.ui.btnExit) {
      this.ui.btnExit.addEventListener("click", () => this.exitGame());
    }
    if (this.ui.btnReenter) {
      this.ui.btnReenter.addEventListener("click", () => this.returnToMenu());
    }

    this.ui.btnPause.addEventListener("click", () => this.togglePause());
    this.ui.btnResume.addEventListener("click", () => this.togglePause());
    this.ui.btnRestartPause.addEventListener("click", () => this.startGame(this.state.sandbox));
    this.ui.btnQuit.addEventListener("click", () => this.returnToMenu());
    this.ui.btnRetry.addEventListener("click", () => this.startGame(false));
    this.ui.btnMenu.addEventListener("click", () => this.returnToMenu());

    this.ui.btnMute.addEventListener("click", () => this.toggleSound());

    this.ui.btnManual.addEventListener("click", () => this.toggleManual());
    this.ui.btnCloseManual.addEventListener("click", () => this.toggleManual(false));
  }

  toggleSound() {
    this.audio.init();
    const muted = this.audio.toggleMute();
    this.ui.btnMute.textContent = muted ? "Audio: OFF" : "Audio: ON";
    if (this.ui.btnStartSound) {
      const labelSpan = this.ui.btnStartSound.querySelector("span:last-child");
      if (labelSpan) {
        labelSpan.textContent = muted ? "Sound: OFF" : "Sound: ON";
      } else {
        this.ui.btnStartSound.textContent = muted ? "Sound: OFF" : "Sound: ON";
      }
      this.ui.btnStartSound.classList.toggle("is-muted", muted);
      this.ui.btnStartSound.setAttribute("aria-pressed", String(muted));
    }
    return muted;
  }

  bindInput() {
    window.addEventListener("resize", () => this.handleResize());

    window.addEventListener("blur", () => {
      this.keys.clear();
      this.pointer.active = false;
      this.pointer.pointerId = null;
      this.state.wiperDragging = false;
      this.state.wiperHover = false;
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.keys.clear();
        this.pointer.active = false;
        this.state.wiperDragging = false;
        this.lastTimestamp = 0;
      }
    });

    window.addEventListener("keydown", (e) => {
      if (
        this.mode === "playing" &&
        (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "ArrowUp" || e.code === "ArrowDown")
      ) {
        e.preventDefault();
      }
      if (e.code === "KeyM") {
        this.toggleSound();
        return;
      }

      if (e.code === "KeyH") {
        this.toggleManual();
        return;
      }

      if (e.code === "Escape" || e.code === "KeyP") {
        if (this.manualOpen) {
          this.toggleManual(false);
          return;
        }
        if (this.mode === "playing" || this.mode === "paused") {
          this.togglePause();
        }
        return;
      }

      if (e.code === "Space") {
        if (this.mode === "playing") {
          e.preventDefault();
          this.triggerChimeStrike();
        }
        return;
      }

      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    // Pointer controls on canvas
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.mode !== "playing") return;
      this.audio.init();

      const pt = this.getCanvasPoint(e);
      const L = this.renderer.layout;

      // Check Chime Lever button first
      if (L && this.pointInRect(pt.x, pt.y, L.clock.chimeBtn)) {
        this.triggerChimeStrike();
        return;
      }

      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unsupported
        }
      }
      this.pointer.active = true;
      this.pointer.pointerId = e.pointerId;
      this.pointer.lastX = pt.x;
      this.pointer.lastY = pt.y;

      if (L) {
        const dx = pt.x - L.dial.cx;
        const dy = pt.y - L.dial.cy;
        const dist = Math.hypot(dx, dy);
        if (this.isOverWiperTrack(pt.x, pt.y, L)) {
          this.pointer.mode = "wiper";
          this.state.wiperDragging = true;
          this.applyWiperTrackPointer(pt.x, L.wiperTrack);
        } else if (dist <= L.dial.r + 48 && dist >= 10) {
          this.pointer.mode = "radial";
          this.state.wiperDragging = true;
          this.applyRadialPointer(pt.x, pt.y, L.dial, false);
        } else if (this.pointInRect(pt.x, pt.y, L.scope)) {
          this.pointer.mode = "scope";
          this.state.wiperDragging = true;
          this.applyScopePointer(pt.x, pt.y, L.scope);
        } else {
          this.pointer.mode = "drag";
        }
      }
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const pt = this.getCanvasPoint(e);
      const L = this.renderer.layout;

      // Hover cursor & wiper highlight feedback when not actively dragging
      if (!this.pointer.active) {
        if (this.mode === "playing" && L) {
          const overWiper = this.isOverWiperTrack(pt.x, pt.y, L);
          this.state.wiperHover = overWiper;
          if (this.pointInRect(pt.x, pt.y, L.clock.chimeBtn)) {
            this.canvas.style.cursor = "pointer";
          } else if (overWiper) {
            this.canvas.style.cursor = "grab";
          } else if (this.pointInRect(pt.x, pt.y, L.scope)) {
            this.canvas.style.cursor =
              !this.state.sandbox && this.state.beginner.active ? "ew-resize" : "ns-resize";
          } else {
            this.canvas.style.cursor = "grab";
          }
        } else {
          this.state.wiperHover = false;
          this.canvas.style.cursor = "default";
        }
        return;
      }

      if (this.mode !== "playing") return;

      if (this.pointer.mode === "wiper" && L && L.wiperTrack) {
        this.canvas.style.cursor = "grabbing";
        this.applyWiperTrackPointer(pt.x, L.wiperTrack);
      } else if (this.pointer.mode === "radial" && L) {
        this.applyRadialPointer(pt.x, pt.y, L.dial, true);
      } else if (this.pointer.mode === "scope" && L) {
        this.applyScopePointer(pt.x, pt.y, L.scope);
      } else {
        const dx = pt.x - this.pointer.lastX;
        const dy = pt.y - this.pointer.lastY;
        const sensitivity = e.shiftKey ? 0.0014 : 0.0042;
        this.adjustDial((dx - dy * 0.7) * sensitivity);
      }

      this.pointer.lastX = pt.x;
      this.pointer.lastY = pt.y;
    });

    const endPointer = (e) => {
      if (this.pointer.active && e.pointerId === this.pointer.pointerId) {
        this.pointer.active = false;
        this.pointer.pointerId = null;
        this.state.wiperDragging = false;
      }
    };
    this.canvas.addEventListener("pointerup", endPointer);
    this.canvas.addEventListener("pointercancel", endPointer);

    // Wheel rotation anywhere on canvas
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        if (this.mode !== "playing") return;
        e.preventDefault();
        this.audio.init();
        const step = e.shiftKey ? 0.012 : 0.032;
        const dir = e.deltaY > 0 ? -1 : 1;
        this.adjustDial(dir * step);
      },
      { passive: false }
    );
  }

  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  isOverWiperTrack(px, py, layout) {
    if (!layout || !layout.wiperTrack) return false;
    if (this.state.sandbox || !this.state.beginner || !this.state.beginner.active) return false;
    const t = layout.wiperTrack;
    return px >= t.x - 16 && px <= t.x + t.w + 16 && py >= t.y - 16 && py <= t.y + t.h + 14;
  }

  applyWiperTrackPointer(px, track) {
    if (!track) return;
    const norm = (px - track.x) / Math.max(1, track.w);
    this.setDial(norm);
  }

  applyScopePointer(px, py, scope) {
    if (!this.state.sandbox && this.state.beginner.active) {
      const track = this.renderer.layout ? this.renderer.layout.wiperTrack : null;
      if (track) {
        this.applyWiperTrackPointer(px, track);
        return;
      }
      const barPad = Math.max(28, scope.w * 0.1);
      const barW = Math.max(1, scope.w - barPad * 2);
      const norm = (px - (scope.x + barPad)) / barW;
      this.setDial(norm);
      return;
    }
    const padY = 18;
    const plotTop = scope.y + padY;
    const plotH = Math.max(1, scope.h - padY * 2);
    const norm = 1 - (py - plotTop) / plotH;
    this.setDial(norm);
  }

  applyRadialPointer(px, py, dial, isDrag = false) {
    const dx = px - dial.cx;
    const dy = py - dial.cy;
    if (Math.hypot(dx, dy) < 8) return;

    // Angle relative to straight up (-PI/2), clockwise positive [-PI, PI]
    let ang = Math.atan2(dy, dx) + Math.PI / 2;
    if (ang > Math.PI) ang -= Math.PI * 2;

    // Clamp to dial sweep [-135deg, +135deg] = [-0.75*PI, +0.75*PI]
    const maxAng = Math.PI * 0.75;
    const clamped = Math.max(-maxAng, Math.min(maxAng, ang));
    let targetNorm = (clamped + maxAng) / (maxAng * 2);

    // Prevent wrap-around jumps across the bottom mechanical end-stop while dragging
    if (isDrag && Math.abs(targetNorm - this.state.dial) > 0.55) {
      targetNorm = this.state.dial > 0.5 ? 1 : 0;
    }

    this.setDial(targetNorm);
  }

  setDial(norm) {
    const clamped = Math.max(0, Math.min(1, norm));
    this.state.dial = clamped;
    this.state.currentFreq = this.audio.normToFreq(clamped);
    const div = calculateVoltageDivision(
      clamped,
      this.state.supplyVoltage,
      this.state.totalResistanceKOhm
    );
    this.state.voltageDivision = div;
    this.state.motorAVoltage = div.voltageA;
    this.state.motorBVoltage = div.voltageB;
    this.audio.playDetent(clamped);
  }

  adjustDial(delta) {
    this.setDial(this.state.dial + delta);
  }

  handleResize() {
    this.renderer.resize();
  }

  setOverlay(name) {
    Object.entries(this.overlays).forEach(([key, el]) => {
      if (key === "manual") return;
      el.classList.toggle("active", key === name);
    });
  }

  toggleManual(force) {
    const next = typeof force === "boolean" ? force : !this.manualOpen;
    this.manualOpen = next;
    this.overlays.manual.classList.toggle("active", next);

    if (next && this.mode === "playing") {
      this.previousModeBeforeManual = "playing";
      this.mode = "paused";
      this.audio.updateResonance(false, this.state.dial);
    } else if (!next && this.previousModeBeforeManual === "playing" && this.mode === "paused" && !this.overlays.pause.classList.contains("active")) {
      this.mode = "playing";
      this.previousModeBeforeManual = "menu";
    }
  }

  startGame(sandbox = false) {
    this.audio.init();
    this.state = this.createInitialState(sandbox);
    this.mode = "playing";
    this.setOverlay(null);
    this.ui.btnPause.disabled = false;
    this.ui.btnPause.textContent = "Pause";

    // Level 1 Beginner Attic starts with calm two-node voltage balancing (no moving obstacles)
    if (!sandbox && this.state.beginner.active) {
      const L = this.renderer.layout;
      if (L) {
        this.state.floatingTexts.push(
          new FloatingText(
            L.scope.x + L.scope.w * 0.5,
            L.scope.y + 34,
            "LEVEL 1: BEGINNER ATTIC",
            "#46f0c8",
            1.15
          )
        );
      }
    }
  }

  togglePause() {
    if (this.mode === "playing") {
      this.mode = "paused";
      this.audio.updateResonance(false, this.state.dial);
      this.setOverlay("pause");
      this.ui.btnPause.textContent = "Resume";
    } else if (this.mode === "paused") {
      this.mode = "playing";
      this.setOverlay(null);
      this.ui.btnPause.textContent = "Pause";
    }
  }

  returnToMenu() {
    this.mode = "menu";
    this.audio.updateResonance(false, this.state.dial);
    this.ui.btnPause.disabled = true;
    this.setOverlay("start");
  }

  exitGame() {
    this.mode = "menu";
    this.audio.updateResonance(false, this.state.dial);
    this.ui.btnPause.disabled = true;
    this.setOverlay("exit");

    // Attempt to close window if opened by script; otherwise standby screen remains visible
    try {
      window.close();
    } catch {
      // Browser prevented programmatic tab close; standby overlay handles exit cleanly
    }
  }

  triggerGameOver(customReason = null) {
    this.mode = "gameover";
    this.audio.updateResonance(false, this.state.dial);
    this.audio.playOverload();
    this.ui.btnPause.disabled = true;

    this.saveBestScore(this.state.score);

    const acc =
      this.state.totalResolved > 0
        ? Math.round((this.state.totalHits / this.state.totalResolved) * 100)
        : 0;

    this.ui.goScore.textContent = Math.floor(this.state.score).toLocaleString();
    this.ui.goBest.textContent = this.bestScore.toLocaleString();
    this.ui.goCombo.textContent = `${this.state.maxCombo}x`;
    this.ui.goHours.textContent = `${this.state.hoursWound}`;
    this.ui.goExact.textContent = `${this.state.exactCount}`;
    this.ui.goAccuracy.textContent = `${acc}%`;
    this.ui.goReason.textContent =
      customReason ||
      `Thermal coil reached 100% overload on Level ${this.state.level} (Phase ${this.state.phase}) at ${Math.round(this.state.bpm)} BPM.`;

    this.setOverlay("gameover");
  }

  spawnPulse(forcedTarget = null) {
    const s = this.state;
    const cfg = s.cfg;
    const travel = Math.max(1.45, cfg.travelTime * (cfg.baseBpm / s.bpm));

    const allowWave = s.totalHits >= 4 || s.phase >= 2 || s.level > 1;
    const waveChance = s.phase === 3 ? 0.36 : 0.25;
    const isWave = allowWave && Math.random() < waveChance;

    const target = forcedTarget !== null ? forcedTarget : 0.1 + Math.random() * 0.8;

    if (isWave) {
      const beatSec = 60 / s.bpm;
      const duration = beatSec * (2 + Math.floor(Math.random() * 2));
      const waveAmp = 0.08 + Math.random() * 0.1;
      s.pulses.push(
        new PulseNode({
          type: "wave",
          target: Math.max(0.2, Math.min(0.8, target)),
          travelTime: travel,
          duration,
          waveAmp,
          waveFreq: 1 + Math.random() * 0.8
        })
      );
      s.spawnBeatCooldown = Math.ceil(duration / beatSec) + 2;
    } else {
      s.pulses.push(
        new PulseNode({
          type: "single",
          target,
          travelTime: travel
        })
      );
      s.spawnBeatCooldown = s.bpm > 118 ? 1.5 : 2;
    }
  }

  spawnCuckooEvent() {
    const s = this.state;
    if (s.cuckoo && !s.cuckoo.resolved) return;

    // Pick a crisp target noticeably offset from the current dial
    let target = 0.18 + Math.random() * 0.64;
    if (Math.abs(target - s.dial) < 0.18) {
      target = s.dial > 0.5 ? s.dial - 0.32 : s.dial + 0.32;
    }
    target = Math.max(0.12, Math.min(0.88, target));

    s.cuckoo = new CuckooEvent(target, s.cfg.cuckooWindow, s.hoursWound);
    s.shake = Math.max(s.shake, 4);
    this.audio.playCuckooCall(0.9 + target * 0.25);

    const L = this.renderer.layout;
    if (L) {
      const bx = L.clock.cuckooBox.x + L.clock.cuckooBox.w * 0.5;
      const by = L.clock.cuckooBox.y + L.clock.cuckooBox.h * 0.5;
      this.spawnBurst(bx, by, "#ffd646", 16);
      s.floatingTexts.push(new FloatingText(bx, by - 14, "CUCKOO!", "#ffd646", 1.15));
    }
  }

  triggerChimeStrike() {
    const s = this.state;
    const L = this.renderer.layout;

    // In Free-Tune Bench mode, pressing Space/Chime pops out a playful cuckoo note!
    if (s.sandbox) {
      s.cuckoosCaught += 1;
      this.audio.playCuckooCall(0.78 + s.dial * 0.45);
      if (L) {
        const bx = L.clock.cuckooBox.x + L.clock.cuckooBox.w * 0.5;
        const by = L.clock.cuckooBox.y + L.clock.cuckooBox.h * 0.5;
        s.cuckoo = new CuckooEvent(s.dial, 1.1, s.cuckoosCaught);
        s.cuckoo.resolved = true;
        s.cuckoo.succeeded = true;
        s.cuckoo.doorOpen = 1;
        s.cuckoo.birdExtend = 1;
        this.spawnBurst(bx, by, "#46f0c8", 12);
        s.floatingTexts.push(new FloatingText(bx, by, `${Math.round(s.currentFreq)} Hz`, "#46f0c8", 1));
      }
      return;
    }

    const ev = s.cuckoo;
    if (!ev || ev.resolved) {
      // In Level 1 Beginner Attic, Space/Chime snaps the balance if already inside target zone
      if (s.beginner && s.beginner.active && s.beginner.inZone) {
        this.completeBeginnerStep();
        return;
      }
      // Harmless chime tap outside cuckoo window
      this.audio.playTick(false);
      return;
    }

    const err = Math.abs(s.dial - ev.target);
    const tol = s.cfg.tunedTol * 1.25;
    const bx = L ? L.clock.cuckooBox.x + L.clock.cuckooBox.w * 0.5 : 150;
    const by = L ? L.clock.cuckooBox.y + L.clock.cuckooBox.h * 0.5 : 120;

    if (err <= tol) {
      ev.resolved = true;
      ev.succeeded = true;
      s.cuckoosCaught += 1;
      this.incrementCombo(3);
      const pts = 450 * s.comboMultiplier;
      s.score += pts;
      s.overload = Math.max(0, s.overload - 22);
      s.levelTimer = Math.min(s.levelMaxTime, s.levelTimer + 5.0);
      s.shake = Math.max(s.shake, 5);
      this.audio.playChimeSuccess();
      this.spawnBurst(bx, by, "#ffd646", 24);
      s.floatingTexts.push(new FloatingText(bx, by - 10, `CHIME +${pts}`, "#ffd646", 1.25));
    } else {
      // Mistuned chime strike: inform player cleanly
      this.audio.playMiss();
      s.shake = Math.max(s.shake, 3);
      s.floatingTexts.push(
        new FloatingText(bx, by - 10, `TUNE ${(ev.target * 10).toFixed(1)}kΩ!`, "#ff7b2e", 1)
      );
    }
  }

  incrementCombo(amount = 1) {
    const s = this.state;
    s.combo += amount;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.comboMultiplier = Math.min(8, 1 + Math.floor(s.combo / 4));
  }

  resetCombo() {
    this.state.combo = 0;
    this.state.comboMultiplier = 1;
  }

  advanceHourWinding() {
    const s = this.state;
    s.pulsesInHour += 1;
    s.phase = Math.min(s.phasesPerLevel, 1 + Math.floor(s.pulsesInHour / 4));
    if (s.pulsesInHour >= 12) {
      s.pulsesInHour = 0;
      s.hoursWound += 1;
      s.level += 1;
      s.phase = 1;
      s.levelMaxTime = 60;
      s.levelTimer = s.levelMaxTime;
      s.bpm = Math.min(s.cfg.maxBpm, s.cfg.baseBpm + s.hoursWound * 6);
      this.spawnCuckooEvent();
    }
  }

  completeBeginnerStep() {
    const s = this.state;
    const b = s.beginner;
    const targetObj = b.targets[b.stepIndex];
    if (!targetObj) return;

    this.incrementCombo(1);
    s.exactCount += 1;
    s.totalHits += 1;
    s.totalResolved += 1;
    const pts = 200 * s.comboMultiplier;
    s.score += pts;
    s.overload = Math.max(0, s.overload - 8);
    s.levelTimer = Math.min(s.levelMaxTime, s.levelTimer + 2.5);
    this.audio.playLock("exact", s.dial);

    const L = this.renderer.layout;
    if (L) {
      const cx = L.scope.x + L.scope.w * 0.5;
      const cy = L.scope.y + L.scope.h * 0.55;
      this.spawnBurst(L.scope.x + L.scope.w * 0.2, cy, "#ffae34", 12);
      this.spawnBurst(L.scope.x + L.scope.w * 0.8, cy, "#46f0c8", 12);
      s.floatingTexts.push(new FloatingText(cx, cy - 20, `BALANCED +${pts}`, "#46f0c8", 1.15));
    }

    b.stepIndex += 1;
    b.holdProgress = 0;
    b.inZone = false;

    // 2 targets per phase -> advance Phase 1 -> 2 -> 3, then Level 2
    s.pulsesInHour = Math.min(12, b.stepIndex * 2);
    s.phase = Math.min(s.phasesPerLevel, 1 + Math.floor(b.stepIndex / 2));

    if (b.stepIndex >= b.totalSteps) {
      b.active = false;
      s.pulsesInHour = 0;
      s.hoursWound += 1;
      s.level = 2;
      s.phase = 1;
      s.levelMaxTime = 60;
      s.levelTimer = s.levelMaxTime;
      s.spawnBeatCooldown = 2;
      this.audio.playChimeSuccess();
      this.spawnCuckooEvent();
      if (L) {
        s.floatingTexts.push(
          new FloatingText(L.scope.x + L.scope.w * 0.5, L.scope.y + 34, "LEVEL 2: HARMONIC ESCAPEMENT!", "#ffd646", 1.2)
        );
      }
    }
  }

  updateBeginnerBalancing(dt) {
    const s = this.state;
    const b = s.beginner;
    const current = b.targets[b.stepIndex];
    if (!current) return { activeWaveHolding: false, activeWaveError: 0 };

    const targetDiv = calculateVoltageDivision(
      current.dialTarget,
      s.supplyVoltage,
      s.totalResistanceKOhm
    );
    const errA = Math.abs(s.motorAVoltage - targetDiv.voltageA);
    const errB = Math.abs(s.motorBVoltage - targetDiv.voltageB);
    const maxVErr = Math.max(errA, errB);
    const normErr = maxVErr / s.supplyVoltage;

    b.inZone = errA <= b.voltageTol && errB <= b.voltageTol;

    if (b.inZone) {
      // Award immediate tolerance-entry points once per target
      if (!current.entryAwarded) {
        current.entryAwarded = true;
        const entryPts = 50 * s.comboMultiplier;
        s.score += entryPts;
        this.audio.playLock("tuned", s.dial);
        const L = this.renderer.layout;
        if (L) {
          const cx = L.scope.x + L.scope.w * 0.5;
          const cy = L.scope.y + L.scope.h * 0.5;
          s.floatingTexts.push(new FloatingText(cx, cy - 30, `IN TOLERANCE +${entryPts}`, "#ffd66b", 0.95));
        }
      }

      b.holdProgress = Math.min(1, b.holdProgress + dt / b.holdRequired);
      if (b.holdProgress >= 1) {
        this.completeBeginnerStep();
      }
      return { activeWaveHolding: true, activeWaveError: normErr };
    }

    b.holdProgress = Math.max(0, b.holdProgress - dt * 1.4);
    return { activeWaveHolding: false, activeWaveError: normErr };
  }

  spawnBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.state.particles.push(
        new Particle(
          x,
          y,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 35,
          color,
          2 + Math.random() * 3,
          0.35 + Math.random() * 0.45
        )
      );
    }
  }

  getScopePoint(targetVal) {
    const L = this.renderer.layout;
    if (!L) return { x: 200, y: 150 };
    const { gateX, y, h } = L.scope;
    const padY = 18;
    const plotH = h - padY * 2;
    return {
      x: gateX,
      y: y + padY + (1 - targetVal) * plotH
    };
  }

  updateAnimations(dt) {
    const s = this.state;
    s.time += dt;
    s.shake = Math.max(0, s.shake - dt * 18);

    for (const pt of s.particles) pt.update(dt);
    s.particles = s.particles.filter((pt) => pt.life > 0);

    for (const ft of s.floatingTexts) ft.update(dt);
    s.floatingTexts = s.floatingTexts.filter((ft) => ft.life > 0);
  }

  /**
   * Resolves gate-crossing collisions for discrete pulses and continuous
   * envelope tracking collisions for sustained harmonic wave ribbons.
   * @returns {{ activeWaveHolding: boolean, activeWaveError: number }}
   */
  checkCollisions(dt) {
    const s = this.state;
    let activeWaveHolding = false;
    let activeWaveError = 0;

    for (const p of s.pulses) {
      p.elapsed += dt;

      if (p.type === "single" && !p.resolved) {
        if (p.headProgress >= 1.0) {
          p.resolved = true;
          s.totalResolved += 1;
          const err = Math.abs(s.dial - p.target);
          const pos = this.getScopePoint(p.target);

          if (err <= s.cfg.exactTol) {
            s.exactCount += 1;
            s.totalHits += 1;
            this.incrementCombo(1);
            const pts = 150 * s.comboMultiplier;
            s.score += pts;
            s.overload = Math.max(0, s.overload - s.cfg.heatCoolExact);
            s.levelTimer = Math.min(s.levelMaxTime, s.levelTimer + 0.8);
            this.advanceHourWinding();
            this.audio.playLock("exact", s.dial);
            this.spawnBurst(pos.x, pos.y, "#46f0c8", 16);
            s.floatingTexts.push(new FloatingText(pos.x + 28, pos.y - 8, `EXACT +${pts}`, "#46f0c8", 1.05));
          } else if (err <= s.cfg.tunedTol) {
            s.totalHits += 1;
            this.incrementCombo(1);
            const pts = 90 * s.comboMultiplier;
            s.score += pts;
            s.overload = Math.max(0, s.overload - s.cfg.heatCoolExact * 0.45);
            this.advanceHourWinding();
            this.audio.playLock("tuned", s.dial);
            this.spawnBurst(pos.x, pos.y, "#ffae34", 10);
            s.floatingTexts.push(new FloatingText(pos.x + 24, pos.y - 8, `TUNED +${pts}`, "#ffae34", 0.95));
          } else if (err <= s.cfg.driftTol) {
            s.totalHits += 1;
            this.resetCombo();
            s.score += 35;
            this.advanceHourWinding();
            this.audio.playLock("drift", s.dial);
            s.floatingTexts.push(new FloatingText(pos.x + 20, pos.y - 8, "DRIFT +35", "#d9c7a6", 0.85));
          } else {
            p.failed = true;
            this.resetCombo();
            s.overload = Math.min(100, s.overload + s.cfg.heatPerMiss);
            s.shake = Math.max(s.shake, 5.5);
            this.audio.playMiss();
            this.spawnBurst(pos.x, pos.y, "#ff4e3a", 12);
            s.floatingTexts.push(new FloatingText(pos.x + 22, pos.y - 8, "MISS!", "#ff4e3a", 1.05));
          }
        }
      } else if (p.type === "wave" && !p.resolved) {
        if (p.headProgress >= 1.0 && p.tailProgress <= 1.0) {
          p.inGate = true;
          const gateTarget = p.currentGateTarget();
          const err = Math.abs(s.dial - gateTarget);
          const waveTol = s.cfg.tunedTol * 1.25;

          if (err <= waveTol) {
            p.holding = true;
            p.holdTime += dt;
            s.score += 180 * s.comboMultiplier * dt;
            s.overload = Math.max(0, s.overload - 4.5 * dt);
            activeWaveHolding = true;
            activeWaveError = err;

            if (Math.random() < dt * 18) {
              const pos = this.getScopePoint(gateTarget);
              this.spawnBurst(pos.x, pos.y, "#46f0c8", 2);
            }
          } else {
            p.holding = false;
            s.overload = Math.min(100, s.overload + 11 * dt);
            activeWaveHolding = true;
            activeWaveError = err;
          }
        } else if (p.tailProgress > 1.0) {
          p.inGate = false;
          p.holding = false;
          p.resolved = true;
          s.totalResolved += 1;

          const ratio = p.duration > 0 ? p.holdTime / p.duration : 0;
          const pos = this.getScopePoint(s.dial);
          if (ratio >= 0.55) {
            s.totalHits += 1;
            if (ratio >= 0.85) s.exactCount += 1;
            this.incrementCombo(2);
            const pts = 220 * s.comboMultiplier;
            s.score += pts;
            s.overload = Math.max(0, s.overload - 8);
            this.advanceHourWinding();
            this.audio.playLock("exact", s.dial);
            this.spawnBurst(pos.x, pos.y, "#46f0c8", 18);
            s.floatingTexts.push(new FloatingText(pos.x + 30, pos.y - 10, `WAVE +${pts}`, "#46f0c8", 1.1));
          } else {
            p.failed = true;
            this.resetCombo();
            s.overload = Math.min(100, s.overload + s.cfg.heatPerMiss * 0.8);
            this.audio.playMiss();
            s.floatingTexts.push(new FloatingText(pos.x + 26, pos.y - 10, "WAVE LOST", "#ff4e3a", 1));
          }
        }
      }
    }

    // Prune resolved / off-screen pulses
    s.pulses = s.pulses.filter((p) => {
      if (p.type === "single") return !p.resolved || p.headProgress < 1.25;
      return p.tailProgress < 1.2;
    });

    return { activeWaveHolding, activeWaveError };
  }

  update(dt) {
    const s = this.state;
    this.updateAnimations(dt);

    // Keyboard wiper & dial movement (Arrow keys or A/D)
    let dir = 0;
    if (this.keys.has("ArrowLeft") || this.keys.has("ArrowDown") || this.keys.has("KeyA")) dir -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("ArrowUp") || this.keys.has("KeyD")) dir += 1;
    if (dir !== 0) {
      const speed = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") ? 0.2 : 0.65;
      this.adjustDial(dir * speed * dt);
    }

    // Beat clock & pendulum oscillation
    const beatsPerSec = s.bpm / 60;
    const prevBeatFloor = Math.floor(s.beatPhase);
    s.beatPhase += dt * beatsPerSec;
    const curBeatFloor = Math.floor(s.beatPhase);

    s.gearAngle += dt * (0.4 + s.comboMultiplier * 0.16);

    if (curBeatFloor > prevBeatFloor) {
      s.beatIndex += 1;
      this.audio.playTick(s.beatIndex % 2 === 1);

      if (!s.sandbox && !s.beginner.active) {
        s.spawnBeatCooldown -= 1;
        if (s.spawnBeatCooldown <= 0) {
          this.spawnPulse();
        }
      }
    }

    // Update Cuckoo Event animation & timer
    if (s.cuckoo) {
      const ev = s.cuckoo;
      if (!ev.resolved) {
        ev.doorOpen = Math.min(1, ev.doorOpen + dt * 6);
        ev.birdExtend = Math.min(1, ev.birdExtend + dt * 5);
        ev.remaining -= dt;

        if (!s.sandbox && ev.remaining <= 0) {
          ev.resolved = true;
          ev.succeeded = false;
          this.resetCombo();
          s.overload = Math.min(100, s.overload + 18);
          s.shake = Math.max(s.shake, 6);
          this.audio.playMiss();

          const L = this.renderer.layout;
          if (L) {
            const bx = L.clock.cuckooBox.x + L.clock.cuckooBox.w * 0.5;
            const by = L.clock.cuckooBox.y + L.clock.cuckooBox.h * 0.5;
            s.floatingTexts.push(new FloatingText(bx, by, "CUCKOO MISSED!", "#ff4e3a", 1.1));
          }
        }
      } else {
        ev.birdExtend = Math.max(0, ev.birdExtend - dt * 4);
        ev.doorOpen = Math.max(0, ev.doorOpen - dt * 3.5);
        if (ev.doorOpen <= 0.01) {
          s.cuckoo = null;
        }
      }
    }

    // Level 1 Beginner Attic uses stationary two-node voltage balancing; Level 2+ uses moving signals
    let activeWaveHolding = false;
    let activeWaveError = 0;
    if (!s.sandbox && s.beginner.active) {
      const bal = this.updateBeginnerBalancing(dt);
      activeWaveHolding = bal.activeWaveHolding;
      activeWaveError = bal.activeWaveError;
    } else {
      const col = this.checkCollisions(dt);
      activeWaveHolding = col.activeWaveHolding;
      activeWaveError = col.activeWaveError;
    }

    // Continuous audio hum during active wave, beginner lock hold, or Free-Tune Bench
    if (s.sandbox) {
      this.audio.updateResonance(true, s.dial, 0);
    } else {
      this.audio.updateResonance(activeWaveHolding, s.dial, activeWaveError);
    }

    // Countdown timer & exact series voltage division telemetry for Motor A / Motor B
    if (!s.sandbox) {
      s.levelTimer = Math.max(0, s.levelTimer - dt);
    }
    const div = calculateVoltageDivision(s.dial, s.supplyVoltage, s.totalResistanceKOhm);
    s.voltageDivision = div;
    s.motorAVoltage = div.voltageA;
    s.motorBVoltage = div.voltageB;

    // Spin Motor A and Motor B rotors proportionally to their live voltages
    s.beginner.motorAAngle += dt * (0.6 + s.motorAVoltage * 0.65);
    s.beginner.motorBAngle += dt * (0.6 + s.motorBVoltage * 0.65);

    // Check Game Over
    if (!s.sandbox && s.overload >= 100) {
      this.triggerGameOver();
    } else if (!s.sandbox && s.levelTimer <= 0) {
      this.triggerGameOver(
        `Calibration countdown expired on Level ${s.level} (Phase ${s.phase}) before completing the hour.`
      );
    }
  }

  loop(timestamp) {
    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (this.mode === "playing") {
      this.update(dt);
    } else if (this.mode === "menu") {
      // Gentle idle animation behind the start menu
      this.state.time += dt;
      this.state.beatPhase += dt * (this.state.bpm / 60);
      this.state.gearAngle += dt * 0.35;
    } else if (this.mode === "gameover") {
      // Let final burst particles & shake settle smoothly
      this.updateAnimations(dt);
    }

    this.renderer.render(this.state);
    requestAnimationFrame((ts) => this.loop(ts));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.g1068Game = new CuckooPotentiometerGame();
});
