# <img src="jh.svg" alt="" width="32" height="32"> Job Hunter

[![Tests](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml/badge.svg)](https://github.com/LiviuBelibou/job-hunter/actions/workflows/test.yml)

[**60-second recruiter tour**](https://liviubelibou.github.io/job-hunter/#recruiter) · [Open QA Lab](https://liviubelibou.github.io/job-hunter/#qa-lab) · [Try the dashboard](https://liviubelibou.github.io/job-hunter/)

I built Job Hunter to find software QA roles in the Netherlands and track my applications across job boards, recruiters and employer sites. The public demo lets you explore the screening rules and test what happens when one breaks. It uses fictional vacancies and requires no account.

**Start with the recruiter tour.** Select **Play** for five 12-second scenes, or use **Next** to step through the engineering decisions at your own pace.

## Reproduce a duplicate-matching bug

Two QA Engineer openings at Mint Atlas share a title and employer. One is open and one has closed. How do you merge repeated listings without losing a distinct vacancy?

1. Open [QA Lab](https://liviubelibou.github.io/job-hunter/#qa-lab) and run the 16 browser checks. Both vacancy IDs are preserved.
2. Select **Simulate defect**. Matching by employer and title collapses the two openings into one. The failing check shows **Expected 2 · Actual 1**.
3. Select **Restore IDs & rerun**. The two openings are separate again, and all 16 checks should pass.

The simulation runs only inside QA Lab. The quality dashboard shows expected and actual results, pass rate, execution time and the last ten runs in this browser. Use **Failures only** to isolate a regression.

[![QA Lab detecting the deliberately simulated merge defect. Two vacancy IDs expected, one returned.](qa-lab.png)](https://liviubelibou.github.io/job-hunter/#qa-lab)

## Explore the demo

| Feature | What to try |
| --- | --- |
| Decision inspector | Open Software Tester at Paper Kite Labs. See why mandatory Dutch overrides a 95% fit. |
| Compare profiles | Compare Hybrid QA and Automation lead for the same QA Lead vacancy. Check how a seven-year minimum changes the decision. |
| Interactive architecture | Select each stage from Discover to Track to follow a listing through extraction, screening and verification. |
| Dark mode | Switch themes from the header. Your choice is saved locally when browser storage is available. |

![Job Hunter dashboard showing eight unique vacancies sorted by distance](preview.png)

## Practice the full workflow

Select **Guided tour** and follow the green outline. Each of the 18 steps asks you to do one thing. Press Enter to activate the highlighted control or use **Back** to repeat a step.

| Chapter | What you’ll do |
| --- | --- |
| Discover jobs | Scan four listings and see why only three new jobs appear. |
| Check eligibility | Find out why a 95% match was skipped and verify a sample form. |
| Explore fit | Inspect a 75% score and try adding Java to the sample profile. |
| Track an application | Record an application and interview, then rescan to check the saved stage. |

Choose **Exit tour** or press Escape at any time. Finishing or exiting restores your previous profile, filters and decisions. No application is sent.

To explore on your own, try these examples.

1. Open **Integration Tester** at **Violet Beacon**. Its 75% fit leaves a question about Java. Select **Try change** to add Java. Fit rises to 90% and the role moves to Worth It.
2. Select **Mark applied**, reopen the role and mark an interview. Rescan or reload to see the saved decision.
3. Select **Scan for new jobs**. Four new listings become three new roles. Open **API Test Engineer** to see how two sources share one vacancy ID.
4. Open **Test Analyst** and simulate a form check. Compare the result with **Software Tester**, which scores 95% on the initial profile but requires fluent Dutch.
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

## Explore a decision

Switch between **Hybrid QA**, **Manual tester** and **Automation lead**. Adjust years in QA, automation proficiency or individual skills. The numbers next to each score show the change in points from Hybrid QA.

| Component | Points | How it works |
| --- | ---: | --- |
| Skills | 60 | Work earns full credit, projects earn 75% and related tools earn 40%. A required skill has double weight and cannot be replaced by a related tool. |
| QA experience | 25 | Years of experience divided by the role target, capped at full credit. An explicit minimum also gates eligibility. |
| Automation | 15 | The profile’s automation level compared with the role target, capped at full credit. |

The demo rounds the total once. Open a role to see the evidence and preview a single change. The preview uses the same scoring function as a rescan. A higher score can still leave a role in Skipped if a requirement remains unmet.

The demo uses a small vocabulary, explicit language phrases and simulated application routes. It does not connect to job boards, send applications or contain private Job Hunter data. Demo settings and decisions stay in browser storage when available.

## Implementation and tests

I built the full application with JavaScript, Node.js, Playwright and SQLite. This repository contains the standalone browser demo. The [screening engine](screen.js) powers both the dashboard and the [16 live checks](suite.js). The timer measures the checks themselves, excluding network and rendering time.

GitHub Actions runs the [screening tests](screen.test.js) and [QA Lab tests](suite.test.js) on pushes and pull requests. These include checks that the simulated defect causes exactly one failure and that restoring the rule clears it.

## Run locally

Use Node.js 22 or newer. No packages to install.

```sh
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173).
