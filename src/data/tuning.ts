/** Every number worth adjusting lives here. See TESTING_GUIDE.md for what each group changes. */
export const GAME_NAME = 'Motorsports Manager';
export const TUNING = {
  race: {
    carSpread: 0.030,        // slowest to fastest car, share of a lap (0.03 = 3%)
    driverSpread: 0.013,     // slowest to fastest driver, share of a lap
    classGap: 0.105,         // second class in the 24-hour races, share of a lap slower
    setupSpread: 0.008,      // worst setup, share of a lap
    fuelPerKgKm: 0.0058,     // seconds per kg of fuel per km
    lapNoise: 0.0022,        // random lap spread for an average driver, share of a lap
    formNoise: 0.0042,       // how good or bad a whole weekend can be, share of a lap
    formDrift: 0.0011,       // how much a driver's rhythm wanders each lap
    pushGain: 0.0045, pushWear: 1.35, pushFuel: 1.08, pushRisk: 1.7,
    saveFuelLoss: 0.006, saveFuelUse: 0.88, saveTireLoss: 0.0055, saveTireWear: 0.72,
    dirtyAir: 0.006,         // time lost close behind another downforce car, share of a lap
    draftGain: 0.0045,       // time gained in the draft on big ovals, share of a lap
    passBase: 0.13,         // chance per second in a passing spot with a clear pace edge
    accidentScale: 1.0, failureScale: 1.0, cautionScale: 1.0,
    spotterOnTime: 0.55, spotterLate: 2, spotterMissed: 4, spotterWrong: 9
  },
  /** Drive it yourself. Speeds are shares of normal pace, times are seconds you sit and play. */
  smart: { minutes: [4.5, 10.5], quiet: [2, 400], slow: 2, yellow: 10, pit: 4, fight: 6, gap: 16, fights: .3, finish: 45 }, // smart speed. minutes: aim for a 25% and a full race, the real thing runs about a tenth over; quiet: slowest and fastest for quiet laps; slow, pit: speed in a big moment and at a stop; yellow: slowest under caution; fight, gap: seconds a close fight stays slow and seconds between two; fights: most of the time they may take; finish: seconds for the last laps
  drive: {
    laps: { oval: 10, road: 5, kart: 10 }, squeeze: .45, lap: [18, 44], shortLap: 23, // laps in a driven race (dirt ovals are ovals), how much a real lap is shortened, shortest and longest lap, longest in a ten lap race
    spread: 1.3, row: .2,                       // how much of the real pace gap counts, gap between grid rows
    low: [.010, -.006], high: [-.004, .008], groove: .005, // inside and wall lanes: gain in the corner, gain on the straight; how much lanes come and go
    draft: .02, alone: .01, push: .008, save: .009, pushWear: 1.75, saveWear: .5, wear: .016, cliff: .12, life: .66, damage: .006,
    gain: .042, meh: .03, slow: .13, spinV: .25, // a good call, a so-so one, a mistake, a spin
    slowT: { easy: 1.8, normal: 2.6, hard: 3 }, spin: { easy: 1.5, normal: 2.1, hard: 2.5 }, window: { easy: 14, normal: 20, hard: 28 }, look: { easy: 4.2, normal: 3.3, hard: 2.4 }, // look: how early a corner shows, in race seconds; think: real seconds to choose, in slow motion
    trap: .125, wall: .05, every: [15, 23], cornerGap: 10, think: { easy: 10, normal: 8, hard: 5 }, pit: 5.2, pull: .35, chase: .01, drift: .14,
    roll: .022, stuck: .014, shift: [6, 10],   // the lane that is rolling, the lane that is stuck, seconds until it changes
    force: [.1, .97], hurt: [.12, .7],         // odds of forcing in with a car level and with a bumper in the box; odds that a failed try does damage, same two
    charge: .05, reach: 1.1, lock: 3, pounce: .04, lead: .022,
    bump: { move: .56, jam: .16, wreck: .07, turn: .04, hurt: [.05, .15], wait: 4, reach: 1.5, big: .3, clip: .12, sulk: [9, 22], chase: .02, payback: [.1, .25] } // ovals: odds the car moves over, odds with nowhere to go, odds of a wreck, extra in a corner; damage (.05 is 1%); seconds between bumps; reach in car gaps; odds a wrong turn at a wreck ends our race; odds of a scrape going by; seconds before a bumped car comes for us, its extra pace while it hunts, damage if it gets us                   // slingshot charge a second while following, how far ahead a move can reach, seconds a passed car stays put, how hard rivals attack after a mistake, extra pace for the front six (the main difficulty number)
  },
  /** Rally stage you drive. `best` is the share of time won with every turn perfect, `worst` lost with every turn missed. `climb` makes the bonus grow late (1 is even), `sting` makes the first misses cost most. `goodWin` is for a stage of only good turns, `lateCost` for one of 13 turns. `rivals` widens the gap of crews faster than the middle on stages you drive, `weak` of slower ones; your own car counts too. `row` misses in a row may crash the car, with odds `crash`. Windows are seconds either side. */
  stage: { gap: { easy: 3.5, normal: 3, hard: 2.5 }, window: { easy: .42, normal: .3, hard: .22 }, late: 1.9, combo: .22, speedUp: .045, best: .1, climb: 3, worst: .15, sting: .85, goodWin: .012, lateCost: .003, rivals: 2.5, weak: .4, row: 5, crash: { easy: .3, normal: .6, hard: .8 } },
  rating: { carBiasPull: 0.25 },
  career: { storyChance: .24, partFade: 0.085, topFade: 16, rivalChase: 0.012, ownerCap: 0.75, titleReply: 6, heatMax: 16, stockTarget: 1.5, rivalEdge: { stock_second: -4, stock_cup: -5, stock_truck: -4, rally_national: 4, rally: 18 }, prize: { rally: 0.72 }, owner: { warn: 30, forgive: 48, after: 36, second: 1.5, glad: .5, raise: { stock_second: .2, stock_cup: .15, stock_regional: .7, dirt: .5, karting: .7, formula_3: .8, formula_2: .8, formula_1: .8, rally_national: .8, rally: .9 } } }, // weekly fade of parts, extra fade at the top, how fast rich rivals catch a runaway leader, cash the owner leaves in the account (share of a year)
  minigame: { playerShare: 0.6, spotWindow: { easy: 14, normal: 10, hard: 7 } as Record<string, number> },
  /** Fraction of a midfield team's yearly budget. */
  money: { prizePool: 0.55, sponsorBase: 0.62, ownerShare: 0.34, wageDriver: 0.16, wageStaff: 0.22, travel: 0.14, partCost: 0.02, buildCost: 0.09, crashCost: 0.012, entryFee: 0.05, moveUp: 0.35, dareShare: 0.35, rally: { service: 0.16, freight: 0.12, tires: 0.06 } }
};
