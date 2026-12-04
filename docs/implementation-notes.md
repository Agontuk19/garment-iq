# Implementation notes: data core

Where the data core lives, how to run it, and the engineering assumptions made while building it. Approved decisions live in the Phase 2C architecture and aren't repeated here.

## Layout

| Path | Contents |
|---|---|
| `src/data/types.ts` | Entity types (Phase 2C §3) |
| `src/data/config.ts` | Demo constants (thresholds, volume, seed period, slots) |
| `src/data/reference/` | Factory, lines, operations, zones, rules, styles, images, predictions, people, rosters, personas, courses, lessons, questions, recommendations |
| `src/data/seed/` | The 74 authored detailed inspections and the Academy seed. Clean inspections are not authored. |
| `src/data/engine/load.ts` | Load sequence: authored records, clean expansion, verified-defect projection |
| `src/data/engine/selectors.ts` | Every derived metric, computed from records |
| `src/data/engine/session.ts` | Session actions: inspect, decide, add a finding, sign off, assign, learn, reset |
| `src/data/engine/validation.ts` | Seed validation rules (DI-1 to DI-45) |
| `src/data/__tests__/` | The demo path DS-1 to DS-11 with the §6.3 figures, plus rule tests |

## Commands

```
npm test        # data-core tests
npm run typecheck
npm run dev     # placeholder shell only
```

## Engineering assumptions (not separately approved; change if needed)

1. **Stack:** React 19, TypeScript 5.9, Vite 8, Vitest 5.
2. **Regions are placeholders.** Zone regions use one front-view template, and finding regions are default boxes inside their claimed zone. Both are redrawn once real images are acquired (DI-41, DI-44, DI-45 rerun).
3. **Images aren't acquired yet.** `src` points to `/images/<ID>.svg`, and `licence`/`sourceUrl` are empty. DI-7 reports these as warnings, not errors, until acquisition. The tracker is `assets/images/acquisition-tracker.csv`.
4. **`guaranteedAccuracy` flag** on images is an implementation convenience mirroring PD-6 and I-3. It isn't part of the approved schema and can be derived instead if preferred.
5. **Pending defaults applied:** IG-2 (T02, T04, P01, K01, V01 predictions), IG-3/IG-6 (Q1–Q6), P-24 (hero values), TIER-3 (annotations are overlays, never baked in), LC-1, AC-1 (`G-Q1`–`G-Q6`), G-1 fallback with tie-breaks, G-2 course lock, G-3 factory-assigned filter, G-4 (DI-40), G-5 (DI-41 on gallery and record images), PD-8, PD-11, PD-12.
6. **"Overlaps a rejected finding" advisory** is still shown after a Wrong location rejection. O-5 is open.
7. **Measurement** isn't in the taxonomy. PD-9 is open; the owner prefers manual-only.
8. **Lesson and question text** is first-draft content. Bangla (P2) isn't included.
