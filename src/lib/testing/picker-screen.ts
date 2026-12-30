import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { commands } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { deviceExercises, devicePrograms } from '#lib/device-store.js';
import ProgramPage from '../../routes/programs/[program]/+page.svelte';
import { page as router, resetRouter } from './fake-router.svelte.js';
import RoutedPages from './RoutedPages.svelte';

export interface PickerWorld {
	screen: RenderResult<Component, typeof AppShell>;
	programId: string;
	day: string;
	press?: Promise<void>;
}

export const main = (world: PickerWorld) => world.screen.getByRole('main');

export const picker = (world: PickerWorld, title = `Add to ${world.day}`) =>
	world.screen.getByRole('dialog', { name: title, exact: true });

export const groupButton = (world: PickerWorld, group: string) =>
	picker(world).getByRole('button', { name: new RegExp(`^${group} \\d+$`) });

export const checkbox = (world: PickerWorld, name: string) =>
	picker(world).getByRole('checkbox', { name, exact: true });

export const closeButton = (world: PickerWorld) =>
	picker(world).getByRole('button', { name: 'Close', exact: true });

export const stepBack = (world: PickerWorld) =>
	picker(world).getByRole('button', { name: 'Back to Muscle Groups', exact: true });

export const shownNames = (world: PickerWorld) =>
	picker(world)
		.getByRole('checkbox')
		.elements()
		.map((box) => document.getElementById(box.getAttribute('aria-labelledby') ?? '')?.textContent)
		.map((name) => name?.trim() ?? '');

export async function exerciseId(name: string) {
	const exercises = await deviceExercises();
	const found = (await exercises.list()).find((exercise) => exercise.name === name);
	if (found) return found.id;
	const added = await exercises.add({
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
	return added.id;
}

export async function givenDayHolding(world: PickerWorld, day: string, names: string[]) {
	const programs = await devicePrograms();
	const created = await programs.create({ name: `Program of ${day}`, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create a Program: ${created.problem}`);
	world.programId = created.id;
	world.day = day;
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, day);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${day}: ${renamed.problem}`);
	const ids = await Promise.all(names.map(exerciseId));
	const added = await programs.addPrescriptions({ ...first, name: day }, ids);
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
	await exerciseId('Cable Fly');
}

export async function openProgram(world: PickerWorld) {
	const path = `/programs/${world.programId}`;
	await resetRouter(path);
	router.params = { program: world.programId };
	world.screen = await render(
		RoutedPages,
		{ pages: { [path]: ProgramPage } },
		{ wrapper: AppShell }
	);
	await vi.waitFor(() => main(world).getByRole('tablist', { name: 'Workout Days' }).element());
}

export async function openPicker(world: PickerWorld, title?: string) {
	await main(world).getByRole('button', { name: 'Add Exercise', exact: true }).click();
	await expect.element(picker(world, title)).toBeVisible();
}

export async function openGroup(world: PickerWorld, group: string) {
	await groupButton(world, group).click();
	await expect.element(stepBack(world)).toBeVisible();
}

export async function saveAndWatchTheExit(world: PickerWorld) {
	const dialog = picker(world).element();
	const frames: { moving: boolean; same: boolean }[] = [];
	const root = document.documentElement.style;
	root.setProperty('--motion-exit-duration', '400ms');
	await commands.emulateMotion('no-preference');
	try {
		await Promise.all(dialog.getAnimations({ subtree: true }).map((shown) => shown.finished));
		const before = dialog.textContent ?? '';
		await picker(world).getByRole('button', { name: 'Save', exact: true }).click();
		await vi.waitFor(() => expect((dialog as HTMLElement).inert).toBe(true), { interval: 5 });
		while (dialog.isConnected) {
			const moving = dialog
				.getAnimations({ subtree: true })
				.some(
					(animation) =>
						animation.playState === 'running' &&
						(animation.effect as KeyframeEffect).target !== dialog
				);
			frames.push({ moving, same: dialog.textContent === before });
			await new Promise((resolve) => requestAnimationFrame(resolve));
		}
	} finally {
		root.removeProperty('--motion-exit-duration');
		await commands.emulateMotion('reduce');
	}
	expect(frames.length).toBeGreaterThan(0);
	expect(frames.filter((frame) => frame.moving)).toEqual([]);
	expect(frames.filter((frame) => !frame.same)).toEqual([]);
}

export const pickerBody = (world: PickerWorld) =>
	picker(world).element().querySelector<HTMLElement>('.body')!;
export const pickerTopBar = (world: PickerWorld) =>
	picker(world).element().querySelector<HTMLElement>('header')!;
export const pickerSearchBand = (world: PickerWorld) =>
	picker(world).getByRole('searchbox').element().closest<HTMLElement>('.search')!;
export const pickerRow = (world: PickerWorld, name: string) =>
	checkbox(world, name).element().closest<HTMLElement>('label')!;

export function colourOf(token: string) {
	const probe = document.createElement('div');
	probe.style.background = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return colour;
}

export async function scrollPickerBy(world: PickerWorld, px: number) {
	const body = pickerBody(world);
	const steps = 8;
	for (let step = 0; step < steps; step++) {
		body.scrollTop += px / steps;
		body.dispatchEvent(new Event('scroll'));
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
	}
}

export async function openPickerAt(world: PickerWorld, day: string, group: string) {
	await givenDayHolding(world, day, []);
	await openProgram(world);
	await openPicker(world);
	await openGroup(world, group);
	await expect.poll(() => shownNames(world)).toContain('Cable Fly');
}

export async function scrollPickerDownBy(world: PickerWorld, px: number) {
	await expect
		.poll(() => pickerBody(world).scrollHeight - pickerBody(world).clientHeight)
		.toBeGreaterThan(px);
	await scrollPickerBy(world, px);
}

export async function expectSearchBandUnderTopBar(world: PickerWorld) {
	await expect
		.poll(
			() =>
				pickerSearchBand(world).getBoundingClientRect().top -
				pickerTopBar(world).getBoundingClientRect().bottom
		)
		.toBe(0);
}
