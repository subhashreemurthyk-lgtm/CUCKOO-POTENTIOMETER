/**
 * Entity definitions and simulation helpers for G1068 Cuckoo Potentiometer.
 */

const DIFFICULTIES = {
  apprentice: {
    label: "Apprentice",
    baseBpm: 68,
    maxBpm: 102,
    travelTime: 3.1,
    exactTol: 0.045,
    tunedTol: 0.105,
    driftTol: 0.165,
    heatPerMiss: 16,
    heatCoolExact: 7,
    cuckooWindow: 4.2
  },
  horologist: {
    label: "Horologist",
    baseBpm: 84,
    maxBpm: 128,
    travelTime: 2.55,
    exactTol: 0.036,
    tunedTol: 0.085,
    driftTol: 0.14,
    heatPerMiss: 21,
    heatCoolExact: 6,
    cuckooWindow: 3.4
  },
  master: {
    label: "Master",
    baseBpm: 104,
    maxBpm: 152,
    travelTime: 2.05,
    exactTol: 0.028,
    tunedTol: 0.068,
    driftTol: 0.115,
    heatPerMiss: 26,
    heatCoolExact: 5,
    cuckooWindow: 2.75
  }
};

/**
 * Computes exact series potentiometer voltage division between Motor A and Motor B:
 * V_A = V_supply * (R_A / R_total), V_B = V_supply * (R_B / R_total), where V_A + V_B = V_supply.
 */
function calculateVoltageDivision(wiperRatio, supplyVoltage = 12.0, totalResistanceKOhm = 10.0) {
  const w = Math.max(0, Math.min(1, Number(wiperRatio) || 0));
  const rA = w * totalResistanceKOhm;
  const rB = (1 - w) * totalResistanceKOhm;
  const rTotal = rA + rB || totalResistanceKOhm;
  const shareA = rA / rTotal;
  const shareB = rB / rTotal;
  const voltageA = supplyVoltage * shareA;
  const voltageB = supplyVoltage * shareB;

  return {
    supplyVoltage,
    totalResistanceKOhm: rTotal,
    rA,
    rB,
    shareA,
    shareB,
    pctA: shareA * 100,
    pctB: shareB * 100,
    voltageA,
    voltageB
  };
}

class PulseNode {
  /**
   * @param {object} opts
   * @param {"single"|"wave"} opts.type
   * @param {number} opts.target Normalized target value [0..1]
   * @param {number} opts.travelTime Seconds from spawn to escapement gate
   * @param {number} [opts.duration] Duration in seconds for wave ribbons
   * @param {number} [opts.waveAmp] Normalized sine modulation for wave ribbons
   * @param {number} [opts.waveFreq] Cycles across wave duration
   */
  constructor(opts) {
    this.type = opts.type || "single";
    this.target = opts.target;
    this.travelTime = opts.travelTime;
    this.duration = opts.duration || 0;
    this.waveAmp = opts.waveAmp || 0;
    this.waveFreq = opts.waveFreq || 1.2;

    this.elapsed = 0;
    this.resolved = false;
    this.failed = false;
    this.holding = false;
    this.holdTicks = 0;
    this.holdTime = 0;
    this.inGate = false;
  }

  /** Progress of head [0..1+] where 1.0 is the Escapement Gate. */
  get headProgress() {
    return this.elapsed / this.travelTime;
  }

  /** Progress of tail for wave ribbons. */
  get tailProgress() {
    return (this.elapsed - this.duration) / this.travelTime;
  }

  /** Target resistance at a given offset into a wave [0..1]. */
  valueAtRatio(ratio) {
    if (this.type !== "wave") return this.target;
    const raw = this.target + Math.sin(ratio * Math.PI * 2 * this.waveFreq) * this.waveAmp;
    return Math.max(0.06, Math.min(0.94, raw));
  }

  /** Current target value at the escapement gate for an active wave. */
  currentGateTarget() {
    if (this.type !== "wave" || this.duration <= 0) return this.target;
    const activeTime = Math.max(0, Math.min(this.duration, this.elapsed - this.travelTime));
    return this.valueAtRatio(activeTime / this.duration);
  }
}

class CuckooEvent {
  constructor(target, windowSeconds, hourNumber) {
    this.target = target;
    this.maxTime = windowSeconds;
    this.remaining = windowSeconds;
    this.hourNumber = hourNumber;
    this.doorOpen = 0; // 0..1 animation
    this.birdExtend = 0; // 0..1 animation
    this.chirpTimer = 0;
    this.resolved = false;
    this.succeeded = false;
  }
}

class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 120 * dt;
    this.vx *= Math.pow(0.25, dt);
    this.life -= dt;
  }

  get alpha() {
    return Math.max(0, this.life / this.maxLife);
  }
}

class FloatingText {
  constructor(x, y, text, color, scale = 1) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.scale = scale;
    this.life = 0.95;
    this.maxLife = 0.95;
  }

  update(dt) {
    this.y -= 36 * dt;
    this.life -= dt;
  }

  get alpha() {
    return Math.max(0, Math.min(1, (this.life / this.maxLife) * 1.4));
  }
}
