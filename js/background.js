/**
 * Procedural Antique Clockmaker Attic background for G1068 Cuckoo Potentiometer.
 * Caches aged wood-plank walls, sloped rafters, leaded dormer window, shelves,
 * and workbench surface to an offscreen canvas, then renders animated wall gears,
 * swinging pendulums, Black Forest cuckoo clocks, light shafts, and dust motes.
 */
class AtticBackground {
  constructor() {
    this.staticCanvas = document.createElement("canvas");
    this.staticCtx = this.staticCanvas.getContext("2d");
    this.cachedW = 0;
    this.cachedH = 0;
    this.cachedDpr = 0;

    this.dustMotes = [];
    this.initDust();
  }

  mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  initDust() {
    const rand = this.mulberry32(106801);
    this.dustMotes = [];
    for (let i = 0; i < 36; i++) {
      this.dustMotes.push({
        x: rand(),
        y: rand(),
        r: 0.9 + rand() * 1.9,
        speedY: 0.006 + rand() * 0.012,
        speedX: (rand() - 0.5) * 0.006,
        phase: rand() * Math.PI * 2,
        alpha: 0.18 + rand() * 0.42
      });
    }
  }

  ensureStaticLayer(w, h, dpr, layout) {
    if (
      this.cachedW === w &&
      this.cachedH === h &&
      this.cachedDpr === dpr &&
      this.staticCanvas.width > 0
    ) {
      return;
    }

    this.cachedW = w;
    this.cachedH = h;
    this.cachedDpr = dpr;

    this.staticCanvas.width = Math.floor(w * dpr);
    this.staticCanvas.height = Math.floor(h * dpr);
    const ctx = this.staticCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.drawStaticAttic(ctx, w, h, layout);
  }

  drawWoodPlanks(ctx, x, y, w, h, vertical, seed, baseColors) {
    const rand = this.mulberry32(seed);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const plankSize = vertical ? 54 : 38;
    const count = Math.ceil((vertical ? w : h) / plankSize) + 1;

    for (let i = 0; i < count; i++) {
      const px = vertical ? x + i * plankSize : x;
      const py = vertical ? y : y + i * plankSize;
      const pw = vertical ? plankSize : w;
      const ph = vertical ? h : plankSize;

      const cIdx = Math.floor(rand() * baseColors.length);
      const tone = baseColors[cIdx];
      const grad = vertical
        ? ctx.createLinearGradient(px, py, px + pw, py)
        : ctx.createLinearGradient(px, py, px, py + ph);
      grad.addColorStop(0, tone[0]);
      grad.addColorStop(0.55, tone[1]);
      grad.addColorStop(1, tone[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, pw, ph);

      // Wood grain fibers
      const grainLines = 9;
      for (let g = 0; g < grainLines; g++) {
        ctx.beginPath();
        const offset = (g + 0.5) / grainLines;
        const amp = 1.6 + rand() * 2.8;
        const freq = 0.015 + rand() * 0.02;
        const phase = rand() * Math.PI * 2;

        if (vertical) {
          const baseX = px + offset * pw;
          for (let sy = py; sy <= py + ph; sy += 12) {
            const gx = baseX + Math.sin(sy * freq + phase) * amp;
            if (sy === py) ctx.moveTo(gx, sy);
            else ctx.lineTo(gx, sy);
          }
        } else {
          const baseY = py + offset * ph;
          for (let sx = px; sx <= px + pw; sx += 14) {
            const gy = baseY + Math.sin(sx * freq + phase) * amp;
            if (sx === px) ctx.moveTo(sx, gy);
            else ctx.lineTo(sx, gy);
          }
        }

        ctx.strokeStyle = rand() > 0.45 ? "rgba(12, 7, 4, 0.24)" : "rgba(130, 88, 52, 0.08)";
        ctx.lineWidth = 0.9 + rand() * 0.9;
        ctx.stroke();
      }

      // Occasional aged wood knot
      if (rand() < 0.48) {
        const kx = px + pw * (0.25 + rand() * 0.5);
        const ky = py + ph * (0.2 + rand() * 0.6);
        const krx = vertical ? 4 + rand() * 4 : 9 + rand() * 8;
        const kry = vertical ? 9 + rand() * 9 : 4 + rand() * 3.5;

        for (let ring = 2; ring >= 0; ring--) {
          ctx.beginPath();
          ctx.ellipse(kx, ky, krx + ring * 2.2, kry + ring * 2.5, 0, 0, Math.PI * 2);
          ctx.strokeStyle = ring === 0 ? "rgba(15, 9, 5, 0.55)" : "rgba(25, 15, 9, 0.26)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // Plank bevel seam
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + ph);
      } else {
        ctx.moveTo(px, py);
        ctx.lineTo(px + pw, py);
      }
      ctx.strokeStyle = "rgba(8, 5, 3, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Subtle warm highlight edge
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(px + 1.5, py);
        ctx.lineTo(px + 1.5, py + ph);
      } else {
        ctx.moveTo(px, py + 1.5);
        ctx.lineTo(px + pw, py + 1.5);
      }
      ctx.strokeStyle = "rgba(170, 118, 70, 0.1)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawStaticAttic(ctx, w, h, layout) {
    // 1. Aged wooden attic back wall planks
    const wallTones = [
      ["#241811", "#2e1f16", "#1c120c"],
      ["#281b13", "#332318", "#1f140e"],
      ["#1f140e", "#2a1c13", "#18100b"]
    ];
    this.drawWoodPlanks(ctx, 0, 0, w, h, true, 4210, wallTones);

    // Warm attic ambiance overlay (darker near corners, warmer near center)
    const amb = ctx.createRadialGradient(w * 0.5, h * 0.38, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
    amb.addColorStop(0, "rgba(72, 46, 26, 0.18)");
    amb.addColorStop(0.65, "rgba(18, 11, 7, 0.48)");
    amb.addColorStop(1, "rgba(6, 4, 3, 0.85)");
    ctx.fillStyle = amb;
    ctx.fillRect(0, 0, w, h);

    // 2. Attic Dormer Window at upper-center behind console
    this.drawDormerWindow(ctx, w, h);

    // 3. Heavy Timber Roof Rafters & Crossbeams
    this.drawRoofBeams(ctx, w, h);

    // 4. Rustic Wall Shelves & Horological Curios on Left/Right flanks
    this.drawWallShelves(ctx, w, h, layout);

    // 5. Heavy Master Clockmaker Workbench along bottom
    this.drawWorkbench(ctx, w, h, layout);
  }

  drawDormerWindow(ctx, w, h) {
    const winW = Math.min(200, w * 0.22);
    const winH = Math.min(148, h * 0.24);
    const wx = w * 0.5 - winW * 0.5;
    const wy = Math.max(10, h * 0.03);

    ctx.save();
    // Outer stone/wood gable recess
    ctx.beginPath();
    ctx.moveTo(wx - 12, wy + winH);
    ctx.lineTo(wx - 12, wy + winH * 0.42);
    ctx.quadraticCurveTo(w * 0.5, wy - 14, wx + winW + 12, wy + winH * 0.42);
    ctx.lineTo(wx + winW + 12, wy + winH);
    ctx.closePath();
    ctx.fillStyle = "#140e0a";
    ctx.fill();
    ctx.strokeStyle = "#4d3320";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Window sky clip
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx, wy + winH - 6);
    ctx.lineTo(wx, wy + winH * 0.44);
    ctx.quadraticCurveTo(w * 0.5, wy - 2, wx + winW, wy + winH * 0.44);
    ctx.lineTo(wx + winW, wy + winH - 6);
    ctx.closePath();
    ctx.clip();

    // Moonlight night sky
    const sky = ctx.createLinearGradient(wx, wy, wx, wy + winH);
    sky.addColorStop(0, "#101a30");
    sky.addColorStop(0.55, "#1b2b4a");
    sky.addColorStop(1, "#2a3b58");
    ctx.fillStyle = sky;
    ctx.fillRect(wx, wy, winW, winH);

    // Moon glow + disc
    const mx = wx + winW * 0.7;
    const my = wy + winH * 0.34;
    const halo = ctx.createRadialGradient(mx, my, 4, mx, my, winW * 0.45);
    halo.addColorStop(0, "rgba(232, 240, 255, 0.55)");
    halo.addColorStop(0.35, "rgba(145, 175, 225, 0.2)");
    halo.addColorStop(1, "rgba(27, 43, 74, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(wx, wy, winW, winH);

    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#e8f0ff";
    ctx.fill();

    // Faint attic-sky stars
    const rand = this.mulberry32(9001);
    ctx.fillStyle = "rgba(235, 244, 255, 0.7)";
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(wx + rand() * winW, wy + rand() * winH * 0.7, 1.5, 1.5);
    }

    // Leaded diamond muntin lattice
    ctx.strokeStyle = "#17110d";
    ctx.lineWidth = 2.4;
    for (let gx = wx - winH; gx < wx + winW + winH; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, wy);
      ctx.lineTo(gx + winH, wy + winH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(gx + winH, wy);
      ctx.lineTo(gx, wy + winH);
      ctx.stroke();
    }
    ctx.restore();

    // Wooden sill
    ctx.fillStyle = "#3e2819";
    ctx.fillRect(wx - 16, wy + winH - 6, winW + 32, 10);
    ctx.strokeStyle = "#150d08";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(wx - 16, wy + winH - 6, winW + 32, 10);
    ctx.restore();
  }

  drawBeam(ctx, x1, y1, x2, y2, thickness) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);

    const g = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
    g.addColorStop(0, "#4e3320");
    g.addColorStop(0.35, "#382315");
    g.addColorStop(1, "#1d110a");
    ctx.fillStyle = g;
    ctx.fillRect(0, -thickness * 0.5, len, thickness);

    // Beam grain lines
    ctx.strokeStyle = "rgba(15, 8, 4, 0.35)";
    ctx.lineWidth = 1;
    for (let off = -thickness * 0.32; off <= thickness * 0.32; off += 6) {
      ctx.beginPath();
      ctx.moveTo(0, off);
      ctx.lineTo(len, off + Math.sin(off) * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = "#140b06";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -thickness * 0.5, len, thickness);
    ctx.restore();
  }

  drawIronBracket(ctx, x, y, r = 10) {
    ctx.save();
    ctx.fillStyle = "#2b2826";
    ctx.strokeStyle = "#110f0d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#6c5d48";
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRoofBeams(ctx, w, h) {
    const ridgeX = w * 0.5;
    const ridgeY = -8;
    const eaveY = h * 0.34;
    const beamT = Math.max(20, Math.min(34, w * 0.025));

    // Collar tie beam across upper attic
    this.drawBeam(ctx, 0, h * 0.14, w, h * 0.14, beamT * 0.85);

    // Left and right sloped attic rafters
    this.drawBeam(ctx, -10, eaveY, ridgeX + 10, ridgeY, beamT);
    this.drawBeam(ctx, ridgeX - 10, ridgeY, w + 10, eaveY, beamT);

    // Vertical timber posts at left and right edges
    this.drawBeam(ctx, beamT * 0.5, 0, beamT * 0.5, h, beamT * 0.9);
    this.drawBeam(ctx, w - beamT * 0.5, 0, w - beamT * 0.5, h, beamT * 0.9);

    // Forged iron bolts at intersections
    this.drawIronBracket(ctx, beamT * 0.5, h * 0.14, 7);
    this.drawIronBracket(ctx, w - beamT * 0.5, h * 0.14, 7);
    this.drawIronBracket(ctx, w * 0.24, h * 0.14, 6);
    this.drawIronBracket(ctx, w * 0.76, h * 0.14, 6);
  }

  drawWallShelves(ctx, w, h, layout) {
    if (!layout) return;
    const leftSpace = layout.chassis.x;
    const rightSpace = w - (layout.chassis.x + layout.chassis.w);

    if (leftSpace > 72) {
      const sy = h * 0.74;
      const sx = 24;
      const sw = Math.min(130, leftSpace + 20);
      this.drawShelfUnit(ctx, sx, sy, sw, true);
    }

    if (rightSpace > 72) {
      const sy = h * 0.74;
      const sw = Math.min(130, rightSpace + 20);
      const sx = w - 24 - sw;
      this.drawShelfUnit(ctx, sx, sy, sw, false);
    }
  }

  drawShelfUnit(ctx, x, y, w, isLeft) {
    ctx.save();
    // Wooden plank shelf
    ctx.fillStyle = "#3f2818";
    ctx.fillRect(x, y, w, 9);
    ctx.strokeStyle = "#160d07";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, 9);

    // Corbel brackets
    ctx.fillStyle = "#2b1b10";
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 9);
    ctx.lineTo(x + 28, y + 9);
    ctx.lineTo(x + 12, y + 32);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + w - 12, y + 9);
    ctx.lineTo(x + w - 28, y + 9);
    ctx.lineTo(x + w - 12, y + 32);
    ctx.closePath();
    ctx.fill();

    // Small horological props resting on shelf
    if (isLeft) {
      // Brass oil-can / bell jar silhouette
      ctx.fillStyle = "#9c742b";
      ctx.beginPath();
      ctx.moveTo(x + 18, y);
      ctx.lineTo(x + 38, y);
      ctx.lineTo(x + 33, y - 20);
      ctx.lineTo(x + 23, y - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x + 26, y - 32, 3, 12);

      // Stack of small brass gear blanks
      ctx.fillStyle = "#6c5223";
      ctx.fillRect(x + 50, y - 8, 26, 8);
      ctx.fillStyle = "#8a6729";
      ctx.fillRect(x + 53, y - 15, 20, 7);
    } else {
      // Glass dome clock silhouette
      ctx.fillStyle = "rgba(180, 215, 220, 0.14)";
      ctx.strokeStyle = "rgba(215, 230, 240, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y - 22, 16, Math.PI, 0);
      ctx.lineTo(x + w * 0.5 + 16, y);
      ctx.lineTo(x + w * 0.5 - 16, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#b58a38";
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y - 14, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWorkbench(ctx, w, h, layout) {
    const benchTop = layout ? Math.max(h * 0.84, layout.chassis.y + layout.chassis.h - 24) : h * 0.86;
    const benchH = h - benchTop;
    if (benchH <= 4) return;

    const benchTones = [
      ["#3b2416", "#4b2f1d", "#2c1a0f"],
      ["#342013", "#442a1a", "#26160d"]
    ];
    this.drawWoodPlanks(ctx, 0, benchTop, w, benchH, false, 7731, benchTones);

    // Beveled front edge highlight
    ctx.fillStyle = "rgba(242, 207, 126, 0.12)";
    ctx.fillRect(0, benchTop, w, 3);

    // Shadow cast onto the workbench by the G1068 console
    if (layout) {
      const c = layout.chassis;
      const sh = ctx.createRadialGradient(
        c.x + c.w * 0.5,
        c.y + c.h,
        c.w * 0.15,
        c.x + c.w * 0.5,
        c.y + c.h + 8,
        c.w * 0.6
      );
      sh.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      sh.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sh;
      ctx.fillRect(c.x - 40, benchTop, c.w + 80, benchH);
    }
  }

  drawAntiqueGear(ctx, cx, cy, r, teeth, angle, palette) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Soft cast shadow behind gear
    ctx.save();
    ctx.translate(4, 6);
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.fill();
    ctx.restore();

    // Gear teeth perimeter
    const outerR = r + Math.max(4, r * 0.11);
    const rootR = r - Math.max(3, r * 0.06);
    const steps = teeth * 2;

    ctx.beginPath();
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * Math.PI * 2;
      const a1 = ((i + 0.48) / steps) * Math.PI * 2;
      const a2 = ((i + 0.62) / steps) * Math.PI * 2;
      const radA = i % 2 === 0 ? outerR : rootR;
      const radB = i % 2 === 0 ? outerR : rootR;
      if (i === 0) ctx.moveTo(Math.cos(a0) * radA, Math.sin(a0) * radA);
      else ctx.lineTo(Math.cos(a0) * radA, Math.sin(a0) * radA);
      ctx.lineTo(Math.cos(a1) * radB, Math.sin(a1) * radB);
      ctx.lineTo(Math.cos(a2) * rootR, Math.sin(a2) * rootR);
    }
    ctx.closePath();

    const metal = ctx.createLinearGradient(-r, -r, r, r);
    metal.addColorStop(0, palette[0]);
    metal.addColorStop(0.5, palette[1]);
    metal.addColorStop(1, palette[2]);
    ctx.fillStyle = metal;
    ctx.fill();
    ctx.strokeStyle = "rgba(10, 6, 3, 0.7)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cutout spokes (dark recessed inner wheel)
    const spokeCount = r > 46 ? 5 : 4;
    const innerRim = r * 0.72;
    const hubR = r * 0.24;
    ctx.fillStyle = "rgba(18, 12, 8, 0.85)";
    for (let s = 0; s < spokeCount; s++) {
      const sa0 = (s / spokeCount) * Math.PI * 2 + 0.18;
      const sa1 = ((s + 1) / spokeCount) * Math.PI * 2 - 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, innerRim, sa0, sa1);
      ctx.arc(0, 0, hubR + 4, sa1, sa0, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 224, 155, 0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Center arbor & rivet
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = palette[1];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = "#1b140e";
    ctx.fill();

    ctx.restore();
  }

  drawWallPendulum(ctx, px, py, length, swingAngle, bobRadius) {
    ctx.save();
    const bobX = px + Math.sin(swingAngle) * length;
    const bobY = py + Math.cos(swingAngle) * length;

    // Shadow
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 4);
    ctx.lineTo(bobX + 5, bobY + 5);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Brass/wood rod
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(bobX, bobY);
    ctx.strokeStyle = "#8a6830";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Heavy lenticular brass bob
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    const bobG = ctx.createRadialGradient(bobX - bobRadius * 0.3, bobY - bobRadius * 0.3, 2, bobX, bobY, bobRadius);
    bobG.addColorStop(0, "#f5d788");
    bobG.addColorStop(0.65, "#9c7026");
    bobG.addColorStop(1, "#47300e");
    ctx.fillStyle = bobG;
    ctx.fill();
    ctx.strokeStyle = "#1e1307";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  drawWallCuckooClock(ctx, cx, cy, scale, time, beatPhase, phaseOffset) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Wall shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(-34, -42, 74, 96);

    // Dangling brass chains & pinecone weights
    const chainDrop1 = 68 + Math.sin(time * 0.3 + phaseOffset) * 4;
    const chainDrop2 = 82 - Math.sin(time * 0.3 + phaseOffset) * 4;

    const drawWeight = (wx, drop) => {
      ctx.beginPath();
      ctx.moveTo(wx, 34);
      ctx.lineTo(wx, drop);
      ctx.strokeStyle = "#947438";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pinecone brass weight
      ctx.beginPath();
      ctx.ellipse(wx, drop + 10, 5.5, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#8b6324";
      ctx.fill();
      ctx.strokeStyle = "#3a260c";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    drawWeight(-18, chainDrop1);
    drawWeight(18, chainDrop2);

    // Swinging leaf pendulum
    const pAng = Math.sin(beatPhase * Math.PI + phaseOffset) * 0.28;
    const pLen = 58;
    const px = Math.sin(pAng) * pLen;
    const py = 26 + Math.cos(pAng) * pLen;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(px, py);
    ctx.strokeStyle = "#5a3921";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(px, py, 7, 9, pAng, 0, Math.PI * 2);
    ctx.fillStyle = "#7a4c28";
    ctx.fill();
    ctx.strokeStyle = "#261509";
    ctx.stroke();

    // Carved Black Forest chalet body
    ctx.fillStyle = "#3e2516";
    ctx.fillRect(-32, -26, 64, 62);
    ctx.strokeStyle = "#1b0f08";
    ctx.lineWidth = 2;
    ctx.strokeRect(-32, -26, 64, 62);

    // Carved leaf/timber side trim
    ctx.fillStyle = "#56341e";
    ctx.fillRect(-36, -18, 6, 48);
    ctx.fillRect(30, -18, 6, 48);

    // Pitched shingle roof + crest
    ctx.beginPath();
    ctx.moveTo(-44, -22);
    ctx.lineTo(0, -56);
    ctx.lineTo(44, -22);
    ctx.lineTo(36, -16);
    ctx.lineTo(0, -46);
    ctx.lineTo(-36, -16);
    ctx.closePath();
    ctx.fillStyle = "#613a21";
    ctx.fill();
    ctx.strokeStyle = "#1c1008";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Decorative stag-horn crest finial
    ctx.strokeStyle = "#a67d39";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(-10, -68, -16, -64);
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(10, -68, 16, -64);
    ctx.stroke();

    // Miniature cuckoo dormer above dial (opens periodically!)
    const peek = Math.max(0, Math.sin(time * 0.42 + phaseOffset) - 0.82) / 0.18;
    ctx.fillStyle = "#120b07";
    ctx.fillRect(-8, -34, 16, 14);
    ctx.strokeStyle = "#7a5328";
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -34, 16, 14);
    if (peek > 0.05) {
      ctx.beginPath();
      ctx.arc(0, -27, 4 * peek, 0, Math.PI * 2);
      ctx.fillStyle = "#f2cf7e";
      ctx.fill();
    } else {
      ctx.fillStyle = "#52321d";
      ctx.fillRect(-7, -33, 14, 12);
    }

    // Clock Dial
    ctx.beginPath();
    ctx.arc(0, 8, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#20140c";
    ctx.fill();
    ctx.strokeStyle = "#c99842";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Roman-like tick ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, 8 + Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 17, 8 + Math.sin(a) * 17);
      ctx.strokeStyle = "#e6cfa2";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Ticking hands
    const mAng = time * 0.35 + phaseOffset;
    const hAng = mAng / 12;
    ctx.strokeStyle = "#f5d996";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(Math.cos(hAng) * 9, 8 + Math.sin(hAng) * 9);
    ctx.moveTo(0, 8);
    ctx.lineTo(Math.cos(mAng) * 13, 8 + Math.sin(mAng) * 13);
    ctx.stroke();

    ctx.restore();
  }

  render(ctx, w, h, dpr, state, layout) {
    this.ensureStaticLayer(w, h, dpr, layout);

    // 1. Static cached wood planks, rafters, dormer window & workbench
    ctx.drawImage(this.staticCanvas, 0, 0, w, h);

    const time = state.time || 0;
    const gearAngle = state.gearAngle || 0;
    const beatPhase = state.beatPhase || 0;

    // 2. Animated interlocking attic wall gears
    const brassGear = ["#c89b44", "#8a6220", "#452f0d"];
    const ironGear = ["#595149", "#37312c", "#1a1714"];
    const copperGear = ["#a86b3e", "#704223", "#381f0f"];

    // Upper-left cluster
    this.drawAntiqueGear(ctx, w * 0.14, h * 0.16, 46, 14, gearAngle * 0.32, brassGear);
    this.drawAntiqueGear(ctx, w * 0.14 + 62, h * 0.16 + 34, 28, 10, -gearAngle * 0.45 + 0.2, ironGear);

    // Upper-right cluster
    this.drawAntiqueGear(ctx, w * 0.86, h * 0.15, 52, 16, -gearAngle * 0.28, copperGear);
    this.drawAntiqueGear(ctx, w * 0.86 - 68, h * 0.15 + 38, 30, 10, gearAngle * 0.44, brassGear);

    // Mid-side gears peeking cleanly beside the G1068 console
    if (layout && layout.chassis.x > 65) {
      this.drawAntiqueGear(ctx, layout.chassis.x - 16, h * 0.52, 58, 18, gearAngle * 0.22, ironGear);
      this.drawAntiqueGear(ctx, layout.chassis.x + layout.chassis.w + 16, h * 0.54, 62, 18, -gearAngle * 0.2, brassGear);
    }

    // 3. Long-case antique wall pendulums on flanks
    if (layout && layout.chassis.x > 52) {
      const leftPx = Math.max(48, layout.chassis.x * 0.48);
      const rightPx = Math.min(w - 48, layout.chassis.x + layout.chassis.w + (w - (layout.chassis.x + layout.chassis.w)) * 0.52);
      this.drawWallPendulum(ctx, leftPx, h * 0.22, Math.min(230, h * 0.36), Math.sin(beatPhase * Math.PI) * 0.22, 18);
      this.drawWallPendulum(ctx, rightPx, h * 0.22, Math.min(230, h * 0.36), Math.sin(beatPhase * Math.PI + 0.8) * 0.22, 18);
    }

    // 4. Hanging Black Forest Cuckoo Clocks on left & right walls
    if (layout && layout.chassis.x > 68) {
      const clockScale = Math.max(0.68, Math.min(1.05, layout.chassis.x / 120));
      this.drawWallCuckooClock(ctx, layout.chassis.x * 0.48, h * 0.42, clockScale, time, beatPhase, 0.3);
      this.drawWallCuckooClock(
        ctx,
        layout.chassis.x + layout.chassis.w + (w - (layout.chassis.x + layout.chassis.w)) * 0.52,
        h * 0.4,
        clockScale * 0.96,
        time,
        beatPhase,
        1.7
      );
    }

    // 5. Volumetric Moonlight Beam from Dormer Window + Warm Lantern Glow
    ctx.save();
    const beamGrad = ctx.createLinearGradient(w * 0.5, h * 0.06, w * 0.35, h * 0.72);
    beamGrad.addColorStop(0, "rgba(185, 210, 255, 0.11)");
    beamGrad.addColorStop(1, "rgba(185, 210, 255, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.43, h * 0.06);
    ctx.lineTo(w * 0.57, h * 0.06);
    ctx.lineTo(w * 0.68, h * 0.78);
    ctx.lineTo(w * 0.24, h * 0.78);
    ctx.closePath();
    ctx.fill();

    // Warm flickering lantern glow from left & right workbench corners
    const flicker = 0.88 + Math.sin(time * 4.3) * 0.06 + Math.sin(time * 11.7) * 0.04;
    const warmL = ctx.createRadialGradient(w * 0.06, h * 0.88, 10, w * 0.06, h * 0.88, w * 0.32);
    warmL.addColorStop(0, `rgba(255, 162, 56, ${0.2 * flicker})`);
    warmL.addColorStop(1, "rgba(255, 162, 56, 0)");
    ctx.fillStyle = warmL;
    ctx.fillRect(0, h * 0.3, w * 0.5, h * 0.7);

    const warmR = ctx.createRadialGradient(w * 0.94, h * 0.88, 10, w * 0.94, h * 0.88, w * 0.32);
    warmR.addColorStop(0, `rgba(255, 152, 48, ${0.18 * flicker})`);
    warmR.addColorStop(1, "rgba(255, 152, 48, 0)");
    ctx.fillStyle = warmR;
    ctx.fillRect(w * 0.5, h * 0.3, w * 0.5, h * 0.7);
    ctx.restore();

    // 6. Drifting golden dust motes
    ctx.save();
    for (const m of this.dustMotes) {
      const px = ((m.x + time * m.speedX + Math.sin(time * 0.5 + m.phase) * 0.015) % 1 + 1) % 1;
      const py = ((m.y - time * m.speedY) % 1 + 1) % 1;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.8 + m.phase);
      ctx.fillStyle = `rgba(255, 224, 155, ${m.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(px * w, py * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Ambient cast shadow under the G1068 chassis so it sits cleanly in foreground
    if (layout) {
      const c = layout.chassis;
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(c.x, c.y, c.w, c.h, 14) : ctx.rect(c.x, c.y, c.w, c.h);
      ctx.fill();
      ctx.restore();
    }
  }
}
