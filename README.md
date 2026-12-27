# Gym Log

A simple gym log. Pick the day, enter kg and reps, tick the set. Each exercise shows what was done last time, so there is always a number to match or beat. No sign-up, no questions, no recommended plans.

- **Workout**: the three days from the original plan, plus one-off workouts, cardio, and classes such as yoga or reformer Pilates. Any exercise can be swapped for the day.
- **Play** (optional): times the set, counts down the rest, moves to the next set.
- **Progress**: a written summary, a graph for each exercise by day or by week, workouts per week, minutes in heart rate zones 1 to 5, and average heart rate.
- **Videos**: a technique video for every exercise in the plan and some others, plus a YouTube search for the rest. The list is in `src/videos.ts`.
- **Music**: saved playlist links that open in Spotify, Amazon Music, Apple Music or YouTube Music. Spotify and Apple Music can also play in the page, within the limits those companies set.
- **Help**: a short tour, shown once and kept under Help, and page tips that can be switched off.
- **History**: every session, week by week. Tap one to correct or delete it.
- **Plan**: change days, exercises, sets and targets. Save or restore a copy of the log.

## Where the data lives

In the browser's storage on the device, under the key `gym-log`. There is no server and no account, so two devices do not share a log. Use **Plan > Save a copy** to back up or move to a new phone.

## The app

The site is an installable web app that works offline. On iPhone: open it in Safari, tap Share, then Add to Home Screen. On Android: tap Install. A new version is picked up the next time the app is opened.

## Working on it

```
npm install
npm run dev      # local server
npm test         # logic tests
npm run build    # type check and build to dist/
```

React, TypeScript and Vite. Vercel detects the settings by itself. The starting plan and exercise list are in `src/data.ts`; the calculations are in `src/logic.ts`.
