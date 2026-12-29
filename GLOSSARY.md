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

**Exercise Note**:
Your lasting note about an **Exercise**, such as a machine setting or a cue. There is one for each Exercise, the same in every **Program**.
_Avoid_: Prescription Note, Program Note, sticky note, pinned note

**Timed Exercise**:
An **Exercise** measured in seconds held, not in reps, such as a plank.
_Avoid_: Duration exercise, hold, isometric

**Equipment**:
What an **Exercise** is done with, such as a barbell, a dumbbell or a cable.
_Avoid_: Gear, implement, machine (as the general word)

**Muscle**:
A muscle, or a part of one, that an **Exercise** can target, such as "Side delts". It belongs to one **Muscle Group**.
_Avoid_: Target, muscle head

**Muscle Group**:
A body area that groups **Muscles**, such as Chest, Back or Legs.
_Avoid_: Region, body part

**Prescription**:
The planned target for one **Exercise** on a **Workout Day**: a fixed number of **Sets** and a **Rep Range** (or a **Time Range** for a **Timed Exercise**).
_Avoid_: Target, slot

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
One week of a **Cycle**. It holds a set number of **Cycle Days**. It is not tied to calendar dates.
_Avoid_: Week, calendar week, microcycle

**Cycle Day**:
One numbered place in a **Cycle Week**, filled by a **Workout Day** from the **Rotation**. It is open, next, done or skipped. The same Workout Day can fill several Cycle Days.
_Avoid_: Workout Day (for one place in a Cycle Week), slot, training day

**Archived**:
An **Exercise** or **Program** hidden from picking but kept, because a **Program** or **Workout Session** uses it. Unlike a deleted one, you can still see it and restore it. Something unused is deleted instead.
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
One performed effort of an **Exercise** within a **Lifting Session**: an optional weight and the reps done (or the seconds held, for a **Timed Exercise**). With no weight it is bodyweight only.
_Avoid_: Entry, rep

**Planned Exercise**:
The copy of one **Prescription** in a **Lifting Session** or a skipped **Cycle Day**. It keeps the **Rep Range** or **Time Range** that its **Sets** were logged at, also after the Prescription changes.
_Avoid_: Copied prescription, slot

**Lifting Session Note**:
A note on one **Exercise** in one **Lifting Session**, such as "felt easy, go heavier". It shows once more the next time, with that Exercise's **Sets** from last time. The app calls it "Session Note".
_Avoid_: Exercise Note, Set note, workout note

**Swap**:
Doing a different **Exercise** from the one planned on the **Workout Day**, during a **Lifting Session**. It applies to that Lifting Session only, or to the Workout Day from then on.
_Avoid_: Substitute, replace

## App

**Owner**:
The one person FitAlly is for.
_Avoid_: User, admin, allowed account

**Page**:
One full screen of FitAlly, such as the Home page or the History page.
_Avoid_: Section, screen, view

**Device**:
A phone, laptop or other browser where FitAlly runs.
_Avoid_: Phone, client, browser

**Auth Session**:
The time the **Owner** stays signed in on one **Device**. It is not a **Workout Session**.
_Avoid_: Session, login, log in

**Sync Engine**:
The code that stores records on a **Device**, logs every change to a record, sends and receives those changes through the server, and resolves conflicts when two **Devices** change the same record.
