// Level 3: Gear Factory. Unlocks when Level 2 is completed.
const Level3 = (() => {
    // mesh = how much neighbouring nodes pull voltage DOWN
    // ripple = voltage wobble caused by the turning gears
    const PHASES = [
        { targets: [2.0, 3.0, 1.5], mesh: 0.10, ripple: 0, tol: 0.15, hold: 2, reward: 500 },
        { targets: [2.8, 1.6, 3.2], mesh: 0.15, ripple: 0.04, tol: 0.12, hold: 2.5, reward: 700 },
        { targets: [1.5, 2.5, 2.0, 3.0], mesh: 0.18, ripple: 0.03, tol: 0.10, hold: 3, reward: 900 },
        { targets: [2.6, 1.4, 3.1, 2.2], mesh: 0.22, ripple: 0.04, tol: 0.08, hold: 3, reward: 1200 }
    ];

    let phase = 0, score = 0, held = 0, last = 0, running = false;
    let root, canvas, ctx, controls, message, button, sliders = [];

    const make = (tag, css, text = '') => {
        const e = document.createElement(tag);
        e.style.cssText = css;
        e.textContent = text;
        return e;
    };

    const BUTTON = 'padding:10px 20px;margin:6px;font:16px Georgia,serif;' +
        'background:#e07b39;color:#14181c;border:0;border-radius:4px;cursor:pointer;';

    function build() {
        if (root) return;
        root = make('div', 'position:fixed;inset:0;z-index:3000;overflow:auto;' +
            'background:#14181c;color:#e8ecef;font-family:Georgia,serif;text-align:center;');
        canvas = make('canvas', 'width:min(360px,95vw);');
        canvas.width = 360;
        canvas.height = 300;
        ctx = canvas.getContext('2d');
        controls = make('div', 'width:min(340px,92vw);margin:auto;');
        message = make('p', 'white-space:pre-line;margin:8px;');
        button = make('button', BUTTON);
        button.onclick = () => phase === PHASES.length - 1 ? start() : load(phase + 1);
        const close = make('button', BUTTON, 'Close');
        close.onclick = () => { running = false; root.style.display = 'none'; };
        root.append(canvas, controls, message, button, close);
        document.body.appendChild(root);
    }

    function load(i) {
        phase = i;
        held = 0;
        controls.textContent = '';
        sliders = PHASES[i].targets.map((t, n) => {
            const label = make('label', 'display:block;margin:6px;',
                `Node ${'ABCD'[n]}: target ${t.toFixed(2)} V`);
            const s = make('input', 'width:100%;accent-color:#e07b39;');
            Object.assign(s, { type: 'range', min: 0, max: 1, step: 0.002, value: 0 });
            label.appendChild(s);
            controls.appendChild(label);
            return s;
        });
        button.style.display = 'none';
        last = performance.now();
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    function voltages(time) {
        const p = sliders.map(s => Number(s.value));
        const { mesh, ripple } = PHASES[phase];
        return p.map((v, i) => {
            const near = [p[i - 1], p[i + 1]].filter(x => x !== undefined);
            const avg = near.reduce((a, b) => a + b, 0) / near.length;
            const wobble = ripple * Math.sin(time / 500 + i * 2);
            return Math.max(0, Math.min(5, 5 * (v - mesh * avg) + wobble));
        });
    }

    function gear(x, y, r, angle, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        const teeth = Math.round(r / 3);
        for (let i = 0; i < teeth; i++) {
            ctx.rotate(Math.PI * 2 / teeth);
            ctx.fillRect(-4, -r - 7, 8, 10);
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14181c';
        ctx.beginPath();
        ctx.arc(0, 0, r / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function background(time) {
        ctx.fillStyle = '#222b33';
        ctx.fillRect(0, 0, 360, 300);
        // Furnace windows that flicker
        for (let x = 25; x < 360; x += 90) {
            ctx.fillStyle = `rgb(${200 + 40 * Math.sin(time / 200 + x)}, 110, 40)`;
            ctx.fillRect(x, 25, 40, 55);
            ctx.fillStyle = '#222b33';
            ctx.fillRect(x + 18, 25, 4, 55);
        }
        // Large background gears
        gear(60, 125, 55, time / 2500, '#39444e');
        gear(165, 105, 40, -time / 1800, '#465360');
        gear(285, 130, 65, time / 3000, '#39444e');
        // Conveyor belt carrying crates
        ctx.fillStyle = '#4b4f54';
        ctx.fillRect(0, 160, 360, 8);
        ctx.fillStyle = '#9a6b3f';
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(((time / 25 + i * 100) % 400) - 30, 142, 24, 18);
        }
    }

    function draw(volts, good, time) {
        background(time);
        const gap = 360 / (volts.length + 1);
        volts.forEach((v, i) => {
            const x = gap * (i + 1);
            const direction = i % 2 ? -1 : 1;
            // Balanced nodes turn smoothly and glow green
            const angle = direction * time / (good[i] ? 600 : 3000);
            gear(x, 215, 27, angle, good[i] ? '#5fbf77' : '#c08a45');
            ctx.fillStyle = '#e8ecef';
            ctx.font = '14px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2) + 'V', x, 262);
            ctx.fillText('Node ' + 'ABCD'[i], x, 278);
        });
        ctx.fillText(`Phase ${phase + 1}/${PHASES.length}   Score: ${score}`, 180, 17);
        ctx.fillStyle = '#e07b39';
        ctx.fillRect(0, 292, 360 * Math.min(held / PHASES[phase].hold, 1), 8);
    }

    function loop(now) {
        if (!running) return;
        const p = PHASES[phase];
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
        last = now;
        const volts = voltages(now);
        const good = volts.map((v, i) => Math.abs(v - p.targets[i]) <= p.tol);
        held = good.every(Boolean) ? held + dt : 0;
        draw(volts, good, now);

        if (held >= p.hold) {
            running = false;
            score += p.reward;
            const final = phase === PHASES.length - 1;
            message.textContent = (final ? 'Gear Factory complete!' :
                `Phase ${phase + 1} complete!`) + `\n+${p.reward} points. Score: ${score}`;
            button.textContent = final ? 'Play again' : 'Next phase';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        message.textContent = `Balance all nodes within \u00b1${p.tol} V\n` +
            'Each node lowers its neighbours.';
        requestAnimationFrame(loop);
    }

    function start() {
        build();
        root.style.display = 'block';
        score = 0;
        load(0);
    }

    function showUnlock() {
        if (document.getElementById('level3Btn')) return;
        const b = make('button', BUTTON + 'position:fixed;top:8px;left:8px;z-index:2500;',
            'Level 3 unlocked: play');
        b.id = 'level3Btn';
        b.onclick = start;
        document.body.appendChild(b);
    }

    document.addEventListener('level2complete', () => {
        try { localStorage.setItem('level2done', 'yes'); } catch (e) { }
        showUnlock();
    });
    window.addEventListener('load', () => {
        try { if (localStorage.getItem('level2done')) showUnlock(); } catch (e) { }
    });

    return { open: start };
})();
// Level 3: Gear Factory. Unlocks when Level 2 is completed.
const Level3 = (() => {
    // mesh = how much neighbouring nodes pull voltage DOWN
    // ripple = voltage wobble caused by the turning gears
    const PHASES = [
        { targets: [2.0, 3.0, 1.5], mesh: 0.10, ripple: 0, tol: 0.15, hold: 2, reward: 500, time: 40, speed: 1 },
        { targets: [2.8, 1.6, 3.2], mesh: 0.15, ripple: 0.04, tol: 0.12, hold: 2.5, reward: 700, time: 35, speed: 1.3 },
        { targets: [1.5, 2.5, 2.0, 3.0], mesh: 0.18, ripple: 0.03, tol: 0.10, hold: 3, reward: 900, time: 30, speed: 1.6 },
        { targets: [2.6, 1.4, 3.1, 2.2], mesh: 0.22, ripple: 0.04, tol: 0.08, hold: 3, reward: 1200, time: 25, speed: 1.9 }
    ];

    let phase = 0, score = 0, held = 0, last = 0, running = false;
    let root, canvas, ctx, controls, message, button, sliders = [];

    const make = (tag, css, text = '') => {
        const e = document.createElement(tag);
        e.style.cssText = css;
        e.textContent = text;
        return e;
    };

    // Obstacles stay in the lower part of each route, so targets stay reachable
    const HIT = 0.04;    // half width of an obstacle
    const STUN = 900;    // block time in milliseconds
    const PENALTY = 2;   // seconds lost per collision
    let obstacles = [], timeLeft = 0, failed = false;

    function collide(o, i, side, now) {
        sliders[i].value = o.prev = o.pos + side * (HIT + 0.002);
        o.stunUntil = now + STUN;
        timeLeft -= PENALTY;
    }

    // The player moves a wiper: it cannot pass through a solid obstacle
    function move(i) {
        const s = sliders[i], o = obstacles[i], now = performance.now();
        const to = Number(s.value);
        if (!running || now < o.stunUntil) { s.value = o.prev; return; }
        const crosses = Math.min(o.prev, to) < o.pos + HIT &&
            Math.max(o.prev, to) > o.pos - HIT;
        if (o.solid && crosses) collide(o, i, o.prev < o.pos ? -1 : 1, now);
        else o.prev = to;
    }

    // Moves the obstacles and checks whether one has run into a wiper
    function updateObstacles(now) {
        const { speed } = PHASES[phase];
        obstacles.forEach((o, i) => {
            const t = now / 1000 * speed + i * 1.7;
            if (o.type === 'gear') {
                o.pos = 0.17 + 0.09 * Math.sin(t * (1 + i * 0.15)); // patrols the route
                o.solid = true;
                o.el.style.transform = `translate(-50%, 0) rotate(${t * 180}deg)`;
            } else {
                const drop = Math.max(0, Math.sin(t * 2));
                o.pos = 0.2;
                o.solid = drop > 0.6;                               // piston is down
                o.el.style.transform = `translate(-50%, ${drop * 26 - 26}px)`;
            }
            o.el.style.left = `calc(${o.pos * 100}% + ${8 - o.pos * 16}px)`;
            o.el.style.background = o.solid ? '#d9453b' : '#8a949c';
            const value = Number(sliders[i].value);
            if (o.solid && now >= o.stunUntil && Math.abs(value - o.pos) < HIT) {
                collide(o, i, o.prev < o.pos ? -1 : 1, now);
            }
            sliders[i].style.outline = now < o.stunUntil ? '3px solid #d9453b' : 'none';
        });
    }

    const BUTTON = 'padding:10px 20px;margin:6px;font:16px Georgia,serif;' +
        'background:#e07b39;color:#14181c;border:0;border-radius:4px;cursor:pointer;';

    function build() {
        if (root) return;
        root = make('div', 'position:fixed;inset:0;z-index:3000;overflow:auto;' +
            'background:#14181c;color:#e8ecef;font-family:Georgia,serif;text-align:center;');
        canvas = make('canvas', 'width:min(360px,95vw);');
        canvas.width = 360;
        canvas.height = 300;
        ctx = canvas.getContext('2d');
        controls = make('div', 'width:min(340px,92vw);margin:auto;');
        message = make('p', 'white-space:pre-line;margin:8px;');
        button = make('button', BUTTON);
        button.onclick = () => {
            if (failed) load(phase);
            else if (phase === PHASES.length - 1) start();
            else load(phase + 1);
        };
        const close = make('button', BUTTON, 'Close');
        close.onclick = () => { running = false; root.style.display = 'none'; };
        root.append(canvas, controls, message, button, close);
        document.body.appendChild(root);
    }

    function load(i) {
        phase = i;
        held = 0;
        failed = false;
        timeLeft = PHASES[i].time;
        obstacles = [];
        controls.textContent = '';
        sliders = PHASES[i].targets.map((t, n) => {
            const label = make('label', 'display:block;margin:6px;',
                `Node ${'ABCD'[n]}: target ${t.toFixed(2)} V`);
            const s = make('input', 'width:100%;accent-color:#e07b39;');
            Object.assign(s, { type: 'range', min: 0, max: 1, step: 0.002, value: 0 });
            // Gears on every route at first; pistons join from phase 2
            const type = i > 0 && n % 2 ? 'piston' : 'gear';
            const route = make('div', 'position:relative;padding-top:26px;');
            const el = make('div', 'position:absolute;top:24px;width:20px;height:20px;' +
                'pointer-events:none;' + (type === 'gear'
                    ? 'clip-path:polygon(35% 0,65% 0,65% 25%,100% 35%,100% 65%,75% 65%,' +
                    '65% 100%,35% 100%,35% 75%,0 65%,0 35%,25% 35%);'
                    : 'border-radius:3px;'));
            obstacles.push({ type, el, pos: 0.2, prev: 0, solid: false, stunUntil: 0 });
            s.addEventListener('input', () => move(n));
            route.append(s, el);
            label.appendChild(route);
            controls.appendChild(label);
            return s;
        });
        button.style.display = 'none';
        last = performance.now();
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    function voltages(time) {
        const p = sliders.map(s => Number(s.value));
        const { mesh, ripple } = PHASES[phase];
        return p.map((v, i) => {
            const near = [p[i - 1], p[i + 1]].filter(x => x !== undefined);
            const avg = near.reduce((a, b) => a + b, 0) / near.length;
            const wobble = ripple * Math.sin(time / 500 + i * 2);
            return Math.max(0, Math.min(5, 5 * (v - mesh * avg) + wobble));
        });
    }

    function gear(x, y, r, angle, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        const teeth = Math.round(r / 3);
        for (let i = 0; i < teeth; i++) {
            ctx.rotate(Math.PI * 2 / teeth);
            ctx.fillRect(-4, -r - 7, 8, 10);
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14181c';
        ctx.beginPath();
        ctx.arc(0, 0, r / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function background(time) {
        ctx.fillStyle = '#222b33';
        ctx.fillRect(0, 0, 360, 300);
        // Furnace windows that flicker
        for (let x = 25; x < 360; x += 90) {
            ctx.fillStyle = `rgb(${200 + 40 * Math.sin(time / 200 + x)}, 110, 40)`;
            ctx.fillRect(x, 25, 40, 55);
            ctx.fillStyle = '#222b33';
            ctx.fillRect(x + 18, 25, 4, 55);
        }
        // Large background gears
        gear(60, 125, 55, time / 2500, '#39444e');
        gear(165, 105, 40, -time / 1800, '#465360');
        gear(285, 130, 65, time / 3000, '#39444e');
        // Conveyor belt carrying crates
        ctx.fillStyle = '#4b4f54';
        ctx.fillRect(0, 160, 360, 8);
        ctx.fillStyle = '#9a6b3f';
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(((time / 25 + i * 100) % 400) - 30, 142, 24, 18);
        }
    }

    function draw(volts, good, time) {
        background(time);
        const gap = 360 / (volts.length + 1);
        volts.forEach((v, i) => {
            const x = gap * (i + 1);
            const direction = i % 2 ? -1 : 1;
            // Balanced nodes turn smoothly and glow green
            const angle = direction * time / (good[i] ? 600 : 3000);
            gear(x, 215, 27, angle, good[i] ? '#5fbf77' : '#c08a45');
            ctx.fillStyle = '#e8ecef';
            ctx.font = '14px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2) + 'V', x, 262);
            ctx.fillText('Node ' + 'ABCD'[i], x, 278);
        });
        ctx.fillText(`Phase ${phase + 1}/${PHASES.length}   Score: ${score}   ` +
            `Time: ${Math.max(0, Math.ceil(timeLeft))}s`, 180, 17);
        ctx.fillStyle = '#e07b39';
        ctx.fillRect(0, 292, 360 * Math.min(held / PHASES[phase].hold, 1), 8);
    }

    function loop(now) {
        if (!running) return;
        const p = PHASES[phase];
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
        last = now;
        updateObstacles(now);
        timeLeft -= dt;
        const volts = voltages(now);
        const good = volts.map((v, i) => Math.abs(v - p.targets[i]) <= p.tol);
        held = good.every(Boolean) ? held + dt : 0;
        draw(volts, good, now);

        if (held >= p.hold) {
            running = false;
            score += p.reward;
            const final = phase === PHASES.length - 1;
            message.textContent = (final ? 'Gear Factory complete!' :
                `Phase ${phase + 1} complete!`) + `\n+${p.reward} points. Score: ${score}`;
            button.textContent = final ? 'Play again' : 'Next phase';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        if (timeLeft <= 0) {
            running = false;
            failed = true;
            message.textContent = "Time's up!";
            button.textContent = 'Retry phase';
            button.style.display = 'inline-block';
            sliders.forEach(x => x.disabled = true);
            return;
        }
        message.textContent = obstacles.some(o => now < o.stunUntil)
            ? `Collision! -${PENALTY} seconds`
            : `Balance all nodes within \u00b1${p.tol} V\nEach node lowers its neighbours.`;
        requestAnimationFrame(loop);
    }

    function start() {
        build();
        root.style.display = 'block';
        score = 0;
        load(0);
    }

    function showUnlock() {
        if (document.getElementById('level3Btn')) return;
        const b = make('button', BUTTON + 'position:fixed;top:8px;left:8px;z-index:2500;',
            'Level 3 unlocked: play');
        b.id = 'level3Btn';
        b.onclick = start;
        document.body.appendChild(b);
    }

    document.addEventListener('level2complete', () => {
        try { localStorage.setItem('level2done', 'yes'); } catch (e) { }
        showUnlock();
    });
    window.addEventListener('load', () => {
        try { if (localStorage.getItem('level2done')) showUnlock(); } catch (e) { }
    });

    return { open: start };
})();