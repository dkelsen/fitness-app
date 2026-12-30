export const calendar = $state<Record<string, { month: string; day: string }>>({});
export const chosen = $state<Record<string, string>>({});
export const periods = $state<Record<string, '3' | '12' | 'all'>>({});
