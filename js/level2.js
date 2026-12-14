// Level 2: Cuckoo Challenge. Unlocks when Level 1 is completed.
const Level2 = (() => {
    // k = how strongly each node is affected by the node next to it
    const STAGES = [
        { k: 0, targets: [3.0, 2.0], tol: 0.15, hold: 2, reward: 300 },
        { k: 0.15, targets: [2.0, 3.0, 2.5], tol: 0.12, hold: 2.5, reward: 500 },
        { k: 0.25, targets: [3.2, 1.8, 2.6], tol: 0.08, hold: 3, reward: 800 }
    ];

    let stage = 0, score = 0, held = 0, last = 0, running = false;
    let root, canvas, ctx, controls, message, button, sliders = [];

    const make = (tag, css, text = '') => {
        const e = document.createElement(tag);
        e.style.cssText = css;
        e.textContent = text;
        return e;
    };

    const BUTTON = 'padding:10px 20px;margin:6px;font:16px Georgia,serif;' +
        'background:#e0b04a;color:#2b1d12;border:0;border-radius:4px;cursor:pointer;';

    function build() {
        if (root) return;
        root = make('div', 'position:fixed;inset:0;z-index:2000;overflow:auto;' +
            'background:#140d0a;color:#f3dfae;font-family:Georgia,serif;text-align:center;');
        canvas = make('canvas', 'width:min(360px,95vw);');
        canvas.width = 360;
        canvas.height = 340;
        ctx = canvas.getContext('2d');
        controls = make('div', 'width:min(340px,92vw);margin:auto;');
        message = make('p', 'white-space:pre-line;margin:8px;');
        button = make('button', BUTTON);
        button.onclick = () => stage === STAGES.length - 1 ? start() : load(stage + 1);
        const close = make('button', BUTTON, 'Close');
        close.onclick = () => { running = false; root.style.display = 'none'; };
        root.append(canvas, controls, message, button, close);
        document.body.appendChild(root);
    }

    function load(i) {
        stage = i;
        held = 0;
        controls.textContent = '';
        sliders = STAGES[i].targets.map((t, n) => {
            const label = make('label', 'display:block;margin:6px;',
                `Node ${'ABC'[n]}: target ${t.toFixed(2)} V`);
            const s = make('input', 'width:100%;accent-color:#e0b04a;');
            Object.assign(s, { type: 'range', min: 0, max: 1, step: 0.002, value: 0 });
            label.appendChild(s);
            controls.appendChild(label);
            return s;
        });
        button.style.display = 'none';
        message.textContent = '';
        last = performance.now();
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    // Each node is pulled towards the average of its neighbours
    function voltages() {
        const p = sliders.map(s => Number(s.value));
        const k = STAGES[stage].k;
        return p.map((v, i) => {
            const near = [p[i - 1], p[i + 1]].filter(x => x !== undefined);
            const avg = near.reduce((a, b) => a + b, 0) / near.length;
            return 5 * ((1 - k) * v + k * avg);
        });
    }

    function circle(color, x, y, r) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function line(color, width, x1, y1, x2, y2) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function gear(x, y, r, angle) {
        for (let i = 0; i < 10; i++) {
            const a = angle + i * Math.PI / 5;
            line('#8c6b32', 7, x, y, x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7));
        }
        circle('#8c6b32', x, y, r);
        circle('#2b1d12', x, y, r / 3);
    }

    function draw(volts, good, time) {
        const s = STAGES[stage];
        ctx.fillStyle = '#241710';
        ctx.fillRect(0, 0, 360, 340);
        // Roof beams
        line('#4a3020', 14, 0, 90, 180, 0);
        line('#4a3020', 14, 360, 90, 180, 0);
        line('#4a3020', 12, 0, 80, 360, 80);
        // Moon window and gears
        circle('#1d2b4a', 180, 130, 40);
        circle('#f1ecd2', 194, 118, 13);
        line('#4a3020', 4, 140, 130, 220, 130);
        line('#4a3020', 4, 180, 90, 180, 170);
        gear(55, 140, 22, time / 900);
        gear(305, 140, 28, -time / 1200);

        const gap = 360 / (volts.length + 1);
        volts.forEach((v, i) => {
            const x = gap * (i + 1);
            if (i < volts.length - 1) line('#b87333', 4, x, 250, x + gap, 250);
            circle(good[i] ? '#6fce6a' : '#b08d46', x, 250, 32);
            circle('#2b1d12', x, 250, 24);
            ctx.fillStyle = '#f3dfae';
            ctx.font = '15px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2) + 'V', x, 255);
            ctx.fillText('Node ' + 'ABC'[i], x, 305);
        });

        // Cuckoo appears while every node is balanced
        if (good.every(Boolean)) {
            circle('#e8c14d', 180, 195, 16);
            circle('#20130a', 186, 191, 3);
            line('#d9702b', 6, 193, 196, 208, 198);
        }
        ctx.fillStyle = '#f3dfae';
        ctx.fillText(`Stage ${stage + 1}/${STAGES.length}   Score: ${score}`, 180, 328);
        ctx.fillStyle = '#e0b04a';
        ctx.fillRect(0, 334, 360 * Math.min(held / s.hold, 1), 6);
    }

    function loop(now) {
        if (!running) return;
        const s = STAGES[stage];
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
        last = now;
        const volts = voltages();
        const good = volts.map((v, i) => Math.abs(v - s.targets[i]) <= s.tol);
        held = good.every(Boolean) ? held + dt : 0;
        draw(volts, good, now);

        if (held >= s.hold) {
            running = false;
            score += s.reward;
            const final = stage === STAGES.length - 1;
            message.textContent = (final ? 'Cuckoo Challenge complete!' :
                `Stage ${stage + 1} complete!`) + `\n+${s.reward} points. Score: ${score}`;
            button.textContent = final ? 'Play again' : 'Next stage';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        message.textContent = `Balance all nodes within \u00b1${s.tol} V`;
        requestAnimationFrame(loop);
    }

    function start() {
        build();
        root.style.display = 'block';
        score = 0;
        load(0);
    }

    function showUnlock() {
        if (document.getElementById('level2Btn')) return;
        const b = make('button', BUTTON + 'position:fixed;top:8px;right:8px;z-index:1500;',
            'Level 2 unlocked: play');
        b.id = 'level2Btn';
        b.onclick = start;
        document.body.appendChild(b);
    }

    document.addEventListener('level1complete', () => {
        try { localStorage.setItem('level1done', 'yes'); } catch (e) { }
        showUnlock();
    });
    window.addEventListener('load', () => {
        try { if (localStorage.getItem('level1done')) showUnlock(); } catch (e) { }
    });

    return { open: start };
})();
// Level 2: Cuckoo Challenge. Unlocks when Level 1 is completed.
const Level2 = (() => {
    // k = how strongly each node is affected by the node next to it
    const STAGES = [
        { k: 0, targets: [3.0, 2.0], tol: 0.15, hold: 2, reward: 300 },
        { k: 0.15, targets: [2.0, 3.0, 2.5], tol: 0.12, hold: 2.5, reward: 500 },
        { k: 0.25, targets: [3.2, 1.8, 2.6], tol: 0.08, hold: 3, reward: 800 }
    ];

    let stage = 0, score = 0, held = 0, last = 0, running = false;
    let root, canvas, ctx, controls, message, button, sliders = [];

    const make = (tag, css, text = '') => {
        const e = document.createElement(tag);
        e.style.cssText = css;
        e.textContent = text;
        return e;
    };

    // Cuckoo weights: each has its own speed and starting point (unsynchronized)
    const WEIGHTS = [
        { period: 3.1, offset: 0.0 },
        { period: 4.3, offset: 0.55 },
        { period: 2.6, offset: 0.3 }
    ];
    const GATE = 0.12;    // where the weight crosses the route (0 to 1)
    const HIT = 0.05;     // half width of the blocked zone
    const STUN = 1000;    // block time in milliseconds
    let gates = [];

    // Runs when the player moves a wiper: stop it at a lowered weight
    function move(i) {
        const s = sliders[i], g = gates[i], now = performance.now();
        const to = Number(s.value);
        if (now < g.stunUntil) { s.value = g.prev; return; }
        const crosses = Math.min(g.prev, to) < GATE + HIT &&
            Math.max(g.prev, to) > GATE - HIT;
        if (g.down && crosses) {
            s.value = g.prev < GATE ? GATE - HIT : GATE + HIT;
            g.stunUntil = now + STUN;
        }
        g.prev = Number(s.value);
    }

    // Moves the weights and detects one dropping onto a wiper
    function updateWeights(now) {
        gates.forEach((g, i) => {
            const w = WEIGHTS[i];
            const cycle = (now / 1000 / w.period + w.offset) % 1;
            const drop = Math.max(0, Math.sin(cycle * Math.PI * 2));
            const down = drop > 0.6;
            const s = sliders[i];
            if (down && !g.down && Math.abs(Number(s.value) - GATE) < HIT) {
                s.value = g.prev = GATE - HIT;
                g.stunUntil = now + STUN;
            }
            g.down = down;
            g.weight.style.transform = `translate(-50%, ${drop * 28 - 28}px)`;
            g.weight.style.background = down ? '#c0392b' : '#b08d46';
            s.style.outline = now < g.stunUntil ? '3px solid #c0392b' : 'none';
        });
    }

    const BUTTON = 'padding:10px 20px;margin:6px;font:16px Georgia,serif;' +
        'background:#e0b04a;color:#2b1d12;border:0;border-radius:4px;cursor:pointer;';

    function build() {
        if (root) return;
        root = make('div', 'position:fixed;inset:0;z-index:2000;overflow:auto;' +
            'background:#140d0a;color:#f3dfae;font-family:Georgia,serif;text-align:center;');
        canvas = make('canvas', 'width:min(360px,95vw);');
        canvas.width = 360;
        canvas.height = 340;
        ctx = canvas.getContext('2d');
        controls = make('div', 'width:min(340px,92vw);margin:auto;');
        message = make('p', 'white-space:pre-line;margin:8px;');
        button = make('button', BUTTON);
        button.onclick = () => stage === STAGES.length - 1 ? start() : load(stage + 1);
        const close = make('button', BUTTON, 'Close');
        close.onclick = () => { running = false; root.style.display = 'none'; };
        root.append(canvas, controls, message, button, close);
        document.body.appendChild(root);
    }

    function load(i) {
        stage = i;
        held = 0;
        controls.textContent = '';
        gates = [];
        sliders = STAGES[i].targets.map((t, n) => {
            const label = make('label', 'display:block;margin:6px;',
                `Node ${'ABC'[n]}: target ${t.toFixed(2)} V`);
            const s = make('input', 'width:100%;accent-color:#e0b04a;');
            Object.assign(s, { type: 'range', min: 0, max: 1, step: 0.002, value: 0 });
            const route = make('div', 'position:relative;padding-top:28px;');
            const weight = make('div', 'position:absolute;top:26px;width:18px;height:24px;' +
                'border-radius:4px 4px 10px 10px;pointer-events:none;' +
                `left:calc(${GATE * 100}% + ${8 - GATE * 16}px);`);
            gates.push({ weight, prev: 0, stunUntil: 0, down: false });
            s.addEventListener('input', () => move(n));
            route.append(s, weight);
            label.appendChild(route);
            controls.appendChild(label);
            return s;
        });
        button.style.display = 'none';
        message.textContent = '';
        last = performance.now();
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    // Each node is pulled towards the average of its neighbours
    function voltages() {
        const p = sliders.map(s => Number(s.value));
        const k = STAGES[stage].k;
        return p.map((v, i) => {
            const near = [p[i - 1], p[i + 1]].filter(x => x !== undefined);
            const avg = near.reduce((a, b) => a + b, 0) / near.length;
            return 5 * ((1 - k) * v + k * avg);
        });
    }

    function circle(color, x, y, r) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function line(color, width, x1, y1, x2, y2) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function gear(x, y, r, angle) {
        for (let i = 0; i < 10; i++) {
            const a = angle + i * Math.PI / 5;
            line('#8c6b32', 7, x, y, x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7));
        }
        circle('#8c6b32', x, y, r);
        circle('#2b1d12', x, y, r / 3);
    }

    function draw(volts, good, time) {
        const s = STAGES[stage];
        ctx.fillStyle = '#241710';
        ctx.fillRect(0, 0, 360, 340);
        // Roof beams
        line('#4a3020', 14, 0, 90, 180, 0);
        line('#4a3020', 14, 360, 90, 180, 0);
        line('#4a3020', 12, 0, 80, 360, 80);
        // Moon window and gears
        circle('#1d2b4a', 180, 130, 40);
        circle('#f1ecd2', 194, 118, 13);
        line('#4a3020', 4, 140, 130, 220, 130);
        line('#4a3020', 4, 180, 90, 180, 170);
        gear(55, 140, 22, time / 900);
        gear(305, 140, 28, -time / 1200);

        const gap = 360 / (volts.length + 1);
        volts.forEach((v, i) => {
            const x = gap * (i + 1);
            if (i < volts.length - 1) line('#b87333', 4, x, 250, x + gap, 250);
            circle(good[i] ? '#6fce6a' : '#b08d46', x, 250, 32);
            circle('#2b1d12', x, 250, 24);
            ctx.fillStyle = '#f3dfae';
            ctx.font = '15px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2) + 'V', x, 255);
            ctx.fillText('Node ' + 'ABC'[i], x, 305);
        });

        // Cuckoo appears while every node is balanced
        if (good.every(Boolean)) {
            circle('#e8c14d', 180, 195, 16);
            circle('#20130a', 186, 191, 3);
            line('#d9702b', 6, 193, 196, 208, 198);
        }
        ctx.fillStyle = '#f3dfae';
        ctx.fillText(`Stage ${stage + 1}/${STAGES.length}   Score: ${score}`, 180, 328);
        ctx.fillStyle = '#e0b04a';
        ctx.fillRect(0, 334, 360 * Math.min(held / s.hold, 1), 6);
    }

    function loop(now) {
        if (!running) return;
        const s = STAGES[stage];
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
        last = now;
        updateWeights(now);
        const volts = voltages();
        const good = volts.map((v, i) => Math.abs(v - s.targets[i]) <= s.tol);
        held = good.every(Boolean) ? held + dt : 0;
        draw(volts, good, now);

        if (held >= s.hold) {
            running = false;
            score += s.reward;
            const final = stage === STAGES.length - 1;
            message.textContent = (final ? 'Cuckoo Challenge complete!' :
                `Stage ${stage + 1} complete!`) + `\n+${s.reward} points. Score: ${score}`;
            button.textContent = final ? 'Play again' : 'Next stage';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        message.textContent = gates.some(g => now < g.stunUntil)
            ? 'Blocked by a cuckoo weight! Wait a moment.'
            : `Balance all nodes within \u00b1${s.tol} V`;
        requestAnimationFrame(loop);
    }

    function start() {
        build();
        root.style.display = 'block';
        score = 0;
        load(0);
    }

    function showUnlock() {
        if (document.getElementById('level2Btn')) return;
        const b = make('button', BUTTON + 'position:fixed;top:8px;right:8px;z-index:1500;',
            'Level 2 unlocked: play');
        b.id = 'level2Btn';
        b.onclick = start;
        document.body.appendChild(b);
    }

    document.addEventListener('level1complete', () => {
        try { localStorage.setItem('level1done', 'yes'); } catch (e) { }
        showUnlock();
    });
    window.addEventListener('load', () => {
        try { if (localStorage.getItem('level1done')) showUnlock(); } catch (e) { }
    });

    return { open: start };
})();
// Level 2: Cuckoo Challenge. Unlocks when Level 1 is completed.
const Level2 = (() => {
    // k = how strongly each node is affected by the node next to it
    const STAGES = [
        { k: 0, targets: [3.0, 2.0], tol: 0.15, hold: 2, reward: 300 },
        { k: 0.15, targets: [2.0, 3.0, 2.5], tol: 0.12, hold: 2.5, reward: 500 },
        { k: 0.25, targets: [3.2, 1.8, 2.6], tol: 0.08, hold: 3, reward: 800 }
    ];

    let stage = 0, score = 0, held = 0, last = 0, running = false;
    let root, canvas, ctx, controls, message, button, sliders = [];

    const make = (tag, css, text = '') => {
        const e = document.createElement(tag);
        e.style.cssText = css;
        e.textContent = text;
        return e;
    };

    // Cuckoo weights: each has its own speed and starting point (unsynchronized)
    const WEIGHTS = [
        { period: 3.1, offset: 0.0 },
        { period: 4.3, offset: 0.55 },
        { period: 2.6, offset: 0.3 }
    ];
    const GATE = 0.12;    // where the weight crosses the route (0 to 1)
    const HIT = 0.05;     // half width of the blocked zone
    const STUN = 1000;    // block time in milliseconds
    let gates = [];

    // Runs when the player moves a wiper: stop it at a lowered weight
    function move(i) {
        const s = sliders[i], g = gates[i], now = performance.now();
        const to = Number(s.value);
        if (now < g.stunUntil) { s.value = g.prev; return; }
        g.touched = now;
        const crosses = Math.min(g.prev, to) < GATE + HIT &&
            Math.max(g.prev, to) > GATE - HIT;
        if (g.down && crosses) {
            s.value = g.prev < GATE ? GATE - HIT : GATE + HIT;
            stun(g, now);
        }
        g.prev = Number(s.value);
    }

    // Moves the weights and detects one dropping onto a wiper
    function updateWeights(now) {
        gates.forEach((g, i) => {
            const w = WEIGHTS[i];
            const cycle = (now / 1000 / w.period + w.offset) % 1;
            const drop = Math.max(0, Math.sin(cycle * Math.PI * 2));
            const down = drop > 0.6;
            const s = sliders[i];
            if (down && !g.down && Math.abs(Number(s.value) - GATE) < HIT) {
                s.value = g.prev = GATE - HIT;
                stun(g, now);
            }
            g.down = down;
            g.weight.style.transform = `translate(-50%, ${drop * 28 - 28}px)`;
            g.weight.style.background = down ? '#c0392b' : '#b08d46';
            s.style.outline = now < g.stunUntil ? '3px solid #c0392b' : 'none';
        });
    }

    // Combo chain and countdown
    const TIME_LIMIT = 45;   // seconds per stage
    const TIME_BONUS = 3;    // extra seconds per accurate action
    const COMBO_POINTS = 50; // multiplied by the combo count
    const SETTLE = 800;      // wiper must rest this long to be judged
    let combo = 0, timeLeft = 0, stageScore = 0, failed = false;
    let note = '', noteUntil = 0;

    function say(text) {
        note = text;
        noteUntil = performance.now() + 1500;
    }

    function breakCombo() {
        if (combo > 0) say('Combo lost!');
        combo = 0;
    }

    function stun(g, now) {
        g.stunUntil = now + STUN;
        g.touched = 0;
        breakCombo();
    }

    // Judges each wiper once the player stops moving it
    function judge(now, volts) {
        const s = STAGES[stage];
        gates.forEach((g, i) => {
            if (!g.touched || now - g.touched < SETTLE) return;
            g.touched = 0;
            const error = Math.abs(volts[i] - s.targets[i]);
            if (error <= s.tol && !g.rewarded) {
                g.rewarded = true; // one reward per node per stage
                combo++;
                score += COMBO_POINTS * combo;
                timeLeft += TIME_BONUS;
                say(`Combo x${combo}! +${COMBO_POINTS * combo} points, +${TIME_BONUS}s`);
            } else if (error > Math.max(0.3, s.tol * 3)) {
                breakCombo();
            }
        });
    }

    const BUTTON = 'padding:10px 20px;margin:6px;font:16px Georgia,serif;' +
        'background:#e0b04a;color:#2b1d12;border:0;border-radius:4px;cursor:pointer;';

    function build() {
        if (root) return;
        root = make('div', 'position:fixed;inset:0;z-index:2000;overflow:auto;' +
            'background:#140d0a;color:#f3dfae;font-family:Georgia,serif;text-align:center;');
        canvas = make('canvas', 'width:min(360px,95vw);');
        canvas.width = 360;
        canvas.height = 340;
        ctx = canvas.getContext('2d');
        controls = make('div', 'width:min(340px,92vw);margin:auto;');
        message = make('p', 'white-space:pre-line;margin:8px;');
        button = make('button', BUTTON);
        button.onclick = () => {
            if (failed) { score = stageScore; load(stage); }
            else if (stage === STAGES.length - 1) start();
            else load(stage + 1);
        };
        const close = make('button', BUTTON, 'Close');
        close.onclick = () => { running = false; root.style.display = 'none'; };
        root.append(canvas, controls, message, button, close);
        document.body.appendChild(root);
    }

    function load(i) {
        stage = i;
        held = 0;
        timeLeft = TIME_LIMIT;
        stageScore = score;
        failed = false;
        noteUntil = 0;
        controls.textContent = '';
        gates = [];
        sliders = STAGES[i].targets.map((t, n) => {
            const label = make('label', 'display:block;margin:6px;',
                `Node ${'ABC'[n]}: target ${t.toFixed(2)} V`);
            const s = make('input', 'width:100%;accent-color:#e0b04a;');
            Object.assign(s, { type: 'range', min: 0, max: 1, step: 0.002, value: 0 });
            const route = make('div', 'position:relative;padding-top:28px;');
            const weight = make('div', 'position:absolute;top:26px;width:18px;height:24px;' +
                'border-radius:4px 4px 10px 10px;pointer-events:none;' +
                `left:calc(${GATE * 100}% + ${8 - GATE * 16}px);`);
            gates.push({
                weight, prev: 0, stunUntil: 0, down: false,
                touched: 0, rewarded: false
            });
            s.addEventListener('input', () => move(n));
            route.append(s, weight);
            label.appendChild(route);
            controls.appendChild(label);
            return s;
        });
        button.style.display = 'none';
        message.textContent = '';
        last = performance.now();
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    // Each node is pulled towards the average of its neighbours
    function voltages() {
        const p = sliders.map(s => Number(s.value));
        const k = STAGES[stage].k;
        return p.map((v, i) => {
            const near = [p[i - 1], p[i + 1]].filter(x => x !== undefined);
            const avg = near.reduce((a, b) => a + b, 0) / near.length;
            return 5 * ((1 - k) * v + k * avg);
        });
    }

    function circle(color, x, y, r) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function line(color, width, x1, y1, x2, y2) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function gear(x, y, r, angle) {
        for (let i = 0; i < 10; i++) {
            const a = angle + i * Math.PI / 5;
            line('#8c6b32', 7, x, y, x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7));
        }
        circle('#8c6b32', x, y, r);
        circle('#2b1d12', x, y, r / 3);
    }

    function draw(volts, good, time) {
        const s = STAGES[stage];
        ctx.fillStyle = '#241710';
        ctx.fillRect(0, 0, 360, 340);
        // Roof beams
        line('#4a3020', 14, 0, 90, 180, 0);
        line('#4a3020', 14, 360, 90, 180, 0);
        line('#4a3020', 12, 0, 80, 360, 80);
        // Moon window and gears
        circle('#1d2b4a', 180, 130, 40);
        circle('#f1ecd2', 194, 118, 13);
        line('#4a3020', 4, 140, 130, 220, 130);
        line('#4a3020', 4, 180, 90, 180, 170);
        gear(55, 140, 22, time / 900);
        gear(305, 140, 28, -time / 1200);

        const gap = 360 / (volts.length + 1);
        volts.forEach((v, i) => {
            const x = gap * (i + 1);
            if (i < volts.length - 1) line('#b87333', 4, x, 250, x + gap, 250);
            circle(good[i] ? '#6fce6a' : '#b08d46', x, 250, 32);
            circle('#2b1d12', x, 250, 24);
            ctx.fillStyle = '#f3dfae';
            ctx.font = '15px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2) + 'V', x, 255);
            ctx.fillText('Node ' + 'ABC'[i], x, 305);
        });

        // Cuckoo appears while every node is balanced
        if (good.every(Boolean)) {
            circle('#e8c14d', 180, 195, 16);
            circle('#20130a', 186, 191, 3);
            line('#d9702b', 6, 193, 196, 208, 198);
        }
        ctx.fillStyle = '#f3dfae';
        ctx.fillText(`Stage ${stage + 1}/${STAGES.length}  Score: ${score}  ` +
            `Time: ${Math.max(0, Math.ceil(timeLeft))}s  Combo: x${combo}`, 180, 328);
        ctx.fillStyle = '#e0b04a';
        ctx.fillRect(0, 334, 360 * Math.min(held / s.hold, 1), 6);
    }

    function loop(now) {
        if (!running) return;
        const s = STAGES[stage];
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
        last = now;
        updateWeights(now);
        const volts = voltages();
        const good = volts.map((v, i) => Math.abs(v - s.targets[i]) <= s.tol);
        judge(now, volts);
        timeLeft -= dt;
        held = good.every(Boolean) ? held + dt : 0;
        draw(volts, good, now);

        if (held >= s.hold) {
            running = false;
            score += s.reward;
            const final = stage === STAGES.length - 1;
            message.textContent = (final ? 'Cuckoo Challenge complete!' :
                `Stage ${stage + 1} complete!`) + `\n+${s.reward} points. Score: ${score}`;
            button.textContent = final ? 'Play again' : 'Next stage';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        if (timeLeft <= 0) {
            running = false;
            failed = true;
            combo = 0;
            message.textContent = "Time's up! Combo reset.";
            button.textContent = 'Retry stage';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        message.textContent = now < noteUntil ? note
            : gates.some(g => now < g.stunUntil)
                ? 'Blocked by a cuckoo weight! Wait a moment.'
                : `Balance all nodes within \u00b1${s.tol} V`;
        requestAnimationFrame(loop);
    }

    function start() {
        build();
        root.style.display = 'block';
        score = 0;
        combo = 0;
        load(0);
    }

    function showUnlock() {
        if (document.getElementById('level2Btn')) return;
        const b = make('button', BUTTON + 'position:fixed;top:8px;right:8px;z-index:1500;',
            'Level 2 unlocked: play');
        b.id = 'level2Btn';
        b.onclick = start;
        document.body.appendChild(b);
    }

    document.addEventListener('level1complete', () => {
        try { localStorage.setItem('level1done', 'yes'); } catch (e) { }
        showUnlock();
    });
    window.addEventListener('load', () => {
        try { if (localStorage.getItem('level1done')) showUnlock(); } catch (e) { }
    });

    return { open: start };
})();
