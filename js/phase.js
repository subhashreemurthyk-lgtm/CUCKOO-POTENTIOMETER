// Level 1: four phases with rising voltage accuracy.
// Use: Level1Phases.start() when Level 1 begins,
//      Level1Phases.update(voltage) every frame.
const Level1Phases = (() => {
    const PHASES = [
        { target: 2.5, tolerance: 0.40, hold: 1.0, reward: 100 },
        { target: 3.5, tolerance: 0.25, hold: 1.5, reward: 200 },
        { target: 1.2, tolerance: 0.15, hold: 2.0, reward: 300 },
        { target: 4.1, tolerance: 0.07, hold: 2.5, reward: 500 }
    ];

    let index = 0, score = 0, held = 0, last = 0, running = false;
    let panel, info, bar, modal, message, button;

    function build() {
        if (panel) return;
        const box = 'position:fixed;z-index:1000;font-family:Georgia,serif;' +
            'background:#2b1d12;color:#f3dfae;border:2px solid #b08d46;' +
            'border-radius:8px;text-align:center;';

        panel = document.createElement('div');
        panel.style.cssText = box +
            'bottom:12px;left:50%;transform:translateX(-50%);padding:10px;' +
            'width:min(320px,90vw);pointer-events:none;';
        info = document.createElement('div');
        info.style.whiteSpace = 'pre-line';
        const track = document.createElement('div');
        track.style.cssText = 'height:8px;margin-top:6px;background:#553d24;';
        bar = document.createElement('div');
        bar.style.cssText = 'height:100%;width:0;background:#e0b04a;';
        track.appendChild(bar);
        panel.append(info, track);

        modal = document.createElement('div');
        modal.style.cssText = box +
            'top:50%;left:50%;transform:translate(-50%,-50%);padding:24px;' +
            'width:min(300px,85vw);display:none;';
        message = document.createElement('p');
        message.style.whiteSpace = 'pre-line';
        button = document.createElement('button');
        button.style.cssText = 'padding:10px 20px;font:inherit;cursor:pointer;' +
            'background:#e0b04a;color:#2b1d12;border:0;border-radius:4px;';
        button.addEventListener('click', next);
        modal.append(message, button);

        document.body.append(panel, modal);
    }

    function load(i) {
        index = i;
        held = 0;
        last = performance.now();
        running = true;
        modal.style.display = 'none';
        panel.style.display = 'block';
        bar.style.width = '0';
        // Lets your game reset the wiper for each phase
        document.dispatchEvent(new CustomEvent('phasestart', { detail: i + 1 }));
    }

    function complete() {
        running = false;
        const p = PHASES[index];
        score += p.reward;
        const final = index === PHASES.length - 1;
        message.textContent = final
            ? `Level 1 complete!\n+${p.reward} points\nTotal score: ${score}`
            : `Phase ${index + 1} complete!\n+${p.reward} points\nScore: ${score}`;
        button.textContent = final ? 'Play again' : 'Next phase';
        if (final) document.dispatchEvent(new CustomEvent('level1complete'));
        panel.style.display = 'none';
        modal.style.display = 'block';
        button.focus();
    }

    function next() {
        if (index === PHASES.length - 1) start();
        else load(index + 1);
    }

    function start() {
        build();
        score = 0;
        load(0);
    }

    function update(voltage) {
        if (!running) return;
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;

        const p = PHASES[index];
        const inRange = Math.abs(voltage - p.target) <= p.tolerance;
        held = inRange ? held + dt : 0;

        info.textContent =
            `Phase ${index + 1} of ${PHASES.length}   Score: ${score}\n` +
            `Target: ${p.target.toFixed(2)} V (\u00b1${p.tolerance.toFixed(2)})\n` +
            `Now: ${voltage.toFixed(2)} V ${inRange ? 'Hold it!' : ''}`;
        bar.style.width = Math.min(held / p.hold, 1) * 100 + '%';

        if (held >= p.hold) complete();
    }

    return { start, update };
})();