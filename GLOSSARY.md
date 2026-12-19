# Training

Planning and logging training: the lifting plans you design and the sessions you actually perform.

## Planning

**Program**:
A lifting plan you design yourself, made of one or more **Workout Days**.
_Avoid_: Routine, workout plan, template, split

**Workout Day**:
One planned training day within a **Program**, made of **Prescriptions**.
_Avoid_: Program Day, day template, workout

**Rotation**:
The order of a **Program**'s **Workout Days**. It repeats across **Cycle Weeks**.
_Avoid_: Sequence, order

**Exercise**:
A lifting movement, such as "Barbell Bench Press". It works one primary **Muscle** and may work secondary **Muscles**. It is measured in reps, or in time when it is a **Timed Exercise**.
_Avoid_: Lift, movement, workout, custom exercise

**Timed Exercise**:
An **Exercise** measured in seconds held, not in reps, such as a plank.
_Avoid_: Duration exercise, hold, isometric

**Muscle**:
A muscle, or a part of one, that an **Exercise** can target, such as "Side delts". It belongs to one **Muscle Group**.
_Avoid_: Target, muscle head

**Muscle Group**:
A body area that groups **Muscles**, such as Chest, Back or Legs.
_Avoid_: Region, body part

**Prescription**:
The planned target for one **Exercise** on a **Workout Day**: a fixed number of **Sets** and a **Rep Range** (or a **Time Range** for a **Timed Exercise**). A **Workout Day** can hold several **Prescriptions** for the same **Exercise**.
_Avoid_: Planned exercise, target, slot

**Rep Range**:
The span of reps a **Prescription** targets, such as 8–10. A fixed target of 5 reps is the Rep Range 5–5.
_Avoid_: Rep target, rep scheme

**Time Range**:
The span of seconds a **Prescription** of a **Timed Exercise** targets, such as 30–45 s.
_Avoid_: Duration target, hold time

**Superset**:
A group of **Prescriptions** performed back-to-back.
_Avoid_: Circuit, giant set, group

**Cycle**:
One run of a **Program**, from its start to its end.
_Avoid_: Mesocycle, block, phase

**Cycle Week**:
One week of a **Cycle**. It holds a set number of **Workout Days**, taken in turn from the **Rotation**. It is not tied to calendar dates.
_Avoid_: Week, calendar week, microcycle

**Archived**:
An **Exercise** or **Program** hidden from picking but kept, because something refers to it. Unlike a deleted one, you can still see it and restore it. Something unused is deleted instead.
An **Exercise** or **Program** that is deleted on one **Device** while still being used on another also becomes Archived.
_Avoid_: Deleted, hidden, retired

## Logging

**Workout Session**:
Training you actually did on a given date. It is either a **Lifting Session** or a **Cardio Session**.
_Avoid_: Session, workout, training, log

**Lifting Session**:
A **Workout Session** where you lift weights. It is either a **Workout Day** from your **Program**, or a **Free Lifting Session**.
_Avoid_: Gym session, strength workout

**Free Lifting Session**:
A **Lifting Session** that is not a **Workout Day** from a **Program**. It is never part of a **Cycle**.
_Avoid_: Free lift, off-program session, ad-hoc session

**Cardio Session**:
A **Workout Session** of cardio, such as running or spinning. It is never part of a **Program**.
_Avoid_: Cardio workout, activity

**Set**:
One performed effort of an **Exercise** within a **Lifting Session**: an optional weight and the reps done (or the seconds held, for a **Timed Exercise**). With no weight it is bodyweight only; a negative weight is assistance.
_Avoid_: Entry, rep

**Swap**:
Doing a different **Exercise** from the one planned on the **Workout Day**, during a **Lifting Session**. It applies to that Lifting Session only, or to the Workout Day from then on.
_Avoid_: Substitute, replace

## App

**Owner**:
The one person FitAlly is for. Only the Owner can sign in to sync their data.
_Avoid_: User, admin, allowed account

**Page**:
One full screen of FitAlly, such as the Home page or the History page.
_Avoid_: Section, screen, view

**Device**:
A phone, laptop or other browser where FitAlly runs. Each Device keeps its own copy of the **Owner**'s data.
_Avoid_: Phone, client, browser

**Auth Session**:
The time the **Owner** stays signed in on one **Device**. It is not a **Workout Session**.
_Avoid_: Session, login, log in

**Sync Engine**:
The code that stores records on a **Device**, logs every change to a record, sends and receives those changes through the server, and resolves conflicts when two **Devices** change the same record.

## Testing

**Feature**:
A user-facing capability that one spec describes.
_Avoid_: Epic, story

**Feature File**:
One `.feature` file for one business rule, with its **Scenarios**. Its `Feature:` line names the business rule, not the **Feature**.
_Avoid_: Spec file, Gherkin file

**Scenario**:
One Given/When/Then example of a business rule.
_Avoid_: Test case, acceptance criterion

**Journey**:
One Playwright test that follows the **Owner** through a **Feature** in a real browser, to prove the parts are wired together. It is one per spec.
_Avoid_: User flow, E2E test, critical user journey
