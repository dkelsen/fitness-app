# Research: open-source exercise dataset to seed the Exercise library

Ticket: [#3](https://github.com/dkelsen/fitness-app/issues/3), part of map [#1](https://github.com/dkelsen/fitness-app/issues/1).
Researched 2026-12-07. Numbers come from the live data on that date.

## Question

Which open-source dataset should seed the **Exercise** library? Judge each one on:
coverage of common hypertrophy movements, data quality, primary and secondary muscle data,
images and their license, license fit for an open-source app that others self-host,
maintenance, import effort, and keeping seeded Exercises apart from user-created ones.

## Answer

**Recommend: wger** (exercise data from the wger project's public API).
It is the only candidate where both the data **and** the images have a clear, free license
recorded per entry. It is actively maintained. It covers the common barbell, dumbbell,
cable and machine movements. The costs: only about 30% of exercises have images, the
muscle list is coarse, some entries are user junk, and the CC-BY-SA license needs
attribution and share-alike for the data.

**Runner-up: free-exercise-db** (yuhonas/free-exercise-db). It has the best-structured,
most complete data (every exercise has primary muscles, about 99% have images). But its
images were scraped from bodybuilding.com and are not free to use. Use it only for
metadata (names, muscles, equipment), never for images, and treat its instruction text
as risky too.

Do not use ExerciseDB or the Gym visual-based datasets: their media is commercial.

## Comparison

| | wger | free-exercise-db | ExerciseDB | exercises-dataset (Gym visual) |
|---|---|---|---|---|
| Exercises | 981 (all with English) | 880 | "11,000+" | 1,324 |
| Primary muscles filled | 821 / 981 | 880 / 880 | yes | yes |
| Secondary muscles filled | 449 / 981 | 608 / 880 | yes | yes |
| Muscle list | 15 groups | 17 groups | n/a | n/a |
| Images | 290 exercises (402 images), each with its own license | 873 exercises, 2 photos each, **scraped, not licensed** | commercial | commercial, © Gym visual |
| Data license | CC-BY-SA 4 (823), CC-BY-SA 3 (132), CC0 (26), per entry | Unlicense (claimed) | paid API + Terms of Use | MIT for data, media separate |
| Maintenance | very active (commits Dec 2026, release 2.7 Sep 2026) | active, small (commits Dec 2026) | active commercial | active |
| Import | one REST call, JSON | one JSON file | paid API | JSON |

### Coverage of hypertrophy movements

Name searches on both free datasets (regex match on English names):

| Movement | wger | free-exercise-db |
|---|---|---|
| Bench press variants | 18 | 21 |
| Incline (any) | 25 | 35 |
| Lat pulldown | 15 | 10 |
| Cable fly / crossover | 11 | 8 |
| Leg press | 8 | 4 |
| Leg extension | 4 | 3 |
| Leg curl | 6 | 4 |
| Romanian / stiff-leg deadlift | 7 | 5 (plus false matches) |
| Hack squat | 5 | 3 |
| Lateral raise | 14 | 8 |
| Pec deck / butterfly | 10 | 1 |
| Seated / cable row | 9 | 4 |
| Triceps pushdown | 9 | 5 |
| Preacher curl | 7 | 8 |
| Calf raise | 10 | 12 |
| Hip thrust | 5 | 1 |
| Face pull | 3 (none on cable) | 1 |
| Pullover | 5 | 5 |
| Smith machine | 6 | 20 |

Both cover the core movements. Equipment counts:

- wger (English entries): dumbbell 156, cable machine 109, barbell 81, bodyweight 295, plus bench, SZ-bar, kettlebell, bands. It has no separate "machine" equipment tag; machine exercises (leg press, pec deck, hack squat) exist but are not tagged as such.
- free-exercise-db: barbell 170, dumbbell 123, cable 81, machine 68, body only 114, and others. 584 of 880 are category "strength"; the rest are stretching, plyometrics, Olympic lifts, strongman and cardio.

## Candidate details

### wger

- **What**: the exercise database behind the self-hosted wger app. Read it from the public REST API at `https://wger.de/api/v2/exerciseinfo/?limit=1000` (one call, about 7 MB of JSON). Each exercise has a UUID, category, `muscles`, `muscles_secondary`, `equipment`, `images`, `videos`, `translations` (name and description per language), `variation_group`, `license` and `license_author`. Source: live API response.
- **License**:
  - App code is AGPL-3.0, but we do not use the code, only the data. The README says: "Exercise/Ingredient Data: Creative Commons (see individual entries)". Source: [wger README](https://github.com/wger-project/wger/blob/master/README.md#license).
  - The docs say the initial exercise data is "additionally" CC-BY-SA 3.0. Source: [wger docs index.rst](https://github.com/wger-project/docs/blob/master/docs/index.rst).
  - Per entry today: 823 CC-BY-SA 4, 132 CC-BY-SA 3, 26 CC0. Source: live API.
  - Each image has its own `license`, `license_author`, `license_author_url`, `license_derivative_source_url` and an `is_ai_generated` flag. Of 402 images: 308 CC-BY-SA 4, 88 CC-BY-SA 3, 6 CC0. 298 name an author; 46 are marked AI-generated. Source: live API and [`/api/v2/license/`](https://wger.de/api/v2/license/?format=json).
  - The muscle diagram SVGs (front/back body) come from Wikimedia Commons, CC BY-SA 3.0, by User:Termininja. Sources: [wger SOURCES file](https://github.com/wger-project/wger/blob/master/wger/core/static/images/muscles/SOURCES), [Commons: Muscular_system.svg](https://commons.wikimedia.org/wiki/File:Muscular_system.svg).
- **What CC-BY-SA means for us**: we must show attribution (author, license, link) for each seeded Exercise and image, and if we redistribute a modified copy of the data, that copy must also be CC-BY-SA. It does not change the license of our app code. Plain-language note, not legal advice. Source: [CC BY-SA 4.0 deed](https://creativecommons.org/licenses/by-sa/4.0/).
- **Data quality**: mixed, because users contribute. 38 entries contain "(Custom)" in the name; some names are odd ("Face pulls with yellow/green band", "Calf raises, left leg"). 160 exercises have no primary muscle. The muscle list is coarse: Shoulders, Biceps, Hamstrings, Brachialis, Calves, Glutes, Lats, Obliquus externus abdominis, Chest, Quads, Abs, Serratus anterior, Soleus, Trapezius, Triceps. It has no forearms, lower back, mid back, adductors or abductors. Plus: 613 exercises have a `variation_group`, and names come in many languages.
- **Images**: about 30% coverage (290 of 981). Styles vary (photo, line drawing, etc.).
- **Maintenance**: very active. Commits on 2026-12-04; releases 2.6 (Jun 2026) and 2.7 (Sep 2026). The project has a `sync-exercises` command for its own self-hosted instances. Source: [wger docs: sync data](https://github.com/wger-project/docs/blob/master/docs/administration/sync-data.rst).

### free-exercise-db (runner-up)

- **What**: 880 exercises, one JSON file per exercise plus a combined `dist/exercises.json`, validated against a JSON Schema. Fields: `id`, `name`, `force`, `level`, `mechanic`, `equipment`, `primaryMuscles`, `secondaryMuscles`, `instructions`, `category`, `images`. `force`, `mechanic` and `equipment` can be null. Source: [README](https://github.com/yuhonas/free-exercise-db/blob/main/README.md).
- **License**: the repo is marked Unlicense (public domain). It is a reworking of [wrkout/exercises.json](https://github.com/wrkout/exercises.json), also Unlicense.
- **Images are not free to use**:
  - The upstream author writes: "these have been scraped off the internet, therefore l do not own the copy right for these images and would advise against using them in comercial projects." Source: [exercises.json CONTRIBUTING.md](https://github.com/wrkout/exercises.json/blob/master/CONTRIBUTING.md#exercise-images).
  - The free-exercise-db owner: "I actually have no idea where the images are from or if they are royalty free so usage would be at your own risk." Source: [issue #2](https://github.com/yuhonas/free-exercise-db/issues/2).
  - Reverse image search points to bodybuilding.com, whose terms forbid reuse. Source: [exercises.json issue #305](https://github.com/wrkout/exercises.json/issues/305). Users in [free-exercise-db issue #13](https://github.com/yuhonas/free-exercise-db/issues/13) also see ExRx images; the owner suggests replacing them with placeholders but has not yet done so.
- **Instruction text**: the names follow bodybuilding.com's naming ("Barbell Bench Press - Medium Grip"), so the text may come from the same scrape. A commenter in issue #13 found no copying from ExRx, but nobody has checked against bodybuilding.com. Facts like name, muscles and equipment carry little copyright risk; prose instructions carry more. (Inference, not confirmed.)
- **Data quality**: best of the free sets. Consistent naming and fields; every exercise has primary muscles; 608 have secondary muscles; extra fields `force` (push/pull), `mechanic` (compound/isolation) and `level` are useful for a hypertrophy app. Muscle list (17): abdominals, abductors, adductors, biceps, calves, chest, forearms, glutes, hamstrings, lats, lower back, middle back, neck, quadriceps, shoulders, traps, triceps.
- **Maintenance**: small but alive (commits Aug, Sep and Dec 2026).

### ExerciseDB (ExerciseDB/exercisedb-api)

- Repo code is AGPL-3.0, but the data is a paid hosted service sold through RapidAPI, with "Pricing Plans" and separate "Terms of Use". Source: [README](https://github.com/ExerciseDB/exercisedb-api). Not suitable: a self-hosted open-source app cannot ship this data or images. (The Terms of Use page itself was not read; it is linked from the README.)

### exercises-dataset (hasaneyldrm/exercises-dataset)

- 1,324 exercises with GIFs. Data is MIT, but the media is "the property of Gym visual" and redistributed "with permission"; "cloning this repo is not a license". Source: [NOTICE.md](https://github.com/hasaneyldrm/exercises-dataset/blob/main/NOTICE.md). Not suitable for images; the MIT data alone is an option but offers nothing over the two above.

### Others checked

- [exercemus/exercises](https://github.com/exercemus/exercises): a merge of wger and exercises.json. The code is MIT but each exercise keeps its source license, and it inherits the scraped images. Last push Jul 2025. No gain over using wger directly.
- [longhaul-fitness/exercises](https://github.com/longhaul-fitness/exercises): MIT, small, no images.
- [wrkout/exercises.json](https://github.com/wrkout/exercises.json): upstream of free-exercise-db, same image problem, less active (last push Feb 2025).

## Import notes (for wger)

1. Fetch `exerciseinfo/?limit=1000` once at build time; keep the snapshot in the repo as a seed file so self-hosted instances do not depend on wger.de being up.
2. Filter: English name present, at least one primary muscle, not "(Custom)", category relevant to lifting. Hand-curate the result for the hypertrophy movements we care about.
3. Download the images we keep and host them ourselves (do not hotlink wger.de). Keep each image's license and author.
4. Keep `license`, `license_author` and the wger UUID on each seeded Exercise. Show attribution in the UI (for example on the Exercise detail screen and an "About / credits" page).
5. Map wger's 15 muscles to our own muscle-group list. If we want finer groups (forearms, lower/mid back), we can borrow the muscle tags from free-exercise-db by matching names, since tags are facts. Do not copy its images or instructions.
6. If wger lacks an image, show a muscle diagram (the CC BY-SA Wikimedia SVGs) instead of a photo.

## Keeping seeded Exercises apart from user-created ones

Any dataset works the same way here:

- Add a `source` column (`seed` or `user`) and a nullable `external_id` (wger UUID) on Exercise. User-created Exercises have `source = user` and no `external_id`.
- Re-running the seed upserts by `external_id` only, so it never touches user-created Exercises.
- If the user edits a seeded Exercise, either copy it into a user Exercise or mark it as edited so a re-seed does not overwrite it.
- Keep license and attribution fields only on seeded rows.

## Sources

- wger: [repo](https://github.com/wger-project/wger), [README license section](https://github.com/wger-project/wger/blob/master/README.md#license), [docs index (license)](https://github.com/wger-project/docs/blob/master/docs/index.rst), [API exerciseinfo](https://wger.de/api/v2/exerciseinfo/?format=json), [API licenses](https://wger.de/api/v2/license/?format=json), [API muscles](https://wger.de/api/v2/muscle/?format=json), [muscle SVG SOURCES](https://github.com/wger-project/wger/blob/master/wger/core/static/images/muscles/SOURCES)
- free-exercise-db: [repo and README](https://github.com/yuhonas/free-exercise-db), [dist/exercises.json](https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json), [issue #2](https://github.com/yuhonas/free-exercise-db/issues/2), [issue #13](https://github.com/yuhonas/free-exercise-db/issues/13)
- exercises.json: [CONTRIBUTING.md](https://github.com/wrkout/exercises.json/blob/master/CONTRIBUTING.md#exercise-images), [issue #305](https://github.com/wrkout/exercises.json/issues/305)
- ExerciseDB: [README](https://github.com/ExerciseDB/exercisedb-api)
- exercises-dataset: [NOTICE.md](https://github.com/hasaneyldrm/exercises-dataset/blob/main/NOTICE.md)
- exercemus: [README](https://github.com/exercemus/exercises)
- Wikimedia Commons: [Muscular_system.svg](https://commons.wikimedia.org/wiki/File:Muscular_system.svg), [Muscular_system-back.svg](https://commons.wikimedia.org/wiki/File:Muscular_system-back.svg)
- [CC BY-SA 4.0 deed](https://creativecommons.org/licenses/by-sa/4.0/)
