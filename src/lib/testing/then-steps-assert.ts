import { afterEach, expect, type TestContext } from 'vitest';

type Test = TestContext['task'];

const keyword = (name: string) => name.split(' ', 1)[0];

function isThenStep(test: Test) {
	const steps = test.suite?.tasks ?? [];
	for (let index = steps.indexOf(test); index >= 0; index--) {
		const word = keyword(steps[index].name);
		if (word !== 'And' && word !== 'But') return word === 'Then';
	}
	return false;
}

afterEach(({ task }) => {
	if (isThenStep(task) && expect.getState().assertionCalls === 0) {
		throw new Error(`"${task.name}" checks nothing: a Then step needs an expect.`);
	}
});
