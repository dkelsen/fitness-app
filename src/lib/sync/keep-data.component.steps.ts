import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import StorageRow from '../../routes/settings/StorageRow.svelte';

interface World {
	kept: boolean | undefined;
	screen: RenderResult<typeof StorageRow>;
}

const ANSWERS: Record<string, boolean | undefined> = {
	'refuses to keep the data': false,
	'keeps the data': true,
	'has no way to ask': undefined
};

Given(
	/^the app found that the browser (refuses to keep the data|keeps the data|has no way to ask)$/,
	(world: World, browser: string) => {
		world.kept = ANSWERS[browser];
	}
);

When('the Owner checks in Settings whether the data is safe', async (world: World) => {
	world.screen = await render(StorageRow, { kept: world.kept });
});

Then(/^Settings says "([^"]*)": (yes|no)$/, async (world: World, line: string, shown: string) => {
	if (shown === 'yes') {
		await expect.element(world.screen.getByText(line, { exact: true })).toBeVisible();
	} else {
		expect(world.screen.container.textContent).not.toContain(line);
	}
});
