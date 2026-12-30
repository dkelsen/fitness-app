import { expect, it } from 'vitest';
import { main, openExercisePage, type ExercisePageWorld } from '../testing/exercise-page-screen.js';

async function onExercisePage() {
	const world = {} as ExercisePageWorld;
	await openExercisePage(world, 'Hip Thrust', 'glutes', undefined, ['hamstrings']);
	return world;
}

function lookOf(className: string, color: string) {
	const probe = document.createElement('p');
	probe.className = className;
	probe.style.color = color;
	document.body.append(probe);
	const style = getComputedStyle(probe);
	const look = [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
	probe.remove();
	return look;
}

const look = (element: Element) => {
	const style = getComputedStyle(element);
	return [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
};

const terms = (world: ExercisePageWorld) => [...main(world).element().querySelectorAll('dt')];

it('The Exercise page shows its fields in the order of the edit sheet, 12 px apart', async () => {
	const world = await onExercisePage();

	const shown = terms(world).map((term) => term.textContent?.trim());
	expect(shown.slice(0, 3)).toEqual(['Logged as', 'Primary Muscle', 'Secondary Muscles']);
	const values = [...main(world).element().querySelectorAll('dd')];
	const below = terms(world).slice(1);
	expect(below.length).toBeGreaterThan(0);
	below.forEach((term, at) => {
		const gap = term.getBoundingClientRect().top - values[at].getBoundingClientRect().bottom;
		expect(gap, term.textContent ?? '').toBe(12);
	});
});

it('Only the Muscle Group under the name is in accent; the field labels stay muted', async () => {
	const world = await onExercisePage();

	const subtitle = [...main(world).element().querySelectorAll('.expanded .subtitle')];
	expect(subtitle.map((element) => element.textContent?.trim().toLowerCase())).toEqual(['legs']);
	expect(look(subtitle[0])).toBe(lookOf('label sec', 'var(--accent)'));
	const expected = lookOf('label', 'var(--muted)');
	expect(terms(world).length).toBe(4);
	for (const term of terms(world)) expect(look(term), term.textContent ?? '').toBe(expected);
});
