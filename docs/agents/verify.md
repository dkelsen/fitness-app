# Verify your work

Read `README.md`, "How we know it works", for the checks and what they cover.

- Report evidence: the command you ran and its result, not only "tests pass".
- A test that conflicts with the spec is a question for the human. Stop and report it, and keep the test as it is.
- Add tests and assertions freely. When a change removes or skips tests, the `Tests kept` check fails, and only the human can allow it.
- A new or changed unit test must fail before the fix. Show the failing run.
- Run `pnpm test:mutation` once per ticket, after the type check and unit tests pass and before your final report, if you changed code in `src/lib/server/`, `src/lib/sync/` or `src/lib/exercises/`. Run it in the foreground. Kill the surviving mutants that matter, then run it again to confirm. Name the ones you keep in the report.
