// PROTOTYPE (issue #12), throwaway: in-memory Programs for the Program builder prototype.
// A reload resets everything. Exercises come from the real starter list.
import { STARTER_EXERCISES } from '#lib/exercises/starters.js';
import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import {
	muscleGroupOf,
	muscleName,
	type MuscleGroupName,
	type MuscleKey
} from '#lib/exercises/muscles.js';

export interface ProtoExercise {
	id: string;
	name: string;
	muscle: string;
	group: MuscleGroupName;
	/** PROTOTYPE: guessed from the name. A real version needs an Equipment field. */
	equipment: string;
	timed: boolean;
}

export const EQUIPMENT = [
	'Barbell',
	'Dumbbell',
	'Machine',
	'Smith machine',
	'Cable',
	'Bodyweight',
	'Band',
	'Other'
] as const;

function equipmentOf(name: string): string {
	const rules: [RegExp, string][] = [
		[/Smith/, 'Smith machine'],
		[/Barbell|EZ-Bar|T-Bar|Trap Bar|Zercher|Landmine/, 'Barbell'],
		[/Dumbbell|Goblet/, 'Dumbbell'],
		[/Cable|Pulldown|Face Pull/, 'Cable'],
		[
			/Machine|Hack|Leg Press|Pec Deck|Leg Extension|Leg Curl|Hip Abduction|Hip Adduction/,
			'Machine'
		],
		[/Band/, 'Band'],
		[/Kettlebell|Plate|Stability Ball|Weighted|Ring|Sled|Medicine/, 'Other']
	];
	return rules.find(([re]) => re.test(name))?.[1] ?? 'Bodyweight';
}

export const exercises: ProtoExercise[] = STARTER_EXERCISES.map((record) => ({
	id: record.id,
	name: record.fields.name as string,
	muscle: muscleName(record.fields.primaryMuscle as MuscleKey),
	group: muscleGroupOf(record.fields.primaryMuscle as MuscleKey),
	equipment: equipmentOf(record.fields.name as string),
	timed: record.fields.timed as boolean
}));

/** A Program's Workout Days and Workout Days per week, as its row and its page say them. */
export function daysLine(prog: Program): string {
	return `${prog.days.length} Workout Day${prog.days.length === 1 ? '' : 's'} · ${prog.perWeek} per week`;
}

export function exercise(id: string): ProtoExercise {
	return exercises.find((e) => e.id === id) ?? exercises[0];
}

function byName(name: string): string {
	return (exercises.find((e) => e.name === name) ?? exercises[0]).id;
}

export interface Prescription {
	id: string;
	exerciseId: string;
	sets: number;
	low: number;
	high: number;
	note: string;
	/** Prescriptions next to each other with the same id form one Superset. */
	superset: string | null;
}

/** The fields of a Prescription that its edit dialog changes, before Save. */
export type Draft = Pick<Prescription, 'sets' | 'low' | 'high' | 'note'>;

/** Shows `text` in the shared snackbar, with Undo when `undo` is given. */
export function snack(text: string, undo?: () => void) {
	showSnackbar({ text, action: undo ? { label: 'Undo', run: undo } : undefined });
}

/** The fields of a Program that its full-screen dialog edits. */
export interface ProgramDraft {
	name: string;
	perWeek: number;
}

export interface WorkoutDay {
	id: string;
	name: string;
	items: Prescription[];
}

export interface Program {
	id: string;
	name: string;
	perWeek: number;
	/** Has the user set per week? Until then it follows the number of Workout Days. */
	perWeekSet?: boolean;
	days: WorkoutDay[];
	/** Has a Cycle ever run it? Then it can only be archived, not deleted. */
	used: boolean;
	archived: boolean;
}

let next = 100;
export const newId = () => String(next++);

function p(
	name: string,
	sets: number,
	low: number,
	high: number,
	note = '',
	superset: string | null = null
): Prescription {
	return { id: newId(), exerciseId: byName(name), sets, low, high, note, superset };
}

interface Store {
	programs: Program[];
	/** The Program the running Cycle follows, if any. */
	cycleProgramId: string | null;
}

export const store = $state<Store>({
	programs: [
		{
			id: 'ppl',
			name: 'Push Pull Legs',
			perWeek: 4,
			perWeekSet: true,
			used: true,
			archived: false,
			days: [
				{
					id: 'push',
					name: 'Push',
					items: [
						p('Barbell Bench Press', 3, 6, 8, 'Pause on the chest'),
						p('Barbell Incline Bench Press', 3, 8, 10),
						p('Cable Lateral Raise', 3, 12, 15, '', 's1'),
						p('Cable Rope Triceps Pushdown', 3, 10, 12, '', 's1'),
						p('Plank', 2, 30, 45)
					]
				},
				{
					id: 'pull',
					name: 'Pull',
					items: [
						p('Pull-Up', 3, 6, 10),
						p('Barbell Bent-Over Row', 3, 8, 10),
						p('Cable Face Pull', 3, 12, 15, '', 's2'),
						p('Barbell Curl', 3, 8, 12, '', 's2')
					]
				},
				{
					id: 'legs',
					name: 'Legs',
					items: [
						p('Barbell Squat', 3, 5, 5, 'Belt on top set'),
						p('Barbell Romanian Deadlift', 3, 8, 10),
						p('Leg Extension', 2, 12, 15),
						p('Standing Calf Raise', 3, 10, 15)
					]
				}
			]
		},
		{
			id: 'ul',
			name: 'Upper Lower',
			perWeek: 4,
			perWeekSet: true,
			used: false,
			archived: false,
			days: [
				{
					id: 'upper',
					name: 'Upper',
					items: [p('Barbell Bench Press', 3, 5, 8), p('Barbell Bent-Over Row', 3, 6, 10)]
				},
				{ id: 'lower', name: 'Lower', items: [p('Barbell Squat', 3, 5, 8)] }
			]
		},
		{
			id: 'seven',
			name: 'Seven Day Split',
			perWeek: 7,
			perWeekSet: true,
			used: false,
			archived: false,
			days: ['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Upper Body', 'Conditioning'].map(
				(name, i) => ({
					id: `d${i}`,
					name,
					items: [p('Push-Up', 3, 10, 15), p('Plank', 3, 30, 60)]
				})
			)
		}
	],
	cycleProgramId: 'ppl'
});

export function program(id: string | undefined): Program | undefined {
	return store.programs.find((x) => x.id === id);
}

export function locked(prog: Program): boolean {
	return store.cycleProgramId === prog.id;
}

export function range(item: Prescription): string {
	const unit = exercise(item.exerciseId).timed ? ' s' : '';
	return (item.low === item.high ? `${item.low}` : `${item.low}–${item.high}`) + unit;
}

export function newProgram(name: string, perWeek: number): Program {
	const prog: Program = {
		id: newId(),
		name,
		perWeek,
		perWeekSet: true,
		used: false,
		archived: false,
		days: [{ id: newId(), name: 'Day 1', items: [] }]
	};
	store.programs.push(prog);
	return prog;
}

export function duplicate(prog: Program): Program {
	const copy: Program = $state.snapshot(prog);
	copy.id = newId();
	copy.name = `${prog.name} (copy)`;
	copy.used = false;
	copy.archived = false;
	for (const day of copy.days) {
		day.id = newId();
		for (const item of day.items) item.id = newId();
	}
	// The copy goes right under the original in the list.
	store.programs.splice(store.programs.indexOf(prog) + 1, 0, copy);
	return copy;
}

export function addDay(prog: Program, name: string): WorkoutDay {
	const day = { id: newId(), name, items: [] };
	prog.days.push(day);
	followDays(prog);
	return prog.days[prog.days.length - 1];
}

/** Deletes Workout Day i at once, with Undo in a snackbar. */
export function removeDay(prog: Program, i: number) {
	const [day] = prog.days.splice(i, 1);
	followDays(prog);
	snack(`${day.name} deleted`, () => {
		prog.days.splice(Math.min(i, prog.days.length), 0, day);
		followDays(prog);
	});
}

/** Until the user sets per week, it is the number of Workout Days (at most 7). */
function followDays(prog: Program) {
	if (!prog.perWeekSet) prog.perWeek = Math.max(1, Math.min(7, prog.days.length));
}

export function setPerWeek(prog: Program, n: number) {
	prog.perWeek = Math.max(1, Math.min(7, n));
	prog.perWeekSet = true;
}

/**
 * After a drag puts item i in a new place: dropped inside a Superset, it joins it;
 * dropped outside its own, it leaves it.
 */
export function settle(day: WorkoutDay, i: number) {
	const item = day.items[i];
	const before = day.items[i - 1]?.superset;
	const after = day.items[i + 1]?.superset;
	if (before && before === after) item.superset = before;
	else if (item.superset && item.superset !== before && item.superset !== after)
		item.superset = null;
	tidy(day);
}

export function move<T>(list: T[], from: number, to: number) {
	if (to < 0 || to >= list.length) return;
	const [x] = list.splice(from, 1);
	list.splice(to, 0, x);
}

export function addPrescription(day: WorkoutDay, exerciseId: string): Prescription {
	const timed = exercise(exerciseId).timed;
	const item: Prescription = {
		id: newId(),
		exerciseId,
		sets: 3,
		low: timed ? 30 : 8,
		high: timed ? 45 : 12,
		note: '',
		superset: null
	};
	day.items.push(item);
	return day.items[day.items.length - 1];
}

/** Is item i in a Superset with the one after it? */
export function linkedToNext(day: WorkoutDay, i: number): boolean {
	const a = day.items[i];
	const b = day.items[i + 1];
	return !!a?.superset && a.superset === b?.superset;
}

/** Joins item i and the one after it into one Superset (or splits them). */
export function toggleLink(day: WorkoutDay, i: number) {
	const a = day.items[i];
	const b = day.items[i + 1];
	if (!a || !b) return;
	if (linkedToNext(day, i)) {
		// Split: everything after i gets a new id (or none if alone).
		const old = a.superset;
		const fresh = newId();
		for (let j = i + 1; j < day.items.length && day.items[j].superset === old; j++)
			day.items[j].superset = fresh;
		tidy(day);
	} else {
		const id = a.superset ?? newId();
		const oldB = b.superset;
		a.superset = id;
		b.superset = id;
		// b's whole old Superset joins too.
		for (let j = i + 2; j < day.items.length && oldB && day.items[j].superset === oldB; j++)
			day.items[j].superset = id;
	}
}

/** A Superset of one is no Superset. */
export function tidy(day: WorkoutDay) {
	day.items.forEach((item, i) => {
		if (!item.superset) return;
		const prev = day.items[i - 1]?.superset === item.superset;
		const nxt = day.items[i + 1]?.superset === item.superset;
		if (!prev && !nxt) item.superset = null;
	});
}

/** Letters per Superset or single, like a printed plan: A, B1, B2, C. */
export function labels(day: WorkoutDay): string[] {
	const out: string[] = [];
	let letter = -1;
	let n = 0;
	day.items.forEach((item, i) => {
		const inGroup = !!item.superset;
		const continues = inGroup && day.items[i - 1]?.superset === item.superset;
		if (!continues) {
			letter++;
			n = 0;
		}
		n++;
		const L = String.fromCharCode(65 + letter);
		out.push(inGroup ? `${L}${n}` : L);
	});
	return out;
}

/** Deletes item i at once and returns how to undo it (Supersets come back too). */
export function removePrescription(day: WorkoutDay, i: number): () => void {
	const before: Record<string, string | null> = {};
	for (const x of day.items) before[x.id] = x.superset;
	const [item] = day.items.splice(i, 1);
	tidy(day);
	return () => {
		day.items.splice(Math.min(i, day.items.length), 0, item);
		for (const x of day.items) if (x.id in before) x.superset = before[x.id];
		tidy(day);
	};
}

export type ProgramAction = 'delete' | 'archive' | 'restore';

/**
 * The one remove action of a Program (DESIGN.md interaction rule 2): Restore when it is
 * Archived, Archive when a Cycle has run it, else Delete. None while its Cycle runs.
 */
export function programAction(prog: Program): ProgramAction | undefined {
	if (prog.archived) return 'restore';
	if (locked(prog)) return undefined;
	return prog.used ? 'archive' : 'delete';
}

export const ACTION_LABEL: Record<ProgramAction, string> = {
	delete: 'Delete',
	archive: 'Archive',
	restore: 'Restore'
};

/** Does the Program's one remove action at once, with Undo in the snackbar. */
export function runProgramAction(prog: Program): boolean {
	const kind = programAction(prog);
	if (kind === 'restore') {
		prog.archived = false;
		snack(`${prog.name} restored`, () => (prog.archived = true));
	} else if (kind === 'archive') {
		prog.archived = true;
		snack(`${prog.name} archived`, () => (prog.archived = false));
	} else if (kind === 'delete') {
		const at = store.programs.indexOf(prog);
		const [gone] = store.programs.splice(at, 1);
		snack(`${prog.name} deleted`, () => store.programs.splice(at, 0, gone));
	}
	return !!kind;
}
