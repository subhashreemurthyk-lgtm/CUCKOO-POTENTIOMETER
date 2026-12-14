// Scoring, high scores, bonuses and saving
const SAVE_KEY = "clockworkCircuitSave";
let score = 0, clean = true, summary = null, checkpoint = null;
let best = [0, 0, 0, 0, 0];

// ---------- Save and load ----------
function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY,
            JSON.stringify({ unlocked, done, best, checkpoint }));
    } catch (e) { console.warn("Could not save", e); }
}

function loadGame() {
    try {
        const data = JSON.parse(localStorage.getItem(SAVE_KEY));
        if (!data) return;
        unlocked = Math.min(5, Math.max(1, data.unlocked || 1));
        done.forEach((row, i) =>
            row.forEach((_, j) => row[j] = data.done?.[i]?.[j] === true));
        best = best.map((_, i) => Number(data.best?.[i]) || 0);
        checkpoint = data.checkpoint || null;
    } catch (e) { console.warn("Could not load save", e); }
}

function makeCheckpoint() {
    checkpoint = { level, phase, lives, score, clean };
}

// ---------- Hook into the game ----------
const baseStart = startLevel;
startLevel = function (i) {
    if (i >= unlocked) return;
    baseStart(i);
    score = 0; clean = true;
    if (checkpoint && checkpoint.level === i) {
        ({ phase, lives, score, clean } = checkpoint);
        loadPhase();
    }
};

const baseDie = die;
die = function (why) {
    baseDie(why);
    clean = false;
    if (state === "over") checkpoint = null;
    else makeCheckpoint();
    saveGame();
};

const baseComplete = completePhase;
completePhase = function () {
    const finished = level, lastPhase = phase === 3;
    const parts = {
        "Phase clear": 500,
        "Voltage": volts * 5,
        "Knobs": pots.length * 100,
        "Time bonus": Math.max(0, 600 - Math.floor(t) * 10),
        "Flawless bonus": clean ? 250 : 0
    };
    if (lastPhase) {
        parts["Level clear"] = 1000;
        parts["Lives bonus"] = lives * 300;
        parts["Perfect level"] = lives === 3 ? 1000 : 0;
    }
    score += Object.values(parts).reduce((a, b) => a + b, 0);
    const newBest = score > best[finished];
    if (newBest) best[finished] = score;
    if (lastPhase) summary = { parts, score, newBest, stars: lives };

    baseComplete();   // moves to the next phase or level

    clean = true;
    if (lastPhase) checkpoint = null;
    else makeCheckpoint();
    saveGame();
};

// ---------- Screens ----------
const baseDraw = draw;
draw = function () {
    baseDraw();

    if (state === "play") {
        text(`Score: ${score}`, 12, 430, 18, "#ffffff", "left");
        text(`Level best: ${best[level]}`, 788, 430, 18, "#e6b44c", "right");
    } else if ((state === "cleared" || state === "won") && summary) {
        box("#232845", 0, 0, 800, 450);
        const title = state === "won" ? "Game complete!" : `Level ${level + 1} complete!`;
        text(title, 400, 45, 32, "#e6b44c");
        text("★".repeat(summary.stars) + "☆".repeat(3 - summary.stars), 400, 85, 32, "#e6b44c");
        text("Final phase and level rewards", 400, 115, 16);
        Object.entries(summary.parts).forEach(([name, points], i) => {
            text(name, 260, 145 + i * 25, 17, "#eef0f6", "left");
            text(`+${points}`, 540, 145 + i * 25, 17, "#7fd4ff", "right");
        });
        text(`Level score: ${summary.score}`, 400, 375, 24);
        if (summary.newBest) text("New high score!", 400, 402, 18, "#7ee0a1");
        text(state === "won" ? "Press Enter for the menu" : "Press Enter for the next level",
            400, 435, 16);
    } else {
        const total = best.reduce((a, b) => a + b, 0);
        text(`Total high score: ${total}`, 400, 330, 20, "#e6b44c");
    }
};

// ---------- Reset button ----------
const resetButton = document.createElement("button");
resetButton.textContent = "Reset progress";
resetButton.onclick = () => {
    if (!confirm("Delete all saved progress and high scores?")) return;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
    location.reload();
};
document.body.appendChild(resetButton);

loadGame();
renderMenu();