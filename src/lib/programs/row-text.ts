import { planOf, type Prescription } from './programs.js';

export function supportLineOf(prescription: Prescription): string {
	const plan = planOf(prescription);
	return prescription.exerciseArchived ? `Archived · ${plan}` : plan;
}
