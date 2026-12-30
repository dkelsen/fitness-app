# PROTOTYPE: History page (throwaway, issue #227)

Question: how does the Owner look back at finished Lifting Sessions, including those of ended Cycles?

Five read-only variants on `/history`, switched with `?variant=`: A Timeline, B By Cycle, C Calendar.
D Exercise log and E Exercise progress start from the Exercises, not the Lifting Sessions.
Data: `?data=empty|one|many`. All data is in memory (`fixtures.ts`).

Run: `pnpm dev`, then open `/history?variant=A`.
