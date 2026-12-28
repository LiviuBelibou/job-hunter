# <img src="jh.svg" alt="" width="32" height="32"> Job Hunter

[![Tests](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml/badge.svg)](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml)

Job Hunter is a job search and application tracker I built to find software QA roles in the Netherlands. It brings vacancies from employer career pages, recruitment sites and job boards into one dashboard so I can see what’s new, which roles fit my skills and where I’ve already applied.

[**Try the interactive demo**](https://liviubelibou.github.io/job-hunter/) · [Explore the screening rules](screen.js) · [Read the tests](screen.test.js)

## How I use Job Hunter

I used to open the same vacancy on several sites, only to discover I’d already reviewed it. Job Hunter flags duplicates, checks language requirements and commuting distance, and keeps my decisions between searches. I review the shortlist and decide where to apply.

I built the full application with JavaScript, Node.js, Playwright and SQLite. **This repository contains a standalone demo** of the screening and tracking features. It uses nine fictional listings so you can explore the workflow without an account or access to my application history.

![Job Hunter dashboard showing eight unique vacancies sorted by distance](preview.png)

## Try it in a minute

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

The score is the percentage of recognized skill names present in a fixed sample profile. The demo uses a small vocabulary, explicit language phrases and simulated application routes. It does not connect to job boards, send applications or contain private Job Hunter data. Decisions stay in browser storage when available.

## Run locally

Use Node.js 22 or newer. No packages to install.

```sh
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). The screening rules and fixtures are in [screen.js](screen.js). GitHub Actions runs [the regression tests](screen.test.js) on pushes and pull requests.
