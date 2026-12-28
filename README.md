# <img src="jh.svg" alt="" width="32" height="32"> Job Hunter

[![Tests](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml/badge.svg)](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml)

Job Hunter is a job search and application tracker I built to find software QA roles in the Netherlands. It brings vacancies from employer career pages, recruitment sites and job boards into one dashboard so I can see what’s new, which roles fit my skills and where I’ve already applied.

[**Try the interactive demo**](https://liviubelibou.github.io/job-hunter/) · [Explore the screening rules](screen.js) · [Read the tests](screen.test.js)

## How I use Job Hunter

I used to open the same vacancy on several sites, only to discover I’d already reviewed it. Job Hunter flags duplicates, checks language requirements and commuting distance, and keeps my decisions between searches. I review the shortlist and decide where to apply.

I built the full application with JavaScript, Node.js, Playwright and SQLite. **This repository contains a standalone demo** of the screening and tracking features. It starts with nine fictional listings so you can explore the workflow without an account or access to my application history.

![Job Hunter dashboard showing eight unique vacancies sorted by distance](preview.png)

## Try it in a minute

Select **Start quick tour** for five guided steps from Verify to Applied. You can go back, exit, or press Escape. Finishing the tour restores your previous search, skills and decisions.

To explore on your own, try these examples.

1. Open **Integration Tester** at **Violet Beacon**. Its 75% fit leaves a question about Java. Add Java to the sample profile and watch the decision change.
2. Select **Mark applied**, reopen the role and mark an interview. Rescan or reload to see the saved decision.
3. Select **Scan for new jobs**. Four new listings become three new roles. Open **API Test Engineer** to see how two sources share one vacancy ID.
4. Open **Test Analyst** and simulate a form check. Compare the result with **Software Tester**, which requires Dutch even with a perfect skill match.
5. Search by skill, change the radius, or sort by fit. **Reset demo** restores the starting profile and clears demo decisions.

## What the tests check

| Risk | Expected behaviour |
| --- | --- |
| An identical vacancy appears twice | Keep one row per ID |
| A closing date applies to a different role | Keep distinct IDs separate |
| A high score hides an exclusion | Check expiry, radius and required Dutch before promotion |
| A role scores 70–75% | Verify a flexible gap. A mandatory mismatch still rules it out |
| A form is unconfirmed | Simulate verification before a qualifying role can enter Worth It |
| A rescan changes the result | Preserve application stages and manual skips |

The score is the percentage of recognized skill names present in the editable sample profile. The demo uses a small vocabulary, explicit language phrases and simulated application routes. It does not connect to job boards, send applications or contain private Job Hunter data. Demo settings and decisions stay in browser storage when available.

## Run locally

Use Node.js 22 or newer. No packages to install.

```sh
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). The screening rules and fixtures are in [screen.js](screen.js). GitHub Actions runs [the regression tests](screen.test.js) on pushes and pull requests.
