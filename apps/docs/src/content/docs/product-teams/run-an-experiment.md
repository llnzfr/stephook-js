---
title: Run an experiment
description: Try other wordings of an action's description, learn which one agents do better with, and keep the one you pick.
# Published with the Experiments page of the dashboard.
draft: true
sidebar:
  order: 9
---

An agent reads an action's description to decide whether to use it and what to give it. An
**experiment** tries other wordings against the one you have. Each visit gets one of them at random,
the results show how runs went with each, and you pick the text to keep.

## Who an experiment reaches

Experiments apply to agents that use the **WebMCP** action. WebMCP is still experimental, so expect
few runs, and expect an experiment to take a while.

Links and briefs always use the published text, whatever you try here. People who visit your site
see no difference at all.

Your site needs version 0.5.0 or later of the StepHook SDK. An older one ignores the experiment and
uses the published text. Ask your developers which version the site has.

## Before you start

- The journey needs an action description, and has to be offered through WebMCP. You turn that on
  in the [journey's settings](/product-teams/journey-settings/).
- Decide what you want to learn. "Agents start this and stop at the postcode, so say that it needs
  one" is a better start than three texts that say the same thing in other words. [Where agents
  struggle](/product-teams/when-agents-struggle/) is a good place to look.
- Decide how long you will let it run, and write it down.

## Set it up

You need to be an editor or an admin.

1. Open the site, choose **Experiments**, then **New experiment**.
2. Pick the journey. You see its current text.
3. Write the **description to try**, and choose **Make a draft**.
4. Add up to two more if you want. More descriptions mean fewer runs for each, so one is often best.
5. To try them on some agents only, list the names they give under **Which agents**. A name is what
   an agent says about itself. Many say nothing, and those keep the published text.
6. Choose **Start**, then publish the draft. Nothing changes on your site before you publish.

The action's **name** is the same in every description. Agents may have learned it, so an experiment
never changes it.

A description is held to the same rules as any other, and no two in an experiment can be the same.

A journey can have one running experiment at a time. While it runs you can't change its
descriptions, because runs with the old and the new words would be counted together. End it and start
another instead.

## Read the results

Open the experiment. For each description you see:

- **Runs**: how many runs came from visits that read it.
- **Completed** and **Goal met**: the same two facts as in
  [your results](/product-teams/results/), each as a range.
- **Compared with current text**: how much higher or lower each rate is, in percentage points.

Every rate is an **estimate**, so it is a range and never one number. "58% to 68%" means the true
rate is probably somewhere in there. The more runs, the narrower the range.

**Not enough runs yet** means a description has fewer than 20 runs. You see counts only, such as
"8 of 12", and no comparison. They say very little, so wait.

**No clear difference** means the runs so far don't tell the two texts apart. The new one could be
better or worse. That is an answer too: if it still says so when your time is up, the wording
probably isn't what holds agents back.

StepHook never names a winner. If you look every day and stop on the first good one, you will find
differences that aren't there. Keep to the time you decided on.

The numbers are refreshed every hour.

## End it

- **Keep** a description: the experiment ends, and that text becomes the journey's action
  description in the draft. You can keep the current text too.
- **Stop without a pick**: the experiment ends and the journey keeps the text it had.

Then publish. Until you do, visits still get one of the experiment's descriptions, and the page
reminds you.

The experiment stays in the list with its results, so you can look back at what you tried.

Going back to an earlier version of your site takes a running experiment off it too.

## What StepHook keeps about a visit

The SDK picks a description at random and keeps its ID in the browser tab until the tab closes, so
an agent reads the same words on every page. There is no cookie and nothing that names the visitor.
