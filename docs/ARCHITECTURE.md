# Architecture

## Layers

```
src/
  config.ts      Values likely to change: default rate, price timings, allowed hosts
  domain/        Pure logic. No React, no storage, no network
  prices/        One provider per market, behind one interface
  storage/       Saving, loading, validating and upgrading data
  ui/            Reusable components that know nothing about the app's state
  app/           State, navigation, sheets and tabs
  features/      One folder per area: transactions, cash, investments, budgets...
  styles/        Design tokens first, then one file per area
  pwa/           Service worker template, completed at build time
tests/           Unit tests, in the same folders as src
e2e/             Browser tests against the production build
```

Imports point downwards: `features` use `app`, `ui` and `domain`, and `domain` uses only `config.ts`. The two lists that connect everything, `app/sheets.tsx` and `app/tabs.tsx`, are the only files in `app` that import features.

## Rules that keep the numbers right

1. **Amounts are integers.** USD is in cents and LBP in whole liras. A `Cash` value holds both. Conversions are rounded once, when shown.
2. **The wallet is never stored.** `walletOf` adds up the starting cash and every transaction, so editing or deleting cannot leave a wrong balance.
3. **Every transaction keeps its rate.** Reports use that rate. Only today's balance uses the default one.
4. **Transfers are not spending.** Exchanges, investments and adjustments move money. Of these, only an exchange fee counts as spending.
5. **A missing price is `null`, never 0.**

## Data on the device

`storage/store.ts` keeps the state in memory and writes it to IndexedDB in order. If IndexedDB is blocked, it falls back to localStorage. Other tabs are told about changes.

| Situation | What happens |
|---|---|
| Storage is full or blocked | The app keeps working, warns, and saves again when it can |
| Saved data is damaged | A copy is set aside and the app starts empty with a warning |
| Data comes from a newer version | It is left untouched and nothing is saved until the app updates |
| Data comes from an older version | It is upgraded step by step (`storage/migrations.ts`) |

## Movement

1. **What a finger moves uses a spring.** `ui/motion.ts` has the physics. A sheet or a row follows the finger exactly, can be caught halfway and keeps its speed when it is let go.
2. **Everything else is CSS**, with `--ease` for large things that travel and `--ease-out` for small things that appear. Presses are all in `styles/press.css`.
3. **Only `transform` and `opacity` move.** The height of the wallet and of a deleted row are the two exceptions, because what is below has to follow.
4. **Movement explains something**: which note grew, which digits changed, where a message went. Charts stay still, because they are there to be read.
5. **With "reduce motion" on**, things fade instead of travelling.

The back button closes what is on top. `ui/backLayers.ts` keeps one entry in the browser's history for each open sheet, and one for any tab other than Home.

## How to...

**Add a category.** Add a line to `BUILT_IN` in `domain/categories.ts`. For a new icon, add it to the list in `scripts/icons.mjs` and run the command written there.

**Add a type of investment.** Add it to `HoldingKind` in `domain/types.ts` and describe it in `KINDS` in `domain/portfolio.ts`. The form, totals and allocation follow.

**Change or add a price source.** Write a `PriceProvider` in `prices/`, list it in `prices/index.ts`, and add its address to `PRICE_HOSTS` in `config.ts`. The content security policy is built from that list, so a missing address is blocked.

**Add a bottom sheet.** Add its name and props to `SheetProps` in `app/navigation.ts` and its component to `app/sheets.tsx`. TypeScript reports one without the other. Open it with `open({ name: '...' })`.

**Add a tab.** Add its id to `TabId` in `app/navigation.ts` and a line to `TABS` in `app/tabs.tsx`.

**Add a transaction type.** Add it to `Transaction` in `domain/types.ts`. TypeScript then points to every `switch` that must handle it, including its effect on the wallet. Read it in `storage/schema.ts`.

**Change the shape of saved data.** Follow the steps at the top of `storage/migrations.ts`. Never edit a released step.

**Sync with a server.** Implement the `Storage` interface in `storage/types.ts` and return it from `storage/platform.ts`. Accounts and conflicts between devices would need their own design.

**Give an icon its own movement.** Add it to `MOVES` in `ui/iconMotion.ts`. Icons without one make a small pop.

**Add a shortcut to the app icon.** Add it to `shortcuts` in `public/manifest.webmanifest` and to `SHORTCUTS` in `app/navigation.ts`.

**Change a bill.** The see-through bills in `src/assets` are made from public domain scans by `scripts/bills.py`. Where they sit on a note is set by `--bill-width`, `--bill-x` and `--bill-y` in `styles/wallet.css`.

**Change the look.** Colours are in `styles/tokens.css`. `data-money="usd"`, `"lbp"` or `"gold"` on an element sets `--money`, `--money-ink` and `--money-bar` for it. Keep those three for money only.
