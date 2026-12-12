<div align="center">

<img src="docs/icon.png" alt="Loanly icon" width="120" height="120" />

# 🏦 Loanly

**Calculate installments, total interest and a full payment schedule, offline.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Loanly helps you understand the numbers behind any installment plan before you sign anything. Enter an amount, a rate and a duration to see the installment, the total interest and the total cost, then explore the full payment schedule and compare different scenarios side by side. Everything is calculated on your phone, with no account and no internet connection.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-calculator.png" alt="Calculator" width="220"/><br/><sub><b>Calculator</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-result.png" alt="Result" width="220"/><br/><sub><b>Result</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-schedule.png" alt="Schedule" width="220"/><br/><sub><b>Schedule</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-saved.png" alt="Saved" width="220"/><br/><sub><b>Saved</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Calculator with a live installment preview as you enter the amount, annual rate and duration in years or months
- Reducing-balance or flat-rate interest, each explained in plain words
- Monthly, every-two-weeks, weekly or quarterly payments
- Optional down payment, optional extra payment per period and a start date
- Results: installment, total interest, total repayment, total cost including the down payment, and the equivalent annual rate for flat-rate plans
- A principal vs interest chart and how much an extra payment saves you
- Full payment schedule with every payment's date, principal, interest and remaining balance, or a yearly summary
- Export the schedule to CSV through the system share sheet

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.loanly/>

## Screens

1. **Calculator home:** loan amount, annual rate, duration (years or months) and a live installment preview.
2. **Loan details (inputs):** interest type (reducing balance or flat), payment frequency (monthly, every 2 weeks, weekly, quarterly), optional down payment, optional extra payment per period and start date. Each interest type is explained inline.
3. **Calculation results:** installment, total interest, total repayment, total loan cost (including down payment), effective APR for flat loans, a principal vs interest donut, savings from extra payments, the first payments and save or update.
4. **Amortization schedule:** every payment (number, date, principal, interest, remaining balance) or a yearly summary. Export to CSV through the share sheet.
5. **Saved calculations:** list, rename, view details, edit in the calculator, delete, and **compare 2–3 scenarios** side by side with the best value in each row highlighted and a total-interest chart.
6. **Settings:** currency, theme, "How it's calculated" and delete saved calculations.

## Mathematical assumptions

These also appear in the app under *How it's calculated*.

- **Reducing balance:** r = annual rate ÷ payments per year; n = months × payments per year ÷ 12; installment = P·r / (1 − (1+r)^−n), rounded to the cent. Interest each period = round(balance × r). The final payment is adjusted so the balance ends at exactly 0. Extra payments go to principal only and shorten the term.
- **Zero interest:** installment = P ÷ n, with remainder cents spread so payments add up exactly.
- **Flat rate:** total interest = financed × rate × years, charged on the original amount for the whole term and spread evenly. The equivalent reducing-balance APR is solved numerically (bisection), e.g. 10% flat for 2 years ≈ 18% APR.
- First payment is one period after the start date. Month-end dates are kept (Jan 31 → Feb 28 → Mar 31).
- Fees, insurance, taxes and variable rates are not modelled.
- **Results are estimates, never official bank offers.** This is stated on the results screen and in Settings.

## Data model (SQLite)

`loan_calculations`: id, name, currency, principal, annual_interest_rate, duration_months, interest_type, payment_frequency, down_payment, extra_payment, start_date, created_at.

## Validation

Amount > 0; down payment ≥ 0 and less than the amount; rate between 0 and 100% (up to 3 decimals); duration 1–600 months; extra payment ≥ 0. Errors are shown inline next to each field.

## Tests

`src/features/__tests__/loan.test.ts` checks the annuity formula against reference values (10,000 at 6%/12 mo = 860.66; 250,000 at 4.5%/30 yr = 1,266.71), exact zero-balance amortization, zero-interest loans, down payment, extra-payment savings, flat interest and its effective APR, exact rounding, period counts, payment dates, the rate solver, validation and rate parsing.

## Native permissions

None. CSV export uses the system share sheet.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Loanly** v1.0.0 · `com.mostafasultan.loanly` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
