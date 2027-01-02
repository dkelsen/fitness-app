import { beforeEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { openShellPageNamed } from '../lib/testing/top-level-pages-screen.js';

beforeEach(() => commands.emulateMotion('reduce'));

async function showsTitleOnly(name: string) {
	const screen = await openShellPageNamed(name);
	const main = screen.getByRole('main');

	await expect.element(main.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
	expect(main.getByRole('button', { name: 'Back', exact: true }).elements()).toHaveLength(0);
	expect(main.getByText('FitAlly', { exact: true }).elements()).toHaveLength(0);
}

it('The <page> page has the title "<page>", no Back and no "FitAlly" label | Home |', () =>
	showsTitleOnly('Home'));

it('The <page> page has the title "<page>", no Back and no "FitAlly" label | Programs |', () =>
	showsTitleOnly('Programs'));

it('The <page> page has the title "<page>", no Back and no "FitAlly" label | Exercises |', () =>
	showsTitleOnly('Exercises'));

it('The <page> page has the title "<page>", no Back and no "FitAlly" label | Progress |', () =>
	showsTitleOnly('Progress'));

it('The <page> page has the title "<page>", no Back and no "FitAlly" label | Settings |', () =>
	showsTitleOnly('Settings'));
