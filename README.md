# FormaGovt

A browser game about forming a government in New Zealand after an election. Pick a party, then negotiate with the others to reach a majority while keeping your voters on side.

> FormaGovt is a game, not a prediction or an official source. Party policies, positions, people and processes are simplified and may be out of date or differ from reality. Characters are based on real public figures, but their responses in the game are invented by the game's rules. The game is not affiliated with or endorsed by any political party. For accurate information, check each party's own website and the Electoral Commission.

## Play it

The game is at **https://nichevo.github.io/FormaGovt/**. Share that link with anyone: it works in a phone or desktop browser with nothing to install.

## Status

The game starts from the official 2026 result. Pick any party, then spend three weeks (or ten days in a short game) negotiating with the others. A game in progress is saved in the browser. Each party judges your offers on its own policies, bottom lines and red lines, the whole programme you have agreed so far, and what it does to the budget. Your score combines the policies you won, your own voters' mood and the stability of the arrangement. The other big party leads a rival bloc that courts the same partners each day, pressure builds as either side nears a majority, and a graph tracks the race. Difficulty is rated for each election result by test plays. First-time players get tips as they go, the About page explains how to play and share, results show the cabinet and a policy drift compass, and you can send a challenge link, save a result image and replay past games kept in your browser. Extras: a 2017 what-if scenario, a daily challenge that is the same for everyone in New Zealand, achievements, and endings for minority governments, grand coalitions, fragile minorities and snap elections. A post-election check will compare your government with the real one once it is announced (`src/data/actual-2026.json`).

| Phase | What it adds |
| --- | --- |
| 1. Data and seat maths | Seven parties, MMP seat calculator, poll scenarios, variance |
| 2. Core negotiation | Offers, AI responses, policy comparison |
| 3. Scoring and voters | Weighted score, voter mood, budget tracker, policy cards, MMP explainers, press conferences |
| 4. Polish and launch | Rival bloc and pressure, progress graph, tips, share and challenge links, result image, play history, drift compass, About page |
| 5. Extras | 2017 what-if, daily challenge, achievements, more endings, post-election check |
| v1.1 | Budget tab (four years, revenue vs spending, by category and party), 21-day talks with a short option, bloc progress and news, fair cabinet share, budget-minded parties, flexible bottom lines, reopening deals, unsettled partners, leverage and hold-out, rival sign-off, "Why they signed" |
| v1.2 | Rules versions, parties guarding their own voters, small parties softening, lesser commitments, agree to disagree, abstention, leadership challenges, "Who votes?", real 2026 results, Ease setting |
| v1.3 | Party vote by age and sex, saved games, v1.3 rules (no win without a deal, no opposite promises, support partners do not walk) |
| v1.4 | Costings from the October fiscal plans, sourced party positions, rule-outs as a soft bias, two new ACT policies |

## Rules versions

Every game, link and history entry records its rules version (`src/engine/rules.ts`), so old ones replay the same way. Put any change to how the game plays behind a new version or flag there. Changes to party data apply to every version.

## Content rules

- Real names are used only for key public figures. Every other MP is a role-named placeholder.
- No invented quotes from real people. Talks replies come from a party's "negotiating team", are templated by the game's rules, and are labelled fictional.
- Portraits, when added, are original cartoons, never traced from press photos.
- No party logos. Party names and the game's own colours only.
- Nothing may suggest a party or leader endorses the game. The disclaimer says it is not affiliated with or endorsed by any party.
- Policy cards stay accurate and link to a source. Budget figures are labelled as either the party's own costing (with a source) or a rough game estimate.
- The game shows only a notice on election day (7 November 2026, NZ time).

## Run it locally

```sh
npm install
npm run dev     # local server
npm test        # unit tests (includes a check against the official 2023 result)
npm run build   # production build into dist/
```

## GitHub Pages (already on; for a fork)

1. In the repo on GitHub, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` then deploys the game automatically.

## Where the data lives

- `src/data/parties/*.json`: one file per party, with policies (weights, bottom lines and sources), key people, sign-off process and relationships. Edit these to update the game; the schema in `src/data/schema.ts` checks them on start-up and in tests.
- `src/data/results-2026.json`: the real 2026 result, election night and official.
- `src/data/actual-2026.json`: the government that was formed, to fill in once it is announced.
- `src/data/positions.json`: what a party has said publicly about another party's policy, with its source. It replaces the game's own estimate of the reaction.
- `src/data/policy-links.json`: policies that contradict each other, and versions of the same idea that are budgeted once.
- `src/data/polls.json`: recent polls used for the poll-average scenario.
- `src/data/baseline-2026.json`: Treasury's PREFU 2026 operating balance and net debt for 2026/27 to 2029/30, the starting point for the budget tab.
- `src/data/electorates-2026.json`: assumed electorate winners for poll scenarios. This is a rough assumption, not a forecast.

Only each party's leaders, deputy and at most one or two other key figures appear by name. Everyone else is a placeholder named by role.
