# Research: when to write a user action, and as how many changes

Researched 2026-12-22 for the Program builder.

## Question

In a local-first app (every change is saved on the device first, then synced), when should a user action be written to storage, and as how many changes? Check our plan against best practice.

Background: [ADR 0001](../adr/0001-local-first-sync.md). Each write adds one change per field to the device log. The server log is add-only and never compacted. A delete sets the field `deleted`.

## Answer

Keep all five plan points. Add one rule: a delete writes `deleted` only on the record you deleted, not on its children.

| # | Plan point | Verdict | Why |
|---|---|---|---|
| 1 | Write only on an action (dialog Save, tap, drop), never per keystroke | Keep | Ink & Switch found that keeping every small edit forever made storage grow too fast [1]. Our log is never compacted, so the only control is to make fewer changes. |
| 2 | The store skips fields whose value is unchanged | Keep | A Save with no edits then adds nothing to the log. |
| 3 | Drag writes once on drop | Keep | The position during the drag is screen state. The drop is the action. A fractional sort key (a number between its neighbours) makes it one change. |
| 4 | Delete with Undo writes the delete at once; Undo writes `deleted=false` | Keep | See [Delete with Undo](#delete-with-undo). Figma, Replicache and Linear all undo with a new forward change [3][5][6]. Holding the delete can lose it. |
| 5 | Duplicate copies all child records in one transaction | Keep | One transaction is all or nothing, so the copy is never half done. The changes are new data, so you cannot make fewer of them. |

## What other projects do

### Storage is written at once; only disk I/O is batched

- **Automerge.** Storage gets "individual changes (or small batches) written incrementally as edits happen" [2]. `automerge-repo` saves a document "no more often than" `saveDebounceRate`, which is 100 ms by default (`Repo.ts`, tag v1.2.1) [7]. The throttle limits disk writes. Every change stays in the history.
- **Yjs IndexedDB store.** `y-indexeddb` adds each update to IndexedDB at once. After 500 updates it waits 1 s and then merges them into one snapshot on the device (`PREFERRED_TRIM_SIZE = 500`, `_storeTimeout = 1000`) [8]. This compaction (merging old entries into one) is local. Our server log cannot do it.
- **Replicache.** A pending mutation (a change not yet sent) is "persisted in case the tab closes before it can be pushed". Mutations are sent "in batches", but each one keeps its own id and is not merged [5].

So the projects do not delay the change itself. They write it at once and save on I/O. We make one Dexie transaction per action, so there is nothing to batch.

### Coalescing is for undo steps, not for storage

- **Yjs UndoManager** "merges edits that are created within a certain `captureTimeout` (defaults to 500ms)" into one undo step [4]. The edits stay separate updates in the document.
- **Ink & Switch** "Local-first software": "CRDTs store all history, including character-by-character text edits." "Performance and memory/disk usage quickly became a problem." The history "can't easily be truncated" [1].

The lesson for us: the size problem comes from the unit of change, such as one keystroke. A dialog with a Save button already makes the unit one action. We need no debounce timer.

### Undo is a new change

- **Figma.** When a client deletes an object, the server removes it and the object's data lives "in the undo buffer of the client that performed the delete". To undo, that client "is also responsible for restoring all properties of the deleted objects" [3]. The undo is a new write, sent like any other.
- **Replicache undo library.** Undo and redo are "just functions" you supply, and they call ordinary mutators, such as `rep.mutate.deleteTodos([id])` [6]. `startGroup()` and `endGroup()` make several entries into one undo step.
- **Linear.** No first-party write-up was found. A reverse-engineering study reports that each transaction type has an undo that makes a new transaction, and that queued transactions are kept in IndexedDB [9]. Treat this as secondary.

### Holding an action is for actions you cannot reverse

Gmail's Undo Send gives "a short time after to cancel it", 5 to 30 s [10]. A sent email cannot be taken back, so Gmail must wait. A soft delete can be taken back with one change, so we do not need to wait.

## Delete with Undo

The Owner asked: why not hold the delete until the Undo window ends and then write only the final state?

| Case | Write at once, Undo writes `deleted=false` | Hold until the window ends |
|---|---|---|
| App closed, killed or discarded during the window | The delete is kept. | The delete is lost and the row comes back. A browser can discard a page with no warning, and "No tasks, event callbacks, or JavaScript of any kind can run" then [11]. |
| How long the window is | Does not matter. | Our snackbar with Undo stays "until the user takes an action on the snackbar, or dismisses it" (M3; see `.claude/skills/material-behaviour/snackbar.md` rule 4). So the window has no end, and a held delete can wait for minutes. |
| Second device syncs during the window | It hides the row at once. After Undo, it shows the row again on the next sync. | It still shows the row. |
| A new snackbar replaces the first one | Nothing to do. | The first delete must be written at that moment. This is one more code path to get right. |
| Every screen that reads the data | Reads the store as it is. | Must hide held rows by hand, or the row shows on other screens and in totals. |
| Changes per delete | 1, or 2 if undone | 1, or 0 if undone |

The change count is the only gain from holding. It saves one or two changes for each delete that the Owner undoes, which is rare. Against that, holding can lose a delete, needs extra code and gives a different picture on two devices.

Keep the at-once write. To keep the count small, delete only the record you deleted. A Workout Day delete writes one change on the Day, and the read rule hides its Prescriptions because their parent is deleted. Then Undo is one change as well. If the delete also wrote `deleted` on each child, a Day with 8 Prescriptions would make 9 changes to delete and 9 more to undo.

## Action types the plan does not name

- **Add (Prescription, Workout Day).** Write all fields in one `write` call when the dialog saves, so they go in one transaction. Do not write a blank record first and then fill it in.
- **Cancel a drag, or drop in the same place.** Write nothing. Point 2 covers this if the sort key is not changed.
- **A dialog that edits several fields.** One `write` call. Only the fields that changed are written (point 2).
- **Join or split a Superset.** Write the fields of every row it touches in one transaction, so another device never sees half a Superset.
- **Delete a Program.** Same as a Workout Day: one change on the Program.
- **Delete when the Undo of an earlier delete is still on screen.** The new snackbar replaces the old one (snackbar rule 1). The first delete is already written, so nothing more is needed.

## Sources

1. Ink & Switch, "Local-first software", section "Towards a better future", Findings. <https://www.inkandswitch.com/essay/local-first/>
2. Automerge docs, "Storage". <https://automerge.org/docs/reference/under-the-hood/storage/>
3. Figma blog, "How Figma's multiplayer technology works". <https://www.figma.com/blog/how-figmas-multiplayer-technology-works/>
4. Yjs docs, "Y.UndoManager". <https://docs.yjs.dev/api/undo-manager>
5. Replicache docs, "How Replicache works". <https://doc.replicache.dev/concepts/how-it-works>
6. rocicorp/undo README. <https://github.com/rocicorp/undo>
7. automerge-repo source, `packages/automerge-repo/src/Repo.ts` at tag v1.2.1, lines 42–87. <https://github.com/automerge/automerge-repo/blob/v1.2.1/packages/automerge-repo/src/Repo.ts>
8. y-indexeddb source, `src/y-indexeddb.js`, lines 9, 36–44, 98–121. <https://github.com/yjs/y-indexeddb/blob/master/src/y-indexeddb.js>
9. Secondary: wzhudev, "Reverse Linear Sync Engine". <https://github.com/wzhudev/reverse-linear-sync-engine>
10. Gmail Help, "Unsend an email". <https://support.google.com/mail/answer/2819488>
11. Chrome for Developers, "Page Lifecycle API". <https://developer.chrome.com/docs/web-platform/page-lifecycle-api>
12. Material 3, "Snackbar" guidelines, quoted in `.claude/skills/material-behaviour/snackbar.md`. <https://m3.material.io/components/snackbar/guidelines>
