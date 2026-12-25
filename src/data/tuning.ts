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
  rating: { carBiasPull: 0.25 },
  career: { partFade: 0.085, topFade: 16, rivalChase: 0.012, ownerCap: 0.75, titleReply: 6, heatMax: 16, stockTarget: 1.3, rivalEdge: { stock_second: -4, stock_cup: -5, stock_truck: -4, rally_national: 4, rally: 14 }, prize: { rally: 0.72 } }, // weekly fade of parts, extra fade at the top, how fast rich rivals catch a runaway leader, cash the owner leaves in the account (share of a year)
  minigame: { playerShare: 0.6, spotWindow: { easy: 1.6, normal: 1.1, hard: 0.7 } as Record<string, number> },
  /** Fraction of a midfield team's yearly budget. */
  money: { prizePool: 0.55, sponsorBase: 0.62, ownerShare: 0.34, wageDriver: 0.16, wageStaff: 0.22, travel: 0.14, partCost: 0.02, buildCost: 0.09, crashCost: 0.012, entryFee: 0.05 }
};
