import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/commands.js';
import { deviceSafetyRules } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { openStore, type Store } from '#lib/sync/store.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { TEST_RECORD_TYPES } from '#lib/testing/program-world.js';
import { PRESCRIPTION, programLibrary, type PrescriptionForm } from './programs.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const CURL = catalogueId('Barbell Curl');
const FLY = catalogueId('Cable Fly');

function waitingToSync(store: Store): Promise<number> {
	return new Promise((resolve) => {
		let stop = () => {};
		let emitted = 0;
		stop = store.progress.subscribe(({ waiting }) => {
			if (++emitted < 2) return;
			resolve(waiting);
			stop();
		});
	});
}

async function openedForm() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: TEST_RECORD_TYPES,
		safetyRules: deviceSafetyRules({
			loggedProgramIds: () => Promise.resolve(new Set()),
			runningPrograms: () => Promise.resolve(new Map())
		})
	});
	const programs = programLibrary(store);
	const created = await programs.create({ name: 'Push Pull Legs', perWeek: 4 });
	if (!created.ok) throw new Error(created.problem);
	const [pull] = await programs.workoutDays(created.id);
	await programs.addPrescriptions(pull, [CURL]);
	await store.write(EXERCISE.name, CURL, { note: 'Seat 5' });
	const read = async () => (await programs.prescriptions(pull.id))[0];
	const opened = await read();
	const { sets, from, to, exerciseNote } = opened;
	const save = (typed: Partial<PrescriptionForm>) =>
		programs.editPrescription(opened.id, { sets, from, to, exerciseNote, ...typed }, opened);
	const noteOnDevice = async (id: string) =>
		(await store.read(EXERCISE.name)).find((record) => record.id === id)?.note;
	return { store, programs, opened, read, save, noteOnDevice };
}

describe('saving Sets and reps with an Exercise Note', () => {
	it('stores both', async () => {
		const { read, save } = await openedForm();
		expect(await save({ sets: 4, exerciseNote: ' Seat 6\n' })).toEqual({ ok: true });
		expect(await read()).toMatchObject({ sets: 4, exerciseNote: 'Seat 6' });
	});

	it('clears the Exercise Note when only spaces are left', async () => {
		const { save, noteOnDevice } = await openedForm();
		expect(await save({ exerciseNote: ' \n ' })).toEqual({ ok: true });
		expect(await noteOnDevice(CURL)).toBe('');
	});

	it.each([0, 1])('stores neither when the storage fails after %i records', async (records) => {
		const { read, save, opened } = await openedForm();
		const restore = failStorageAfterRecords(records);
		try {
			expect(await save({ sets: 4, exerciseNote: 'Seat 6' })).toEqual({
				ok: false,
				problem: SAVE_FAILED
			});
		} finally {
			restore();
		}
		expect(await read()).toEqual(opened);
	});

	it('tells when this Device could not read the Prescription', async () => {
		const { store, opened } = await openedForm();
		const unreadable = programLibrary({
			...store,
			read: () => Promise.reject(new Error('The Device storage failed'))
		});
		expect(await unreadable.editPrescription(opened.id, opened, opened)).toEqual({
			ok: false,
			problem: SAVE_FAILED
		});
	});

	it('sends nothing to sync when nothing changed', async () => {
		const { store, save } = await openedForm();
		const before = await waitingToSync(store);
		expect(await save({ exerciseNote: 'Seat 5 ' })).toEqual({ ok: true });
		expect(await waitingToSync(store)).toBe(before);
	});

	it('keeps a newer Exercise Note from another Device when only the Sets changed', async () => {
		const { store, read, save } = await openedForm();
		await store.write(EXERCISE.name, CURL, { note: 'Seat 7' });
		expect(await save({ sets: 4 })).toEqual({ ok: true });
		expect(await read()).toMatchObject({ sets: 4, exerciseNote: 'Seat 7' });
	});

	it('keeps newer Sets and reps from another Device when only the Exercise Note changed', async () => {
		const { store, opened, read, save } = await openedForm();
		await store.write(PRESCRIPTION.name, opened.id, { sets: 5, from: 4, to: 6 });
		expect(await save({ exerciseNote: 'Seat 6' })).toEqual({ ok: true });
		expect(await read()).toMatchObject({ sets: 5, from: 4, to: 6, exerciseNote: 'Seat 6' });
	});

	it('saves the note on the Exercise it was typed for, after a Swap on another Device', async () => {
		const { store, opened, save, noteOnDevice } = await openedForm();
		await store.write(PRESCRIPTION.name, opened.id, { exerciseId: FLY });
		expect(await save({ exerciseNote: 'Seat 6' })).toEqual({ ok: true });
		expect(await noteOnDevice(CURL)).toBe('Seat 6');
		expect(await noteOnDevice(FLY)).toBeFalsy();
	});

	it('is refused as a whole when the Exercise was archived in the meantime', async () => {
		const { store, read, save } = await openedForm();
		await store.write(EXERCISE.name, CURL, { archived: true });
		expect(await save({ sets: 4, exerciseNote: 'Seat 6' })).toEqual({
			ok: false,
			problem: 'This Exercise is Archived. Restore it first.'
		});
		expect(await read()).toMatchObject({ sets: 3, exerciseNote: 'Seat 5' });
	});

	it('still saves the Sets of an Archived Exercise', async () => {
		const { store, read, save } = await openedForm();
		await store.write(EXERCISE.name, CURL, { archived: true });
		expect(await save({ sets: 4 })).toEqual({ ok: true });
		expect(await read()).toMatchObject({ sets: 4, exerciseNote: 'Seat 5' });
	});

	it('is refused as a whole when the Prescription was deleted in the meantime', async () => {
		const { store, opened, save, noteOnDevice } = await openedForm();
		await store.remove(PRESCRIPTION.name, opened.id);
		expect(await save({ exerciseNote: 'Seat 6' })).toEqual({
			ok: false,
			problem: 'This Prescription is not on this Device.'
		});
		expect(await noteOnDevice(CURL)).toBe('Seat 5');
	});

	it('is refused for an Exercise that is not on this Device', async () => {
		const { programs, opened } = await openedForm();
		const elsewhere = { ...opened, exerciseId: '0193b3a0-0000-7000-8000-0000000000e1' };
		const typed = { ...opened, exerciseNote: 'Seat 6' };
		expect(await programs.editPrescription(opened.id, typed, elsewhere)).toEqual({
			ok: false,
			problem: 'This Exercise is not on this Device.'
		});
	});
});
