# Testing guide

## Start
- **On this computer:** double-click `PLAY.bat`. A window opens, then the game opens in your browser. Leave the window open while you play.
- **On your phone:** the same window shows an address like `http://192.168.1.20:8420/`. Open it on the phone, on the same Wi-Fi. If it does not load, allow Node.js through the Windows firewall on private networks.
- **From the website:** open the page once, then use "Add to Home Screen" in the browser menu. After that first visit it also works with no signal. Home screen install and offline play only work from the website, not from the Wi-Fi address.
- Saves stay on each device. Use **Saves, Export file** to move one.

## What to try, in this order
1. **Mini games** on the main menu (5 minutes). Do a pit stop in the 1960s and one in the 2020s. Then the race start, last lap duel, rally stage and dirt slide. Is the timing fair with your thumbs?
2. **Single race** (5 minutes). Turn Left Cup, any year. Try all three views: Follow, Track, Data. Press Push and watch the tire bar, then Box this lap.
   Then race again and choose **Drive it yourself** on the strategy screen. Try one oval and one road course, about 4 minutes each. Force a lane, use the slingshot, and bump someone on the oval. Do the odds feel fair, and is winning hard enough?
3. **New career, Road to Formula** (20 minutes). Read the four intro panels, then do the first race weekend by hand: practice sliders, qualifying, race. Back in the garage, follow the "Now run the team" list.
4. **Finish a season.** Press **Auto prep for next race** and Quick result. Do the crew's choices make sense? Do the stories feel fresh? Look at the season review and pick what to do next.
5. **New career, Rally.** Drive one stage yourself, let the driver take the next, then choose repairs in the service park.
6. **Special events.** The Ice Race, What if: the fuel gamble, and a 24-hour race at 8% length.
7. **Fantasy Shuffle.** Step 2 of a new career. Drivers from every era mixed together.
8. **On the phone:** turn it sideways, lock it in the middle of a race and come back, and try Larger text and Left-handed layout in Settings.

## What I would most like your opinion on
- Do the engines and music sound good? I could check that they play, but I cannot hear them.
- Is each mini game fun after the tenth time?
- Is the text big enough on your phone?
- Do the career roads feel too slow or too easy? See the numbers below.

## Where the numbers are
Almost everything is in `src/data/tuning.ts`:

| Setting | What it does |
|---|---|
| `race.passBase` | How easy passing is |
| `race.accidentScale`, `failureScale`, `cautionScale` | Crashes, breakdowns, cautions |
| `race.pushGain`, `pushWear` | What Push gives and costs |
| `drive` | Drive it yourself: length, lanes, odds, slingshot, bump. `lead` sets how hard it is to win |
| `stage` | Rally stages: timing windows and time won or lost |
| `minigame.playerShare`, `spotWindow` | How much your hands matter, and how long you get |
| `career.rivalEdge` | Makes rivals in one series stronger (plus) or weaker (minus) |
| `career.titleReply` | How hard rivals hit back after you win a title |
| `career.ownerCap` | How much spare cash the owner leaves you |
| `money` | Prize money, sponsors, wages and part costs |

Lap times by series and year are in `src/data/laptimes.ts`. What drivers say is in `src/data/talk.ts`. Career events are the `CARDS` in `src/data/career.ts`.

After a change, delete the `dist` folder and run `PLAY.bat` again. It rebuilds by itself.

## Automatic tests
Run these from this folder with Node available:
- `npx vitest run`: track shapes and lap times.
- `node scripts/careers.mjs 20`: 42 careers of 20 seasons, about 20 seconds.
- `node scripts/drives.mjs 16`: robot drivers race every kind of car in Drive it yourself.
- `node scripts/eras.mjs formula_1 1000`: 1,000 races for each era of one series.
- `node scripts/scenes/season.mjs formula` (or `stock`, `rally`, `champ`, `modes`): plays with the real buttons. `PLAY.bat` must be running.
