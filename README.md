# Loanly

Loanly is a loan and installment calculator. Enter the amount, rate and duration and you get the installment, total interest and a full payment schedule. It handles both reducing-balance and flat-rate loans, which matters a lot here because banks and car dealers often quote flat rates that look cheaper than they are.

<p align="center">
  <img src="docs/screenshots/1-calculator.png" width="200" alt="Calculator" />
  <img src="docs/screenshots/2-result.png" width="200" alt="Result" />
  <img src="docs/screenshots/3-schedule.png" width="200" alt="Schedule" />
  <img src="docs/screenshots/4-saved.png" width="200" alt="Saved" />
</p>

## Features

- Live installment preview while you type
- Reducing balance or flat rate interest
- Monthly, bi-weekly, weekly or quarterly payments
- Down payment and optional extra payment per period
- Full schedule (per payment or yearly summary), exportable to CSV
- Save calculations and compare 2 or 3 side by side
- "How it's calculated" page with the formulas

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- For flat-rate loans the app also shows the equivalent annual rate (solved numerically), so you can compare it with a normal reducing-balance offer.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.loanly/
