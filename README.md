# Wen Raho? وين راحوا؟

[![CI](https://github.com/chefxx1/wen-raho/actions/workflows/ci.yml/badge.svg)](https://github.com/chefxx1/wen-raho/actions/workflows/ci.yml)

"Where did they go?" A personal finance app for Lebanon, where you pay in dollars and the change comes back in liras.

**[Open the app](https://chefxx1.github.io/wen-raho/)**

| Wallet | Insights | Investments | Converter |
|---|---|---|---|
| ![Home screen with a dollar note and a lira note in a wallet](docs/screenshots/home.png) | ![Monthly spending split into dollars and liras](docs/screenshots/insights.png) | ![Portfolio value on a gold note](docs/screenshots/invest.png) | ![Converter with one note for each currency](docs/screenshots/convert.png) |

The screenshots use sample data.

## What it does

You pay **$20** and get **447,500 LBP** back at a rate of 89,500. The app takes $20 from your dollars, adds 447,500 to your liras and records what you really spent: **$15**.

- One wallet with physical USD and LBP, and a total in either currency
- Any mix of payment and change, each saved with its own exchange rate
- Income, currency exchanges and manual adjustments
- Gold, silver, platinum, palladium, stocks, ETFs, crypto, property and custom assets
- Budgets and monthly insights, including how much you paid in each currency
- Search, filters, CSV export, backup and restore
- Installs on a phone, opens at once on a slow connection and works offline
- Swipe a transaction to delete it, pull a sheet down to close it, hold the app icon to add an expense (Android)

Colour always says which money it is: green for dollars, rose for liras, gold for investments. The more a note holds, the further it stands out of the wallet.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts a development server |
| `npm run build` | Checks types and builds to `dist/` |
| `npm run check` | Lint, types and unit tests |
| `npm run test:e2e` | Browser tests (run `npx playwright install chromium` once first) |
| `npm run format` | Formats the code |

Every push to `main` runs all of these and then publishes to GitHub Pages.

## Tech

React 19, TypeScript and Vite, with no other runtime dependency. The sheets, swipes and springs are written for this app. Icons are from [Phosphor](https://phosphoricons.com) (MIT). Tests use Vitest and Playwright. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code is organised and how to extend it.

## Install on iPhone

Open the app in Safari, tap **Share**, then **Add to Home Screen**. Safari and the installed app keep separate data, so install it before entering anything, or move your data with a backup.

## Market prices

| Assets | Source | Key |
|---|---|---|
| Metals | [gold-api.com](https://gold-api.com) | None |
| Crypto | [CoinGecko](https://www.coingecko.com) | None |
| US stocks and ETFs | [Finnhub](https://finnhub.io) | Your own free key, added in Settings |

Each price is marked live, delayed, stale or manual. An asset without a price is left out of the total and marked, never counted as zero. Metal values are weight × purity × spot, without making charges or dealer margins.

## Privacy

There is no server, account or tracking. Data stays in the browser on your device. It is **not encrypted or synced**, so back up from Settings.

- A content security policy allows connections only to the three price services. They receive asset symbols, never amounts.
- The Finnhub key stays on the device and is left out of backups.
- Backups and saved data are checked field by field before they are used, and exported text cannot run as a spreadsheet formula.

## Credits

- Icons: [Phosphor Icons](https://phosphoricons.com), MIT
- Bills: a [$100 note](https://commons.wikimedia.org/wiki/File:Obverse_of_the_series_2009_$100_Federal_Reserve_Note.jpg) by the Bureau of Engraving and Printing and a [100 livres note from 1972](https://commons.wikimedia.org/wiki/File:100-Livres-back-Lebanon-1972.jpg) by the Banque du Liban, both in the public domain. The app shows only a faint, cropped, one-sided part of each, as decoration.
