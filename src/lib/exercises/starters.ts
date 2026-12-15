// The starter Exercises: they come with the app, with fixed ids, the same on every Device.
// They are starting records (ADR 0001): never written to the log, and frozen once shipped.
// Never change or reuse an id, and never remove an entry: Devices may already refer to it.
//
// Source: free-exercise-db, https://github.com/yuhonas/free-exercise-db (dist/exercises.json),
// released into the public domain under the Unlicense. Only facts are taken from it: the
// movements and the muscles they train. Names and Muscles are curated for FitAlly (#61, #62),
// and a few Exercises it lacks are added by hand.
import type { StartingRecord } from '#lib/sync/store.js';
import type { MuscleKey } from './muscles.js';

/** A starter Exercise logged as weight × reps. */
function starter(
	id: string,
	name: string,
	primaryMuscle: MuscleKey,
	secondaryMuscles: MuscleKey[]
): StartingRecord {
	return { id, fields: { name, primaryMuscle, secondaryMuscles, timed: false, archived: false } };
}

/** A starter Timed Exercise, logged as seconds held. */
function timedStarter(
	id: string,
	name: string,
	primaryMuscle: MuscleKey,
	secondaryMuscles: MuscleKey[]
): StartingRecord {
	return { id, fields: { name, primaryMuscle, secondaryMuscles, timed: true, archived: false } };
}

/** Every starter Exercise, by the Muscle Group of its primary Muscle. Add new ones at the end. */
export const STARTER_EXERCISES: StartingRecord[] = [
	// Chest
	starter('e51438cc-c0db-49d9-b39d-3b27d46a2225', 'Barbell Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('96f21715-702e-4918-bd4f-d5cdc1410a0b', 'Barbell Incline Bench Press', 'upper-chest', [
		'front-delts',
		'triceps'
	]),
	starter('374ddc4f-0321-4ba9-b2ce-d042533d63b2', 'Barbell Decline Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('f9d53bb2-d834-4758-866e-e4825caa432c', 'Barbell Floor Press', 'chest', [
		'triceps',
		'front-delts'
	]),
	starter('0036e8b3-cd46-484a-b9b7-a720eaa0f811', 'Dumbbell Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('6aa2d634-bd62-423c-b523-e45b218971db', 'Dumbbell Incline Bench Press', 'upper-chest', [
		'front-delts',
		'triceps'
	]),
	starter('341caf01-9f3a-4df5-a658-5248d732e7da', 'Dumbbell Decline Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('e017028a-9212-422c-a578-34779328f487', 'Dumbbell Neutral-Grip Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('f7b27dec-5570-424b-a363-c2de2bb39543', 'Dumbbell Floor Press', 'chest', [
		'triceps',
		'front-delts'
	]),
	starter('5ac9197e-b9bb-43f8-a80a-4669884db099', 'Single-Arm Dumbbell Bench Press', 'chest', [
		'triceps',
		'front-delts',
		'obliques'
	]),
	starter('a823403c-cfb8-45c2-ad9b-2eaca1cdb46e', 'Dumbbell Fly', 'chest', ['front-delts']),
	starter('dfeeb58b-0b52-4d16-a193-c9f399b2ca6a', 'Dumbbell Incline Fly', 'upper-chest', [
		'front-delts'
	]),
	starter('4f37448d-6f30-4146-a8e2-82474dfcc2a4', 'Dumbbell Pullover', 'chest', [
		'lats',
		'front-delts',
		'triceps'
	]),
	starter('d5c58825-7b82-4d2c-ab35-e3aacf85be01', 'Cable Crossover', 'chest', ['front-delts']),
	starter('8275d174-2fc5-4335-97f3-01b9544296bb', 'Cable Low Crossover', 'upper-chest', [
		'front-delts'
	]),
	starter('1f490c9e-676d-4f0d-9ef7-6fbdbe61eead', 'Single-Arm Cable Crossover', 'chest', [
		'front-delts'
	]),
	starter('db46ebbe-8ab3-4d2c-a4db-84471946f37b', 'Cable Bench Fly', 'chest', ['front-delts']),
	starter('30c50b81-8496-49b4-874e-58d2d54a4821', 'Cable Incline Fly', 'upper-chest', [
		'front-delts'
	]),
	starter('217a54af-6121-4066-897e-3de267bf6a10', 'Cable Chest Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('969e0e4f-1972-4a7f-8c86-6fe86d055572', 'Machine Chest Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('a19a9f04-5372-42dd-b489-750da2cb8126', 'Machine Incline Chest Press', 'upper-chest', [
		'front-delts',
		'triceps'
	]),
	starter('2445cfeb-b85a-4f65-a65e-7d834eb31a8d', 'Pec Deck Fly', 'chest', ['front-delts']),
	starter('d0ed2a1d-5fe4-4a50-b23c-10b5ab7d68b8', 'Smith Machine Bench Press', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter(
		'bbec13de-c6c1-46f1-a644-fd09ead5f8ac',
		'Smith Machine Incline Bench Press',
		'upper-chest',
		['front-delts', 'triceps']
	),
	starter('f8a43e3d-2cf3-404f-bd5f-d2e19ffbf1d5', 'Push-Up', 'chest', ['front-delts', 'triceps']),
	starter('ade0045f-e75e-4fb7-bdd8-3cead626f248', 'Incline Push-Up', 'chest', [
		'front-delts',
		'triceps'
	]),
	starter('c48ecc9f-2eb0-4f17-a526-67ee07a0cbb9', 'Decline Push-Up', 'upper-chest', [
		'front-delts',
		'triceps'
	]),
	starter('72e359d2-67ca-4471-bf56-45cc8204bcd6', 'Chest Dip', 'chest', ['front-delts', 'triceps']),

	// Back
	starter('0d144f7b-e660-45a3-8710-e3d92004c21a', 'Pull-Up', 'lats', ['biceps', 'upper-back']),
	starter('ac59c6bd-161f-4e62-a31a-2aeaf59eefc2', 'Chin-Up', 'lats', [
		'biceps',
		'forearms',
		'upper-back'
	]),
	starter('9ce8786d-0718-4681-9fb0-72b00c474ce0', 'Band-Assisted Pull-Up', 'lats', [
		'biceps',
		'upper-back',
		'forearms'
	]),
	starter('100406b4-b17e-4200-8d6e-963049ff3cfe', 'Cable Lat Pulldown', 'lats', [
		'biceps',
		'upper-back',
		'rear-delts'
	]),
	starter('7141b9a4-4e03-4818-9541-c43038ddf4c0', 'Cable Close-Grip Lat Pulldown', 'lats', [
		'biceps',
		'upper-back',
		'rear-delts'
	]),
	starter('303287ad-e7f0-444c-b071-96bb78afb5d6', 'Cable Underhand Lat Pulldown', 'lats', [
		'biceps',
		'upper-back',
		'rear-delts'
	]),
	starter('75558ed1-2609-4461-98d2-1a70a6ecb44a', 'Single-Arm Cable Lat Pulldown', 'lats', [
		'biceps',
		'upper-back'
	]),
	starter('86a24f0d-45f7-4aa8-8536-ba5ab42ccfb5', 'Cable Straight-Arm Pulldown', 'lats', [
		'triceps'
	]),
	starter('4ab1d201-c278-4eca-aae2-88171813c0d2', 'Machine Iso-Lateral Row', 'lats', [
		'biceps',
		'upper-back'
	]),
	starter('c92cc1b6-3b4a-4aa4-8375-26ba7b0c13b3', 'Barbell Bent-Over Row', 'upper-back', [
		'biceps',
		'lats',
		'rear-delts'
	]),
	starter(
		'492f23d5-b12f-48c9-89b8-682b8b180bb3',
		'Barbell Reverse-Grip Bent-Over Row',
		'upper-back',
		['biceps', 'lats', 'rear-delts']
	),
	starter('8f1c7e78-b1ed-4ac5-8a1f-00d0084f9857', 'Barbell Seal Row', 'upper-back', [
		'biceps',
		'lats',
		'traps'
	]),
	starter('5c114e74-7b81-4442-810b-76f76c656746', 'T-Bar Row', 'upper-back', ['biceps', 'lats']),
	starter(
		'2c5df764-3d44-4f45-842f-40db17c967b3',
		'Machine Chest-Supported T-Bar Row',
		'upper-back',
		['biceps', 'lats']
	),
	starter('2ddcd1f1-f3f2-417a-bed8-2306b9ba1d85', 'Single-Arm Landmine Row', 'upper-back', [
		'biceps',
		'lats'
	]),
	starter('722d9c90-3358-4077-b0d3-386f351a80e2', 'Cable Seated Row', 'upper-back', [
		'biceps',
		'lats',
		'rear-delts'
	]),
	starter('9baed2f4-7546-4719-89e0-b89c6199fda3', 'Single-Arm Cable Row', 'upper-back', [
		'biceps',
		'lats',
		'traps'
	]),
	starter('476dd624-2815-4261-9bcb-aa1f31196acb', 'Dumbbell Bent-Over Row', 'upper-back', [
		'biceps',
		'lats',
		'rear-delts'
	]),
	starter('1cf8b5e6-f927-41ff-8dfa-bbda9d1d83c2', 'Single-Arm Dumbbell Row', 'upper-back', [
		'biceps',
		'lats',
		'rear-delts'
	]),
	starter('8429139b-8fb9-4dbe-b2f8-21fe48be8ecc', 'Dumbbell Chest-Supported Row', 'upper-back', [
		'biceps',
		'forearms',
		'lats',
		'rear-delts'
	]),
	starter('e0ac447d-0f99-4c1c-a39b-2b018c8625ae', 'Machine High Row', 'upper-back', ['lats']),
	starter('cb06c2fc-ea90-4a39-b4af-ee768f98ed9d', 'Inverted Row', 'upper-back', [
		'lats',
		'biceps',
		'rear-delts'
	]),
	starter('3ff1aa54-ec52-48ca-acf7-500423a1096a', 'Barbell Shrug', 'traps', []),
	starter('69a1d637-4f6c-4e12-9b8e-ecf205e55d50', 'Dumbbell Shrug', 'traps', ['forearms']),
	starter('123f7a8f-5d88-46d1-b34d-1d64e2b23a94', 'Cable Shrug', 'traps', []),
	starter('4ef3f291-f119-4230-bc8f-717b5744ed12', 'Machine Shrug', 'traps', ['forearms']),
	starter('5a84f73a-6cbc-440f-96d7-c302ccc698e8', 'Barbell Deadlift', 'lower-back', [
		'calves',
		'forearms',
		'glutes',
		'hamstrings',
		'lats',
		'upper-back',
		'quads',
		'traps'
	]),
	starter('f5e1fb40-fcbb-456d-abcc-40d3900d25ee', 'Barbell Rack Pull', 'lower-back', [
		'forearms',
		'glutes',
		'hamstrings',
		'traps'
	]),
	starter('248c9709-d285-4cf3-b96d-100a41392598', 'Barbell Good Morning', 'lower-back', [
		'glutes',
		'hamstrings'
	]),
	starter('d3314236-8cf9-4533-ac88-d644543e2384', 'Back Extension', 'lower-back', [
		'glutes',
		'hamstrings'
	]),

	// Shoulders
	starter('6f2dcf12-3f23-40cb-b314-7092d7974ae3', 'Barbell Overhead Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter('ed8c43c4-029f-4aa7-9008-7529a644bd6e', 'Barbell Seated Overhead Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter('b857c08b-3d0d-4143-b95d-4cd3c052c3af', 'Dumbbell Shoulder Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter(
		'fb431e5d-a7ad-4b47-89bd-6276ab7819b4',
		'Single-Arm Dumbbell Shoulder Press',
		'front-delts',
		['triceps', 'side-delts', 'obliques']
	),
	starter('b1fb21c8-0bb9-49ea-8ddd-779d3792fa75', 'Dumbbell Arnold Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter('2a923ba5-3146-4372-b603-f64ec6a8da69', 'Machine Shoulder Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter('3acf14c7-8998-4649-9651-ab817580e32c', 'Smith Machine Shoulder Press', 'front-delts', [
		'triceps',
		'side-delts'
	]),
	starter('8e146762-8556-4b35-9d29-958274236a73', 'Handstand Push-Up', 'front-delts', [
		'triceps',
		'side-delts',
		'traps'
	]),
	starter('7c31ce48-cce0-4c62-9e00-91fc170d77ef', 'Dumbbell Front Raise', 'front-delts', []),
	starter('999ca5ac-3dbd-4a89-9325-629ad29449ff', 'Cable Front Raise', 'front-delts', []),
	starter('94978c57-4440-43fc-988a-8adf17fc8b6f', 'Plate Front Raise', 'front-delts', []),
	starter('f5772284-b142-40c6-91f7-d82c180e89bb', 'Dumbbell Lateral Raise', 'side-delts', []),
	starter(
		'8a1581a2-e4c3-4780-8266-753266491b04',
		'Single-Arm Dumbbell Lateral Raise',
		'side-delts',
		[]
	),
	starter('7d2fadcc-e429-4965-a973-84163850a1c6', 'Cable Lateral Raise', 'side-delts', ['traps']),
	starter(
		'789e6b57-ab95-49f9-9f07-343cc1b9e4b6',
		'Single-Arm Cable Lateral Raise',
		'side-delts',
		[]
	),
	starter('fa58c7af-9b62-4bd5-bbfa-60447d7935a1', 'Machine Lateral Raise', 'side-delts', []),
	starter('b3657344-5527-45eb-ac7d-1c92dab6e134', 'Barbell Upright Row', 'side-delts', [
		'traps',
		'biceps'
	]),
	starter('1b23567a-3417-4cd3-8a8e-d07eb4308011', 'Dumbbell Upright Row', 'side-delts', [
		'traps',
		'biceps'
	]),
	starter('c5789276-f1a4-46bb-bf4e-c2ea960fa380', 'Cable Upright Row', 'side-delts', [
		'traps',
		'biceps'
	]),
	starter('9339996b-22c6-4e6e-8a5c-e1a6c239e628', 'Dumbbell Rear Delt Fly', 'rear-delts', [
		'upper-back'
	]),
	starter('00aa83a5-b0d0-4a05-9e7b-2402ac095d84', 'Cable Rear Delt Fly', 'rear-delts', [
		'upper-back'
	]),
	starter('d195c675-7296-4fd1-b5cf-b29d13434420', 'Machine Rear Delt Fly', 'rear-delts', [
		'upper-back'
	]),
	starter('5310a7b1-1bc5-40ad-a675-0ae96d5ad375', 'Cable Face Pull', 'rear-delts', [
		'upper-back',
		'traps'
	]),
	starter('5c9b40bc-472f-4e00-94d7-c78d5600be67', 'Band Pull-Apart', 'rear-delts', [
		'upper-back',
		'traps'
	]),

	// Arms
	starter('5d8c62ec-9bb3-40fa-88ae-b6fb103a1e3c', 'Barbell Curl', 'biceps', ['forearms']),
	starter('75b837db-3273-49f7-9bea-14b956d8b2ba', 'Barbell Drag Curl', 'biceps', ['forearms']),
	starter('8e7c01d9-4ad9-4895-98d8-93b616fc634f', 'Barbell Reverse Curl', 'biceps', ['forearms']),
	starter('4156f0f9-01c6-4092-b76d-cd848c999eda', 'Barbell Preacher Curl', 'biceps', []),
	starter('0f9f741a-d361-40c4-8e2f-f5fbc228c6ee', 'EZ-Bar Curl', 'biceps', ['forearms']),
	starter('20809767-9f0b-437d-95a5-3d919e1a27ed', 'EZ-Bar Spider Curl', 'biceps', []),
	starter('450114ea-aa66-4329-a605-629a33623e3f', 'Dumbbell Curl', 'biceps', ['forearms']),
	starter('9186600d-72bc-4898-ba23-a37bc97fd19e', 'Dumbbell Hammer Curl', 'biceps', ['forearms']),
	starter('8f568e00-bac1-4828-a376-3cd17994ce3b', 'Dumbbell Incline Curl', 'biceps', []),
	starter('8f3fb495-24cb-4a5a-b065-77f1731a6347', 'Dumbbell Concentration Curl', 'biceps', [
		'forearms'
	]),
	starter('fa9542b5-2423-4ffc-ac20-fd9a4926c244', 'Dumbbell Preacher Curl', 'biceps', []),
	starter(
		'f7525d51-affb-48fc-9a72-eab5a9d00039',
		'Single-Arm Dumbbell Preacher Curl',
		'biceps',
		[]
	),
	starter('66ba2ace-9fae-4f03-844c-c78825a67cdc', 'Dumbbell Zottman Curl', 'biceps', ['forearms']),
	starter('43edb9e0-14bf-4ccb-9be6-82fd77503c7c', 'Cable Curl', 'biceps', ['forearms']),
	starter('87900c12-e145-44b2-8922-d5484ef224df', 'Single-Arm Cable Curl', 'biceps', ['forearms']),
	starter('6babc65e-802b-4105-84a1-14199d88208f', 'Cable Rope Hammer Curl', 'biceps', ['forearms']),
	starter('0f284354-b4a1-41db-bd49-224a2cb8820c', 'Cable Preacher Curl', 'biceps', ['forearms']),
	starter('9b0882de-3ce8-482d-8c77-23345fee989d', 'Cable Overhead Curl', 'biceps', []),
	starter('5bfba3db-ff64-4018-a088-576baf94af41', 'Machine Biceps Curl', 'biceps', []),
	starter('064cfbed-b231-488c-82fc-8851934e9f1d', 'Machine Preacher Curl', 'biceps', []),
	starter('4b41a4d5-ca97-44f3-8baa-0b00c2969621', 'Barbell Close-Grip Bench Press', 'triceps', [
		'chest',
		'front-delts'
	]),
	starter('0df8a1fe-ace4-4627-a8b4-74498e2ff8d7', 'Barbell JM Press', 'triceps', [
		'chest',
		'front-delts'
	]),
	starter(
		'd4921927-1af1-4787-809f-f025fba68afa',
		'Barbell Overhead Triceps Extension',
		'triceps',
		[]
	),
	starter('f0ce94a5-fe23-49d4-9d78-5250b6e2692b', 'EZ-Bar Skull Crusher', 'triceps', []),
	starter(
		'db5fbd80-2252-45b2-8cc4-7e8d08e280ef',
		'Dumbbell Lying Triceps Extension',
		'triceps',
		[]
	),
	starter(
		'e0029c6d-081d-49be-9eb9-5145f6ee691c',
		'Dumbbell Overhead Triceps Extension',
		'triceps',
		[]
	),
	starter(
		'1b984383-de6c-48dd-b247-67c469e35cf8',
		'Single-Arm Dumbbell Overhead Triceps Extension',
		'triceps',
		[]
	),
	starter('596d49b8-b42f-49ee-889e-f4ca9b1d1a19', 'Dumbbell Triceps Kickback', 'triceps', []),
	starter('869e5321-32dc-4ade-9d17-e12950e09da8', 'Cable Triceps Pushdown', 'triceps', []),
	starter('c0fec9d1-3f5c-4305-9ef5-861ef7c1dc2e', 'Cable Rope Triceps Pushdown', 'triceps', []),
	starter(
		'cf00a8a3-8e40-48ba-81e9-058c9130b876',
		'Cable Reverse-Grip Triceps Pushdown',
		'triceps',
		[]
	),
	starter(
		'2e74df36-dbe5-4d0c-aa2e-46a1a5d98dcf',
		'Single-Arm Cable Triceps Pushdown',
		'triceps',
		[]
	),
	starter(
		'f769ab26-87c1-4f53-9628-368a69459f10',
		'Cable Overhead Triceps Extension',
		'triceps',
		[]
	),
	starter('1fdef387-bc3f-4b2d-ba4e-63d0540eb523', 'Machine Triceps Extension', 'triceps', []),
	starter('921f4398-c658-496a-8f7d-63994bbcc8a5', 'Machine Dip', 'triceps', [
		'chest',
		'front-delts'
	]),
	starter('d49632fc-00d3-4a51-84c8-1ab29d457228', 'Triceps Dip', 'triceps', [
		'chest',
		'front-delts'
	]),
	starter('3d53aa74-e316-4b43-a1fd-2cb31b3a8a0a', 'Ring Dip', 'triceps', ['chest', 'front-delts']),
	starter('b7d708e2-7c14-480f-ab31-106aec5b2bba', 'Bench Dip', 'triceps', ['chest', 'front-delts']),
	starter('8120fd7c-5813-4015-9775-7d7416f53140', 'Close-Grip Push-Up', 'triceps', [
		'chest',
		'front-delts'
	]),
	starter('6f8b7006-f7cb-4ede-877c-64e14ac29123', 'Barbell Wrist Curl', 'forearms', []),
	starter('e72346a8-ce35-40c4-af09-4887c970adc9', 'Barbell Reverse Wrist Curl', 'forearms', []),
	starter('7f7fff1e-f87a-4f6a-a620-968a9035cb21', 'Dumbbell Wrist Curl', 'forearms', []),
	starter('b45e34b7-b213-4eef-ab46-8353b93ca391', 'Dumbbell Reverse Wrist Curl', 'forearms', []),
	starter('581d9819-84e2-4921-be9c-2b3f62b17868', 'Cable Wrist Curl', 'forearms', []),
	starter('a330d98c-1037-4d69-b235-47cc6da59442', 'Wrist Roller', 'forearms', ['front-delts']),
	timedStarter('d84befb8-6671-4f6c-920a-78ee0e830214', 'Plate Pinch', 'forearms', []),

	// Legs
	starter('4bcb3e5c-595f-45a0-9f9c-cb583c6ec53f', 'Barbell Squat', 'quads', [
		'glutes',
		'hamstrings',
		'adductors',
		'lower-back'
	]),
	starter('8d87c5c4-321c-499f-8936-a65d165ccce9', 'Barbell Front Squat', 'quads', [
		'glutes',
		'abs',
		'upper-back'
	]),
	starter('c8f13c7a-6954-41af-bb7c-ac15f537435d', 'Barbell Box Squat', 'quads', [
		'glutes',
		'hamstrings',
		'adductors',
		'lower-back'
	]),
	starter('4e34e55a-ab7c-4caa-80c2-b689f415c2e1', 'Barbell Zercher Squat', 'quads', [
		'glutes',
		'abs',
		'upper-back'
	]),
	starter('5e4ac7a9-6d7b-4868-89f2-640a312fb8df', 'Smith Machine Squat', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('69a7ab3d-7e17-4600-89db-2c3c8c91bbb0', 'Dumbbell Squat', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('84b4b58b-d636-4365-bb4c-fe9975d385bc', 'Goblet Squat', 'quads', [
		'glutes',
		'adductors',
		'abs'
	]),
	starter('d6dea005-b855-4109-b652-a4399b47c83d', 'Bodyweight Squat', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('a710a25f-848b-437d-9f6a-007443080ab1', 'Hack Squat', 'quads', ['glutes', 'hamstrings']),
	starter('90a7ce1d-9392-4d9c-b91d-8371e2a61814', 'Leg Press', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('afb497ac-4ed7-40ef-9087-ac544cb8d13a', 'Single-Leg Leg Press', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('903fedb9-9d10-45af-9e07-7b62d51354e8', 'Leg Extension', 'quads', []),
	starter('6c562637-54bc-43ff-8c13-dfd1b241d9eb', 'Single-Leg Leg Extension', 'quads', []),
	starter('43cb29fe-4ed0-4ac4-9578-68ac8ad08fbc', 'Sissy Squat', 'quads', []),
	starter('dff49436-d1d1-4a7a-ac94-471655dcc5d2', 'Pistol Squat', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('a7629bf9-dc83-4abf-9c0f-7ee8ccac29f2', 'Barbell Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('953fbef6-0506-40d5-9424-146206ccea69', 'Barbell Walking Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('4b0e929a-6fbc-4796-8094-766a320e1619', 'Dumbbell Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('d6114a5f-8441-4d09-a32a-521df5c3a872', 'Dumbbell Reverse Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('6d96b5ee-7228-4769-8928-ed1d6ba991cc', 'Dumbbell Walking Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('3084a2ec-f5cf-4476-95dd-140bff5d0c5d', 'Walking Lunge', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('8eafd91f-4b94-4902-8a4a-6057ac44c636', 'Dumbbell Split Squat', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('d9ebf19c-a4b9-46ff-8479-f8c17d2a4186', 'Bulgarian Split Squat', 'quads', [
		'glutes',
		'hamstrings',
		'adductors'
	]),
	starter('25aec7e1-f6a1-40ab-9d5c-f06aec750353', 'Barbell Step-Up', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('47a3d5c2-a285-45c4-b83e-92db0a856f74', 'Dumbbell Step-Up', 'quads', [
		'glutes',
		'hamstrings'
	]),
	starter('a4892a68-27d3-4536-8365-41cafcbcb010', 'Trap Bar Deadlift', 'quads', [
		'glutes',
		'hamstrings',
		'lower-back',
		'traps'
	]),
	starter('44f329bb-0cd1-4ee7-b9e1-ebaa00d9698a', 'Barbell Romanian Deadlift', 'hamstrings', [
		'glutes',
		'lower-back'
	]),
	starter('49e4cbf0-50a5-4bc0-b357-47079a9e47df', 'Dumbbell Romanian Deadlift', 'hamstrings', [
		'glutes',
		'lower-back'
	]),
	starter('ad4e0546-b2ed-4fd0-8e66-1727b147176c', 'Single-Leg Romanian Deadlift', 'hamstrings', [
		'glutes',
		'lower-back'
	]),
	starter('54e5a351-68aa-45a0-827b-c10a63e64dbe', 'Barbell Stiff-Leg Deadlift', 'hamstrings', [
		'glutes',
		'lower-back'
	]),
	starter('a8b7f24d-e91a-4e6e-9827-a87aff1d9a6c', 'Dumbbell Stiff-Leg Deadlift', 'hamstrings', [
		'glutes',
		'lower-back'
	]),
	starter('71b4d542-6101-4eaf-b3db-0458e2e13fd4', 'Barbell Sumo Deadlift', 'glutes', [
		'quads',
		'hamstrings',
		'adductors',
		'lower-back',
		'traps'
	]),
	starter('845123cc-687f-48a4-9ecd-33451eb0d66c', 'Lying Leg Curl', 'hamstrings', ['calves']),
	starter('109be9fd-b051-45f1-aa79-14ef5731148e', 'Seated Leg Curl', 'hamstrings', ['calves']),
	starter('20807e64-fe99-4f9d-bbbf-2aa15af2182c', 'Single-Leg Leg Curl', 'hamstrings', ['calves']),
	starter('ffe6a3ed-4047-40df-924f-c67ae5bfabe5', 'Stability Ball Leg Curl', 'hamstrings', [
		'glutes',
		'calves'
	]),
	starter('7d092dd2-c767-4dc7-a5c9-54678f11b97d', 'Glute-Ham Raise', 'hamstrings', [
		'glutes',
		'calves'
	]),
	starter('1de5827d-643f-4121-9b57-d4feb09417b0', 'Nordic Hamstring Curl', 'hamstrings', [
		'glutes',
		'calves'
	]),
	starter('9d5da1d5-a648-4b8a-b3bf-30de3b46e866', 'Barbell Hip Thrust', 'glutes', [
		'hamstrings',
		'quads'
	]),
	starter('a09122f8-0ce2-4a67-bc57-3c87383f5e88', 'Barbell Glute Bridge', 'glutes', ['hamstrings']),
	starter('407b431a-7084-4a5f-bfd6-c2a984fbe7f6', 'Glute Bridge', 'glutes', ['hamstrings']),
	starter('d049df6b-3491-4e5e-acc0-ddf95fa497e4', 'Single-Leg Glute Bridge', 'glutes', [
		'hamstrings'
	]),
	starter('43590768-1f9c-4f50-a4ea-06a7a51cd9d6', 'Cable Glute Kickback', 'glutes', ['hamstrings']),
	starter('9ec3dda7-57b3-4bdd-9ce9-e711f1ebbaff', 'Cable Pull-Through', 'glutes', [
		'hamstrings',
		'lower-back'
	]),
	starter('dd92dadf-a6b2-47e7-a45e-096477034d8a', 'Reverse Hyperextension', 'glutes', [
		'hamstrings',
		'lower-back'
	]),
	starter('12310686-e5c7-4ad6-9a24-f13c6573f4c2', 'Standing Calf Raise', 'calves', []),
	starter('39a1c35b-5277-4577-a8fc-f824a81ecaef', 'Seated Calf Raise', 'calves', []),
	starter('fc224a7f-b1c8-4d8d-9692-42b98ba51dc0', 'Barbell Calf Raise', 'calves', []),
	starter('d440fb0e-f35d-4b5d-9296-bf0d76dc7dda', 'Dumbbell Calf Raise', 'calves', []),
	starter('bd934aa7-09ff-4969-9ad3-0cbd93dee426', 'Smith Machine Calf Raise', 'calves', []),
	starter('6ed5c99a-b97d-481b-8128-9f9583d47797', 'Leg Press Calf Raise', 'calves', []),
	starter('5e119d49-ac46-48c9-91de-401e1f5fc623', 'Donkey Calf Raise', 'calves', []),
	starter('f8171e71-2111-4cb8-9c55-208e1a619f2e', 'Machine Hip Adduction', 'adductors', []),
	starter('545a4598-36bc-4cf9-b560-e1ef3d697f9b', 'Cable Hip Adduction', 'adductors', []),
	timedStarter('3edad0b8-846b-4cbe-bfa1-2b3f721535bf', 'Copenhagen Plank', 'adductors', [
		'obliques'
	]),
	starter('b5140f1e-6363-43c6-9fcc-a38d28a0b15f', 'Machine Hip Abduction', 'abductors', ['glutes']),
	starter('ffff33fa-3d89-4286-9168-08a9845b5d93', 'Cable Hip Abduction', 'abductors', ['glutes']),
	starter('77cc4ef1-c8bc-4409-bee7-ffc55ecb7c23', 'Band Monster Walk', 'abductors', ['glutes']),

	// Core
	timedStarter('387fae34-1304-4d78-a906-e16770b4642d', 'Plank', 'abs', []),
	timedStarter('35938b47-d394-4bf1-a8c2-6e422e0c1216', 'High Plank', 'abs', ['front-delts']),
	timedStarter('4e842f39-b8e5-4e85-bd91-a8a80824834e', 'RKC Plank', 'abs', ['obliques']),
	timedStarter('ba2ca18d-3da8-408e-9c50-9ad90c993579', 'Stability Ball Plank', 'abs', ['obliques']),
	timedStarter('f54303eb-0837-42f4-9ca3-2a10801dec92', 'Side Plank', 'obliques', ['abs']),
	timedStarter('c7c06538-5b1a-41a4-949a-f2fbdc4064bc', 'Hollow Body Hold', 'abs', []),
	starter('b388b8b7-0ac5-48c0-aa90-02bd9f3d6aec', 'Crunch', 'abs', []),
	starter('a4fc1863-3387-4e94-80b1-ccf9a179e28d', 'Decline Crunch', 'abs', []),
	starter('6290d7ff-a928-47aa-b64f-2f2e609f6518', 'Stability Ball Crunch', 'abs', []),
	starter('119ab812-e3e6-4e57-a1b7-593ea1df001a', 'Cable Crunch', 'abs', []),
	starter('46253aca-6f4a-4568-a3b6-0f9a16fc514c', 'Machine Crunch', 'abs', []),
	starter('b3ed0e55-62d5-4ad5-b2a9-0145e42a3350', 'Weighted Crunch', 'abs', []),
	starter('3f267b55-e230-4f2e-9a48-225bb1e2f6e3', 'Reverse Crunch', 'abs', []),
	starter('4a1ba86b-11e4-412a-ad1d-ff714a4c140c', 'Bicycle Crunch', 'abs', ['obliques']),
	starter('72c84422-6f8f-4e9c-bd3d-85b82c579ae6', 'Sit-Up', 'abs', []),
	starter('e5c4c86f-3e21-457b-a0a9-b49ac7df5cdc', 'Jackknife Sit-Up', 'abs', []),
	starter('a0ec8a25-c6dc-4708-bfa1-e72b41b3bd77', 'Hanging Leg Raise', 'abs', []),
	starter('d03185a0-63d4-42f4-a476-e751d195ecd6', 'Hanging Knee Raise', 'abs', []),
	starter('bb956171-49c2-4488-983c-d7e2c72d3ce1', 'Roman Chair Knee Raise', 'abs', []),
	starter('f972280e-0242-489f-b8af-37d2d76eeaee', 'Lying Leg Raise', 'abs', []),
	starter('335a665b-0292-4424-9355-03f76752ebe5', 'Ab Wheel Rollout', 'abs', [
		'lats',
		'lower-back'
	]),
	starter('1c0e80f7-ea71-44e0-8d8b-4d3cab3a8b72', 'Barbell Rollout', 'abs', ['lats', 'lower-back']),
	starter('61c1ba7e-5067-4d28-8471-b7d01a58a064', 'Dead Bug', 'abs', []),
	starter('504eb89e-5443-42d9-b0c6-9277f5305322', 'Russian Twist', 'obliques', ['abs']),
	starter('71dbad04-7232-4725-87bc-dd21df09c130', 'Oblique Crunch', 'obliques', ['abs']),
	starter('6f7f5239-c7d4-4539-a2dd-46679e2312bc', 'Dumbbell Side Bend', 'obliques', []),
	starter('17f74e02-5b1d-4083-afbb-3d04cf9c8e03', 'Cable Woodchop', 'obliques', ['abs']),
	starter('fcf55f91-fb95-4963-a8c9-f8d889604b58', 'Cable Pallof Press', 'obliques', ['abs']),
	starter('7f231ef3-9f3d-4dd5-83cf-74ceca41ed38', 'Landmine Rotation', 'obliques', [
		'abs',
		'front-delts'
	])
];
