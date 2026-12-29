import { describe, expect, it } from 'vitest';
import { finishQuestion } from './finish-question.js';

const page = { inProgress: true, missing: 5 };

describe('the question before Finish', () => {
	it('counts the Sets that are missing now', () => {
		expect(finishQuestion(page)).toBe('Finish with 5 Sets missing?');
		expect(finishQuestion({ ...page, missing: 1 })).toBe('Finish with 1 Set missing?');
	});

	it('is not there with no Sets missing', () => {
		expect(finishQuestion({ ...page, missing: 0 })).toBeUndefined();
	});

	it('goes when there is no Lifting Session to finish any more', () => {
		expect(finishQuestion({ ...page, inProgress: false })).toBeUndefined();
		expect(finishQuestion(null)).toBeUndefined();
	});
});
