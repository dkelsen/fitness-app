# Good and bad tests

The good examples come from this repo. The bad ones show the same rule tested the wrong way.

## Test the result, through the module's interface

```typescript
// GOOD (src/lib/exercises/save-failed.test.ts): a real store whose storage fails, and what the caller gets back
const failed = { ok: false, problem: 'This Device could not save it. Try again.' };

it('tells that a new Exercise was not saved', async () => {
	const { exercises, restore } = await failing();
	try {
		expect(await exercises.add(DRAFT)).toEqual(failed);
	} finally {
		restore();
	}
});

// BAD: mocks our own store and checks how it was called. It breaks on a refactor and misses the message.
it('calls store.write', async () => {
	const store = { write: vi.fn() };
	await exerciseLibrary(store).add(DRAFT);
	expect(store.write).toHaveBeenCalledTimes(1);
});
```

## Write the expected value as a literal

```typescript
// GOOD (src/lib/exercises/search.test.ts): each answer is known without the code
it.each([
	['bench', 'bnech', true],
	['bench', 'benches', false]
])('%j and %j: %j', (a, b, expected) => {
	expect(oneEditApart(a, b)).toBe(expected);
});

// BAD: works out the answer as the code does, so both can be wrong together
expect(oneEditApart(a, b)).toBe(editDistance(a, b) <= 1);
```

## Pass the clock and the network in

`autoSync` takes `timers` and `openStore` takes `fetch` as an option, so a test needs no module mock. Give new code the same kind of option.

```typescript
// GOOD (src/lib/sync/auto-sync.test.ts): an hour passes at once
device.close();
page.goOnline();
await timers.advance(60 * MINUTE);
expect(server.requests).toHaveLength(1);

// BAD: also replaces the timers that fake-indexeddb and PGlite need
vi.useFakeTimers();
await vi.advanceTimersByTimeAsync(60 * MINUTE);
```

## Say what the user sees in a Scenario

```gherkin
# GOOD (src/lib/exercises/same-name.feature)
When "Plank", "plank", "Plank" and "Side Plank" are added in this order
Then the list shows, in this order:
  | Exercise | shown as   | stored as |
  | first    | Plank      |           |
  | second   | plank (2)  | plank     |
  | third    | Plank (3)  | Plank     |
  | fourth   | Side Plank |           |

# BAD: names the code, not the result
When sameName runs on four records
Then the record has the suffix 2
```
