# One source of truth

This guide is for repositories that keep a product model and permanent specs, from OpenSpec or Spec Kit. It explains how to keep only the model, and how to retire the specs you have without losing what they know.

It is optional. ProductShape works beside permanent specs, and nothing turns this mode on for you.

## Why

A spec and the product model describe the same behaviour. They start equal and grow apart, because a change can update one and forget the other. Nobody notices until somebody reads both.

Citations tell you when the model changed under a spec. They cannot tell you that the spec and the model never said the same.

Specs are still useful. They help people and agents to understand an issue, divide it and build it. In this mode a spec does that work as a draft, and it is deleted when the work ends.

## What you need first

- A product model that covers what your specs describe, at least for the area where you start. If you have none, [recover one](brownfield.md) first. The mode refuses to start with an empty model.
- ProductShape 0.32 or later for every developer and every CI job. Earlier versions reject the new setting as invalid configuration.

## See what you have

```bash
prodshape specs status
```

It counts specs, scenarios, specs without a citation and recorded differences, and groups the specs by the first word of their names. `--all` lists every spec.

## Turn the mode on

```bash
prodshape specs enable --dry-run
prodshape specs enable
```

This sets `extensions.prodshape.specs.single-source` to `true` and writes the specs you have today to `.product/specs.yaml`. If you installed the OpenSpec or Spec Kit integration, its guidance changes too: agents take new behaviour to a Product Change first, and delete the draft at the end.

If you prefer to keep your specs, set `single-source` to `false`. The notice goes away and nothing is checked.

## Add the check to CI

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npx prodshape specs check --base origin/${{ github.base_ref }}
```

To block a merge, make this job a required check in your repository settings.

| The check fails when | What to do |
| --- | --- |
| There is a permanent spec that is not in the list | Put the behaviour in the product model |
| The text of a listed spec changed | Restore the spec and change the model |
| Every task of a change is done and its spec is still there | Move what is worth keeping, and delete it |
| The list grew compared with the target branch | Take the new entry out |
| A listed spec no longer exists | Delete its entry, or restore the spec if nobody checked it |

Citations, scope declarations and drift markers can change in a listed spec, because they follow the model. Product Changes hosted in OpenSpec or Spec Kit and archived changes are not specs for this check.

Two things it cannot see. A change without a task list never counts as finished. A finished change that you archive is treated as history.

## Retire one spec at a time

Ask your agent for one spec by name:

```text
/product:retire-spec lists
```

Without a name, it proposes one and asks. It never works on several, because nobody can review hundreds of specs at once.

The spec is divided into parts: one for each scenario, one for the text of each requirement, and one for the rest. Each part ends in one place.

| Part of the spec | Where it goes |
| --- | --- |
| Behaviour that the model already says | The model, with a test that cites it |
| Behaviour that only the spec says | The model, through a Product Change |
| A technical decision, or a rule of an external standard | The architecture, or the document that owns it |
| Something not built, or a defect | An issue |
| Something outdated, or a repetition | Nowhere, with the reason |

You can do it by hand with the same commands:

```bash
prodshape specs next                       # which one to take, and why
prodshape specs show lists --pending       # what is left
prodshape specs show lists --part "R3.*"   # the text of one requirement
prodshape specs record lists --part R3.S1 --as model --ref FR-LISTS-ADD --test tests/lists.test.ts
prodshape specs record lists --part T --as dropped --reason "Notes about the migration of 2025"
prodshape specs remove lists --dry-run     # the table for the pull request
prodshape specs remove lists
```

Progress is saved in `.product/spec-retirement/`, one file for each spec. Commit it, and another person can continue. If the text of a part changes, that part is pending again.

If your repository checks the format of YAML files, leave `.product/spec-retirement/` out of that check.

`remove` refuses while a part is pending or while Git does not hold the current text. It prints where each part went, so that a reviewer can read that list instead of the spec.

## When you have hundreds of specs

Sort them before the detailed work. It takes one short read of each spec, and it often shows that many are not about the product.

```bash
prodshape specs sort commit-hooks repo-structure --as engineering
prodshape specs sort old-login --as obsolete --reason "Replaced by single sign-on in 2025"
```

A spec sorted as engineering, duplicate or obsolete can be settled in one step with `specs record <name> --all-pending`. A product spec cannot.

## What to expect

Comparing two texts finds few problems. Most defects appear when a test has to check every outcome of a behaviour, so plan time for tests and for fixes, not only for reading.

ProductShape retired its own specs this way before it released the mode. [Retiring our specs](retiring-our-specs.md) shows the state before and after, what we found and what it cost.
