export interface AliasWorld {
	suffix?: string;
}

export const aliasOf = (world: AliasWorld, name: string) =>
	world.suffix ? `${name} ${world.suffix}` : name;
