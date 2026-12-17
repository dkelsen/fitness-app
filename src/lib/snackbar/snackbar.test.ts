// The snackbar's rules: one message at a time, an action keeps it until the Owner acts,
// and a message without an action closes by itself after 4 s.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	SHORT,
	closeSnackbar,
	currentSnackbar,
	runSnackbarAction,
	showSnackbar
} from './snackbar.svelte.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	closeSnackbar();
	vi.useRealTimers();
});

describe('the snackbar', () => {
	it('shows one message at a time: a new one replaces the old one', () => {
		showSnackbar({ text: 'Squat deleted' });
		showSnackbar({ text: 'Row deleted' });

		expect(currentSnackbar()?.text).toBe('Row deleted');
	});

	it('closes a message without an action after 4 s, not before', () => {
		showSnackbar({ text: 'Saved' });

		vi.advanceTimersByTime(SHORT - 1);
		expect(currentSnackbar()?.text).toBe('Saved');
		vi.advanceTimersByTime(1);
		expect(currentSnackbar()).toBeUndefined();
		expect(SHORT).toBe(4000);
	});

	it('keeps a message with an action until the Owner acts', () => {
		showSnackbar({ text: 'Squat deleted', action: { label: 'Undo', run: () => {} } });

		vi.advanceTimersByTime(60_000);

		expect(currentSnackbar()?.action?.label).toBe('Undo');
	});

	it('runs the action once and closes the message', async () => {
		const run = vi.fn();
		showSnackbar({ text: 'Squat deleted', action: { label: 'Undo', run } });

		await runSnackbarAction();
		await runSnackbarAction();

		expect(run).toHaveBeenCalledOnce();
		expect(currentSnackbar()).toBeUndefined();
	});

	it("does not let an old message's timer close the message that replaced it", () => {
		showSnackbar({ text: 'Saved' });
		vi.advanceTimersByTime(SHORT - 100);
		showSnackbar({ text: 'Row deleted', action: { label: 'Undo', run: () => {} } });

		vi.advanceTimersByTime(200);

		expect(currentSnackbar()?.text).toBe('Row deleted');
	});

	it('closing an old message by its id leaves the new one', () => {
		showSnackbar({ text: 'Saved' });
		const old = currentSnackbar()!.id;
		showSnackbar({ text: 'Row deleted' });

		closeSnackbar(old);

		expect(currentSnackbar()?.text).toBe('Row deleted');
	});
});
