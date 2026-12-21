import { page } from 'vitest/browser';

export const sheet = (name: string) => page.getByRole('dialog', { name, exact: true });

export const handle = (name: string) => sheet(name).getByRole('button', { name: /sheet$/ });
