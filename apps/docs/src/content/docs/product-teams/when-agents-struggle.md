---
title: When agents struggle
description: Learn which journeys are going worse than they did, where runs stop, and what to change.
sidebar:
  order: 9
---

A journey that works on a good day is not the whole story. **Where agents struggle**, on the
Results page, shows which journeys are going worse than they used to, what kind of trouble it is,
and where in the journey it happens. Each sign of trouble comes with something to try.

Open a site, choose **Results**, and scroll to **Where agents struggle**.

## How to read the list

Each journey with runs in the period has one row, showing its **worst sign of trouble**:

- **Last 7 days** (or the period you chose): how often it happened, with the counts beside it,
  such as "25% (10 of 40)".
- **The 7 days before**: the same number for the same length of time straight before.
- **Change**: the difference between the two, in percentage points.

A journey is compared with itself, never with other journeys. A journey that always has some
declines is not news; a journey whose declines doubled is. The journey that got worse the most is
first. A journey with nothing earlier to compare is placed by how often the trouble happens now.

With fewer than 20 runs, you see counts only, such as "3 of 12 runs", and no change. A share of a
handful of runs says little.

**Who ran it** narrows the list to signed agents, agents that said so, likely agents or people.
That split is an estimate.

The numbers come from the same hourly count as the rest of Results, so they are about an hour
behind your site. A run that simply went quiet is counted as abandoned overnight.

## Open a journey

Choose **Open** on a row. You see:

- The definition of the sign of trouble, and its numbers now and before.
- A chart of it over time. A dashed line marks where most runs moved to another version, so you
  can see whether a change you published made it better or worse. A point with fewer than 20 runs
  is left out.
- **Where it happens**: the steps, with a count for each.
- **What to try**.
- **See the runs behind this**, when StepHook keeps traces for that kind of run. It takes you to
  the matching [runs that went wrong](/product-teams/results/#reading-a-failed-run).

Choose another **sign of trouble** to look at the same journey a different way, or a **version**
to look at one version's runs. The earlier numbers always cover every version, so a new version is
measured against how the journey did before it.

## The signs of trouble

These are the definitions StepHook uses, word for word.

### Errors

Runs that failed: a step could not be done on the page, so the run stopped with an error. Counted
out of all runs. It points to the step and the [kind of error](/product-teams/results/#not_found).

**What to try.** Open the step it names. An element that was not found usually means the marker is
missing on that page or the page changed: ask a developer to put the marker back.

### Loops

Runs in which the site refused a value at the same step more than twice. One or two refusals are a
normal correction and are not counted. Counted out of all runs. It points to the step. A run is
counted once, at the first step where it happened.

**What to try.** The agent keeps sending a value the page will not take. Say what the field accepts
in the action's description, or give the argument a stricter type or a list of choices, so the
first try is right.

### Abandonment

Runs that stopped part way with no error and no decline: the page was left, or nothing more
happened before the run went quiet. Counted out of all runs. It points to the step where the run
stopped, and says whether the run was left unfinished or only went quiet.

**What to try.** Look at the step where most runs stop. A wait that never ends points to the page
the journey waits for. A step that asks for something the agent does not have points to a missing
argument.

### Declined

Runs that ended because the person said no at a confirmation. Counted out of all runs. It points
to the confirmation step and its level.

**What to try.** People are surprised by what they are asked to approve. Make the action's
description say what will be asked and when, and check that the confirmation sits where a person
expects it.

### Off-path

Things done at a step while the run was at another step. This is a number of events for each run,
not a share of runs, so it can be more than one. It points to the step.

**What to try.** The page is being used in an order the journey does not describe. If the order
people really use is different, change the steps to match it or add a branch.

### Wrong outcome

Runs that completed every step and then did not meet the goal: the goal was checked and failed.
Counted out of all runs. It has no one place.

**What to try.** The steps pass but the result is not what the journey is for. Check that the goal
still describes success on the page, and that the last step submits what the earlier steps filled.

### Workaround

Runs that met the goal without completing the steps. Often the person finished by hand after the
agent stopped. That is not a failure of the person: it shows where the journey let them down.
Counted out of all runs. It has no one place.

**What to try.** Compare with errors and abandonment on the same journey: the step where runs stop
is where people take over. Fix that step, or add the path people take as a branch.

### Partial fills

Runs started from a link that left an argument out or sent one the journey could not use, out of
all runs started from a link. It points to the argument, and whether it was missing or not usable.

**What to try.** Agents are building the link wrongly. Make the argument names and descriptions
clearer, and check what your [brief](/product-teams/write-a-brief/) and `llms.txt` tell agents to
send.

### Missing journeys

Links that named a journey the site does not have, or has turned off. This is a count for the
whole site, with the names asked for most: there is nothing to divide it by.

**What to try.** Agents are asking for something you do not offer under that name. If it is a real
need, build the journey or turn it back on. If it is an old name, fix the place that still links
to it.

## What it does not do

- It does not change anything for you. Every suggestion is for a person to weigh.
- It does not record what anyone typed or saw. The signs are worked out from which steps ran and
  how each run ended.
- It does not count a journey that was started again on the same page visit as a loop yet.
