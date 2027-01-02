import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import type { SyncWorld } from '#lib/testing/sync-world.js';
import { createTrainingSyncWorld, openTrainingDevice } from '#lib/testing/two-devices-world.js';
import type { CycleDayPlace } from './records.js';

const FLY = catalogueId('Cable Fly');

let world: SyncWorld;

beforeAll(async () => {
	world = await createTrainingSyncWorld();
});

afterAll(async () => {
	await world?.close();
});

async function openNoteDevice() {
	const { clock, store, programs, training } = await openTrainingDevice(world);
	return {
		store,
		programs,
		training,
		async write(place: CycleDayPlace, note: string, time: number) {
			clock.time = time;
			expect(await training.saveSessionNote(place, FLY, note)).toEqual({ ok: true });
		},
		async log(place: CycleDayPlace, number: number) {
			const page = await training.logging(place).read();
			const set = page!.exercises[0].boxes[number - 1].place;
			const logged = await training.log(place, { ...set, weight: '20', count: '12' });
			expect(logged).toEqual({ ok: true });
		},
		async clear(place: CycleDayPlace) {
			const page = await training.logging(place).read();
			const cleared = await training.clear(place, page!.exercises[0].boxes[0].place);
			if (!cleared.ok) throw new Error(cleared.problem);
			return () => training.undoClear(cleared.cleared);
		},
		async finish(place: CycleDayPlace) {
			const page = await training.logging(place).read();
			expect(await training.finish(place, page?.sessionId)).toEqual({ ok: true });
		},
		async lastNote(place: CycleDayPlace) {
			return (await training.logging(place).read())?.exercises[0].lastNote;
		},
		async note(place: CycleDayPlace) {
			return (await training.logging(place).read())?.exercises[0].sessionNote;
		}
	};
}

async function bothOnFly() {
	const [phone, laptop] = [await openNoteDevice(), await openNoteDevice()];
	const created = await phone.programs.create({ name: 'Push', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [FLY]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	const place = { cycleId: started.id, week: 1, day: 1 };
	const sync = async () => {
		await phone.store.sync();
		await laptop.store.sync();
		await phone.store.sync();
	};
	await sync();
	return { phone, laptop, place, sync };
}

it('a note from before the first Set moves into a Lifting Session on the other Device', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.write(place, 'Left shoulder tight', 2000);
	await sync();

	await laptop.log(place, 1);
	await sync();

	expect(await phone.note(place)).toBe('Left shoulder tight');
	expect(await laptop.note(place)).toBe('Left shoulder tight');
});

it('of two notes that were written offline before the first Set, both show the later one', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.write(place, 'Earlier', 2000);
	await laptop.write(place, 'Later', 3000);

	await sync();

	expect(await phone.note(place)).toBe('Later');
	expect(await laptop.note(place)).toBe('Later');
});

it('a note that was saved without a change does not replace a newer one', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.write(place, 'Earlier', 2000);
	await sync();
	await laptop.log(place, 1);
	await laptop.write(place, 'Newer', 3000);
	await phone.write(place, 'Earlier', 4000);
	await sync();

	expect(await phone.note(place)).toBe('Newer');
	expect(await laptop.note(place)).toBe('Newer');
});

it('of two notes that were written offline in one Lifting Session, both show the later one', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.log(place, 1);
	await sync();
	await laptop.write(place, 'Earlier', 4000);
	await phone.write(place, 'Later', 5000);

	await sync();

	expect(await phone.note(place)).toBe('Later');
	expect(await laptop.note(place)).toBe('Later');
});

describe.each(['phone', 'laptop'] as const)('when the %s syncs first', (first) => {
	async function openBoth() {
		const { phone, laptop, place, sync } = await bothOnFly();
		const order = first === 'phone' ? [phone, laptop] : [laptop, phone];
		const syncInOrder = async () => {
			for (const device of [...order, ...order]) await device.store.sync();
		};
		const expectNote = async (note: string) => {
			for (const device of order) expect(await device.note(place)).toBe(note);
			await phone.finish(place);
			await syncInOrder();
			for (const device of order) expect(await device.lastNote({ ...place, week: 2 })).toBe(note);
		};
		return { phone, laptop, place, sync, syncInOrder, expectNote };
	}

	it('a note written offline before the first Set shows in the Lifting Session that another Device started', async () => {
		const { phone, laptop, place, syncInOrder, expectNote } = await openBoth();
		await phone.write(place, 'Left shoulder tight', 2000);
		await laptop.log(place, 1);

		await syncInOrder();

		await expectNote('Left shoulder tight');
	});

	it('a note written on another Device after the clear of the only Set stays through Undo', async () => {
		const { phone, laptop, place, sync, syncInOrder, expectNote } = await openBoth();
		await phone.log(place, 1);
		const undo = await phone.clear(place);
		await sync();
		await laptop.write(place, 'Left shoulder tight', 2000);
		expect(await undo()).toEqual({ ok: true });

		await syncInOrder();

		await expectNote('Left shoulder tight');
	});

	it('a note that arrives after Finish shows the next time', async () => {
		const { phone, laptop, place, syncInOrder } = await openBoth();
		await phone.write(place, 'Left shoulder tight', 2000);
		await laptop.log(place, 1);
		await laptop.finish(place);

		await syncInOrder();

		for (const device of [phone, laptop])
			expect(await device.lastNote({ ...place, week: 2 })).toBe('Left shoulder tight');
	});
});
