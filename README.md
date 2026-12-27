# Hunter · QA vacancy screening

[![Tests](https://github.com/LiviuBelibou/hunter/actions/workflows/test.yml/badge.svg)](https://github.com/LiviuBelibou/hunter/actions/workflows/test.yml)

Hunter helps me decide which vacancies to investigate. This standalone demo uses nine fictional listings to show how the screening rules handle duplicates, missing evidence and application history.

![Hunter dashboard with eight unique roles sorted by distance](preview.png)

## [Try the live demo](https://liviubelibou.github.io/hunter/)

1. Open **QA Engineer** at **Mint Atlas**. Two jobs share that title and company. One is open and the other has expired. Different vacancy IDs keep both visible.
2. Select **Mark applied** on the open role. Change the radius to **25 km** and select **Scan sample jobs**. The application stays recorded.
3. Compare **Software Tester** with **Test Analyst**. Both match every recognized skill. One requires Dutch fluency. The other needs a verified application form before it can move to **Worth It**.
4. Select **Reset demo** to clear your demo decisions.

## What the tests check

| Risk | Expected behaviour |
| --- | --- |
| An identical vacancy appears twice | Keep one row per ID |
| A closing date applies to a different role | Keep distinct IDs separate |
| A high score hides an exclusion | Check expiry, radius and required Dutch before promotion |
| A role matches exactly 75% of skills | Skip it. The threshold is strictly above 75% |
| A rescan changes the result | Preserve explicit Applied and Skipped decisions |

The score is the percentage of recognized skill names present in a fixed sample profile. The demo uses a small vocabulary, explicit language phrases and simulated application routes. It does not connect to job boards, send applications or contain private Hunter data. Decisions stay in browser storage when available.

## Run locally

Use Node.js 22 or newer. No packages to install.

```sh
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). The screening rules and fixtures are in [screen.js](screen.js). GitHub Actions runs [the regression tests](screen.test.js) on pushes and pull requests.
