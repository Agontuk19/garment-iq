# GarmentIQ

**AI-assisted garment inspection, with human verification and workforce learning, for Bangladesh's ready-made garment (RMG) industry.**

Submission for the **Aethermind 2026 National Innovation Challenge**: *AI and Software for Social Good with a Sustainable Business Model*.

---

## Team

| | |
|---|---|
| Team name | ThreadMinds |
| Team leader | Khandoker Tanjim Rahman |
| Members (2–4) |  Zasheea Nazah Rameesa <br> Md Reain Shahrior Prottoy <br> Abu Talha |

---

## Category and UN SDG target

**Category:** 2.5 Industry and Enterprise Automation. The learning side also connects to 2.6 Education (Edtech).

**SDG target:** **Target 9.2**, which aims to promote inclusive and sustainable industrialization and significantly raise industry's share of employment and GDP.

### How GarmentIQ supports Target 9.2

GarmentIQ is designed to raise garment quality **while upskilling the people who make garments, rather than replacing them**:

1. **People stay in control of quality.** The AI only suggests defects; an inspector confirms, corrects or rejects every finding before it counts.
2. **Quality data becomes skills.** Verified defect patterns automatically point to the skill gaps on each line, and those gaps turn into short training courses for the workers involved.
3. **Fewer defects, less waste.** Catching defects earlier and fixing their root cause means fewer garments are reworked or rejected.

### What the product measures

These are the indicators GarmentIQ is built to track. In this prototype they are calculated from **simulated demo data** and are not evidence of real-world impact.

| Indicator | What it shows | Link to Target 9.2 |
|---|---|---|
| Defects per hundred units (DHU) | Quality level per line and period | More productive, competitive manufacturing |
| First-pass yield | Share of garments that pass without rework | Less waste and rework cost |
| Garments verified by people | Inspections signed off by a human | Technology that keeps workers in the loop |
| Workers upskilled | Factory learners who pass a course assessment | Better-skilled manufacturing jobs (official indicator 9.2.2, manufacturing employment) |
| Training hours completed | Learning time behind each verified improvement | Workforce development in industry |

---

## The problem

This problem under Category 2.5: garment and manufacturing factories lose time and money to **slow, manual fabric and product inspection**.

Manual checks depend on each inspector's eye and experience. The results are often recorded on paper, which makes it hard to see which defects are rising, on which line and at which operation. When defect patterns are spotted, there is rarely a direct link to retraining the operators involved.

## The solution

GarmentIQ links three steps that are usually separate:

1. **Inspect.** An inspector captures the garment. The AI marks likely defects on the image with a confidence score, and the inspector confirms, corrects, rejects or adds findings before signing off.
2. **Analyse.** Quality managers see defect trends, a Pareto breakdown and drill-downs by defect type, line and operation. All of these are built **only from human-verified inspections**.
3. **Learn.** Verified patterns raise skill-gap recommendations. Trainers assign short visual courses, and workers learn through lessons and spot-the-defect assessments in the GarmentIQ Academy.

### Six role-based experiences

| Role | What they do in the prototype |
|---|---|
| Quality Inspector | Runs inspections and reviews AI findings |
| Quality Manager | Tracks quality KPIs and investigates defect patterns |
| Worker | Takes assigned courses |
| Trainer | Turns recommendations into course assignments |
| Factory Admin | Sees a read-only factory overview |
| Aspiring Professional | Learns garment quality skills before joining a factory |

### Core user flow to try

1. Open the live prototype and choose **Try the live demo** (Quality Inspector).
2. Start an inspection, pick a garment sample and run the (simulated) AI analysis.
3. Confirm, correct or reject each finding, then sign off.
4. Switch role to **Quality Manager** to see the verified result in the quality overview and investigation.
5. Switch to **Trainer** or **Worker** to follow the skill-gap recommendation into the Academy.

---

## Current status 

This repository currently contains **only a static frontend prototype and documentation**:

- **No backend, database or API code.** The app is static files served by GitHub Pages.
- **No AI/ML model.** The "AI findings" are pre-written in the mock data and shown with a short simulated delay.
- **Mock data only.** Factory, lines, people, inspections and courses are fictional seed data. Metrics are calculated in the browser from that data, and changes made during a demo live only in the open tab.

### Prototype tech stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript 5.9 |
| Build | Vite 8 |
| Tests | Vitest (demo-data and metric checks) |
| Hosting | GitHub Pages, deployed by GitHub Actions |

## Planned build phase (11–20 December)

- **Defect detection model:** a computer-vision model fine-tuned on garment defect images, returning defect type, location and confidence.
- **Backend API:** inspections, findings, sign-off and role-based access.
- **Database:** inspections, verified findings, lines, operations, learners and course progress.
- **Image storage** for captured garment photos.
- **Learning service:** links verified defect patterns to course recommendations and tracks assessment results.

## AI and third-party tools disclosure

### AI tools

| Tool | Used for |
|---|---|
| Claude Code (Anthropic) | AI coding assistant that helped write and review frontend code, styling, UI copy, mock data and documentation |

_The team should add any other AI tools used (for example for the pitch deck, video, voice-over or images)._

### Images and media

- **Landing page photos:** four photographs from Wikimedia Commons, public domain or CC0. Authors and sources are listed in [`public/landing/CREDITS.md`](public/landing/CREDITS.md). They are illustrative, and the inspection marks drawn over them are simulated.
- **Garment illustrations and placeholder images:** drawn in code (SVG). They are not produced by an AI image generator.
- **AI-generated images or videos:** none in this repository. Any fully AI-generated image or video used in the pitch will be clearly labelled.

### Open-source libraries and services

| Name | Licence | Purpose |
|---|---|---|
| React, React DOM | MIT | UI library |
| Vite, @vitejs/plugin-react | MIT | Dev server and build |
| TypeScript | Apache-2.0 | Type checking |
| Vitest | MIT | Tests |
| Inter, Space Grotesk, IBM Plex Mono (via Fontsource) | SIL OFL 1.1 | Fonts |
| GitHub Actions and GitHub Pages | — | Build and hosting |

**External APIs:** none are called at runtime. The Wikimedia Commons API was used once to download the landing photos.

---

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # demo-data and metric tests
npm run build      # typecheck + production build
```

## Deployment

Every push to `main` runs the tests, builds the app and publishes it to GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). There is nothing to deploy by hand: merge to `main` and the live prototype updates in a minute or two. Progress shows under the repository's **Actions** tab.

## Project structure

| Path | Contents |
|---|---|
| `src/landing/` | Public landing page |
| `src/app/` | App shell, routing, state, shared UI and charts |
| `src/screens/`, `src/inspect/` | Inspection workflow and records |
| `src/quality/` | Quality overview and defect investigation |
| `src/academy/` | Learning, catalogue, course player and training hub |
| `src/data/` | Types, mock reference data, seed data, metric calculations and tests |
| `docs/` | Implementation notes |

## License

Released under the [MIT License](LICENSE), as required by Rule 7.1. The team keeps full ownership of the product and code.
