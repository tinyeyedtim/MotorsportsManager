# Credits

- **Formula 1 seasons, drivers, circuits and circuit outlines:** adapted from F1DB (https://github.com/f1db/f1db), Creative Commons Attribution 4.0. Names were changed for this game, and ratings were calculated from results. This credit must stay with the game.
- **NASCAR results 1960–2025:** nascaR.data by Kyle Grealis (https://github.com/kyleGrealis/nascaR.data), GPL-3 or later, with data from DriverAverages.com. Check the terms with the author before selling the game or publishing these files.
- **Real circuit outlines:** 79 circuit layouts in `data/tracks/real.json` are © OpenStreetMap contributors (https://www.openstreetmap.org/copyright), Open Database License 1.0. They were traced, joined and simplified for this game.
- **Rally calendars, ARCA champions, 24-hour race winners, 2026 F2 and F3 fields:** Wikipedia, Creative Commons Attribution-ShareAlike.
- **2026 stock car schedules:** CBS Sports and NASCAR.com listings.

This is a parody-style fan project. It is not connected to or approved by any racing series, team, track, maker or driver.

## Lap times
- Formula: fastest race laps and pole times for 1,088 rounds, from **F1DB** (https://github.com/f1db/f1db), CC BY 4.0. Stored as numbers only in `data/laptimes_formula.json`.
- Stock cars: 823 pole times collected from Wikipedia race pages, CC BY-SA 4.0, plus published track records. Stored as numbers only in `data/laptimes_stock.json`, made by `scripts/stock-laps.mjs`.
- Other series are set as ratios of these, with anchor laps for the 24-hour races. See `src/data/laptimes.ts`.

## Lettering
- Bangers (Vernon Adams), Barlow and Barlow Condensed (Jeremy Tribby), SIL Open Font License, through Fontsource.

## Art, music and sound
- Cars, faces, circuits, 3D models, engine notes, effects and all music are made by the game's own code. Nothing was taken from other games.

## Code packages
- Three.js (MIT), idb-keyval (Apache 2.0), Vite, Vitest and TypeScript for building.
