import { planOf, type Prescription } from './programs.js';

export function supportLineOf(prescription: Prescription): string {
	const { exerciseArchived, exerciseNote } = prescription;
	return [exerciseArchived && 'Archived', planOf(prescription), exerciseNote]
		.filter(Boolean)
		.join(' · ');
}
