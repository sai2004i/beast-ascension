/* =========================================================
   BEAST ASCENSION ENGINE v2.0 — AMOLED + RPG + ANALYTICS
========================================================= */

let trainingMode = localStorage.getItem("beastTrainingMode") || "gym";
let homeTrainingSubtype = localStorage.getItem("beastHomeTrainingSubtype") || "pack";
let activeWorkout = null;
let workoutTimer = null;
let workoutStartTime = null;
let workoutPausedTime = 0;
let isWorkoutTimerRunning = false;
let workoutTimerWasStarted = false;
let completedSetIds = new Set();
let workoutSetCount = 0;
let workoutOpenedAt = null;
let activeWorkoutMode = "gym";
let workoutOpener = null;
let intelOpener = null;
let workoutDraftSaveTimer = null;
let restTimerInterval = null;
let restSecondsRemaining = 0;
let restTimerTotalSeconds = 60;
let restEndsAt = 0;
let restTimerPaused = false;
let calendarViewDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let weightTrendRangeDays = 30;
const ACTIVE_WORKOUT_DRAFT_KEY = "beastActiveWorkoutDraft";
const NUTRITION_HISTORY_KEY = "beastNutritionHistory";
const NUTRITION_GOALS_KEY = "beastNutritionGoals";

/* Set-by-Set Split Timer State */
let exerciseSplitTimes = {};
let activeSplitIndex = null;
let splitTimerInterval = null;
let splitStartTime = null;

const defaultProgress = {
    workoutsCompleted: 0,
    level: 1,
    gyomei: 0,
    akaza: 0,
    toji: 0,
    baki: 0,
    fusion: 0,
    hybrid: 0,
    lastWorkoutDate: null,
    streak: 0
};

let beastProgress = { ...defaultProgress };
try {
    const saved = JSON.parse(localStorage.getItem("beastProgress"));
    if (saved && typeof saved === "object") beastProgress = { ...defaultProgress, ...saved };
} catch (_) {}

/* Next-Level 6-Day Beast Catalog (Gym + Home Pack + Home Gripper) */
const workouts = {
    gyomei: {
        owner: "🗿 GYOMEI — STRENGTH & SIZE",
        title: "TITAN STRENGTH",
        description: "Paused squats, bench drive, stiff-leg pulls, and heavy rowing for dense skeletal mass.",
        image: "assets/gyomei.png",
        gym: [
            { name: "Paused Barbell Back Squat", sets: "4 sets × 5–6 reps", rest: 150 },
            { name: "Barbell Bench Press", sets: "4 sets × 5–8 reps", rest: 135 },
            { name: "Romanian Deadlift", sets: "3 sets × 6–8 reps", rest: 120 },
            { name: "Weighted Pull-ups / Lat Pulldown", sets: "4 sets × 6–10 reps", rest: 105 },
            { name: "Leg Press", sets: "3 sets × 10–12 reps", rest: 90 },
            { name: "Standing Calf Raise", sets: "4 sets × 12–15 reps", rest: 60 }
        ],
        home: [
            { name: "Paused Backpack Squats", sets: "4 sets × 12–18 reps", rest: 90 },
            { name: "Explosive Push-ups", sets: "4 sets × 8–15 reps", rest: 75 },
            { name: "Bulgarian Split Squats", sets: "4 sets × 10–14 each leg", rest: 75 },
            { name: "Backpack Romanian Deadlift", sets: "4 sets × 12–15 reps", rest: 75 },
            { name: "Inverted Table Rows / Towel Rows", sets: "4 sets × 10–15 reps", rest: 75 },
            { name: "Single-leg Calf Raises", sets: "4 sets × 15–25 reps", rest: 45 }
        ]
    },
    akaza: {
        owner: "👊 AKAZA — EXPLOSIVE POWER",
        title: "DEMON FISTS",
        description: "Push press, weighted dips, explosive med-ball passes, deltoid burnouts, and combo rounds.",
        image: "assets/akaza.png",
        gym: [
            { name: "Barbell Bench Press", sets: "4 sets × 6–8 reps", rest: 120 },
            { name: "Push Press", sets: "4 sets × 5–7 reps", rest: 120 },
            { name: "Incline Dumbbell Press", sets: "3 sets × 8–12 reps", rest: 90 },
            { name: "Medicine Ball Chest Pass", sets: "4 sets × 6 explosive throws", rest: 75 },
            { name: "Cable Triceps Pushdown", sets: "3 sets × 10–15 reps", rest: 60 },
            { name: "Lateral Raises", sets: "4 sets × 14–20 reps", rest: 45 },
            { name: "Fast Shadow Boxing", sets: "6 rounds × 45s fast / 30s rest", rest: 45 }
        ],
        home: [
            { name: "Explosive Push-ups", sets: "5 sets × 6–12 reps", rest: 75 },
            { name: "Pike Push-ups", sets: "4 sets × 8–14 reps", rest: 60 },
            { name: "Diamond Push-ups", sets: "3 sets × max controlled reps", rest: 60 },
            { name: "Backpack Overhead Press", sets: "4 sets × 10–15 reps", rest: 60 },
            { name: "Fast Shadow Boxing", sets: "6 rounds × 45s fast / 30s rest", rest: 45 }
        ]
    },
    toji: {
        owner: "⚡ TOJI — SPEED & ATHLETICISM",
        title: "HEAVENLY SPEED",
        description: "Plyometric leaps, sprint intervals, reactive lunges, and anti-rotation core speed.",
        image: "assets/toji.png",
        gym: [
            { name: "Box Jumps", sets: "5 sets × 4 explosive reps", rest: 90 },
            { name: "Jump Squats", sets: "4 sets × 6–10 reps", rest: 75 },
            { name: "Walking Lunges", sets: "3 sets × 12 each leg", rest: 75 },
            { name: "Sprint Intervals", sets: "8 × 40–60m max effort", rest: 90 },
            { name: "Hanging Knee Raises", sets: "4 sets × 12–15 reps", rest: 60 },
            { name: "Plank", sets: "3 sets × 45–60s", rest: 45 }
        ],
        home: [
            { name: "Sprint Intervals", sets: "8 × 40–60m sprints", rest: 90 },
            { name: "Broad Jumps", sets: "5 sets × 4 reps", rest: 75 },
            { name: "Jump Squats", sets: "4 sets × 8–12 reps", rest: 60 },
            { name: "Reverse Lunges", sets: "4 sets × 12 each leg", rest: 60 },
            { name: "Mountain Climbers", sets: "4 sets × 30s sprint", rest: 45 },
            { name: "Plank", sets: "4 sets × 45–60s", rest: 45 }
        ]
    },
    baki: {
        owner: "🐉 BAKI — RAW POWER",
        title: "MONSTER POWER",
        description: "Heavy deadlifts, pull-ups, barbell rows, farmer carries, and grip/arm brutality.",
        image: "assets/baki.png",
        gym: [
            { name: "Deadlift", sets: "4 sets × 3–5 reps", rest: 165 },
            { name: "Pull-ups", sets: "4 sets × max reps", rest: 105 },
            { name: "Barbell Row", sets: "4 sets × 6–10 reps", rest: 105 },
            { name: "Farmer's Carry", sets: "4 rounds × 30–40m", rest: 75 },
            { name: "Hammer Curls", sets: "4 sets × 8–12 reps", rest: 60 },
            { name: "Hanging Leg Raises", sets: "3 sets × 12–15 reps", rest: 60 }
        ],
        home: [
            { name: "Pull-ups", sets: "5 sets × max reps", rest: 90 },
            { name: "Backpack Rows", sets: "4 sets × 12–20 reps", rest: 75 },
            { name: "Heavy Backpack Carry", sets: "4 rounds × 45s", rest: 60 },
            { name: "Backpack Hammer Curls", sets: "4 sets × 10–15 reps", rest: 60 },
            { name: "Towel Grip Hang", sets: "4 sets × 30–45s", rest: 60 },
            { name: "Floor Leg Raises", sets: "4 sets × 15–20 reps", rest: 45 }
        ]
    },
    fusion: {
        owner: "🗿⚡ GYOMEI + TOJI — FUSION",
        title: "BEAST ATHLETE",
        description: "Front squats, push press, barbell rows, explosive push-ups, lunges, and heavy carries.",
        image: "assets/day5.png",
        gym: [
            { name: "Front Squat", sets: "4 sets × 5–7 reps", rest: 120 },
            { name: "Push Press", sets: "4 sets × 5–8 reps", rest: 105 },
            { name: "Barbell Row", sets: "4 sets × 6–10 reps", rest: 90 },
            { name: "Explosive Push-ups", sets: "4 sets × 8–12 reps", rest: 75 },
            { name: "Walking Lunges", sets: "3 sets × 12 each leg", rest: 75 },
            { name: "Farmer's Carry", sets: "4 rounds × 30–40m", rest: 75 }
        ],
        home: [
            { name: "Backpack Front Squats", sets: "4 sets × 12–18 reps", rest: 75 },
            { name: "Explosive Push-ups", sets: "5 sets × 6–12 reps", rest: 75 },
            { name: "Backpack Rows", sets: "4 sets × 12–20 reps", rest: 75 },
            { name: "Walking Lunges", sets: "4 sets × 14 each leg", rest: 60 },
            { name: "Broad Jumps", sets: "5 sets × 4 reps", rest: 75 },
            { name: "Heavy Backpack Carry", sets: "4 rounds × 45s", rest: 60 }
        ]
    },
    hybrid: {
        owner: "⚔️ ALL 4 BEASTS — HYBRID ASCENSION",
        title: "ULTIMATE HYBRID",
        description: "Peak crucible combining barbell squats, bench, pulls, explosive push-ups, sprints, and carries.",
        image: "assets/hybrid.png",
        gym: [
            { name: "Barbell Squat", sets: "3 sets × 5–7 reps", rest: 135 },
            { name: "Barbell Bench Press", sets: "3 sets × 5–8 reps", rest: 120 },
            { name: "Pull-ups", sets: "3 sets × max reps", rest: 90 },
            { name: "Explosive Push-ups", sets: "3 sets × 8–12 reps", rest: 60 },
            { name: "Sprint Intervals", sets: "6 × 40m", rest: 90 },
            { name: "Farmer's Carry", sets: "3 rounds × 30m", rest: 60 },
            { name: "Hanging Leg Raises", sets: "3 sets × 12–15 reps", rest: 60 }
        ],
        home: [
            { name: "Backpack Squats", sets: "4 sets × 15–20 reps", rest: 75 },
            { name: "Push-ups", sets: "4 sets × max reps", rest: 60 },
            { name: "Pull-ups", sets: "4 sets × max reps", rest: 90 },
            { name: "Explosive Push-ups", sets: "4 sets × 6–10 reps", rest: 60 },
            { name: "Sprint Intervals", sets: "6 × 40m", rest: 90 },
            { name: "Heavy Backpack Carry", sets: "4 rounds × 45s", rest: 60 },
            { name: "Floor Leg Raises", sets: "4 sets × 15–20 reps", rest: 45 }
        ]
    }
};

const homeTrainingPlans = {
    pack: [
        {
            key: "pack_titan", day: "DAY 1", owner: "TITAN", title: "UPPER STRENGTH",
            category: "STRENGTH + MUSCLE", description: "Controlled pushing & pack rowing for upper density.",
            image: "assets/gyomei.png",
            exercises: [
                ["Push-ups", "4 sets × 10–18 reps", 75],
                ["Pike push-ups", "3 sets × 8–12 reps", 60],
                ["Secure backpack rows", "4 sets × 12–16 reps", 75],
                ["Backpack floor press", "3 sets × 12–16 reps", 60],
                ["Plank", "3 sets × 45–60 sec", 45]
            ]
        },
        {
            key: "pack_demon", day: "DAY 2", owner: "DEMON", title: "SPEED + ENGINE",
            category: "SPEED + STAMINA", description: "Acceleration sprints, fast-feet bursts, and conditioning.",
            image: "assets/akaza.png",
            exercises: [
                ["Dynamic warm-up", "8 minutes", 30],
                ["Acceleration runs on clear, grippy ground", "6 × 15 m; walk back recovery", 75],
                ["Fast-feet drill", "4 × 20 sec", 45],
                ["Mountain climbers", "4 × 30 sec", 45],
                ["Brisk walk", "10 minutes", 30]
            ]
        },
        {
            key: "pack_colossus", day: "DAY 3", owner: "COLOSSUS", title: "LEG STRENGTH",
            category: "LEGS + POWER", description: "Loaded squats, single-leg drives, and posterior chain tension.",
            image: "assets/toji.png",
            exercises: [
                ["Backpack squats", "4 sets × 10–16 reps", 90],
                ["Reverse lunges", "3 sets × 10–14 each leg", 60],
                ["Bulgarian Split Squats", "3 sets × 10–14 each leg", 75],
                ["Backpack Romanian deadlift", "3 sets × 12–15 reps", 75],
                ["Single-leg Calf Raises", "4 sets × 15–25 reps", 45]
            ]
        },
        {
            key: "pack_shadow", day: "DAY 4", owner: "SHADOW", title: "BACK + POSTERIOR",
            category: "BACK + ARMS", description: "Heavy pack rows, curls, hinges, and scapular endurance.",
            image: "assets/baki.png",
            exercises: [
                ["Secure backpack rows", "4 sets × 12–20 reps", 75],
                ["Backpack hammer curls", "3 sets × 10–15 reps", 60],
                ["Backpack Romanian deadlift", "3 sets × 12–15 reps", 75],
                ["Prone W raises", "3 sets × 12–15 reps", 45],
                ["Reverse snow angels", "3 sets × 12–15 reps", 45]
            ]
        },
        {
            key: "pack_beast", day: "DAY 5", owner: "BEAST", title: "FULL-BODY MUSCLE",
            category: "HYPERTROPHY", description: "Full-body strength & hypertrophy circuit with controlled tempo.",
            image: "assets/day5.png",
            exercises: [
                ["Explosive Push-ups", "3 sets × 8–12 reps", 75],
                ["Backpack squats", "3 sets × 12–16 reps", 75],
                ["Secure backpack rows", "3 sets × 12–16 reps", 75],
                ["Glute bridges", "3 sets × 15–20 reps", 45],
                ["Pike push-ups", "3 sets × 8–12 reps", 60],
                ["Floor Leg Raises", "3 sets × 12–18 reps", 45]
            ]
        },
        {
            key: "pack_ascension", day: "DAY 6", owner: "ASCENSION", title: "ATHLETIC CONDITIONING",
            category: "WORK CAPACITY", description: "High-output conditioning while keeping crisp form.",
            image: "assets/hybrid.png",
            exercises: [
                ["March or jog in place", "3 × 45 sec", 30],
                ["Jump Squats", "4 sets × 8–12 reps", 60],
                ["Push-ups", "3 sets × max controlled reps", 60],
                ["Mountain climbers", "4 × 30 sec", 45],
                ["Towel Grip Hang", "3 sets × 30–45 sec", 60]
            ]
        }
    ],
    gripper: [
        {
            key: "grip_titan", day: "DAY 1", owner: "TITAN", title: "PUSHING + GRIP",
            category: "STRENGTH + FOREARMS", description: "Upper pushing strength paired with controlled gripper work.",
            image: "assets/baki.png",
            exercises: [
                ["Push-ups", "4 sets × 10–18 reps", 75],
                ["Pike push-ups", "3 sets × 8–14 reps", 60],
                ["Diamond Push-ups", "3 sets × 8–14 reps", 60],
                ["Plank", "3 sets × 45–60 sec", 45],
                ["Hand-gripper squeezes", "4 sets × 10–15 each hand", 60]
            ]
        },
        {
            key: "grip_demon", day: "DAY 2", owner: "DEMON", title: "SPEED + STAMINA",
            category: "SPEED + CONDITIONING", description: "Sprint bursts, footwork, and aerobic engine.",
            image: "assets/toji.png",
            exercises: [
                ["Dynamic warm-up", "8 minutes", 30],
                ["Acceleration runs on clear, grippy ground", "6 × 15 m; walk back recovery", 75],
                ["Fast-feet drill", "4 × 20 sec", 45],
                ["Mountain climbers", "4 × 30 sec", 45],
                ["Easy walk", "10 minutes", 30]
            ]
        },
        {
            key: "grip_colossus", day: "DAY 3", owner: "COLOSSUS", title: "LEGS + POWER",
            category: "LOWER BODY", description: "Unilateral and explosive lower-body strength.",
            image: "assets/gyomei.png",
            exercises: [
                ["Jump Squats", "4 sets × 8–12 reps", 75],
                ["Reverse Lunges", "3 sets × 10–14 each leg", 60],
                ["Bulgarian Split Squats", "3 sets × 10–14 each leg", 75],
                ["Glute bridges", "3 sets × 15–20 reps", 45],
                ["Single-leg Calf Raises", "4 sets × 15–25 reps", 45]
            ]
        },
        {
            key: "grip_shadow", day: "DAY 4", owner: "SHADOW", title: "BACK + CRUSH GRIP",
            category: "POSTERIOR + GRIP", description: "Posterior chain and adjustable gripper crush/hold progression.",
            image: "assets/akaza.png",
            exercises: [
                ["Superman raises", "3 sets × 12–15 reps", 45],
                ["Reverse snow angels", "3 sets × 12–15 reps", 45],
                ["Prone W raises", "3 sets × 12–15 reps", 45],
                ["Hand-gripper squeezes", "4 sets × 10–15 each hand", 60],
                ["Gripper hold", "3 sets × 15–25 sec each hand", 60],
                ["Finger extensions against gentle resistance", "3 sets × 15–20 reps", 45]
            ]
        },
        {
            key: "grip_beast", day: "DAY 5", owner: "BEAST", title: "FULL-BODY MUSCLE",
            category: "HYPERTROPHY", description: "Full-body calisthenics plus forearm hypertrophy.",
            image: "assets/hybrid.png",
            exercises: [
                ["Explosive Push-ups", "4 sets × 6–12 reps", 75],
                ["Reverse Lunges", "3 sets × 12 each leg", 60],
                ["Pike push-ups", "3 sets × 8–14 reps", 60],
                ["Floor Leg Raises", "4 sets × 12–20 reps", 45],
                ["Hand-gripper squeezes", "3 sets × 12–18 each hand", 60]
            ]
        },
        {
            key: "grip_ascension", day: "DAY 6", owner: "ASCENSION", title: "ATHLETIC CONDITIONING",
            category: "WORK CAPACITY", description: "Conditioning finisher with controlled recovery.",
            image: "assets/day5.png",
            exercises: [
                ["March or jog in place", "3 × 45 sec", 30],
                ["Jump Squats", "3 sets × 8–12 reps", 60],
                ["Diamond Push-ups", "3 sets × 8–12 reps", 60],
                ["Mountain climbers", "3 × 30 sec", 45],
                ["Gripper hold", "2 sets × 15 sec each hand", 45]
            ]
        }
    ]
};

function registerAllHomeAndCustomPlans() {
    [...homeTrainingPlans.pack, ...homeTrainingPlans.gripper].forEach(plan => {
        const mapped = plan.exercises.map(([name, sets, rest]) => ({
            name,
            sets,
            rest: Number(rest) || 60
        }));
        workouts[plan.key] = {
            owner: `${plan.owner} — ${plan.category}`,
            title: plan.title,
            description: plan.description,
            image: plan.image || "assets/hybrid.png",
            gym: mapped,
            home: mapped
        };
    });

    try {
        const customPlans = JSON.parse(localStorage.getItem("beastCustomWorkouts") || "[]");
        if (Array.isArray(customPlans)) {
            customPlans.forEach(plan => {
                if (!plan || !plan.id || !Array.isArray(plan.exercises)) return;
                const mapped = plan.exercises
                    .filter(ex => ex && String(ex.name || "").trim())
                    .map(ex => ({
                        name: String(ex.name).trim(),
                        sets: `${Math.max(1, Number(ex.setCount) || 1)} sets × ${ex.reps || "8–12 reps"}`,
                        rest: Math.max(0, Math.min(900, Number(ex.rest ?? 60) || 0))
                    }));
                if (!mapped.length) return;
                workouts[plan.id] = {
                    owner: `CUSTOM PLAN — ${plan.mode === "home" ? "AT HOME" : "GYM"}`,
                    title: plan.name || "Custom Workout",
                    description: `${mapped.length} custom exercises.`,
                    image: "assets/hybrid.png",
                    gym: mapped,
                    home: mapped
                };
            });
        }
    } catch (_) {}
}

registerAllHomeAndCustomPlans();

const beastRanks = [
    { level: 1, icon: "🥉", name: "NOVICE BEAST", description: "The dawn of your path. Every legend starts somewhere." },
    { level: 5, icon: "🔥", name: "DEMON SLAYER INITIATE", description: "Unlocking initial physical fortitude and daily discipline." },
    { level: 10, icon: "⚡", name: "HASHIRA / HEAVENLY RESTRICTION", description: "Transcending normal biological thresholds through speed and power." },
    { level: 25, icon: "👹", name: "OGRE ASCENSION", description: "Pure savagery, dense hypertrophy, and unbreakable grip strength." },
    { level: 50, icon: "👑", name: "ULTIMATE BEAST", description: "The pinnacle of the Four Beast system. A legendary force." }
];

const beastAchievements = [
    { id: "first_workout", icon: "🥉", title: "FIRST BLOOD", description: "Complete your first workout.", unlocked: p => p.workoutsCompleted >= 1 },
    { id: "warrior_7", icon: "🔥", title: "7-DAY WARRIOR", description: "Build a 7-day workout streak.", unlocked: p => p.streak >= 7 },
    { id: "beast_25", icon: "💀", title: "BEAST MODE", description: "Complete 25 total workouts.", unlocked: p => p.workoutsCompleted >= 25 },
    { id: "unstoppable_100", icon: "⚡", title: "UNSTOPPABLE", description: "Complete 100 total workouts.", unlocked: p => p.workoutsCompleted >= 100 },
    { id: "ultimate_beast", icon: "👑", title: "ULTIMATE BEAST", description: "Reach Level 50 and ascend.", unlocked: p => p.level >= 50 }
];

const exerciseIntel = {
    "Paused Barbell Back Squat": {
        targets: "Quadriceps, Glutes, Adductors, Spinal Erectors, Core",
        dailyLife: "Eliminates bottom-of-squat bounce weakness and builds rock-solid knee and hip control.",
        transformation: "Thickens quads and glutes with pure, non-momentum tension.",
        howTo: [
            "Brace 360° in your core and descend under control to full depth.",
            "Hold a crisp 1.5–2 second pause at the bottom without relaxing your trunk.",
            "Drive hard through mid-foot back to lockout."
        ]
    },
    "Push Press": {
        targets: "Deltoids, Triceps, Quads, Glutes, Core",
        dailyLife: "Transfers leg drive into overhead pressing power and athletic force production.",
        transformation: "Builds heavy shoulder mass and explosive upper-body drive.",
        howTo: [
            "Dip knees 2–4 inches with an upright torso and locked core.",
            "Snap upward to pop the bar off your shoulders, then press cleanly overhead.",
            "Lock elbows out and lower under control."
        ]
    }
};

function getExerciseIntel(name) {
    return exerciseIntel[name] || {
        targets: "Primary compound musculature and stabilizing kinetic chain.",
        dailyLife: "Builds functional strength, posture stability, and everyday work capacity.",
        transformation: "Stimulates progressive hypertrophy, neural drive, and conditioning.",
        howTo: [
            "Set a balanced stance and brace your core before initiating movement.",
            "Control the lowering phase (eccentric) and drive smoothly through the working phase.",
            "Stop 1–2 reps shy of technical breakdown unless performing a designated finisher."
        ]
    };
}

/* =========================================================
   POLYPHONIC AUDIO & HAPTICS
========================================================= */
let globalAudioCtx = null;

function getAudioContext() {
    if (!globalAudioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) globalAudioCtx = new AudioCtx();
    }
    return globalAudioCtx;
}

function beastAudioEnabled() {
    try {
        const s = JSON.parse(localStorage.getItem("beastSettings")) || {};
        return s.soundEnabled !== false;
    } catch (_) { return true; }
}

function playBeastTone(type = "click") {
    if (!beastAudioEnabled()) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        if (ctx.state === "suspended") ctx.resume();
        const profiles = {
            click: [[380, 0.05], [520, 0.07]],
            rest: [[440, 0.09], [554, 0.12]],
            warning: [[660, 0.08], [660, 0.08]],
            victory: [[523, 0.12], [659, 0.12], [784, 0.14], [1046, 0.28]],
            achievement: [[440, 0.1], [554, 0.1], [659, 0.1], [880, 0.3]]
        };
        const chord = profiles[type] || profiles.click;
        let offset = 0;
        chord.forEach(([freq, duration]) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type === "victory" ? "sawtooth" : "triangle";
            osc.frequency.setValueAtTime(freq, ctx.currentTime + offset);
            gain.gain.setValueAtTime(0.001, ctx.currentTime + offset);
            gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + offset + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + offset);
            osc.stop(ctx.currentTime + offset + duration + 0.02);
            offset += duration + 0.03;
        });
    } catch (_) {}
}

function vibrateBeast(pattern = 40) {
    if (!beastAudioEnabled()) return;
    if ("vibrate" in navigator) navigator.vibrate(pattern);
}

/* Formatters & Date Helpers */
function formatWorkoutTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const h = String(Math.floor(s / 3600)).padStart(2, "0");
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return `${h}:${m}:${sec}`;
}

function formatRestTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function formatSplitTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function dateKey(dateInput) {
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
}

/* =========================================================
   POWER LEVEL & COMPOUND BOSS RAID ENGINE
========================================================= */
function computePowerLevel() {
    const history = getWorkoutHistory();
    const totalTonnage = history.reduce((sum, entry) => sum + (Number(entry.tonnage) || 0), 0);
    const sessions = Number(beastProgress.workoutsCompleted) || 0;
    const streak = Number(beastProgress.streak) || 0;
    const tier = Math.floor(sessions / 5) + 1;
    return Math.round(sessions * 120 + totalTonnage * 0.05 + streak * 45 + (tier - 1) * 200);
}

function getBestLiftWeight(exerciseName) {
    const target = exerciseName.toLowerCase();
    let best = 0;
    getWorkoutHistory().forEach(entry => {
        if (!Array.isArray(entry.telemetry)) return;
        entry.telemetry.forEach(ex => {
            if (!ex || String(ex.name || "").toLowerCase() !== target) return;
            if (Array.isArray(ex.sets)) {
                ex.sets.forEach(s => {
                    const w = Number(s?.weight) || 0;
                    if (w > best) best = w;
                });
            }
        });
    });
    return best;
}

function getProgressiveOverloadHint(exerciseName) {
    const target = exerciseName.toLowerCase();
    for (const entry of getWorkoutHistory()) {
        if (!Array.isArray(entry.telemetry)) continue;
        const found = entry.telemetry.find(ex => ex && String(ex.name || "").toLowerCase() === target);
        if (!found || !Array.isArray(found.sets)) continue;
        const validSets = found.sets.filter(s => (Number(s.weight) > 0 || Number(s.reps) > 0));
        if (!validSets.length) continue;
        const top = validSets.reduce((max, s) => ((Number(s.weight) || 0) >= (Number(max.weight) || 0) ? s : max), validSets[0]);
        const w = Number(top.weight) || 0;
        const r = Number(top.reps) || 0;
        if (w > 0 && r > 0) {
            return `Target: ${w + 2.5} kg × ${r} or ${w} kg × ${r + 1} (last best: ${w} kg × ${r})`;
        }
        if (r > 0) {
            return `Target: ${r + 1} reps (last best: ${r} reps)`;
        }
    }
    return "";
}

function renderBossRaids() {
    const history = getWorkoutHistory();
    const totalTonnage = history.reduce((sum, entry) => sum + (Number(entry.tonnage) || 0), 0);

    // Weekly raid boss HP (drains over 15,000 kg weekly volume benchmark)
    const weeklyTargetKg = 15000;
    const hpRemainingPct = Math.max(0, Math.min(100, Math.round((1 - Math.min(totalTonnage, weeklyTargetKg) / weeklyTargetKg) * 100)));

    const raidNameEl = document.getElementById("bossRaidName");
    const raidHpTextEl = document.getElementById("bossRaidHpText");
    const raidHpBarEl = document.getElementById("bossRaidHpBar");
    const raidSubEl = document.getElementById("bossRaidSub");

    if (raidNameEl) raidNameEl.textContent = "RAID BOSS: IRON TITAN";
    if (raidHpTextEl) raidHpTextEl.textContent = `HP ${hpRemainingPct}%`;
    if (raidHpBarEl) raidHpBarEl.style.width = `${hpRemainingPct}%`;
    if (raidSubEl) {
        raidSubEl.textContent = `Total Volume Logged: ${Math.round(totalTonnage).toLocaleString()} kg • Complete heavy working sets to strike harder.`;
    }

    const grid = document.getElementById("bossMilestonesGrid");
    if (!grid) return;

    const bosses = [
        { name: "SQUAT COLOSSUS", match: ["Paused Barbell Back Squat", "Barbell Squat", "Barbell Back Squat"], goalKg: 120, unit: "kg top load" },
        { name: "BENCH TITAN", match: ["Barbell Bench Press"], goalKg: 100, unit: "kg top load" },
        { name: "DEADLIFT OGRE", match: ["Deadlift"], goalKg: 140, unit: "kg top load" },
        { name: "PRESS DEMON", match: ["Push Press", "Standing Overhead Press"], goalKg: 70, unit: "kg top load" }
    ];

    grid.innerHTML = bosses.map(b => {
        const best = Math.max(...b.match.map(n => getBestLiftWeight(n)), 0);
        const pct = Math.min(100, Math.round((best / b.goalKg) * 100));
        const hpLeft = Math.max(0, 100 - pct);
        return `
            <article class="boss-card">
                <div class="boss-card-head">
                    <strong>${escapeHtml(b.name)}</strong>
                    <span>HP ${hpLeft}%</span>
                </div>
                <div class="boss-hp-track">
                    <div class="boss-hp-fill" style="width:${hpLeft}%"></div>
                </div>
                <small>Best logged: <b>${best} kg</b> / ${b.goalKg} ${b.unit} (${pct}% damage dealt)</small>
            </article>
        `;
    }).join("");
}

/* =========================================================
   NAVIGATION & HOME OVERVIEW
========================================================= */
window.showPage = function (pageName) {
    vibrateBeast(15);
    playBeastTone("click");
    document.querySelectorAll(".page").forEach(page => page.classList.remove("active-page"));
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");
        button.removeAttribute("aria-current");
    });
    const targetPage = document.getElementById(`${pageName}Page`);
    const activeNav = document.querySelector(`.nav-item[data-page="${pageName}"]`);
    if (!targetPage) return;
    targetPage.classList.add("active-page");
    if (activeNav) {
        activeNav.classList.add("active");
        activeNav.setAttribute("aria-current", "page");
    }
    if (pageName === "nutrition") renderNutrition();
    if (pageName === "progress") {
        updateAllUI();
        updateAchievements();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
};

function getTodayWorkout() {
    const day = new Date().getDay();
    const schedule = [null, "gyomei", "akaza", "toji", "baki", "fusion", "hybrid"];
    const key = schedule[day];
    return {
        key,
        workout: key ? workouts[key] : null,
        dayName: new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(new Date())
    };
}

window.startTodayWorkout = function () {
    if (getActiveWorkoutDraft()) {
        resumeWorkout();
        return;
    }
    const plan = getTodayWorkout();
    if (!plan.workout) {
        showPage("workout");
        return;
    }
    const loggedToday = getWorkoutHistory().some(entry => dateKey(entry.date) === dateKey(new Date()));
    if (loggedToday) showPage("progress");
    else startWorkout(plan.key);
};

function renderTodayOverview() {
    const eyebrow = document.getElementById("todayEyebrow");
    const title = document.getElementById("todayTitle");
    const description = document.getElementById("todayDescription");
    const status = document.getElementById("todayStatus");
    const action = document.getElementById("todayAction");
    if (!eyebrow || !title || !description || !status || !action) return;

    const draft = getActiveWorkoutDraft();
    if (draft && workouts[draft.workout]) {
        eyebrow.textContent = "READY TO CONTINUE";
        title.textContent = workouts[draft.workout].title;
        description.textContent = "Your saved session is ready with your logged sets intact.";
        status.textContent = "SESSION SAVED";
        action.textContent = "Resume workout";
        return;
    }

    const plan = getTodayWorkout();
    const loggedToday = getWorkoutHistory().some(entry => dateKey(entry.date) === dateKey(new Date()));
    eyebrow.textContent = plan.dayName;

    if (!plan.workout) {
        title.textContent = "Recovery Day";
        description.textContent = "Recover, hit protein targets, and prep your nervous system for the next cycle.";
        status.textContent = "REST";
        action.textContent = "Browse training plans";
        return;
    }

    title.textContent = plan.workout.title;
    description.textContent = plan.workout.description;
    status.textContent = loggedToday ? "SESSION LOGGED" : "TODAY'S SESSION";
    action.textContent = loggedToday ? "View today's progress" : "Start today's workout";
}

function renderHomeSnapshot() {
    const sessionsValue = document.getElementById("homeSessionsValue");
    const sessionsDetail = document.getElementById("homeSessionsDetail");
    const proteinValue = document.getElementById("homeProteinValue");
    const proteinDetail = document.getElementById("homeProteinDetail");
    const proteinProgress = document.getElementById("homeProteinProgress");
    const proteinFill = proteinProgress?.querySelector("span");
    const weightValue = document.getElementById("homeWeightValue");
    const weightDetail = document.getElementById("homeWeightDetail");
    if (!sessionsValue || !proteinValue || !weightValue) return;

    const today = new Date();
    const todayKey = dateKey(today);
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    const startKey = dateKey(weekStart);
    const history = getWorkoutHistory();
    const sessions = history.filter(entry => {
        const k = dateKey(entry.date);
        return k && k >= startKey && k <= todayKey;
    }).length;

    sessionsValue.textContent = String(sessions);
    if (sessionsDetail) sessionsDetail.textContent = sessions === 1 ? "session in the last 7 days" : "sessions in the last 7 days";

    const insight = document.getElementById("homeTrainingInsight");
    if (insight) {
        if (!history.length) {
            insight.textContent = "Deploy your first Beast session to unlock Power Level, Boss HP damage, and overload targets.";
        } else {
            const pwr = computePowerLevel();
            insight.textContent = `Power Index at ${pwr.toLocaleString()} PWR • ${beastProgress.streak || 0}-day streak active.`;
        }
    }

    const goals = getNutritionGoals();
    const proteinTarget = Number(goals?.protein) || 0;
    const protein = getNutritionHistory()
        .filter(entry => entry.type === "food" && dateKey(entry.date) === todayKey)
        .reduce((total, entry) => total + (Number(entry.protein) || 0), 0);

    if (proteinTarget > 0) {
        const remaining = Math.max(0, proteinTarget - protein);
        proteinValue.textContent = `${Math.round(protein)} / ${Math.round(proteinTarget)} g`;
        if (proteinDetail) proteinDetail.textContent = remaining ? `${Math.round(remaining)} g remaining today` : "Daily target reached";
        if (proteinFill) proteinFill.style.width = `${Math.min(100, (protein / proteinTarget) * 100)}%`;
    } else {
        proteinValue.textContent = "No target";
        if (proteinDetail) proteinDetail.textContent = "Set one to track daily intake";
        if (proteinFill) proteinFill.style.width = "0%";
    }

    const latestWeight = getWeightHistory()[0];
    weightValue.textContent = latestWeight ? `${Number(latestWeight.weight).toLocaleString()} kg` : "—";
    if (weightDetail) weightDetail.textContent = latestWeight ? `Last logged ${new Date(latestWeight.date).toLocaleDateString()}` : "No weigh-in logged";
}

/* =========================================================
   TRAINING MODE (GYM / AT HOME: PACK & GRIPPER)
========================================================= */
window.setTrainingMode = function (mode) {
    trainingMode = mode === "home" ? "home" : "gym";
    localStorage.setItem("beastTrainingMode", trainingMode);
    const gymBtn = document.getElementById("gymModeBtn");
    const homeBtn = document.getElementById("homeModeBtn");
    const settingsSelect = document.getElementById("settingsTrainingMode");
    if (gymBtn && homeBtn) {
        gymBtn.classList.toggle("active", trainingMode === "gym");
        homeBtn.classList.toggle("active", trainingMode === "home");
    }
    if (settingsSelect) settingsSelect.value = trainingMode;
    renderHomeTrainingChoices();
};

function renderHomeTrainingChoices() {
    const workoutSection = document.getElementById("workoutSection");
    const grid = workoutSection?.querySelector(".workout-grid");
    if (!workoutSection || !grid) return;
    if (!grid.dataset.originalMarkup) grid.dataset.originalMarkup = grid.innerHTML;

    let chooser = document.getElementById("homeTrainingSubtypeChoices");
    if (!chooser) {
        chooser = document.createElement("div");
        chooser.id = "homeTrainingSubtypeChoices";
        chooser.className = "home-submode-choices";
        chooser.innerHTML = `
          <button type="button" class="home-submode-card" data-submode="pack" aria-pressed="false">
            <span class="home-submode-icon" aria-hidden="true">🎒</span>
            <span class="home-submode-title">BODYWEIGHT &amp; PACK WORKOUTS</span>
            <span class="home-submode-description">Loaded pack squats, rows, lunges, sprints &amp; full-body conditioning.</span>
            <span class="home-submode-cta">SELECT PACK TRAINING ↗</span>
          </button>
          <button type="button" class="home-submode-card" data-submode="gripper" aria-pressed="false">
            <span class="home-submode-icon" aria-hidden="true">✊</span>
            <span class="home-submode-title">BODYWEIGHT &amp; HAND GRIPPER</span>
            <span class="home-submode-description">Calisthenics + hand gripper squeezes, holds &amp; forearm endurance.</span>
            <span class="home-submode-cta">SELECT GRIPPER TRAINING ↗</span>
          </button>`;
        workoutSection.querySelector(".section-header")?.after(chooser);
        chooser.addEventListener("click", event => {
            const card = event.target.closest("[data-submode]");
            if (!card) return;
            homeTrainingSubtype = card.dataset.submode === "gripper" ? "gripper" : "pack";
            localStorage.setItem("beastHomeTrainingSubtype", homeTrainingSubtype);
            renderHomeTrainingChoices();
        });
    }

    chooser.hidden = trainingMode !== "home";
    const title = workoutSection.querySelector(".section-title");
    const badge = workoutSection.querySelector(".section-badge");

    if (trainingMode === "gym") {
        grid.innerHTML = grid.dataset.originalMarkup;
        if (title) title.textContent = "Training plan";
        if (badge) badge.textContent = "6 sessions";
        return;
    }

    chooser.querySelectorAll("[data-submode]").forEach(card => {
        const selected = card.dataset.submode === homeTrainingSubtype;
        card.classList.toggle("selected", selected);
        card.setAttribute("aria-pressed", String(selected));
    });

    const plans = homeTrainingPlans[homeTrainingSubtype] || homeTrainingPlans.pack;
    if (title) title.textContent = homeTrainingSubtype === "gripper" ? "Bodyweight & Hand Gripper" : "Bodyweight & Pack Workouts";
    if (badge) badge.textContent = "6 sessions";

    grid.innerHTML = plans.map(plan => `
      <article class="workout-card ${homeTrainingSubtype === "gripper" ? "grip-home-card" : "pack-home-card"}">
        <img class="workout-art" src="${plan.image || "assets/hybrid.png"}" alt="" aria-hidden="true" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/hybrid.png';">
        <div class="card-top"><span class="day-badge">${plan.day}</span><span class="owner">${plan.owner}</span></div>
        <div class="card-content">
          <span class="workout-category">${plan.category}</span>
          <h3 class="workout-name">${plan.title}</h3>
          <p class="workout-description">${plan.description}</p>
          <div class="workout-tags"><span>STRENGTH</span><span>SPEED</span><span>STAMINA</span></div>
        </div>
        <button class="start-button" type="button" data-workout-key="${plan.key}">DEPLOY WORKOUT <span>⚡</span></button>
      </article>`).join("");
}

/* =========================================================
   WORKOUT SESSION, OVERLOAD HINTS & REST TIMER
========================================================= */
window.toggleWorkoutTimer = function () {
    const toggleBtn = document.getElementById("timerToggleBtn");
    const timerDisplay = document.getElementById("workoutTimer");
    if (!toggleBtn || !timerDisplay) return;

    if (!isWorkoutTimerRunning) {
        isWorkoutTimerRunning = true;
        workoutTimerWasStarted = true;
        workoutStartTime = Date.now() - workoutPausedTime;
        clearInterval(workoutTimer);
        workoutTimer = setInterval(() => {
            timerDisplay.textContent = formatWorkoutTime(Math.floor((Date.now() - workoutStartTime) / 1000));
        }, 1000);
        toggleBtn.textContent = "Pause timer";
        toggleBtn.setAttribute("aria-pressed", "true");
        toggleBtn.classList.add("running");
        playBeastTone("click");
        vibrateBeast(30);
    } else {
        isWorkoutTimerRunning = false;
        clearInterval(workoutTimer);
        workoutPausedTime = Date.now() - workoutStartTime;
        toggleBtn.textContent = "Resume timer";
        toggleBtn.setAttribute("aria-pressed", "false");
        toggleBtn.classList.remove("running");
        playBeastTone("click");
    }
    persistWorkoutDraft();
};

window.toggleExerciseSplit = function (index) {
    const splitBtn = document.getElementById(`splitBtn_${index}`);
    const splitBadge = document.getElementById(`splitDisplay_${index}`);
    if (!splitBtn || !splitBadge) return;

    if (activeSplitIndex === index) {
        clearInterval(splitTimerInterval);
        const elapsed = Math.floor((Date.now() - splitStartTime) / 1000);
        exerciseSplitTimes[index] = (exerciseSplitTimes[index] || 0) + elapsed;
        activeSplitIndex = null;
        splitTimerInterval = null;
        splitStartTime = null;
        splitBtn.textContent = "Start split";
        splitBtn.classList.remove("running");
        splitBadge.classList.remove("active");
        splitBadge.textContent = formatSplitTime(exerciseSplitTimes[index]);
        playBeastTone("click");
        persistWorkoutDraft();
        return;
    }

    if (activeSplitIndex !== null) {
        clearInterval(splitTimerInterval);
        const prevElapsed = Math.floor((Date.now() - splitStartTime) / 1000);
        exerciseSplitTimes[activeSplitIndex] = (exerciseSplitTimes[activeSplitIndex] || 0) + prevElapsed;
        const prevBtn = document.getElementById(`splitBtn_${activeSplitIndex}`);
        const prevBadge = document.getElementById(`splitDisplay_${activeSplitIndex}`);
        if (prevBtn) { prevBtn.textContent = "Start split"; prevBtn.classList.remove("running"); }
        if (prevBadge) { prevBadge.classList.remove("active"); prevBadge.textContent = formatSplitTime(exerciseSplitTimes[activeSplitIndex]); }
    }

    activeSplitIndex = index;
    splitStartTime = Date.now();
    splitBtn.textContent = "Pause split";
    splitBtn.classList.add("running");
    splitBadge.classList.add("active");
    playBeastTone("click");
    vibrateBeast(30);

    if (!isWorkoutTimerRunning) toggleWorkoutTimer();

    splitTimerInterval = setInterval(() => {
        if (activeSplitIndex !== index) return;
        const totalSecs = (exerciseSplitTimes[index] || 0) + Math.floor((Date.now() - splitStartTime) / 1000);
        splitBadge.textContent = formatSplitTime(totalSecs);
    }, 1000);
    persistWorkoutDraft();
};

function getActiveWorkoutDraft() {
    try {
        const draft = JSON.parse(localStorage.getItem(ACTIVE_WORKOUT_DRAFT_KEY) || "null");
        if (!draft || !workouts[draft.workout] || !Array.isArray(draft.sets)) return null;
        return {
            ...draft,
            sets: draft.sets.filter(s => s && typeof s.setId === "string"),
            splitSeconds: draft.splitSeconds && typeof draft.splitSeconds === "object" ? draft.splitSeconds : {}
        };
    } catch (_) { return null; }
}

function clearActiveWorkoutDraft() {
    clearTimeout(workoutDraftSaveTimer);
    workoutDraftSaveTimer = null;
    try { localStorage.removeItem(ACTIVE_WORKOUT_DRAFT_KEY); } catch (_) {}
}

function hasWorkoutDraftProgress() {
    if (completedSetIds.size || isWorkoutTimerRunning || workoutPausedTime > 0 || activeSplitIndex !== null) return true;
    return [...document.querySelectorAll(".telemetry-weight, .telemetry-reps")].some(input => String(input.value || "").trim() !== "");
}

function persistWorkoutDraft() {
    if (!activeWorkout || !hasWorkoutDraftProgress()) return;
    const elapsedMs = isWorkoutTimerRunning && workoutStartTime
        ? Math.max(0, Date.now() - workoutStartTime)
        : workoutTimerWasStarted
            ? workoutPausedTime
            : Math.max(0, Date.now() - (workoutOpenedAt || Date.now()));
    const splitSeconds = { ...exerciseSplitTimes };
    if (activeSplitIndex !== null && splitStartTime) {
        splitSeconds[activeSplitIndex] = (splitSeconds[activeSplitIndex] || 0) + Math.floor((Date.now() - splitStartTime) / 1000);
    }
    const sets = [];
    document.querySelectorAll(".exercise-item").forEach((item, exerciseIndex) => {
        item.querySelectorAll(".set-row").forEach((row, setIndex) => {
            sets.push({
                setId: `${exerciseIndex}:${setIndex}`,
                weight: row.querySelector(".telemetry-weight")?.value || "",
                reps: row.querySelector(".telemetry-reps")?.value || "",
                completed: Boolean(row.querySelector(".exercise-check")?.checked)
            });
        });
    });
    const draft = {
        workout: activeWorkout,
        mode: activeWorkoutMode,
        startedAt: workoutOpenedAt || Date.now(),
        elapsedMs,
        timerWasStarted: workoutTimerWasStarted,
        restSeconds: restTimerInterval && restEndsAt ? Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)) : Math.max(0, restSecondsRemaining),
        restEndsAt: restTimerInterval ? restEndsAt : 0,
        restPaused: restTimerPaused,
        restTotalSeconds: restTimerTotalSeconds,
        splitSeconds,
        sets,
        savedAt: Date.now()
    };
    try { localStorage.setItem(ACTIVE_WORKOUT_DRAFT_KEY, JSON.stringify(draft)); } catch (_) {}
}

function queueWorkoutDraftSave() {
    clearTimeout(workoutDraftSaveTimer);
    workoutDraftSaveTimer = setTimeout(persistWorkoutDraft, 150);
}

window.resumeWorkout = function () {
    const draft = getActiveWorkoutDraft();
    if (draft) startWorkout(draft.workout, draft);
};

window.startWorkout = function (workoutKey, resumeDraft = null) {
    registerAllHomeAndCustomPlans();
    const workout = workouts[workoutKey];
    if (!workout) {
        alert("Workout plan not found.");
        return;
    }

    const savedDraft = resumeDraft || getActiveWorkoutDraft();
    if (savedDraft && savedDraft.workout !== workoutKey) {
        if (!confirm("A different workout draft is saved. Replace it with this session?")) return;
        clearActiveWorkoutDraft();
        resumeDraft = null;
    } else if (!resumeDraft && savedDraft?.workout === workoutKey) {
        resumeDraft = savedDraft;
    }

    const modal = document.getElementById("workoutModal");
    const title = document.getElementById("modalTitle");
    const owner = document.getElementById("modalOwner");
    const desc = document.getElementById("modalDescription");
    const img = document.getElementById("modalCharacterImage");
    const list = document.getElementById("exerciseList");
    if (!modal || !title || !owner || !desc || !img || !list) return;

    workoutOpener = document.activeElement;
    activeWorkout = workoutKey;
    completedSetIds.clear();
    workoutSetCount = 0;

    title.textContent = workout.title;
    owner.textContent = workout.owner;
    desc.textContent = workout.description;
    img.style.backgroundImage = `url("${workout.image}")`;

    const workoutMode = resumeDraft?.mode === "home" ? "home" : trainingMode;
    const exercises = workoutMode === "home" ? workout.home : workout.gym;

    clearInterval(workoutTimer);
    workoutTimer = null;
    workoutStartTime = null;
    workoutPausedTime = Math.max(0, Number(resumeDraft?.elapsedMs) || 0);
    workoutOpenedAt = Date.now() - workoutPausedTime;
    activeWorkoutMode = workoutMode;
    isWorkoutTimerRunning = false;
    workoutTimerWasStarted = Boolean(resumeDraft?.timerWasStarted);
    exerciseSplitTimes = resumeDraft?.splitSeconds && typeof resumeDraft.splitSeconds === "object" ? { ...resumeDraft.splitSeconds } : {};

    clearInterval(restTimerInterval);
    restTimerInterval = null;
    restSecondsRemaining = 0;
    restTimerTotalSeconds = 60;
    restEndsAt = 0;
    restTimerPaused = false;

    const savedRestEndsAt = Number(resumeDraft?.restEndsAt) || 0;
    restSecondsRemaining = savedRestEndsAt > 0
        ? Math.max(0, Math.ceil((savedRestEndsAt - Date.now()) / 1000))
        : Math.max(0, Number(resumeDraft?.restSeconds) || 0);
    restTimerTotalSeconds = Math.max(restSecondsRemaining, Number(resumeDraft?.restTotalSeconds) || 60);
    restTimerPaused = Boolean(resumeDraft?.restPaused) && restSecondsRemaining > 0;

    activeSplitIndex = null;
    clearInterval(splitTimerInterval);
    splitTimerInterval = null;
    splitStartTime = null;

    list.innerHTML = `
        <div class="workout-tracker">
            <div class="timer-section">
                <span class="timer-label">Session duration</span>
                <div class="workout-timer" id="workoutTimer" aria-live="off">00:00:00</div>
                <button type="button" class="timer-toggle-btn" id="timerToggleBtn" onclick="toggleWorkoutTimer()" aria-pressed="false">Start timer</button>
            </div>
            <div class="exercise-progress-box">
                <div class="exercise-progress-text" id="exerciseProgress">0 of 0 sets complete</div>
                <div class="exercise-progress-track" role="progressbar" id="exerciseProgressBarTrack" aria-label="Workout sets completed" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">
                    <div class="exercise-progress-fill" id="exerciseProgressBar"></div>
                </div>
            </div>
        </div>
    `;

    const savedSets = new Map((resumeDraft?.sets || []).map(set => [set.setId, set]));

    exercises.forEach((exercise, exerciseIndex) => {
        const match = exercise.sets.match(/(\d+)\s+sets?/i);
        const setCount = match ? Math.max(1, Number(match[1])) : 1;
        workoutSetCount += setCount;

        const overloadHint = getProgressiveOverloadHint(exercise.name);
        const restSecs = Number.isFinite(Number(exercise.rest)) ? Number(exercise.rest) : 60;

        const item = document.createElement("article");
        item.className = "exercise-item";
        item.dataset.exerciseName = exercise.name || "";
        item.dataset.restSeconds = String(restSecs);

        item.innerHTML = `
            <div class="exercise-header-row">
                <div class="exercise-information">
                    <div class="exercise-name">${exerciseIndex + 1}. ${escapeHtml(exercise.name)}</div>
                    <div class="exercise-sets">${escapeHtml(exercise.sets)} • Rest ${restSecs}s</div>
                    ${overloadHint ? `<div class="overload-hint">⚡ ${escapeHtml(overloadHint)}</div>` : ""}
                </div>
                <div class="exercise-actions">
                    <button type="button" class="split-timer-btn" id="splitBtn_${exerciseIndex}" onclick="toggleExerciseSplit(${exerciseIndex})">Start split</button>
                    <span class="split-display-badge" id="splitDisplay_${exerciseIndex}">00:00</span>
                    <button type="button" class="intel-info-btn" onclick="showExerciseIntel('${escapeHtml(exercise.name).replace(/'/g, "\\'")}')" aria-label="Details for ${escapeHtml(exercise.name)}">i</button>
                </div>
            </div>
            <div class="set-list" aria-label="Sets for ${escapeHtml(exercise.name)}">
                ${Array.from({ length: setCount }, (_, setIndex) => `
                    <div class="set-row" data-set-index="${exerciseIndex}:${setIndex}">
                        <span class="set-number">${setIndex + 1}</span>
                        <input type="number" placeholder="kg" class="telemetry-weight" min="0" step="0.5" inputmode="decimal" aria-label="Weight in kg, set ${setIndex + 1}">
                        <input type="number" placeholder="reps" class="telemetry-reps" min="0" step="1" inputmode="numeric" aria-label="Reps, set ${setIndex + 1}">
                        <label class="set-complete">
                            <input type="checkbox" class="exercise-check" data-set-id="${exerciseIndex}:${setIndex}" aria-label="Complete set ${setIndex + 1}">
                            <span class="custom-checkbox" aria-hidden="true">✓</span>
                        </label>
                    </div>
                `).join("")}
            </div>
        `;

        item.querySelectorAll(".set-row").forEach((row, setIndex) => {
            const set = savedSets.get(`${exerciseIndex}:${setIndex}`);
            if (!set) return;
            const weightInput = row.querySelector(".telemetry-weight");
            const repsInput = row.querySelector(".telemetry-reps");
            const checkbox = row.querySelector(".exercise-check");
            if (weightInput) weightInput.value = set.weight ?? "";
            if (repsInput) repsInput.value = set.reps ?? "";
            if (checkbox && set.completed) {
                checkbox.checked = true;
                completedSetIds.add(`${exerciseIndex}:${setIndex}`);
                row.classList.add("completed");
            }
        });

        item.querySelectorAll(".telemetry-weight, .telemetry-reps").forEach(input => input.addEventListener("input", queueWorkoutDraftSave));
        item.querySelectorAll(".exercise-check").forEach(check => {
            check.addEventListener("change", function () {
                const row = this.closest(".set-row");
                if (this.checked) {
                    completedSetIds.add(this.dataset.setId);
                    row?.classList.add("completed");
                    if (activeSplitIndex === exerciseIndex) toggleExerciseSplit(exerciseIndex);
                    startRest(restSecs);
                    playBeastTone("click");
                    vibrateBeast(30);
                } else {
                    completedSetIds.delete(this.dataset.setId);
                    row?.classList.remove("completed");
                }
                item.classList.toggle("completed", [...item.querySelectorAll(".exercise-check")].every(input => input.checked));
                updateExerciseProgress(workoutSetCount);
                persistWorkoutDraft();
            });
        });

        list.appendChild(item);
        const splitDisplay = document.getElementById(`splitDisplay_${exerciseIndex}`);
        if (splitDisplay) splitDisplay.textContent = formatSplitTime(exerciseSplitTimes[exerciseIndex] || 0);
        const exerciseChecks = [...item.querySelectorAll(".exercise-check")];
        item.classList.toggle("completed", exerciseChecks.length > 0 && exerciseChecks.every(input => input.checked));
    });

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    updateExerciseProgress(workoutSetCount);

    if (resumeDraft) {
        const timerDisplay = document.getElementById("workoutTimer");
        const timerButton = document.getElementById("timerToggleBtn");
        if (timerDisplay) timerDisplay.textContent = formatWorkoutTime(workoutPausedTime / 1000);
        if (timerButton && workoutPausedTime > 0) timerButton.textContent = "Resume timer";
        if (restSecondsRemaining > 0 && restTimerPaused) {
            const restPanel = document.getElementById("restTimerPanel");
            if (restPanel) restPanel.hidden = false;
            updateRestTimerUI();
            updateRestNextSet();
        } else if (restSecondsRemaining > 0) {
            startRest(restSecondsRemaining);
        }
        persistWorkoutDraft();
    }

    modal.querySelector(".modal-close")?.focus();
};

function updateExerciseProgress(totalSets) {
    const text = document.getElementById("exerciseProgress");
    const bar = document.getElementById("exerciseProgressBar");
    const track = document.getElementById("exerciseProgressBarTrack");
    const count = completedSetIds.size;
    if (text) text.textContent = `${count} of ${totalSets} sets complete`;
    if (bar && totalSets > 0) bar.style.width = `${(count / totalSets) * 100}%`;
    if (track) {
        track.setAttribute("aria-valuemax", String(totalSets));
        track.setAttribute("aria-valuenow", String(count));
    }
}

window.closeWorkout = function (completed = false) {
    if (!completed && activeWorkout) {
        if (hasWorkoutDraftProgress()) {
            persistWorkoutDraft();
            if (!confirm("Save this workout draft and exit?")) return;
        } else {
            clearActiveWorkoutDraft();
        }
    }
    const modal = document.getElementById("workoutModal");
    if (modal) {
        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
    }
    document.body.classList.remove("modal-open");
    clearInterval(workoutTimer);
    clearInterval(splitTimerInterval);
    workoutTimer = null;
    splitTimerInterval = null;
    workoutStartTime = null;
    workoutOpenedAt = null;
    workoutPausedTime = 0;
    isWorkoutTimerRunning = false;
    workoutTimerWasStarted = false;
    activeSplitIndex = null;
    splitStartTime = null;
    exerciseSplitTimes = {};
    activeWorkout = null;
    completedSetIds.clear();
    workoutSetCount = 0;
    skipRest();
    if (workoutOpener?.isConnected) workoutOpener.focus();
    workoutOpener = null;
    if (!completed) renderTodayOverview();
};

window.discardWorkout = function () {
    if (!activeWorkout || !confirm("Discard this workout and all unsaved set entries?")) return;
    clearActiveWorkoutDraft();
    closeWorkout(true);
    renderTodayOverview();
};

/* Rest Timer */
window.startRest = function (seconds = 60) {
    const panel = document.getElementById("restTimerPanel");
    if (!panel) return;
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    const secs = Math.max(0, Math.round(Number(seconds) || 0));
    if (secs <= 0) {
        panel.hidden = true;
        return;
    }
    restSecondsRemaining = secs;
    restTimerTotalSeconds = secs;
    restEndsAt = Date.now() + secs * 1000;
    restTimerPaused = false;
    panel.hidden = false;
    updateRestTimerUI();
    updateRestNextSet();
    playBeastTone("rest");
    restTimerInterval = setInterval(tickRestTimer, 1000);
    if (activeWorkout) persistWorkoutDraft();
};

function updateRestTimerUI() {
    const display = document.getElementById("restTimerDisplay");
    const pauseButton = document.getElementById("restPauseButton");
    const ring = document.getElementById("restTimerRing");
    if (display) display.textContent = restSecondsRemaining > 0 ? formatRestTime(restSecondsRemaining) : "READY";
    if (pauseButton) {
        pauseButton.textContent = restSecondsRemaining <= 0 ? "Again" : restTimerPaused ? "Resume" : "Pause";
        pauseButton.setAttribute("aria-pressed", String(restTimerPaused));
    }
    if (ring) {
        const circumference = 144.5;
        const remaining = restTimerTotalSeconds > 0 ? restSecondsRemaining / restTimerTotalSeconds : 0;
        ring.style.strokeDashoffset = String(circumference * (1 - Math.max(0, Math.min(1, remaining))));
    }
}

function updateRestNextSet() {
    const label = document.getElementById("restNextExercise");
    if (!label) return;
    const nextRow = [...document.querySelectorAll(".exercise-item")]
        .flatMap(item => [...item.querySelectorAll(".set-row")].map(row => ({ item, row })))
        .find(({ row }) => !row.querySelector(".exercise-check")?.checked);
    if (!nextRow) {
        label.textContent = "All sets complete • finish when ready.";
        return;
    }
    const exercise = nextRow.item.querySelector(".exercise-name")?.textContent.replace(/^\d+\.\s*/, "").trim() || "Next set";
    const setNumber = Number(nextRow.row.querySelector(".set-number")?.textContent) || 1;
    label.textContent = `Next: ${exercise} • Set ${setNumber}`;
}

function tickRestTimer() {
    restSecondsRemaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
    updateRestTimerUI();
    if ([10, 5, 4, 3, 2, 1].includes(restSecondsRemaining)) {
        playBeastTone(restSecondsRemaining <= 5 ? "warning" : "rest");
    }
    if (restSecondsRemaining <= 0) {
        clearInterval(restTimerInterval);
        restTimerInterval = null;
        restEndsAt = 0;
        restTimerPaused = false;
        const label = document.getElementById("restNextExercise");
        if (label) label.textContent = "Rest complete • next set ready.";
        playBeastTone("victory");
        vibrateBeast([100, 70, 100]);
    }
    if (activeWorkout && restSecondsRemaining <= 0) persistWorkoutDraft();
}

window.toggleRestTimer = function () {
    if (restTimerInterval) {
        restSecondsRemaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
        clearInterval(restTimerInterval);
        restTimerInterval = null;
        restEndsAt = 0;
        restTimerPaused = true;
        updateRestTimerUI();
        if (activeWorkout) persistWorkoutDraft();
        return;
    }
    if (restSecondsRemaining <= 0) {
        startRest(60);
        return;
    }
    restTimerPaused = false;
    restEndsAt = Date.now() + restSecondsRemaining * 1000;
    restTimerInterval = setInterval(tickRestTimer, 1000);
    updateRestTimerUI();
};

window.adjustRest = function (seconds) {
    const panel = document.getElementById("restTimerPanel");
    const adjustment = Number(seconds);
    if (!panel || panel.hidden || !Number.isFinite(adjustment)) return;
    const wasPaused = restTimerPaused;
    if (restTimerInterval) restSecondsRemaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
    restSecondsRemaining = Math.max(0, restSecondsRemaining + Math.round(adjustment));
    restTimerTotalSeconds = Math.max(restSecondsRemaining, restTimerTotalSeconds + Math.max(0, adjustment));
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    if (restSecondsRemaining > 0) {
        restTimerPaused = wasPaused;
        if (restTimerPaused) {
            restEndsAt = 0;
        } else {
            restEndsAt = Date.now() + restSecondsRemaining * 1000;
            restTimerInterval = setInterval(tickRestTimer, 1000);
        }
    } else {
        restTimerPaused = false;
        restEndsAt = 0;
    }
    updateRestTimerUI();
    if (activeWorkout) persistWorkoutDraft();
};

window.skipRest = function () {
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    restSecondsRemaining = 0;
    restTimerTotalSeconds = 60;
    restEndsAt = 0;
    restTimerPaused = false;
    const panel = document.getElementById("restTimerPanel");
    if (panel) panel.hidden = true;
    updateRestTimerUI();
    if (activeWorkout) persistWorkoutDraft();
};

/* Exercise Intel Viewer */
window.showExerciseIntel = function (exerciseName) {
    const intel = getExerciseIntel(exerciseName);
    const modal = document.getElementById("exerciseIntelModal");
    const titleEl = document.getElementById("intelModalTitle");
    if (!modal || !titleEl) return;

    intelOpener = document.activeElement;
    titleEl.textContent = exerciseName.toUpperCase();
    document.getElementById("intelTargets").textContent = intel.targets;
    document.getElementById("intelDailyLife").textContent = intel.dailyLife;
    document.getElementById("intelTransform").textContent = intel.transformation;
    document.getElementById("intelHowTo").innerHTML = intel.howTo.map(step => `<li>${escapeHtml(step)}</li>`).join("");

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    modal.querySelector(".intel-close")?.focus();
    playBeastTone("click");
    vibrateBeast(35);
};

window.closeExerciseIntel = function () {
    const modal = document.getElementById("exerciseIntelModal");
    if (modal) {
        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
    }
    if (intelOpener?.isConnected) intelOpener.focus();
    intelOpener = null;
};

/* Post-Session Summary Card */
function showWorkoutCompleteScreen({ workoutKey, completedSets, totalSets, volume, duration, topLifts }) {
    let dialog = document.getElementById("beastWorkoutComplete");
    if (!dialog) {
        dialog = document.createElement("section");
        dialog.id = "beastWorkoutComplete";
        dialog.className = "beast-complete-overlay";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "beastCompleteTitle");
        dialog.innerHTML = `
            <div class="beast-complete-card">
                <div class="beast-complete-emblem" aria-hidden="true">✓</div>
                <span class="beast-complete-eyebrow">SESSION SAVED • v2.0</span>
                <h2 id="beastCompleteTitle">WORKOUT COMPLETE</h2>
                <p class="beast-complete-message"></p>
                <div class="beast-complete-stats">
                    <div><strong id="beastCompleteSets">0 / 0</strong><span>SETS</span></div>
                    <div><strong id="beastCompleteVolume">0 kg</strong><span>VOLUME</span></div>
                    <div><strong id="beastCompleteDuration">0s</strong><span>TIME</span></div>
                </div>
                <pre class="beast-complete-summary-text" id="beastCompleteSummaryText"></pre>
                <button class="beast-complete-copy-btn" id="beastCopySummaryBtn" type="button">📋 COPY BATTLE SUMMARY</button>
                <button class="beast-complete-continue" type="button">CONTINUE ASCENSION →</button>
            </div>`;
        document.body.appendChild(dialog);

        const closeDialog = () => {
            dialog.classList.remove("is-visible");
            dialog.setAttribute("aria-hidden", "true");
            document.body.classList.remove("beast-complete-open");
        };

        dialog.querySelector(".beast-complete-continue").addEventListener("click", closeDialog);
        dialog.querySelector("#beastCopySummaryBtn").addEventListener("click", async () => {
            const text = dialog.querySelector("#beastCompleteSummaryText")?.textContent || "";
            try {
                await navigator.clipboard.writeText(text);
                beastNotice("Battle summary copied to clipboard.");
            } catch (_) {
                beastNotice("Summary ready to select and copy.");
            }
        });
        dialog.addEventListener("click", event => {
            if (event.target === dialog) closeDialog();
        });
    }

    const workout = workouts[workoutKey];
    const wTitle = workout?.title || "BEAST ASCENSION";
    const pwr = computePowerLevel();
    const rank = getCurrentBeastRank(beastProgress.level);
    const mins = Math.floor(Math.max(0, duration) / 60);
    const secs = Math.max(0, duration) % 60;
    const durLabel = mins ? `${mins}m ${secs}s` : `${secs}s`;

    dialog.querySelector(".beast-complete-message").textContent = `${wTitle} logged • ${rank.name} (${pwr.toLocaleString()} PWR)`;
    dialog.querySelector("#beastCompleteSets").textContent = `${completedSets}/${totalSets}`;
    dialog.querySelector("#beastCompleteVolume").textContent = `${Math.round(volume).toLocaleString()} kg`;
    dialog.querySelector("#beastCompleteDuration").textContent = durLabel;

    const summaryLines = [
        `BEAST ASCENSION v2.0 — ${wTitle}`,
        `Rank: ${rank.name} (Tier ${beastProgress.level}) | PWR: ${pwr.toLocaleString()}`,
        `Sets: ${completedSets}/${totalSets} | Volume: ${Math.round(volume).toLocaleString()} kg | Time: ${durLabel}`,
        ...(topLifts.length ? ["Top Sets:", ...topLifts.slice(0, 5)] : [])
    ];
    dialog.querySelector("#beastCompleteSummaryText").textContent = summaryLines.join("\n");

    dialog.setAttribute("aria-hidden", "false");
    dialog.classList.add("is-visible");
    document.body.classList.add("beast-complete-open");
    requestAnimationFrame(() => dialog.querySelector(".beast-complete-continue")?.focus());
}

window.completeWorkout = function () {
    if (!activeWorkout) return;
    const incomplete = workoutSetCount - completedSetIds.size;
    if (incomplete > 0 && !confirm(`${incomplete} set(s) are not marked complete. Finish and save this session anyway?`)) return;

    const duration = isWorkoutTimerRunning
        ? Math.floor((Date.now() - workoutStartTime) / 1000)
        : workoutTimerWasStarted
            ? Math.floor(workoutPausedTime / 1000)
            : Math.floor((Date.now() - workoutOpenedAt) / 1000);

    if (activeSplitIndex !== null && splitStartTime) {
        exerciseSplitTimes[activeSplitIndex] = (exerciseSplitTimes[activeSplitIndex] || 0) + Math.floor((Date.now() - splitStartTime) / 1000);
        clearInterval(splitTimerInterval);
        activeSplitIndex = null;
        splitStartTime = null;
        splitTimerInterval = null;
    }

    const telemetryData = [];
    const topLifts = [];
    let sessionVolume = 0;

    document.querySelectorAll(".exercise-item").forEach((item, exerciseIndex) => {
        const name = item.querySelector(".exercise-name")?.textContent.replace(/^\d+\.\s*/, "").trim();
        let bestForEx = "";
        let bestLoad = 0;

        const sets = [...item.querySelectorAll(".set-row")].map((row, setIndex) => {
            const weight = Number(row.querySelector(".telemetry-weight")?.value) || 0;
            const reps = Number(row.querySelector(".telemetry-reps")?.value) || 0;
            const completed = Boolean(row.querySelector(".exercise-check")?.checked);
            if (completed && weight > 0 && reps > 0) {
                sessionVolume += weight * reps;
                if (weight * reps > bestLoad) {
                    bestLoad = weight * reps;
                    bestForEx = `• ${name}: ${weight} kg × ${reps}`;
                }
            } else if (completed && reps > 0 && !bestForEx) {
                bestForEx = `• ${name}: ${reps} reps`;
            }
            return { set: setIndex + 1, weight, reps, completed };
        });

        if (bestForEx) topLifts.push(bestForEx);
        telemetryData.push({ name, sets, splitSeconds: exerciseSplitTimes[exerciseIndex] || 0 });
    });

    const workoutKey = activeWorkout;
    const checkedCount = completedSetIds.size;
    const totalCount = workoutSetCount;

    beastProgress.workoutsCompleted = (Number(beastProgress.workoutsCompleted) || 0) + 1;
    if (typeof beastProgress[workoutKey] === "number") {
        beastProgress[workoutKey] = Math.min(100, beastProgress[workoutKey] + 10);
    }
    beastProgress.level = Math.floor(beastProgress.workoutsCompleted / 5) + 1;
    updateStreak();

    const history = getWorkoutHistory();
    history.unshift({
        id: Date.now(),
        workout: workoutKey,
        date: new Date().toISOString(),
        duration,
        tonnage: sessionVolume,
        telemetry: telemetryData
    });
    saveWorkoutHistory(history);

    try { localStorage.setItem("beastProgress", JSON.stringify(beastProgress)); } catch (_) {}

    playBeastTone("victory");
    vibrateBeast([80, 50, 160]);
    clearActiveWorkoutDraft();
    closeWorkout(true);
    updateAllUI();
    updateAchievements();

    setTimeout(() => showWorkoutCompleteScreen({
        workoutKey,
        completedSets: checkedCount,
        totalSets: totalCount,
        volume: sessionVolume,
        duration,
        topLifts
    }), 100);
};

function updateStreak() {
    const today = dateKey(new Date());
    const lastDate = beastProgress.lastWorkoutDate;
    if (!lastDate) {
        beastProgress.streak = 1;
    } else {
        const diffDays = Math.round((new Date(`${today}T00:00:00`) - new Date(`${lastDate}T00:00:00`)) / 86400000);
        if (diffDays === 1) beastProgress.streak += 1;
        else if (diffDays > 1) beastProgress.streak = 1;
    }
    beastProgress.lastWorkoutDate = today;
}

function getWorkoutHistory() {
    try {
        const d = JSON.parse(localStorage.getItem("beastWorkoutHistory"));
        return Array.isArray(d) ? d.filter(entry => entry && typeof entry === "object" && !Array.isArray(entry)) : [];
    } catch (_) { return []; }
}

function saveWorkoutHistory(history) {
    try { localStorage.setItem("beastWorkoutHistory", JSON.stringify(history.slice(0, 100))); } catch (_) {}
}

function getWeightHistory() {
    try {
        const d = JSON.parse(localStorage.getItem("beastWeightHistory"));
        return Array.isArray(d) ? d : [];
    } catch (_) { return []; }
}

/* =========================================================
   WEIGHT TREND, NUTRITION & DASHBOARD
========================================================= */
window.setWeightTrendRange = function (days) {
    const allowed = [7, 30, 90, 365];
    const nextRange = Number(days);
    if (!allowed.includes(nextRange)) return;
    weightTrendRangeDays = nextRange;
    document.querySelectorAll(".trend-range-button").forEach(btn => {
        btn.setAttribute("aria-pressed", String(Number(btn.dataset.range) === nextRange));
    });
    renderWeightTrend();
};

function renderWeightTrend() {
    const chart = document.getElementById("weightTrendChart");
    const summary = document.getElementById("weightTrendSummary");
    if (!chart) return;

    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - weightTrendRangeDays + 1);
    const startKey = dateKey(start);
    const endKey = dateKey(end);

    const data = getWeightHistory()
        .map(entry => ({ weight: Number(entry.weight), date: new Date(entry.date) }))
        .filter(entry => Number.isFinite(entry.weight) && entry.weight > 0 && !Number.isNaN(entry.date.getTime()))
        .filter(entry => dateKey(entry.date) >= startKey && dateKey(entry.date) <= endKey)
        .sort((a, b) => a.date - b.date);

    if (!data.length) {
        chart.innerHTML = '<div class="chart-empty"><strong>No weigh-ins in this range</strong><span>Log body weight to track recomposition.</span></div>';
        if (summary) summary.textContent = "Only your logged measurements appear here.";
        return;
    }

    if (summary) {
        if (data.length === 1) {
            summary.textContent = `Latest weigh-in: ${data[0].weight.toFixed(1)} kg.`;
        } else {
            const change = data[data.length - 1].weight - data[0].weight;
            summary.textContent = `Shift in range: ${change > 0 ? "+" : ""}${change.toFixed(1)} kg.`;
        }
    }

    const width = 720, plotLeft = 54, plotRight = 696, plotTop = 20, plotBottom = 156;
    const weights = data.map(d => d.weight);
    let min = Math.min(...weights);
    let max = Math.max(...weights);
    if (min === max) { min -= 0.5; max += 0.5; }
    const pad = (max - min) * 0.08;
    min -= pad;
    max += pad;

    const points = data.map((entry, idx) => {
        const x = data.length === 1 ? (plotLeft + plotRight) / 2 : plotLeft + (idx / (data.length - 1)) * (plotRight - plotLeft);
        const y = plotBottom - ((entry.weight - min) / (max - min)) * (plotBottom - plotTop);
        return { x, y, entry };
    });

    const pointString = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const areaPath = points.length > 1
        ? `M ${pointString.replace(/ /g, " L ")} L ${plotRight},${plotBottom} L ${plotLeft},${plotBottom} Z`
        : "";
    const mid = (min + max) / 2;
    const yPos = [plotTop, (plotTop + plotBottom) / 2, plotBottom];
    const grid = yPos.map(y => `<line class="trend-gridline" x1="${plotLeft}" y1="${y}" x2="${plotRight}" y2="${y}"></line>`).join("");
    const circles = points.map(p => `<circle class="trend-point" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"><title>${p.entry.weight.toFixed(1)} kg</title></circle>`).join("");

    const dOpts = { month: "short", day: "numeric" };
    const firstLabel = escapeHtml(data[0].date.toLocaleDateString(undefined, dOpts));
    const lastLabel = escapeHtml(data[data.length - 1].date.toLocaleDateString(undefined, dOpts));

    chart.innerHTML = `<div class="trend-plot"><div class="trend-y-axis" aria-hidden="true"><span>${max.toFixed(1)}</span><span>${mid.toFixed(1)}</span><span>${min.toFixed(1)}</span></div>
        <svg viewBox="0 0 ${width} 170" preserveAspectRatio="none" role="img" aria-label="Bodyweight trend">
        <defs><linearGradient id="trendArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#ff4d57" stop-opacity=".28"></stop><stop offset="100%" stop-color="#ff4d57" stop-opacity="0"></stop></linearGradient></defs>
        ${grid}${areaPath ? `<path class="trend-area" d="${areaPath}"></path>` : ""}${points.length > 1 ? `<polyline class="trend-line" points="${pointString}"></polyline>` : ""}${circles}</svg></div>
        <div class="trend-date-axis" aria-hidden="true"><span>${firstLabel}</span><span>${lastLabel}</span></div>`;
}

window.saveWeightEntry = function () {
    const input = document.getElementById("weightLogInput");
    const val = Number(input?.value);
    if (!Number.isFinite(val) || val <= 0) {
        alert("Enter a valid weight in KG.");
        return;
    }
    const history = getWeightHistory();
    history.unshift({ id: Date.now(), weight: val, date: new Date().toISOString() });
    localStorage.setItem("beastWeightHistory", JSON.stringify(history.slice(0, 100)));
    if (input) input.value = "";
    playBeastTone("click");
    updateAllUI();
};

function getNutritionHistory() {
    try {
        const d = JSON.parse(localStorage.getItem(NUTRITION_HISTORY_KEY) || "[]");
        return Array.isArray(d) ? d : [];
    } catch (_) { return []; }
}

function getNutritionGoals() {
    try {
        const d = JSON.parse(localStorage.getItem(NUTRITION_GOALS_KEY) || "null");
        return d && typeof d === "object" ? d : null;
    } catch (_) { return null; }
}

function populateNutritionGoals() {
    const goals = getNutritionGoals();
    if (!goals) return;
    const map = { goalCalories: "calories", goalProtein: "protein", goalCarbs: "carbs", goalFat: "fat", goalFiber: "fiber" };
    Object.entries(map).forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el && goals[key] != null) el.value = goals[key];
    });
}

window.saveNutritionGoals = function (event) {
    event?.preventDefault();
    const goals = {
        calories: Number(document.getElementById("goalCalories")?.value) || 0,
        protein: Number(document.getElementById("goalProtein")?.value) || 0,
        carbs: Number(document.getElementById("goalCarbs")?.value) || 0,
        fat: Number(document.getElementById("goalFat")?.value) || 0,
        fiber: Number(document.getElementById("goalFiber")?.value) || 0
    };
    localStorage.setItem(NUTRITION_GOALS_KEY, JSON.stringify(goals));
    renderNutrition();
    playBeastTone("click");
};

window.addFoodEntry = function (event) {
    event?.preventDefault();
    const form = document.getElementById("foodLogForm");
    const name = document.getElementById("foodName")?.value.trim();
    if (!name) return;
    const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "food",
        name,
        calories: Number(document.getElementById("foodCalories")?.value) || 0,
        protein: Number(document.getElementById("foodProtein")?.value) || 0,
        carbs: Number(document.getElementById("foodCarbs")?.value) || 0,
        fat: Number(document.getElementById("foodFat")?.value) || 0,
        fiber: Number(document.getElementById("foodFiber")?.value) || 0,
        date: new Date().toISOString()
    };
    const history = getNutritionHistory();
    history.unshift(entry);
    localStorage.setItem(NUTRITION_HISTORY_KEY, JSON.stringify(history.slice(0, 1000)));
    form?.reset();
    if (document.getElementById("foodFiber")) document.getElementById("foodFiber").value = "0";
    renderNutrition();
    playBeastTone("click");
};

window.addWater = function (milliliters) {
    const amount = Number(milliliters);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const history = getNutritionHistory();
    history.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type: "water", milliliters: amount, date: new Date().toISOString() });
    localStorage.setItem(NUTRITION_HISTORY_KEY, JSON.stringify(history.slice(0, 1000)));
    renderNutrition();
    playBeastTone("click");
};

window.removeFoodEntry = function (entryId) {
    const updated = getNutritionHistory().filter(entry => entry.id !== entryId);
    localStorage.setItem(NUTRITION_HISTORY_KEY, JSON.stringify(updated));
    renderNutrition();
};

function renderNutrition() {
    const summary = document.getElementById("nutritionSummary");
    const log = document.getElementById("foodLogList");
    if (!summary || !log) return;

    const today = dateKey(new Date());
    const entries = getNutritionHistory().filter(entry => dateKey(entry.date) === today);
    const goals = getNutritionGoals();
    const foods = entries.filter(entry => entry.type === "food");

    const totals = foods.reduce((acc, item) => {
        ["calories", "protein", "carbs", "fat", "fiber"].forEach(k => acc[k] += Number(item[k]) || 0);
        return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });

    const water = entries.filter(entry => entry.type === "water").reduce((sum, item) => sum + (Number(item.milliliters) || 0), 0);
    if (document.getElementById("nutritionDateLabel")) {
        document.getElementById("nutritionDateLabel").textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date());
    }
    if (document.getElementById("waterTotal")) {
        document.getElementById("waterTotal").textContent = `${water.toLocaleString()} ml`;
    }

    const metrics = [
        ["Calories", "calories", "kcal"],
        ["Protein", "protein", "g"],
        ["Carbs", "carbs", "g"],
        ["Fat", "fat", "g"],
        ["Fiber", "fiber", "g"]
    ];

    summary.innerHTML = metrics.map(([label, key, unit]) => {
        const target = Number(goals?.[key]) || 0;
        const consumed = totals[key];
        const pct = target > 0 ? Math.min(100, (consumed / target) * 100) : 0;
        const rem = target > 0 ? Math.max(0, target - consumed) : null;
        return `<article class="nutrition-metric">
            <div class="nutrition-metric-heading"><h3>${label}</h3><span>${target ? `${target} ${unit}` : "No target"}</span></div>
            <div class="nutrition-progress"><span style="width:${pct}%"></span></div>
            <div class="nutrition-metric-values"><span>Eaten: <b>${Number(consumed.toFixed(1))} ${unit}</b></span><span>${rem != null ? `Left: <b>${Number(rem.toFixed(1))} ${unit}</b>` : "Set target"}</span></div>
        </article>`;
    }).join("");

    log.innerHTML = foods.length ? foods.map(entry => `
        <article class="food-log-entry">
            <div><strong>${escapeHtml(entry.name)}</strong><span>${Math.round(entry.calories)} kcal • ${Number(entry.protein).toFixed(1)} g protein • ${Number(entry.carbs).toFixed(1)} g carbs • ${Number(entry.fat).toFixed(1)} g fat</span></div>
            <button type="button" class="remove-food-entry" onclick="removeFoodEntry('${escapeHtml(entry.id)}')" aria-label="Remove ${escapeHtml(entry.name)}">×</button>
        </article>`).join("") : '<p class="nutrition-empty">No meals logged today yet.</p>';

    renderHomeSnapshot();
}

function getCurrentBeastRank(level) {
    let current = beastRanks[0];
    beastRanks.forEach(r => { if (level >= r.level) current = r; });
    return current;
}

window.changeCalendarMonth = function (dir) {
    calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + Number(dir || 0), 1);
    renderWorkoutCalendar();
};

function updateAllUI() {
    const workoutsCount = Number(beastProgress.workoutsCompleted) || 0;
    const level = Math.floor(workoutsCount / 5) + 1;
    const currentLevelWorkouts = workoutsCount % 5;
    const levelPct = (currentLevelWorkouts / 5) * 100;
    const rank = getCurrentBeastRank(level);
    const power = computePowerLevel();

    if (document.getElementById("powerLevelNumber")) document.getElementById("powerLevelNumber").textContent = power.toLocaleString();
    if (document.getElementById("homePowerLevel")) document.getElementById("homePowerLevel").textContent = power.toLocaleString();
    if (document.getElementById("homeRankIcon")) document.getElementById("homeRankIcon").textContent = rank.icon;
    if (document.getElementById("homeRankTitle")) document.getElementById("homeRankTitle").textContent = rank.name;

    if (document.getElementById("workoutsCompleted")) document.getElementById("workoutsCompleted").textContent = workoutsCount;
    if (document.getElementById("currentStreak")) document.getElementById("currentStreak").textContent = beastProgress.streak || 0;
    if (document.getElementById("progressLevel")) document.getElementById("progressLevel").textContent = level;
    if (document.getElementById("levelNumber")) document.getElementById("levelNumber").textContent = level;
    if (document.getElementById("currentLevel")) document.getElementById("currentLevel").textContent = level;

    if (document.getElementById("levelTitle")) document.getElementById("levelTitle").textContent = rank.name;
    if (document.getElementById("levelProgressText")) document.getElementById("levelProgressText").textContent = `${currentLevelWorkouts} / 5 TO NEXT TIER`;
    if (document.getElementById("levelProgressBar")) document.getElementById("levelProgressBar").style.width = `${levelPct}%`;

    ["gyomei", "akaza", "toji", "baki", "fusion", "hybrid"].forEach(key => {
        const bar = document.getElementById(`${key}Progress`);
        const text = document.getElementById(`${key}ProgressText`);
        const val = beastProgress[key] || 0;
        if (bar) bar.style.width = `${val}%`;
        if (text) text.textContent = `${val}%`;
    });

    if (document.getElementById("currentRankIcon")) document.getElementById("currentRankIcon").textContent = rank.icon;
    if (document.getElementById("currentRankName")) document.getElementById("currentRankName").textContent = rank.name;
    if (document.getElementById("currentRankDescription")) document.getElementById("currentRankDescription").textContent = rank.description;
    if (document.getElementById("xpFill")) document.getElementById("xpFill").style.width = `${levelPct}%`;
    if (document.getElementById("xpText")) document.getElementById("xpText").textContent = `${currentLevelWorkouts} / 5 SESSIONS`;
    if (document.getElementById("xpPercentage")) document.getElementById("xpPercentage").textContent = `${Math.round(levelPct)}%`;
    if (document.getElementById("xpProgressText")) {
        const rem = 5 - currentLevelWorkouts;
        document.getElementById("xpProgressText").textContent = rem === 0 ? "TIER UP READY!" : `${rem} session${rem !== 1 ? "s" : ""} to Tier ${level + 1}`;
    }

    document.querySelectorAll(".rank-timeline .rank-node").forEach(node => {
        const req = Number(node.dataset.level);
        const status = node.querySelector(".rank-node-status");
        node.classList.remove("active", "locked");
        if (req === rank.level) {
            node.classList.add("active");
            if (status) { status.textContent = "CURRENT"; status.className = "rank-node-status current-rank-status"; }
        } else if (level >= req) {
            if (status) { status.textContent = "UNLOCKED"; status.className = "rank-node-status"; }
        } else {
            node.classList.add("locked");
            if (status) { status.textContent = "🔒 LOCKED"; status.className = "rank-node-status"; }
        }
    });

    renderBossRaids();
    renderWorkoutHistory();
    renderWorkoutCalendar();
    renderTodayOverview();
    renderHomeSnapshot();
    renderWeightTrend();
    renderUltimateDashboard();
}

function renderWorkoutHistory() {
    const container = document.getElementById("workoutHistory");
    if (!container) return;
    const history = getWorkoutHistory().slice(0, 6);
    if (!history.length) {
        container.innerHTML = '<p class="history-empty">NO SESSIONS LOGGED YET.</p>';
        return;
    }
    container.innerHTML = history.map(entry => {
        const w = workouts[entry.workout];
        const date = new Date(entry.date);
        const title = w ? w.title : String(entry.workout || "WORKOUT").toUpperCase();
        const volStr = entry.tonnage ? ` • ${Math.round(entry.tonnage).toLocaleString()} kg` : "";
        return `<article class="history-item">
            <div><strong>${escapeHtml(title)}</strong><span>${date.toLocaleDateString()} • ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}${volStr}</span></div>
            <b>${formatWorkoutTime(entry.duration)}</b>
        </article>`;
    }).join("");
}

function renderWorkoutCalendar() {
    const container = document.getElementById("workoutCalendar");
    const label = document.getElementById("calendarMonthLabel");
    const summary = document.getElementById("calendarSummary");
    if (!container || !label) return;

    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const trainedDays = new Set(getWorkoutHistory().map(x => dateKey(x.date)).filter(Boolean));
    const todayStr = dateKey(new Date());

    let trainedThisMonth = 0;
    label.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(calendarViewDate);
    container.innerHTML = "";

    for (let i = 0; i < firstDay; i++) {
        const blank = document.createElement("div");
        blank.className = "calendar-day empty";
        container.appendChild(blank);
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const cell = document.createElement("div");
        cell.className = "calendar-day";
        if (trainedDays.has(key)) {
            cell.classList.add("trained");
            trainedThisMonth += 1;
        }
        if (key === todayStr) cell.classList.add("today");
        cell.innerHTML = `<span>${d}</span>${trainedDays.has(key) ? "<b>🔥</b>" : ""}`;
        container.appendChild(cell);
    }

    if (summary) summary.textContent = `${trainedThisMonth} SESSIONS LOGGED THIS MONTH`;
}

function renderUltimateDashboard() {
    const root = document.getElementById("ultimateDashboard");
    if (!root) return;

    const history = getWorkoutHistory();
    const weights = getWeightHistory();
    const totalSecs = history.reduce((s, x) => s + (Number(x.duration) || 0), 0);
    const totalTonnage = history.reduce((s, x) => s + (Number(x.tonnage) || 0), 0);
    const completedToday = history.some(x => dateKey(x.date) === dateKey(new Date()));

    const latestW = weights[0]?.weight;
    const prevW = weights[1]?.weight;
    const diff = latestW != null && prevW != null ? (latestW - prevW).toFixed(1) : "—";

    root.innerHTML = `
        <div class="ultimate-grid">
            <article class="ultimate-card"><span>💪 TOTAL SESSIONS</span><b>${beastProgress.workoutsCompleted || 0}</b></article>
            <article class="ultimate-card"><span>⏱️ TRAINING TIME</span><b>${formatWorkoutTime(totalSecs)}</b></article>
            <article class="ultimate-card"><span>🔥 CURRENT STREAK</span><b>${beastProgress.streak || 0} DAYS</b></article>
            <article class="ultimate-card"><span>🏋️ TONNAGE LIFTED</span><b>${Math.round(totalTonnage).toLocaleString()} KG</b></article>
        </div>

        <section class="ultimate-panel">
            <h2>🎯 DAILY MISSION</h2>
            <p>Complete at least one Beast training workout today.</p>
            <strong style="color:${completedToday ? "#30d158" : "#ff6258"}">${completedToday ? "✅ MISSION ACCOMPLISHED" : "⏳ MISSION PENDING"}</strong>
        </section>

        <section class="ultimate-panel">
            <h2>⚖️ BODYWEIGHT LOG</h2>
            <div class="weight-log-row">
                <input id="weightLogInput" type="number" step="0.1" min="20" placeholder="Enter weight (KG)">
                <button type="button" onclick="saveWeightEntry()">LOG WEIGHT</button>
            </div>
            <div class="weight-history-list">
                ${weights.slice(0, 6).map(w => `<div><span>${new Date(w.date).toLocaleDateString()}</span><b>${w.weight} KG</b></div>`).join("") || "<p>No logs recorded yet.</p>"}
            </div>
            <p style="margin-top:10px;font-size:12px;color:#aaa">${latestW != null ? `Latest: <b>${latestW} KG</b> (Shift: <b>${diff} KG</b>)` : "Log weigh-ins to track recomposition."}</p>
        </section>

        <section class="ultimate-panel backup-panel">
            <h2>💾 DATA BACKUP &amp; RESTORE</h2>
            <p>Export or restore your full Beast Ascension v2.0 local data.</p>
            <button type="button" onclick="exportBeastData()">📤 EXPORT DATA</button>
            <label class="import-label">
                📥 IMPORT DATA
                <input type="file" accept="application/json" onchange="importBeastData(event)">
            </label>
        </section>
    `;
}

window.updateAchievements = function () {
    const grid = document.getElementById("achievementGrid");
    const summary = document.getElementById("achievementSummary");
    if (!grid) return;

    let unlocked = [];
    try { unlocked = JSON.parse(localStorage.getItem("beastAchievementsUnlocked")) || []; } catch (_) {}

    beastAchievements.forEach(a => {
        if (a.unlocked(beastProgress) && !unlocked.includes(a.id)) unlocked.push(a.id);
    });

    localStorage.setItem("beastAchievementsUnlocked", JSON.stringify(unlocked));
    if (summary) summary.textContent = `${unlocked.length} / ${beastAchievements.length} ACHIEVEMENTS UNLOCKED`;

    grid.innerHTML = beastAchievements.map(a => {
        const isUnlocked = unlocked.includes(a.id);
        return `<article class="achievement-card ${isUnlocked ? "unlocked" : "locked"}">
            <span class="achievement-icon">${isUnlocked ? a.icon : "🔒"}</span>
            <h3>${escapeHtml(a.title)}</h3>
            <p>${escapeHtml(a.description)}</p>
            <span class="achievement-status">${isUnlocked ? "✓ UNLOCKED" : "🔒 LOCKED"}</span>
        </article>`;
    }).join("");
};

function beastNotice(message) {
    let toast = document.getElementById("beastNoticeToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "beastNoticeToast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        toast.style.cssText = "position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:12000;padding:12px 18px;border-radius:14px;background:rgba(18,19,24,0.96);border:1px solid rgba(255,98,88,0.55);color:#fff;font-size:13px;font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,0.65);";
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = "block";
    clearTimeout(window.beastNoticeTimer);
    window.beastNoticeTimer = setTimeout(() => { toast.style.display = "none"; }, 2600);
}

window.saveSettings = function () {
    const w = Number(document.getElementById("userWeight")?.value);
    const tw = Number(document.getElementById("targetWeight")?.value);
    const sm = document.getElementById("settingsTrainingMode")?.value || trainingMode;
    const sound = document.getElementById("soundEnabled")?.checked !== false;

    if (!Number.isFinite(w) || !Number.isFinite(tw) || w <= 0 || tw <= 0) {
        alert("Please enter valid bodyweights.");
        return;
    }

    localStorage.setItem("beastSettings", JSON.stringify({ currentWeight: w, targetWeight: tw, soundEnabled: sound }));
    setTrainingMode(sm);
    beastNotice("⚔️ Settings saved.");
};

function openBeastConfirmModal({ title, message, confirmLabel = "WIPE ALL DATA", cancelLabel = "CANCEL" }) {
    return new Promise(resolve => {
        let backdrop = document.getElementById("beastConfirmBackdrop");
        if (!backdrop) {
            backdrop = document.createElement("div");
            backdrop.id = "beastConfirmBackdrop";
            backdrop.style.cssText =
                "position:fixed;inset:0;z-index:11500;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,0.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);";
            backdrop.innerHTML = `
                <div role="dialog" aria-modal="true" aria-labelledby="beastConfirmHeading" style="width:min(100%,420px);padding:22px;border-radius:22px;background:linear-gradient(155deg,#1d0d10,#090a0d);border:1px solid rgba(255,98,88,0.5);box-shadow:0 24px 70px rgba(0,0,0,0.85);color:#f6f6f8;">
                    <span style="display:block;font-size:10px;font-weight:800;letter-spacing:0.12em;color:#ff847c;margin-bottom:6px;">BEAST ASCENSION • CONFIRMATION</span>
                    <h2 id="beastConfirmHeading" style="font-size:20px;font-weight:800;margin:0 0 8px;"></h2>
                    <p id="beastConfirmBody" style="font-size:13px;line-height:1.5;color:#a4a6ae;margin:0 0 18px;"></p>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <button type="button" id="beastConfirmCancel" style="min-height:44px;border-radius:12px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);color:#fff;font-size:12px;font-weight:700;cursor:pointer;"></button>
                        <button type="button" id="beastConfirmAccept" style="min-height:44px;border-radius:12px;background:linear-gradient(180deg,#ff6258,#c4242c);border:1px solid rgba(255,165,158,0.45);color:#fff;font-size:12px;font-weight:800;cursor:pointer;"></button>
                    </div>
                </div>`;
            document.body.appendChild(backdrop);
        }

        backdrop.querySelector("#beastConfirmHeading").textContent = title;
        backdrop.querySelector("#beastConfirmBody").textContent = message;
        const cancelBtn = backdrop.querySelector("#beastConfirmCancel");
        const acceptBtn = backdrop.querySelector("#beastConfirmAccept");
        cancelBtn.textContent = cancelLabel;
        acceptBtn.textContent = confirmLabel;
        backdrop.style.display = "flex";

        const cleanup = result => {
            backdrop.style.display = "none";
            cancelBtn.removeEventListener("click", onCancel);
            acceptBtn.removeEventListener("click", onAccept);
            backdrop.removeEventListener("click", onBackdrop);
            document.removeEventListener("keydown", onKey);
            resolve(result);
        };
        const onCancel = () => cleanup(false);
        const onAccept = () => cleanup(true);
        const onBackdrop = e => { if (e.target === backdrop) cleanup(false); };
        const onKey = e => { if (e.key === "Escape") cleanup(false); };

        cancelBtn.addEventListener("click", onCancel);
        acceptBtn.addEventListener("click", onAccept);
        backdrop.addEventListener("click", onBackdrop);
        document.addEventListener("keydown", onKey);
        cancelBtn.focus();
    });
}

window.factoryResetApp = async function () {
    const confirmed = await openBeastConfirmModal({
        title: "Wipe All Training Data?",
        message: "This removes your workout history, levels, streaks, and nutrition logs on this device and returns you to Tier 1.",
        confirmLabel: "WIPE ALL DATA",
        cancelLabel: "KEEP DATA"
    });
    if (!confirmed) return;

    [
        "beastProgress", "beastWorkoutHistory", "beastWeightHistory",
        NUTRITION_HISTORY_KEY, NUTRITION_GOALS_KEY, ACTIVE_WORKOUT_DRAFT_KEY,
        "beastAchievementsUnlocked", "beastCustomWorkouts"
    ].forEach(k => localStorage.removeItem(k));

    beastProgress = { ...defaultProgress };
    updateAllUI();
    updateAchievements();
    beastNotice("Reset complete — Tier 1.");
};

window.exportBeastData = function () {
    const data = {
        version: 2,
        exportedAt: new Date().toISOString(),
        beastProgress,
        beastSettings: JSON.parse(localStorage.getItem("beastSettings") || "{}"),
        beastWorkoutHistory: getWorkoutHistory(),
        beastWeightHistory: getWeightHistory(),
        beastNutritionGoals: getNutritionGoals(),
        beastNutritionHistory: getNutritionHistory(),
        beastActiveWorkoutDraft: getActiveWorkoutDraft(),
        beastCustomWorkouts: JSON.parse(localStorage.getItem("beastCustomWorkouts") || "[]"),
        beastAchievementsUnlocked: JSON.parse(localStorage.getItem("beastAchievementsUnlocked") || "[]")
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `beast-ascension-v2-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
};

window.importBeastData = function (e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const d = JSON.parse(reader.result);
            if (d.beastProgress) localStorage.setItem("beastProgress", JSON.stringify(d.beastProgress));
            if (d.beastSettings) localStorage.setItem("beastSettings", JSON.stringify(d.beastSettings));
            if (d.beastWorkoutHistory) localStorage.setItem("beastWorkoutHistory", JSON.stringify(d.beastWorkoutHistory));
            if (d.beastWeightHistory) localStorage.setItem("beastWeightHistory", JSON.stringify(d.beastWeightHistory));
            if (d.beastNutritionGoals) localStorage.setItem(NUTRITION_GOALS_KEY, JSON.stringify(d.beastNutritionGoals));
            if (d.beastNutritionHistory) localStorage.setItem(NUTRITION_HISTORY_KEY, JSON.stringify(d.beastNutritionHistory));
            if (Array.isArray(d.beastCustomWorkouts)) localStorage.setItem("beastCustomWorkouts", JSON.stringify(d.beastCustomWorkouts));
            if (d.beastAchievementsUnlocked) localStorage.setItem("beastAchievementsUnlocked", JSON.stringify(d.beastAchievementsUnlocked));
            alert("⚔️ Data restored! Reloading...");
            location.reload();
        } catch (_) {
            alert("Invalid backup JSON file.");
        }
    };
    reader.readAsText(file);
};

/* Custom Workout Builder */
(() => {
    const STORAGE_KEY = "beastCustomWorkouts";
    let editingId = null;
    let pasteMode = false;
    const $ = id => document.getElementById(id);
    const setMsg = msg => { if ($("customWorkoutMessage")) $("customWorkoutMessage").textContent = msg || ""; };
    const readPlans = () => {
        try {
            const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(v) ? v : [];
        } catch (_) { return []; }
    };
    const writePlans = plans => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
            registerAllHomeAndCustomPlans();
            return true;
        } catch (_) {
            setMsg("Could not save to storage.");
            return false;
        }
    };
    const makeId = () => "custom_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    function addRow(ex = {}) {
        const list = $("customExerciseList");
        if (!list) return;
        const row = document.createElement("div");
        row.className = "custom-exercise-row";
        row.innerHTML = `
            <div class="custom-exercise-name"><label>Exercise name<input class="cx-name" maxlength="90" placeholder="e.g. Paused Squat" value="${escapeHtml(ex.name || "")}"></label></div>
            <div><label>Sets<input class="cx-sets" type="number" min="1" max="20" step="1" value="${escapeHtml(ex.setCount ?? 3)}"></label></div>
            <div><label>Reps / time<input class="cx-reps" maxlength="40" placeholder="8–12 reps" value="${escapeHtml(ex.reps || "8–12 reps")}"></label></div>
            <div><label>Rest (s)<input class="cx-rest" type="number" min="0" max="900" step="5" value="${escapeHtml(ex.rest ?? 60)}"></label></div>
            <button type="button" class="custom-remove-exercise" aria-label="Remove exercise">✕</button>`;
        row.querySelector(".custom-remove-exercise").addEventListener("click", () => {
            row.remove();
            if (!list.children.length) addRow();
        });
        list.appendChild(row);
    }

    function collectRows() {
        return [...$("customExerciseList").querySelectorAll(".custom-exercise-row")].map(row => ({
            name: row.querySelector(".cx-name").value.trim(),
            setCount: Math.max(1, Math.min(20, Number(row.querySelector(".cx-sets").value) || 1)),
            reps: row.querySelector(".cx-reps").value.trim() || "8–12 reps",
            rest: Math.max(0, Math.min(900, Number(row.querySelector(".cx-rest").value) || 60))
        })).filter(ex => ex.name);
    }

    function parseText(text) {
        return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
            const clean = line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "");
            const restMatch = clean.match(/(\d+)\s*(?:seconds?|secs?|s)\s*(?:rest)?/i);
            const main = clean.replace(/[,;|]\s*\d+\s*(?:seconds?|secs?|s)\s*(?:rest)?/ig, "").trim();
            const m = main.match(/^(.*?)\s*(?:[-:–—]\s*)?(\d+)\s*(?:sets?\s*[×xX]\s*|\s*[×xX]\s*)(.+)$/i);
            if (m && m[1].trim()) {
                return { name: m[1].trim(), setCount: Math.max(1, Math.min(20, Number(m[2]) || 3)), reps: m[3].trim() || "8–12 reps", rest: restMatch ? Number(restMatch[1]) : 60 };
            }
            return { name: clean, setCount: 3, reps: "8–12 reps", rest: restMatch ? Number(restMatch[1]) : 60 };
        });
    }

    function openEditor(mode, plan = null) {
        editingId = plan?.id || null;
        pasteMode = mode === "paste";
        $("customWorkoutEditor").hidden = false;
        $("customPastePanel").hidden = !pasteMode;
        $("customEditorTitle").textContent = plan ? "Edit Workout" : (pasteMode ? "Import Existing Plan" : "Build Workout");
        $("saveCustomWorkout").textContent = plan ? "UPDATE WORKOUT" : "SAVE WORKOUT";
        $("customWorkoutName").value = plan?.name || "";
        $("customWorkoutMode").value = plan?.mode || (trainingMode === "home" ? "home" : "gym");
        $("customWorkoutText").value = "";
        $("customExerciseList").innerHTML = "";
        (plan?.exercises?.length ? plan.exercises : (pasteMode ? [] : [{}])).forEach(addRow);
        setMsg("");
        $("customWorkoutEditor").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function renderSaved() {
        const plans = readPlans();
        const host = $("customSavedWorkouts");
        if (!host) return;
        $("customWorkoutCount").textContent = `${plans.length} ${plans.length === 1 ? "plan" : "plans"}`;
        host.innerHTML = "";
        if (!plans.length) {
            host.innerHTML = '<p class="custom-empty-state">Your custom workouts will appear here.</p>';
            return;
        }
        plans.forEach(plan => {
            const card = document.createElement("article");
            card.className = "custom-saved-card";
            card.innerHTML = `
                <h4>${escapeHtml(plan.name)}</h4>
                <p>${plan.mode === "home" ? "At Home" : "Gym"} • ${plan.exercises.length} exercises</p>
                <div class="custom-saved-card-actions">
                    <button type="button" class="custom-start" data-act="start">Start</button>
                    <button type="button" data-act="edit">Edit</button>
                    <button type="button" data-act="dup">Duplicate</button>
                    <button type="button" data-act="del">Delete</button>
                </div>`;
            card.querySelector('[data-act="start"]').addEventListener("click", () => {
                registerAllHomeAndCustomPlans();
                setTrainingMode(plan.mode);
                startWorkout(plan.id);
            });
            card.querySelector('[data-act="edit"]').addEventListener("click", () => openEditor("manual", plan));
            card.querySelector('[data-act="dup"]').addEventListener("click", () => {
                const updated = [...readPlans(), { ...plan, id: makeId(), name: `${plan.name} (Copy)`, createdAt: Date.now() }];
                if (writePlans(updated)) renderSaved();
            });
            card.querySelector('[data-act="del"]').addEventListener("click", () => {
                if (!confirm(`Delete "${plan.name}"?`)) return;
                if (writePlans(readPlans().filter(p => p.id !== plan.id))) renderSaved();
            });
            host.appendChild(card);
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        if (!$("customWorkoutsSection")) return;
        $("openManualWorkout").addEventListener("click", () => openEditor("manual"));
        $("openPasteWorkout").addEventListener("click", () => openEditor("paste"));
        $("closeCustomEditor").addEventListener("click", () => { $("customWorkoutEditor").hidden = true; editingId = null; });
        $("addCustomExercise").addEventListener("click", () => addRow());
        $("parseCustomWorkout").addEventListener("click", () => {
            const txt = $("customWorkoutText").value.trim();
            if (!txt) { setMsg("Paste a plan first."); return; }
            const parsed = parseText(txt);
            $("customExerciseList").innerHTML = "";
            parsed.forEach(addRow);
            setMsg(`Converted ${parsed.length} exercise(s).`);
        });
        $("saveCustomWorkout").addEventListener("click", () => {
            const name = $("customWorkoutName").value.trim();
            const exercises = collectRows();
            if (!name) { setMsg("Enter a workout name."); return; }
            if (!exercises.length) { setMsg("Add at least one exercise."); return; }
            const plans = readPlans();
            const idx = plans.findIndex(p => p.id === editingId);
            const item = { id: editingId || makeId(), name, mode: $("customWorkoutMode").value === "home" ? "home" : "gym", exercises, updatedAt: Date.now() };
            if (idx >= 0) plans[idx] = item; else plans.push(item);
            if (writePlans(plans)) {
                renderSaved();
                $("customWorkoutEditor").hidden = true;
                setMsg("");
            }
        });
        renderSaved();
    });
})();

/* Global Delegated Launch & Modal Keyboard Controls */
document.addEventListener("click", event => {
    const btn = event.target.closest(".start-button[data-workout-key]");
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    window.startWorkout(btn.dataset.workoutKey);
}, true);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        if (document.getElementById("exerciseIntelModal")?.classList.contains("show")) closeExerciseIntel();
        else closeWorkout();
    }
});

window.addEventListener("pagehide", () => {
    if (activeWorkout && hasWorkoutDraftProgress()) persistWorkoutDraft();
});

document.addEventListener("DOMContentLoaded", () => {
    try {
        const s = JSON.parse(localStorage.getItem("beastSettings")) || {};
        if (s.currentWeight && document.getElementById("userWeight")) document.getElementById("userWeight").value = s.currentWeight;
        if (s.targetWeight && document.getElementById("targetWeight")) document.getElementById("targetWeight").value = s.targetWeight;
        if (s.soundEnabled !== undefined && document.getElementById("soundEnabled")) document.getElementById("soundEnabled").checked = s.soundEnabled;
    } catch (_) {}

    setTrainingMode(trainingMode);
    populateNutritionGoals();
    renderNutrition();
    updateAllUI();
    updateAchievements();

    const view = new URLSearchParams(window.location.search).get("view");
    if (["workout", "nutrition", "progress", "settings"].includes(view)) showPage(view);
});

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
}