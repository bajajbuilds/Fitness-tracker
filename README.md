# Gym Log

A simple gym log. Pick the day, enter kg and reps, tick the set. Each exercise shows what was done last time, so there is always a number to match or beat. No questions, no recommended plans. An account is optional.

- **Workout**: the three days from the original plan, plus one-off workouts, cardio, and classes such as yoga or reformer Pilates. Any exercise can be swapped for the day.
- **Play** (optional): times the set, counts down the rest, moves to the next set.
- **Progress**: a written summary, a graph for each exercise by day or by week, workouts per week, minutes in heart rate zones 1 to 5, and average heart rate.
- **Videos**: a technique video for every exercise in the plan and some others, plus a YouTube search for the rest. The list is in `src/videos.ts`.
- **Music**: saved playlist links that open in Spotify, Amazon Music, Apple Music or YouTube Music. Spotify and Apple Music can also play in the page, within the limits those companies set.
- **Help**: a short tour, shown once and kept under Help, and page tips that can be switched off.
- **Profile**: create an account or log in with an email and password, change the password, log out, or delete the account.
- **Apple Health** (iPhone): a finished session can be sent to Apple Health through a shortcut.
- **History**: every session, week by week. Tap one to correct or delete it.
- **Plan**: change days, exercises, sets and targets. Save or restore a copy of the log.

## Where the data lives

On the device, in the browser's storage under the key `gym-log`, so the app always works offline. With an account it is also kept in Firebase (project `gym-log-f207d`, Firestore in Sydney) and shared between that person's devices.

- `src/sync.ts` decides what to keep when a device and the account differ. A session is only removed when someone deleted it.
- `src/account.tsx` runs the syncing, `src/cloud.ts` is the only file that talks to Firebase.
- `firestore.rules` lets each person reach only their own log. It is a copy of what is published in the Firebase console, so change both.
- The Firebase values in `src/cloud.ts` identify the project and are meant to be public.
- To test accounts without touching real ones, run the Firebase emulators (auth on 9099, Firestore on 8080) and start the app with `npx vite --mode emulator`.

## Apple Health

A website cannot write to Apple Health, so the app opens a shortcut called "Gym Log to Health" and passes it the type, length and start time. `shortcut/make.py` writes the shortcut, and it has to be signed on a Mac before an iPhone will accept it. Sets, reps and weights have no place in Apple Health and stay in the app.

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
