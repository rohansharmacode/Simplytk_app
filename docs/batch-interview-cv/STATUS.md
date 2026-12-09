# Interview and CV tools batch: status

Green on 2026-12-06: app tsc, lint and jest (33 suites, 532 tests) pass; site tsc, lint and vitest (5,380 tests) pass.

- App: every interview and CV tool is native and linked from links, the screen list and the More menu.
- Site routes: txnujk09/simplytk-mentor-hub branch claude/project-thread-snaxf3, no PR (a PR there deploys).
  routeTree.gen.ts regenerated; docs/native-app-api.md documents the new routes. No migrations.
- Until those routes are live, the new screens show the "Coming to the app soon" state with the web page.
- Not ported: CV Review (paid human review). Not built: EFDS interview, engineering interview, EFDS mock, interview method article.
- Merged with the Interviews, Universities and Academics batches: Case Prep and Case Structure are
  this batch's screens (`/case-prep`, `/case-structure`); the Interviews hub (`/interviews`) keeps
  case maths, case exhibits and the university interviews. Learn Technicals is the Academics
  batch's on-device version (`src/lib/learn/`), so this batch's `/api/app/learn` client was dropped.
