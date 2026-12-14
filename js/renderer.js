/**
 * HTML5 Canvas renderer for the G1068 Cuckoo Potentiometer instrument.
 * Draws the walnut & brass chassis, clockwork gears, pendulum, pop-out cuckoo bird,
 * CRT phosphor oscilloscope, rotary potentiometer knob, and vacuum tube heat gauge.
 */
class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.layout = null;
    this.background = typeof AtticBackground === "function" ? new AtticBackground() : null;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.layout = this.computeLayout(this.width, this.height);
    return this.layout;
  }

  computeLayout(w, h) {
    let chassis;
    if (w >= 960 && h >= 580) {
      const cw = Math.min(w * 0.78, 1040);
      const ch = Math.min(h * 0.80, 660);
      chassis = {
        x: Math.round((w - cw) * 0.5),
        y: Math.round((h - ch) * 0.68),
        w: Math.round(cw),
        h: Math.round(ch)
      };
    } else {
      const pad = Math.max(10, Math.min(26, Math.min(w, h) * 0.032));
      chassis = {
        x: pad,
        y: pad,
        w: w - pad * 2,
        h: h - pad * 2
      };
    }

    const innerPad = Math.max(14, Math.min(24, chassis.w * 0.022));
    const inner = {
      x: chassis.x + innerPad,
      y: chassis.y + innerPad,
      w: chassis.w - innerPad * 2,
      h: chassis.h - innerPad * 2
    };

    const isCompact = w < 760;
    const useTwoRowHud = isCompact || inner.w < 640;
    const headerH = useTwoRowHud ? 98 : Math.max(60, Math.min(72, inner.h * 0.125));
    const contentTop = inner.y + headerH + 10;
    const contentH = inner.h - headerH - 10;

    if (isCompact) {
      const scopeH = Math.max(124, contentH * 0.34);
      const clockAreaH = contentH * 0.30;
      const dialAreaH = contentH - scopeH - clockAreaH - 16;

      const scope = {
        x: inner.x,
        y: contentTop,
        w: inner.w,
        h: scopeH,
        gateX: inner.x + Math.max(54, inner.w * 0.16)
      };

      const clockR = Math.max(40, Math.min(clockAreaH * 0.42, inner.w * 0.18));
      const clock = {
        cx: inner.x + clockR + 22,
        cy: contentTop + scopeH + 8 + clockAreaH * 0.52,
        r: clockR,
        area: {
          x: inner.x,
          y: contentTop + scopeH + 8,
          w: inner.w,
          h: clockAreaH
        }
      };
      clock.cuckooBox = {
        x: clock.cx + clockR + 18,
        y: clock.area.y + 8,
        w: Math.min(130, inner.w - (clock.cx - inner.x) - clockR - 26),
        h: Math.max(66, clockAreaH * 0.52)
      };
      clock.chimeBtn = {
        x: clock.cuckooBox.x,
        y: clock.cuckooBox.y + clock.cuckooBox.h + 8,
        w: clock.cuckooBox.w,
        h: Math.max(30, clockAreaH - clock.cuckooBox.h - 22)
      };

      const dialY = contentTop + scopeH + clockAreaH + 16;
      const dialR = Math.max(40, Math.min((dialAreaH - 76) * 0.5, inner.w * 0.24));
      const dial = {
        cx: inner.x + inner.w * 0.42,
        cy: dialY + dialAreaH * 0.48,
        r: dialR
      };
      const tube = {
        x: Math.min(inner.x + inner.w - 58, dial.cx + dialR + 28),
        y: dialY + 12,
        w: 44,
        h: Math.max(72, dialAreaH - 38)
      };

      const wiperBarPad = Math.max(26, scope.w * 0.1);
      const wiperTrack = {
        x: scope.x + wiperBarPad,
        y: scope.y + scope.h - 38,
        w: scope.w - wiperBarPad * 2,
        h: 16
      };

      return { chassis, inner, headerH, useTwoRowHud, scope, wiperTrack, clock, dial, tube, isCompact };
    }

    // Desktop / Landscape Console Layout
    const leftW = Math.max(230, Math.min(340, inner.w * 0.31));
    const gap = 18;
    const rightX = inner.x + leftW + gap;
    const rightW = inner.w - leftW - gap;

    const scopeH = Math.max(170, Math.min(contentH * 0.47, 320));
    const scope = {
      x: rightX,
      y: contentTop,
      w: rightW,
      h: scopeH,
      gateX: rightX + Math.max(68, rightW * 0.16)
    };

    const bottomY = contentTop + scopeH + 14;
    const bottomH = contentH - scopeH - 14;

    const dialR = Math.max(48, Math.min((bottomH - 84) * 0.5, rightW * 0.26, 126));
    const tubeW = 54;
    const dial = {
      cx: rightX + Math.max(dialR + 48, (rightW - tubeW - 32) * 0.48),
      cy: bottomY + (bottomH - 8) * 0.5,
      r: dialR
    };

    const tube = {
      x: Math.min(rightX + rightW - tubeW - 14, dial.cx + dialR + 48),
      y: bottomY + 14,
      w: tubeW,
      h: Math.max(100, bottomH - 44)
    };

    const clockArea = {
      x: inner.x,
      y: contentTop,
      w: leftW,
      h: contentH
    };

    const cuckooH = Math.max(88, Math.min(116, contentH * 0.22));
    const cuckooBox = {
      x: clockArea.x + clockArea.w * 0.16,
      y: clockArea.y + 12,
      w: clockArea.w * 0.68,
      h: cuckooH
    };

    const clockR = Math.max(58, Math.min(leftW * 0.36, (contentH - cuckooH) * 0.27, 108));
    const clock = {
      cx: clockArea.x + leftW * 0.5,
      cy: cuckooBox.y + cuckooBox.h + clockR + 24,
      r: clockR,
      area: clockArea,
      cuckooBox,
      chimeBtn: {
        x: clockArea.x + leftW * 0.14,
        y: clockArea.y + contentH - 56,
        w: clockArea.w * 0.72,
        h: 44
      }
    };

    const wiperBarPad = Math.max(32, scope.w * 0.1);
    const wiperTrack = {
      x: scope.x + wiperBarPad,
      y: scope.y + scope.h - 42,
      w: scope.w - wiperBarPad * 2,
      h: 18
    };

    return { chassis, inner, headerH, useTwoRowHud, scope, wiperTrack, clock, dial, tube, isCompact };
  }

  render(state) {
    const ctx = this.ctx;
    const L = this.layout;
    if (!L) return;

    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    // Antique clockmaker attic backdrop (woodwork, gears, pendulums, cuckoo clocks)
    if (this.background) {
      this.background.render(ctx, this.width, this.height, this.dpr, state, L);
    }

    // Subtle shake on overload / cuckoo snap
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }

    this.drawChassis(ctx, L, state);
    this.drawHeaderHUD(ctx, L, state);
    this.drawClockModule(ctx, L, state);
    if (!state.sandbox && state.beginner && state.beginner.active) {
      this.drawBeginnerAtticCircuit(ctx, L, state);
    } else {
      this.drawOscilloscope(ctx, L, state);
    }
    this.drawPotentiometer(ctx, L, state);
    this.drawVacuumTube(ctx, L, state);
    this.drawParticlesAndText(ctx, state);

    ctx.restore();
  }

  roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  drawScrew(ctx, x, y, r = 5.5) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
    g.addColorStop(0, "#f2d68d");
    g.addColorStop(0.7, "#a67d34");
    g.addColorStop(1, "#4e3916");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#2b1f0b";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - r * 0.55, y - r * 0.35);
    ctx.lineTo(x + r * 0.55, y + r * 0.35);
    ctx.strokeStyle = "#2b1f0b";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  drawChassis(ctx, L) {
    const { x, y, w, h } = L.chassis;

    // Outer walnut cabinet
    this.roundRectPath(ctx, x, y, w, h, 14);
    const wood = ctx.createLinearGradient(x, y, x, y + h);
    wood.addColorStop(0, "#543624");
    wood.addColorStop(0.5, "#362216");
    wood.addColorStop(1, "#21130c");
    ctx.fillStyle = wood;
    ctx.fill();

    // Fine walnut wood-grain lines along outer frame
    ctx.save();
    this.roundRectPath(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.strokeStyle = "rgba(18, 9, 4, 0.34)";
    ctx.lineWidth = 1.2;
    for (let gy = y + 4; gy < y + h; gy += 7) {
      ctx.beginPath();
      for (let gx = x; gx <= x + w; gx += 28) {
        const wave = Math.sin(gx * 0.02 + gy * 0.13) * 1.8;
        if (gx === x) ctx.moveTo(gx, gy + wave);
        else ctx.lineTo(gx, gy + wave);
      }
      ctx.stroke();
    }
    ctx.restore();

    this.roundRectPath(ctx, x, y, w, h, 14);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#7a5337";
    ctx.stroke();

    // Inner dark brushed-steel & brass faceplate
    const { x: ix, y: iy, w: iw, h: ih } = L.inner;
    this.roundRectPath(ctx, ix, iy, iw, ih, 9);
    const plate = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    plate.addColorStop(0, "#231e19");
    plate.addColorStop(0.5, "#191511");
    plate.addColorStop(1, "#120f0c");
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#8a6729";
    ctx.stroke();

    // Subtle brushed horizontal texture lines
    ctx.save();
    this.roundRectPath(ctx, ix, iy, iw, ih, 9);
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 224, 165, 0.02)";
    ctx.lineWidth = 1;
    for (let ly = iy; ly < iy + ih; ly += 6) {
      ctx.beginPath();
      ctx.moveTo(ix, ly);
      ctx.lineTo(ix + iw, ly);
      ctx.stroke();
    }
    ctx.restore();

    // Corner brass screws
    const sOff = 12;
    this.drawScrew(ctx, ix + sOff, iy + sOff);
    this.drawScrew(ctx, ix + iw - sOff, iy + sOff);
    this.drawScrew(ctx, ix + sOff, iy + ih - sOff);
    this.drawScrew(ctx, ix + iw - sOff, iy + ih - sOff);
  }

  formatTimer(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  drawHeaderHUD(ctx, L, state) {
    const { x, y, w } = L.inner;
    const h = L.headerH;
    const hudX = x + 22;
    const hudY = y + 4;
    const hudW = w - 44;
    const hudH = h - 6;

    // Outer recessed instrument bezel
    this.roundRectPath(ctx, hudX, hudY, hudW, hudH, 7);
    const bezelGrad = ctx.createLinearGradient(hudX, hudY, hudX, hudY + hudH);
    bezelGrad.addColorStop(0, "rgba(18, 13, 9, 0.9)");
    bezelGrad.addColorStop(1, "rgba(9, 7, 5, 0.92)");
    ctx.fillStyle = bezelGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 166, 74, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const timerPct = state.sandbox ? 1 : Math.max(0, Math.min(1, state.levelTimer / state.levelMaxTime));
    const timerColor = state.sandbox
      ? "#46f0c8"
      : state.levelTimer <= 10
      ? "#ff5340"
      : state.levelTimer <= 20
      ? "#ffae34"
      : "#46f0c8";

    const div = state.voltageDivision || calculateVoltageDivision(state.dial, 12.0, 10.0);
    const motorAPct = div.shareA;
    const motorBPct = div.shareB;

    const cells = [
      {
        label: "LEVEL",
        val: state.sandbox ? "FREE" : `LV ${state.level}`,
        color: "#f2cf7e"
      },
      {
        label: "PHASE",
        val: state.sandbox ? "BENCH" : `${state.phase} / ${state.phasesPerLevel}`,
        color: "#f4ebd9",
        pips: state.sandbox ? 0 : state.phase,
        totalPips: state.phasesPerLevel
      },
      {
        label: "SCORE",
        val: `${Math.floor(state.score).toLocaleString()}`,
        color: "#ffd66b"
      },
      {
        label: "TIMER",
        val: state.sandbox ? "∞" : this.formatTimer(state.levelTimer),
        color: timerColor,
        barPct: timerPct,
        barColor: timerColor
      },
      {
        label: "COMBO",
        val: `${state.combo} (x${state.comboMultiplier})`,
        color: state.combo >= 8 ? "#46f0c8" : state.combo >= 4 ? "#ffae34" : "#e6d8be"
      },
      {
        label: "MOTOR A",
        val: `${div.voltageA.toFixed(2)}V`,
        subVal: `${Math.round(div.pctA)}%`,
        color: "#ffae34",
        barPct: motorAPct,
        barColor: "#ffae34"
      },
      {
        label: "MOTOR B",
        val: `${div.voltageB.toFixed(2)}V`,
        subVal: `${Math.round(div.pctB)}%`,
        color: "#46f0c8",
        barPct: motorBPct,
        barColor: "#46f0c8"
      }
    ];

    const pad = 5;
    const drawCard = (c, cx, cy, cw, ch) => {
      this.roundRectPath(ctx, cx, cy, cw, ch, 5);
      ctx.fillStyle = "rgba(255, 240, 210, 0.035)";
      ctx.fill();
      ctx.strokeStyle = "rgba(212, 166, 74, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const midX = cx + cw * 0.5;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Label
      ctx.font = `700 ${L.useTwoRowHud ? 9 : 9.5}px "Consolas", "Courier New", monospace`;
      ctx.fillStyle = "#a39277";
      ctx.fillText(c.label, midX, cy + ch * 0.24);

      // Value (with optional share percentage on wide cards)
      const valFontSize = L.useTwoRowHud ? 13 : cw < 105 ? 13.5 : 15;
      ctx.font = `700 ${valFontSize}px "Consolas", "Courier New", monospace`;
      ctx.fillStyle = c.color;
      const displayText = c.subVal && cw >= 112 ? `${c.val} ${c.subVal}` : c.val;
      ctx.fillText(displayText, midX, cy + ch * (c.barPct !== undefined || c.pips ? 0.57 : 0.65));

      // Optional phase pips
      if (c.totalPips) {
        const pipGap = 11;
        const startX = midX - ((c.totalPips - 1) * pipGap) * 0.5;
        const pipY = cy + ch * 0.83;
        for (let i = 1; i <= c.totalPips; i++) {
          ctx.beginPath();
          ctx.arc(startX + (i - 1) * pipGap, pipY, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = i <= c.pips ? "#46f0c8" : "rgba(255, 255, 255, 0.14)";
          ctx.fill();
        }
      }

      // Optional progress / voltage meter bar
      if (c.barPct !== undefined) {
        const bw = Math.max(24, cw - 14);
        const bx = midX - bw * 0.5;
        const by = cy + ch - 7;
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(bx, by, bw, 3.2);
        ctx.fillStyle = c.barColor;
        ctx.fillRect(bx, by, bw * c.barPct, 3.2);
      }
    };

    if (L.useTwoRowHud) {
      const rowGap = 4;
      const rowH = (hudH - pad * 2 - rowGap) * 0.5;
      const topRow = cells.slice(0, 4);
      const botRow = cells.slice(4);

      const topW = (hudW - pad * 2 - rowGap * (topRow.length - 1)) / topRow.length;
      topRow.forEach((c, idx) => {
        drawCard(c, hudX + pad + idx * (topW + rowGap), hudY + pad, topW, rowH);
      });

      const botW = (hudW - pad * 2 - rowGap * (botRow.length - 1)) / botRow.length;
      botRow.forEach((c, idx) => {
        drawCard(c, hudX + pad + idx * (botW + rowGap), hudY + pad + rowH + rowGap, botW, rowH);
      });
    } else {
      const gap = 5;
      const cardW = (hudW - pad * 2 - gap * (cells.length - 1)) / cells.length;
      const cardH = hudH - pad * 2;
      cells.forEach((c, idx) => {
        drawCard(c, hudX + pad + idx * (cardW + gap), hudY + pad, cardW, cardH);
      });
    }
  }

  drawClockModule(ctx, L, state) {
    const { area, cx, cy, r, cuckooBox, chimeBtn } = L.clock;

    // Recessed oak & brass clock housing
    this.roundRectPath(ctx, area.x, area.y, area.w, area.h, 8);
    ctx.fillStyle = "#17110c";
    ctx.fill();
    ctx.strokeStyle = "#5c4322";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Decorative exposed gears behind clockface
    if (!L.isCompact) {
      this.drawGear(ctx, cx - r * 0.72, cy + r * 0.76, r * 0.42, 12, state.gearAngle * 0.85, "#6b5022");
      this.drawGear(ctx, cx + r * 0.72, cy + r * 0.72, r * 0.34, 10, -state.gearAngle * 1.1, "#85642c");

      // Swinging brass pendulum below clock
      const pivotY = cy + r * 0.45;
      const availPend = chimeBtn.y - (cy + r + 24);
      const pendLen = Math.min(95, (cy + r - pivotY) + Math.max(18, availPend));
      if (availPend >= 18) {
        const swing = Math.sin(state.beatPhase * Math.PI) * 0.34;
        const bobX = cx + Math.sin(swing) * pendLen;
        const bobY = pivotY + Math.cos(swing) * pendLen;

        ctx.beginPath();
        ctx.moveTo(cx, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.strokeStyle = "#b58b3d";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bobX, bobY, 13, 0, Math.PI * 2);
        const bobG = ctx.createRadialGradient(bobX - 4, bobY - 4, 2, bobX, bobY, 13);
        bobG.addColorStop(0, "#ffe49e");
        bobG.addColorStop(0.7, "#c9963b");
        bobG.addColorStop(1, "#664918");
        ctx.fillStyle = bobG;
        ctx.fill();
        ctx.strokeStyle = "#2b1d08";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Cuckoo House Doorway
    this.drawCuckooHouse(ctx, cuckooBox, state);

    // Brass Clock Dial
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    const bezel = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bezel.addColorStop(0, "#f2cf7e");
    bezel.addColorStop(0.5, "#b3832e");
    bezel.addColorStop(1, "#694a17");
    ctx.fillStyle = bezel;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#efe2c8";
    ctx.fill();
    ctx.strokeStyle = "#3a2912";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Winding progress ring inside clockface (0..12 pulses per hour)
    const windFrac = state.pulsesInHour / 12;
    if (windFrac > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 7, -Math.PI / 2, -Math.PI / 2 + windFrac * Math.PI * 2);
      ctx.strokeStyle = "rgba(70, 200, 165, 0.55)";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Hour tick marks & numerals
    const numerals = ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
    ctx.fillStyle = "#291b0e";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.max(10, Math.round(r * 0.16))}px "Georgia", serif`;

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const tx1 = cx + Math.cos(ang) * (r - 5);
      const ty1 = cy + Math.sin(ang) * (r - 5);
      const tx2 = cx + Math.cos(ang) * (r - 11);
      const ty2 = cy + Math.sin(ang) * (r - 11);
      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.strokeStyle = "#3b2814";
      ctx.lineWidth = 2;
      ctx.stroke();

      const nx = cx + Math.cos(ang) * (r - 22);
      const ny = cy + Math.sin(ang) * (r - 22);
      ctx.fillText(numerals[i], nx, ny);
    }

    // Clock hands (advance with pulses & hours)
    const totalHours = state.hoursWound + windFrac;
    const hourAng = ((totalHours % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAng = windFrac * Math.PI * 2 - Math.PI / 2;

    // Hour hand
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAng) * (r * 0.48), cy + Math.sin(hourAng) * (r * 0.48));
    ctx.strokeStyle = "#1d140c";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.stroke();

    // Minute hand
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * (r * 0.72), cy + Math.sin(minAng) * (r * 0.72));
    ctx.strokeStyle = "#8a291b";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#c9963b";
    ctx.fill();
    ctx.restore();

    // Interactive CHIME Lever / Button
    this.drawChimeButton(ctx, chimeBtn, state);
  }

  drawGear(ctx, cx, cy, r, teeth, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    const outerR = r + 5;
    const innerR = r - 2;
    const steps = teeth * 2;
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * Math.PI * 2;
      const a1 = ((i + 0.5) / steps) * Math.PI * 2;
      const rad = i % 2 === 0 ? outerR : innerR;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rad, Math.sin(a0) * rad);
      else ctx.lineTo(Math.cos(a0) * rad, Math.sin(a0) * rad);
      ctx.lineTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#2b1e0c";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = "#17110c";
    ctx.fill();
    ctx.restore();
  }

  drawCuckooHouse(ctx, box, state) {
    const { x, y, w, h } = box;
    const ev = state.cuckoo;
    const open = ev ? ev.doorOpen : 0;

    // Gables & frame
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 16);
    ctx.lineTo(x + w * 0.5, y - 10);
    ctx.lineTo(x + w + 6, y + 16);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = "#3a2315";
    ctx.fill();
    ctx.strokeStyle = "#8a6729";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dark interior recess
    const doorPad = 10;
    const dx = x + doorPad;
    const dy = y + 16;
    const dw = w - doorPad * 2;
    const dh = h - 22;

    ctx.fillStyle = "#080605";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = "#5b3b23";
    ctx.strokeRect(dx, dy, dw, dh);

    // Mechanical Cuckoo Bird popping out!
    const extend = ev ? ev.birdExtend : 0;
    if (extend > 0.02) {
      const birdX = dx + dw * 0.5;
      const birdY = dy + dh * 0.62 - extend * 6;
      const scale = 0.65 + extend * 0.45;

      // Accordion brass spring arm
      ctx.strokeStyle = "#c9963b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx + dw * 0.5, dy + dh * 0.85);
      ctx.lineTo(birdX, birdY + 8);
      ctx.stroke();

      ctx.save();
      ctx.translate(birdX, birdY);
      ctx.scale(scale, scale);

      // Wing flap
      const flap = Math.sin(state.time * 22) * 0.35;
      ctx.save();
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.ellipse(-8, -2, 12, 6, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = "#c9963b";
      ctx.fill();
      ctx.restore();

      // Body
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#46f0c8";
      ctx.fill();
      ctx.strokeStyle = "#10352d";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.arc(10, -7, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#f2cf7e";
      ctx.fill();

      // Beak (opens when chirping)
      const beakOpen = Math.abs(Math.sin(state.time * 12)) * 4;
      ctx.fillStyle = "#ff7b2e";
      ctx.beginPath();
      ctx.moveTo(16, -9);
      ctx.lineTo(25, -7 - beakOpen * 0.4);
      ctx.lineTo(16, -6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(24, -4 + beakOpen * 0.5);
      ctx.lineTo(16, -3);
      ctx.closePath();
      ctx.fill();

      // Eye
      ctx.beginPath();
      ctx.arc(12, -8, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = "#140e09";
      ctx.fill();
      ctx.restore();

      // Target kΩ callout badge & countdown bar
      if (ev && !ev.resolved) {
        const pct = Math.max(0, ev.remaining / ev.maxTime);
        ctx.fillStyle = "rgba(18, 14, 10, 0.9)";
        this.roundRectPath(ctx, dx - 2, dy - 16, dw + 4, 16, 4);
        ctx.fill();
        ctx.strokeStyle = "#ffae34";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = '700 11px "Consolas", monospace';
        ctx.fillStyle = "#ffe28a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`CUCKOO ${(ev.target * 10).toFixed(1)}kΩ`, dx + dw * 0.5, dy - 8);

        // Timer bar
        ctx.fillStyle = pct > 0.35 ? "#ffae34" : "#ff4e3a";
        ctx.fillRect(dx + 4, dy + dh - 5, (dw - 8) * pct, 3);
      }
    }

    // Hinged Wooden Doors
    const halfW = dw * 0.5;
    const leafW = Math.max(4, halfW * (1 - open * 0.88));
    // Left door
    ctx.fillStyle = "#5a3822";
    ctx.fillRect(dx, dy, leafW, dh);
    ctx.strokeStyle = "#b3832e";
    ctx.strokeRect(dx, dy, leafW, dh);
    // Right door
    ctx.fillRect(dx + dw - leafW, dy, leafW, dh);
    ctx.strokeRect(dx + dw - leafW, dy, leafW, dh);

    if (open < 0.2) {
      ctx.font = '700 9px "Consolas", monospace';
      ctx.fillStyle = "#d4a64a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("G1068", dx + dw * 0.5, dy + dh * 0.5);
    }

    ctx.restore();
  }

  drawChimeButton(ctx, btn, state) {
    const active = Boolean(state.cuckoo && !state.cuckoo.resolved);
    const pulse = active ? 0.5 + 0.5 * Math.sin(state.time * 12) : 0;

    this.roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 7);
    const bg = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    if (active) {
      bg.addColorStop(0, `rgba(255, ${Math.round(195 + pulse * 45)}, 88, 1)`);
      bg.addColorStop(1, "#b87414");
    } else {
      bg.addColorStop(0, "#3b2c1d");
      bg.addColorStop(1, "#241a11");
    }
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.strokeStyle = active ? "#fff1b8" : "#6b5029";
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();

    ctx.font = '700 13px "Consolas", "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = active ? "#191005" : "#d4a64a";
    const label = active ? "★ STRIKE CHIME [SPACE] ★" : "CUCKOO CHIME [SPACE]";
    ctx.fillText(label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
  }

  drawOscilloscope(ctx, L, state) {
    const { x, y, w, h, gateX } = L.scope;

    // Bezel
    this.roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 10);
    ctx.fillStyle = "#2b241c";
    ctx.fill();
    ctx.strokeStyle = "#7a5b26";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Phosphor CRT Glass
    ctx.save();
    this.roundRectPath(ctx, x, y, w, h, 7);
    ctx.clip();

    const crt = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 20, x + w * 0.5, y + h * 0.5, w * 0.7);
    crt.addColorStop(0, "#0b241e");
    crt.addColorStop(1, "#04110e");
    ctx.fillStyle = crt;
    ctx.fillRect(x, y, w, h);

    const padY = 18;
    const plotTop = y + padY;
    const plotH = h - padY * 2;
    const valueToY = (val) => plotTop + (1 - val) * plotH;

    // Grid Graticule
    ctx.strokeStyle = "rgba(70, 240, 200, 0.1)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = plotTop + (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    const cols = 10;
    for (let i = 1; i < cols; i++) {
      const gx = x + (i / cols) * w;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }

    // Scale labels on left edge
    ctx.font = '600 10px "Consolas", monospace';
    ctx.fillStyle = "rgba(155, 245, 222, 0.5)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("10kΩ", x + 8, plotTop);
    ctx.fillText("5kΩ", x + 8, plotTop + plotH * 0.5);
    ctx.fillText("0kΩ", x + 8, plotTop + plotH);

    // Escapement Gate Vertical Line
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(gateX, y + 6);
    ctx.lineTo(gateX, y + h - 6);
    ctx.strokeStyle = "rgba(255, 174, 52, 0.65)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.restore();

    ctx.font = '700 10px "Consolas", monospace';
    ctx.fillStyle = "rgba(255, 198, 102, 0.8)";
    ctx.textAlign = "center";
    ctx.fillText("GATE", gateX, y + 10);

    // Incoming Pulses & Sustained Harmonic Waves
    const travelSpan = x + w - gateX - 18;
    const progressToX = (prog) => gateX + (1 - prog) * travelSpan;

    for (const p of state.pulses) {
      if (p.resolved && p.type === "single") continue;

      if (p.type === "single") {
        const px = progressToX(p.headProgress);
        const py = valueToY(p.target);
        if (px < x - 20 || px > x + w + 20) continue;

        // Horizontal approach trail
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(Math.min(x + w, px + 34), py);
        ctx.strokeStyle = p.failed ? "rgba(255, 78, 58, 0.45)" : "rgba(70, 240, 200, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Tolerance band near gate
        const tolH = state.tol * plotH;
        ctx.fillStyle = p.failed ? "rgba(255, 78, 58, 0.12)" : "rgba(70, 240, 200, 0.14)";
        ctx.fillRect(px - 6, py - tolH, 12, tolH * 2);

        // Glowing diamond node
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = p.failed ? "#ff4e3a" : "#46f0c8";
        ctx.shadowColor = p.failed ? "#ff4e3a" : "#46f0c8";
        ctx.shadowBlur = 10;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = "#e6fff8";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      } else {
        // Wave Ribbon
        const headP = p.headProgress;
        const tailP = p.tailProgress;
        const xHead = progressToX(headP);
        const xTail = progressToX(tailP);
        const steps = 28;
        const tolH = state.tol * plotH * 1.15;

        // Tolerance ribbon
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const ratio = i / steps;
          const sx = xHead + (xTail - xHead) * ratio;
          const sy = valueToY(p.valueAtRatio(ratio));
          if (i === 0) ctx.moveTo(sx, sy - tolH);
          else ctx.lineTo(sx, sy - tolH);
        }
        for (let i = steps; i >= 0; i--) {
          const ratio = i / steps;
          const sx = xHead + (xTail - xHead) * ratio;
          const sy = valueToY(p.valueAtRatio(ratio));
          ctx.lineTo(sx, sy + tolH);
        }
        ctx.closePath();
        ctx.fillStyle = p.holding
          ? "rgba(70, 240, 200, 0.25)"
          : p.failed
          ? "rgba(255, 78, 58, 0.15)"
          : "rgba(70, 240, 200, 0.12)";
        ctx.fill();

        // Center wave spine
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const ratio = i / steps;
          const sx = xHead + (xTail - xHead) * ratio;
          const sy = valueToY(p.valueAtRatio(ratio));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = p.holding ? "#9affea" : p.failed ? "#ff5c47" : "#46f0c8";
        ctx.lineWidth = p.holding ? 3.5 : 2.5;
        ctx.stroke();

        // Head cap
        const headY = valueToY(p.valueAtRatio(0));
        ctx.beginPath();
        ctx.arc(xHead, headY, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#9affea";
        ctx.fill();
      }
    }

    // Active Cuckoo target band on CRT
    if (state.cuckoo && !state.cuckoo.resolved) {
      const cy = valueToY(state.cuckoo.target);
      ctx.fillStyle = "rgba(255, 204, 64, 0.14)";
      ctx.fillRect(x, cy - 12, w, 24);
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + w, cy);
      ctx.strokeStyle = "rgba(255, 214, 92, 0.7)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Player Wiper Oscilloscope Trace
    const playerY = valueToY(state.dial);
    ctx.beginPath();
    const freqFactor = 0.03 + state.dial * 0.08;
    for (let sx = x; sx <= x + w; sx += 4) {
      const wave = Math.sin(sx * freqFactor - state.time * 14) * (state.sandbox ? 12 : 6);
      const sy = playerY + wave * Math.exp(-Math.abs(sx - gateX) * 0.008);
      if (sx === x) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = "rgba(255, 174, 52, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Player Cursor Needle at Escapement Gate
    ctx.save();
    ctx.beginPath();
    ctx.arc(gateX, playerY, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffae34";
    ctx.shadowColor = "#ffae34";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.strokeStyle = "#fff4d9";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Subtle CRT glass reflection & scanline overlay
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let sy = y; sy < y + h; sy += 4) {
      ctx.fillRect(x, sy, w, 1);
    }

    ctx.restore();
  }

  drawBeginnerAtticCircuit(ctx, L, state) {
    const { x, y, w, h } = L.scope;
    const b = state.beginner;
    const targetObj = b.targets[Math.min(b.stepIndex, b.targets.length - 1)];
    const targetDial = targetObj ? targetObj.dialTarget : 0.5;
    const div = state.voltageDivision || calculateVoltageDivision(state.dial, 12.0, 10.0);
    const targetDiv = calculateVoltageDivision(targetDial, div.supplyVoltage, div.totalResistanceKOhm);
    const targetVA = targetDiv.voltageA;
    const targetVB = targetDiv.voltageB;
    const vTol = b.voltageTol || b.tol * div.supplyVoltage;

    // Bezel
    this.roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 10);
    ctx.fillStyle = "#2b241c";
    ctx.fill();
    ctx.strokeStyle = "#7a5b26";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    this.roundRectPath(ctx, x, y, w, h, 7);
    ctx.clip();

    const bg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 20, x + w * 0.5, y + h * 0.5, w * 0.72);
    bg.addColorStop(0, "#0d261f");
    bg.addColorStop(1, "#05120f");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // Subtle schematic grid
    ctx.strokeStyle = "rgba(70, 240, 200, 0.08)";
    ctx.lineWidth = 1;
    for (let gx = x + 28; gx < x + w; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + 24; gy < y + h; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // Header banner inside circuit window
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(x, y, w, 24);
    ctx.font = '700 10.5px "Consolas", monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#46f0c8";
    ctx.fillText("LEVEL 1: BEGINNER ATTIC • TWO-NODE VOLTAGE BALANCER", x + 10, y + 12);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f2cf7e";
    ctx.fillText(
      `STEP ${Math.min(b.stepIndex + 1, b.totalSteps)}/${b.totalSteps} • ${targetObj.label.toUpperCase()} (TOL ±${vTol.toFixed(2)}V)`,
      x + w - 10,
      y + 12
    );

    // Circuit Geometry
    const midX = x + w * 0.5;
    const isTight = h < 175;
    const circuitY = y + (isTight ? h * 0.41 : Math.max(66, h * 0.42));
    const motorR = Math.max(14, Math.min(34, h * (isTight ? 0.125 : 0.16), w * 0.072));
    const motorAx = x + Math.max(motorR + 36, w * 0.18);
    const motorBx = x + w - Math.max(motorR + 36, w * 0.18);
    const nodeAx = midX - Math.max(24, w * 0.06);
    const nodeBx = midX + Math.max(24, w * 0.06);

    // Connecting copper & phosphor bus wires from Nodes to Motors
    const drawWire = (x1, x2, wy, normPower, color, dirSign) => {
      ctx.beginPath();
      ctx.moveTo(x1, wy);
      ctx.lineTo(x2, wy);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x1, wy);
      ctx.lineTo(x2, wy);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35 + normPower * 0.65;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Animated current beads along wire
      const dist = Math.abs(x2 - x1);
      const count = 4;
      const speed = 0.25 + normPower * 1.1;
      for (let i = 0; i < count; i++) {
        const t = ((state.time * speed + i / count) % 1 + 1) % 1;
        const bx = x1 + dirSign * dist * t;
        ctx.beginPath();
        ctx.arc(bx, wy, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff4d9";
        ctx.fill();
      }
    };

    const normA = Math.max(0, Math.min(1, state.motorAVoltage / 12));
    const normB = Math.max(0, Math.min(1, state.motorBVoltage / 12));
    drawWire(nodeAx, motorAx + motorR + 4, circuitY, normA, "#ffae34", -1);
    drawWire(nodeBx, motorBx - motorR - 4, circuitY, normB, "#46f0c8", 1);

    // Central Two-Node Potentiometer Divider Symbol
    ctx.beginPath();
    ctx.arc(midX, circuitY, 17, 0, Math.PI * 2);
    ctx.fillStyle = "#221a13";
    ctx.fill();
    ctx.strokeStyle = "#d4a64a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wiper arrow inside central pot node
    const pAng = -Math.PI * 0.5 + (state.dial - 0.5) * Math.PI * 1.4;
    ctx.beginPath();
    ctx.moveTo(midX, circuitY);
    ctx.lineTo(midX + Math.cos(pAng) * 12, circuitY + Math.sin(pAng) * 12);
    ctx.strokeStyle = "#ffae34";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '700 8.5px "Consolas", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#d9c7a6";
    ctx.fillText("POT 12V", midX, circuitY - 24);

    // Brass Terminal Lugs: Node A & Node B with series arm resistances
    const drawNodeLug = (nx, label, resLabel, color) => {
      ctx.beginPath();
      ctx.arc(nx, circuitY, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#140e09";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 8.5px "Consolas", monospace';
      ctx.fillStyle = color;
      ctx.fillText(label, nx, circuitY + 14);
      ctx.font = '600 8px "Consolas", monospace';
      ctx.fillStyle = "#cbbca0";
      ctx.fillText(resLabel, nx, circuitY - 12);
    };
    drawNodeLug(nodeAx, "NODE A", `${div.rA.toFixed(1)}kΩ`, "#ffae34");
    drawNodeLug(nodeBx, "NODE B", `${div.rB.toFixed(1)}kΩ`, "#46f0c8");

    // Compact 12V Voltage Distribution Split Bar (Motor A share vs Motor B share)
    const track = L.wiperTrack || {
      x: x + Math.max(28, w * 0.1),
      y: y + h - 40,
      w: w - Math.max(28, w * 0.1) * 2,
      h: 16
    };
    const distY = circuitY + 30;
    if (!isTight && track.y - (distY + 26) >= 16) {
      const distW = Math.min(180, w * 0.34);
      const distX = midX - distW * 0.5;
      const distH = 8;
      this.roundRectPath(ctx, distX, distY, distW, distH, 4);
      ctx.fillStyle = "#0e1513";
      ctx.fill();
      ctx.fillStyle = "#ffae34";
      ctx.fillRect(distX + 1, distY + 1, Math.max(0, (distW - 2) * div.shareA), distH - 2);
      ctx.fillStyle = "#46f0c8";
      ctx.fillRect(
        distX + 1 + (distW - 2) * div.shareA,
        distY + 1,
        Math.max(0, (distW - 2) * div.shareB),
        distH - 2
      );
      ctx.strokeStyle = "rgba(212, 166, 74, 0.4)";
      ctx.lineWidth = 1;
      ctx.strokeRect(distX, distY, distW, distH);

      ctx.font = '700 8px "Consolas", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8dbc2";
      ctx.fillText(
        `12V SPLIT: A ${Math.round(div.pctA)}% | B ${Math.round(div.pctB)}%`,
        midX,
        distY - 7
      );
    }

    // Draw Connected Motors A & B
    const drawMotor = (mx, my, angle, voltage, pct, targetV, title, color) => {
      // Stator casing
      ctx.beginPath();
      ctx.arc(mx, my, motorR + 4, 0, Math.PI * 2);
      ctx.fillStyle = "#2c2218";
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner housing
      ctx.beginPath();
      ctx.arc(mx, my, motorR - 2, 0, Math.PI * 2);
      ctx.fillStyle = "#0e1513";
      ctx.fill();

      // Spinning commutator blades
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (motorR - 5), Math.sin(a) * (motorR - 5));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#f2cf7e";
      ctx.fill();
      ctx.restore();

      // Labels
      ctx.textAlign = "center";
      ctx.font = '700 10px "Consolas", monospace';
      ctx.fillStyle = "#e8dbc2";
      ctx.fillText(title, mx, my - motorR - 11);

      ctx.font = '700 11px "Consolas", monospace';
      ctx.fillStyle = color;
      ctx.fillText(`${voltage.toFixed(2)}V (${Math.round(pct)}%)`, mx, my + motorR + 12);

      ctx.font = '600 9px "Consolas", monospace';
      ctx.fillStyle = "#9fb3ac";
      ctx.fillText(`TGT ${targetV.toFixed(2)}V ±${vTol.toFixed(2)}`, mx, my + motorR + 22);
    };

    drawMotor(motorAx, circuitY, b.motorAAngle, div.voltageA, div.pctA, targetVA, "MOTOR A", "#ffae34");
    drawMotor(motorBx, circuitY, b.motorBAngle, div.voltageB, div.pctB, targetVB, "MOTOR B", "#46f0c8");

    // Bottom Movable Potentiometer Wiper Contact Track
    const barX = track.x;
    const barW = track.w;
    const barY = track.y;
    const barH = track.h;
    const px = barX + state.dial * barW;

    // Leader line from central POT 12V feed down to the movable wiper contact
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(midX, circuitY + 17);
    ctx.lineTo(midX, barY - 12);
    ctx.lineTo(px, barY - 12);
    ctx.lineTo(px, barY - 2);
    ctx.strokeStyle = "rgba(242, 207, 126, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Slide-wire resistor track housing
    this.roundRectPath(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = "rgba(8, 12, 10, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 166, 74, 0.5)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left (Motor A) amber resistive fill & Right (Motor B) teal resistive fill split at wiper!
    ctx.save();
    this.roundRectPath(ctx, barX + 1, barY + 1, barW - 2, barH - 2, 5);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 174, 52, 0.24)";
    ctx.fillRect(barX, barY, px - barX, barH);
    ctx.fillStyle = "rgba(70, 240, 200, 0.22)";
    ctx.fillRect(px, barY, barX + barW - px, barH);

    // Coiled wire markings along resistor bed
    ctx.strokeStyle = "rgba(255, 240, 210, 0.16)";
    ctx.lineWidth = 1;
    for (let tx = barX + 6; tx < barX + barW - 4; tx += 7) {
      ctx.beginPath();
      ctx.moveTo(tx, barY + 3);
      ctx.lineTo(tx + 3, barY + barH - 3);
      ctx.stroke();
    }
    ctx.restore();

    // Target balance zone bracket
    const zoneMin = Math.max(0, targetDial - b.tol);
    const zoneMax = Math.min(1, targetDial + b.tol);
    const zx = barX + zoneMin * barW;
    const zw = Math.max(12, (zoneMax - zoneMin) * barW);
    ctx.fillStyle = b.inZone ? "rgba(70, 240, 200, 0.38)" : "rgba(70, 240, 200, 0.18)";
    ctx.fillRect(zx, barY + 1, zw, barH - 2);
    ctx.strokeStyle = "#46f0c8";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(zx, barY, zw, barH);

    // Hold-to-lock fill overlay inside target bracket
    if (b.holdProgress > 0) {
      ctx.fillStyle = "rgba(154, 255, 234, 0.72)";
      ctx.fillRect(zx + 1, barY + barH - 4, (zw - 2) * b.holdProgress, 3);
    }

    // Terminal scale end labels (0% / 100%)
    ctx.font = '700 8.5px "Consolas", monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffae34";
    ctx.fillText("0kΩ", barX - 5, barY + barH * 0.5);
    ctx.textAlign = "left";
    ctx.fillStyle = "#46f0c8";
    ctx.fillText("10kΩ", barX + barW + 5, barY + barH * 0.5);

    // Physical Movable Brass Wiper Contact Carriage
    const wiperW = 20;
    const wiperH = barH + 10;
    const wx = px - wiperW * 0.5;
    const wy = barY - 5;
    const wiperActive = Boolean(state.wiperHover || state.wiperDragging);

    ctx.save();
    if (wiperActive || b.inZone) {
      ctx.shadowColor = b.inZone ? "#46f0c8" : "#ffae34";
      ctx.shadowBlur = state.wiperDragging ? 14 : 9;
    }

    // Brass slider body
    this.roundRectPath(ctx, wx, wy, wiperW, wiperH, 4);
    const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + wiperH);
    wGrad.addColorStop(0, wiperActive ? "#ffe69e" : "#f2cf7e");
    wGrad.addColorStop(0.55, "#c28f34");
    wGrad.addColorStop(1, "#6b4c17");
    ctx.fillStyle = wGrad;
    ctx.fill();
    ctx.strokeStyle = b.inZone ? "#9affea" : "#2b1c08";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Knurled grip lines on wiper handle
    ctx.strokeStyle = "rgba(35, 22, 8, 0.65)";
    ctx.lineWidth = 1.3;
    for (let g = -3; g <= 3; g += 3) {
      ctx.beginPath();
      ctx.moveTo(px + g, wy + 5);
      ctx.lineTo(px + g, wy + wiperH - 5);
      ctx.stroke();
    }

    // Glowing copper contact shoe at bottom edge
    ctx.fillStyle = b.inZone ? "#46f0c8" : "#ffae34";
    ctx.fillRect(px - 3, barY + barH - 2, 6, 4);

    // Live wiper position badge above handle
    const badgeText = `${(state.dial * 10).toFixed(2)}kΩ • ${Math.round(state.dial * 100)}%`;
    ctx.font = '700 9px "Consolas", monospace';
    const badgeW = 92;
    const badgeX = Math.max(x + 6, Math.min(x + w - badgeW - 6, px - badgeW * 0.5));
    const badgeY = wy - 16;
    this.roundRectPath(ctx, badgeX, badgeY, badgeW, 14, 3);
    ctx.fillStyle = "rgba(12, 10, 8, 0.9)";
    ctx.fill();
    ctx.strokeStyle = b.inZone ? "#46f0c8" : "#d4a64a";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = b.inZone ? "#9affea" : "#ffe28a";
    ctx.fillText(badgeText, badgeX + badgeW * 0.5, badgeY + 7);
    ctx.restore();

    // Friendly instruction line at very bottom
    ctx.font = '700 9.5px "Consolas", monospace';
    ctx.textAlign = "center";
    if (b.inZone) {
      ctx.fillStyle = "#9affea";
      ctx.fillText(
        `WIPER BALANCED! HOLDING ${Math.round(b.holdProgress * 100)}% — OR PRESS [SPACE]`,
        midX,
        y + h - 9
      );
    } else {
      const hint = targetDial > state.dial ? "DRAG WIPER / PRESS [→]" : "DRAG WIPER / PRESS [←]";
      ctx.fillStyle = "#e8dbc2";
      ctx.fillText(`${hint} TO BALANCE MOTOR A & MOTOR B VOLTAGES`, midX, y + h - 9);
    }

    // Scanline sheen
    ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
    for (let sy = y; sy < y + h; sy += 4) {
      ctx.fillRect(x, sy, w, 1);
    }

    ctx.restore();
  }

  drawPotentiometer(ctx, L, state) {
    const { cx, cy, r } = L.dial;
    const sweep = Math.PI * 1.5; // 270 deg total sweep
    const valToAngle = (val) => -Math.PI * 0.5 + (val - 0.5) * sweep;

    // Outer calibrated brass arc
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, valToAngle(0), valToAngle(1));
    ctx.strokeStyle = "rgba(212, 166, 74, 0.22)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();

    // Active resistance fill arc
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, valToAngle(0), valToAngle(state.dial));
    ctx.strokeStyle = "rgba(255, 174, 52, 0.68)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Level 1 Beginner Attic target marker on the outer dial arc!
    if (!state.sandbox && state.beginner && state.beginner.active) {
      const curTarget = state.beginner.targets[state.beginner.stepIndex];
      if (curTarget) {
        const bMin = Math.max(0, curTarget.dialTarget - state.beginner.tol);
        const bMax = Math.min(1, curTarget.dialTarget + state.beginner.tol);
        ctx.beginPath();
        ctx.arc(cx, cy, r + 24, valToAngle(bMin), valToAngle(bMax));
        ctx.strokeStyle = state.beginner.inZone ? "rgba(70, 240, 200, 0.9)" : "rgba(70, 240, 200, 0.45)";
        ctx.lineWidth = 12;
        ctx.lineCap = "round";
        ctx.stroke();

        const tAng = valToAngle(curTarget.dialTarget);
        const mx = cx + Math.cos(tAng) * (r + 24);
        const my = cy + Math.sin(tAng) * (r + 24);
        ctx.beginPath();
        ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#9affea";
        ctx.fill();
      }
    }

    // Next incoming pulse target marker on the outer ring!
    const nextPulse = state.pulses.find((p) => !p.resolved && !p.failed);
    if (nextPulse) {
      const targetVal = nextPulse.inGate && nextPulse.type === "wave" ? nextPulse.currentGateTarget() : nextPulse.target;
      const tAng = valToAngle(targetVal);
      const mx = cx + Math.cos(tAng) * (r + 24);
      const my = cy + Math.sin(tAng) * (r + 24);

      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#46f0c8";
      ctx.shadowColor = "#46f0c8";
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Cuckoo golden target marker on the dial arc
    if (state.cuckoo && !state.cuckoo.resolved) {
      const cAng = valToAngle(state.cuckoo.target);
      const mx = cx + Math.cos(cAng) * (r + 24);
      const my = cy + Math.sin(cAng) * (r + 24);
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd646";
      ctx.strokeStyle = "#fff5cc";
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    }

    // Engraved Scale Ticks 0..10
    ctx.font = '700 11px "Consolas", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 20; i++) {
      const norm = i / 20;
      const ang = valToAngle(norm);
      const isMajor = i % 2 === 0;
      const r1 = r + 10;
      const r2 = r + (isMajor ? 18 : 14);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.strokeStyle = isMajor ? "#f2cf7e" : "#8b7245";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();

      if (isMajor) {
        const lx = cx + Math.cos(ang) * (r + 36);
        const ly = cy + Math.sin(ang) * (r + 36);
        ctx.fillStyle = "#d9c7a6";
        ctx.fillText(`${i / 2}`, lx, ly);
      }
    }

    // Potentiometer Metallic Skirt
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    const skirt = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    skirt.addColorStop(0, "#d9b465");
    skirt.addColorStop(0.5, "#6b5224");
    skirt.addColorStop(1, "#2a1f0e");
    ctx.fillStyle = skirt;
    ctx.fill();

    // Knurled Bakelite Knob Body
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
    const knobG = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 6, cx, cy, r);
    knobG.addColorStop(0, "#3a3530");
    knobG.addColorStop(0.65, "#1d1a17");
    knobG.addColorStop(1, "#0d0b09");
    ctx.fillStyle = knobG;
    ctx.fill();
    ctx.strokeStyle = "#4d4337";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating Pointer Indicator & Grip Ridges
    const dialAng = valToAngle(state.dial);
    const ridgeCount = 16;
    for (let i = 0; i < ridgeCount; i++) {
      const ra = dialAng + (i / ridgeCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ra) * (r - 12), cy + Math.sin(ra) * (r - 12));
      ctx.lineTo(cx + Math.cos(ra) * (r - 6), cy + Math.sin(ra) * (r - 6));
      ctx.strokeStyle = "rgba(255, 224, 170, 0.14)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Brass Pointer Cap & Luminous Needle Line
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = "#26201a";
    ctx.fill();
    ctx.strokeStyle = "#8a6729";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(dialAng) * (r * 0.16), cy + Math.sin(dialAng) * (r * 0.16));
    ctx.lineTo(cx + Math.cos(dialAng) * (r - 10), cy + Math.sin(dialAng) * (r - 10));
    ctx.strokeStyle = "#ffae34";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.stroke();

    // Moving Wiper Contact Shoe riding along the outer resistive arc
    const contactX = cx + Math.cos(dialAng) * (r + 24);
    const contactY = cy + Math.sin(dialAng) * (r + 24);
    ctx.save();
    ctx.beginPath();
    ctx.arc(contactX, contactY, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffae34";
    ctx.shadowColor = "#ffae34";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.strokeStyle = "#fff5dd";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // Nixie-style Digital Wiper Position Readout underneath dial
    const boxW = 132;
    const boxH = 28;
    const bx = cx - boxW * 0.5;
    const by = cy + r + 14;
    this.roundRectPath(ctx, bx, by, boxW, boxH, 5);
    ctx.fillStyle = "#120c08";
    ctx.fill();
    ctx.strokeStyle = "#7a5b26";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '700 13px "Consolas", monospace';
    ctx.fillStyle = "#ffae34";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${(state.dial * 10).toFixed(2)}kΩ (${Math.round(state.dial * 100)}%)`, cx, by + boxH * 0.5);

    ctx.restore();
  }

  drawVacuumTube(ctx, L, state) {
    const { x, y, w, h } = L.tube;
    const heat = Math.max(0, Math.min(1, state.overload / 100));

    // Socket Base
    this.roundRectPath(ctx, x, y + h - 22, w, 22, 4);
    ctx.fillStyle = "#32271d";
    ctx.fill();
    ctx.strokeStyle = "#8a6729";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glass Bulb Envelope
    const bulbH = h - 24;
    this.roundRectPath(ctx, x + 5, y, w - 10, bulbH, (w - 10) * 0.48);
    ctx.fillStyle = "rgba(18, 15, 13, 0.85)";
    ctx.fill();
    ctx.strokeStyle = heat > 0.75 ? "#ff5c47" : "rgba(220, 210, 195, 0.35)";
    ctx.lineWidth = heat > 0.75 ? 2 : 1.5;
    ctx.stroke();

    // Rising Thermal Glow inside tube
    ctx.save();
    this.roundRectPath(ctx, x + 7, y + 2, w - 14, bulbH - 4, (w - 14) * 0.45);
    ctx.clip();

    const fillH = (bulbH - 8) * heat;
    const fy = y + bulbH - 4 - fillH;
    const glow = ctx.createLinearGradient(x, fy, x, y + bulbH);
    if (heat > 0.72) {
      glow.addColorStop(0, "#ff4e3a");
      glow.addColorStop(1, "#8c130a");
    } else if (heat > 0.4) {
      glow.addColorStop(0, "#ffae34");
      glow.addColorStop(1, "#87480a");
    } else {
      glow.addColorStop(0, "#46f0c8");
      glow.addColorStop(1, "#135243");
    }
    ctx.fillStyle = glow;
    ctx.fillRect(x + 7, fy, w - 14, fillH + 4);

    // Internal filament coil
    ctx.beginPath();
    const midX = x + w * 0.5;
    for (let cy = y + 20; cy < y + bulbH - 12; cy += 10) {
      ctx.lineTo(midX - 6, cy);
      ctx.lineTo(midX + 6, cy + 5);
    }
    ctx.strokeStyle = `rgba(255, 210, 140, ${0.28 + heat * 0.65})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glass specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(x + 11, y + 10, 4, bulbH - 22);
    ctx.restore();

    // Label below tube
    ctx.font = '700 10px "Consolas", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = heat > 0.75 ? "#ff6b57" : "#cfc0a3";
    ctx.fillText(state.sandbox ? "SAFE" : `COIL ${Math.round(state.overload)}%`, x + w * 0.5, y + h + 13);
  }

  drawParticlesAndText(ctx, state) {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const t of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      ctx.font = `700 ${Math.round(14 * t.scale)}px "Consolas", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0b0907";
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
