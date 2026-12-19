# Muscles are a fixed list in code

The Muscles and Muscle Groups are a fixed list in code (`src/lib/exercises/muscles.ts`), not records that sync. The Owner cannot add, rename or remove a Muscle. An Exercise stores the key of each Muscle, not its name. A key never changes; a display name may.

## Why

The list is anatomy, so it rarely changes, and a new app version can add to it. As records, Muscles would need what every synced record needs: changes in the log, the same-name rule, Archive when an Exercise uses one, and screens to manage them. That is much work for a list the Owner does not need to edit.

## Alternative we did not choose

Muscles as synced records with fixed ids, like the starter Exercises (ADR 0001, "Starting records"). The Owner could then add a Muscle, but each Muscle would bring the costs above.

## Cost of reversing

Muscle keys are in the change log for ever. To make Muscles records later, every stored key must map to a fixed record id, and the app must keep reading the old keys (ADR 0001, "Changing the shape of data"). So never change or reuse a key.
