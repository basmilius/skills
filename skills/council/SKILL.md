---
name: council
description: >-
  Bring in a council of delegates from different providers, each delegated as
  a Ruimte task, to review or give feedback on the work. By default the council
  is the newest GPT Astra and the newest Gemini Neon; the prompt can name other
  members. Collects their findings and scores, fixes what holds up and runs
  fresh rounds (at most three) until every delegate is satisfied. Use when the user says
  "council" or asks for a council review, a second opinion from several models,
  or a review by models of different providers together.
argument-hint: "[member models] [request]"
license: MIT
---

# Council

Delegates from different providers review the work, you weigh what they find,
fix what holds up, and run another round until they are satisfied. You stay the
owner of the work and of its scope.

## 1. Prepare the work

Before an audit, address outstanding PR comments, fix known issues and run the
relevant checks. Give the council the updated implementation; do not defer
known fixes until the reviews return. If the user wants to discard the
implementation and explore new ideas, skip fixes to code that will be replaced.

## 2. Pick the members

By default the council has two members:

| Provider (`cli`) | Pick |
| --- | --- |
| `codex` | The newest GPT Astra |
| `antigravity` | The newest Gemini Neon |

The user's prompt overrides this. Members it names replace the defaults
entirely ("council with Fable and Argon" is a council of those two). A prompt
that adds to the council ("council plus Argon", "also ask Grok") keeps the
defaults and adds the named members. A named provider without a model gets
its newest flagship. Ask when the prompt leaves unclear whether it replaces
or adds.

Resolve every member to a model id from `guide` topic `models` at the time you
run the skill; never copy ids from an earlier run. Set `effort` to `high`
where the model offers it and leave it out where it does not, unless the
prompt names another effort.

If a provider has no usable model, or a named member is unavailable, report
that and stop. Do not substitute another provider or model.

## 3. Start a round

Delegate one task per member: one `agent_start` call per member in the same
turn, so the delegates run in parallel. Every round starts new agents; never
give a delegate of an earlier round the next one with `task_new`, because it
defends what it already said. Each call gets:

- `cli`: the member's provider
- `model` and `effort`: from step 2
- `task`: `Council round <n>: <model display name>`; the task's result returns
  to this chat and wakes you
- `prompt`: the brief below
- leave `mode` and `view` out unless the user asks for them

Each `prompt` holds the request and the context the delegate needs: the goal,
the branch or files, the PR when there is one, the checks you ran and what you
already ruled out. Point at files and the diff (`git diff main...HEAD`) instead
of pasting them; the delegate can read them itself.

Keep the score out of the prompt: no target score, no score of an earlier round
or another delegate, no question what a higher score would take, and no mention
that this is the last round. A delegate that knows the target scores toward it.

For review or feedback, state in the prompt that the work is read-only: no
edits, no commits, no comments on the PR. Read-only does not mean `supervised`
mode; the instruction in the prompt is the boundary. Do not edit the files
yourself while a round runs.

For a review of a change, resolve the base commit yourself: the output of
`git merge-base origin/<target branch> HEAD`, or `HEAD` when the change is only
uncommitted work on the target branch. Put this in every prompt, in every
round, with the commit filled in:

```text
Report every finding that holds up, with no maximum, in three lists.

Introduced: the harm can happen now and could not happen at <base>. Give file,
line, severity, likelihood, a concrete failure scenario, the change you propose,
whether it blocks the merge, and what the code at <base> did instead.
Pre-existing: the harm could already happen at <base>, by the same or another
route. Give file, line, severity, likelihood, the scenario and the old route.
Theoretical: the harm cannot happen in real use, whatever its origin. One line
each: the file, the harm and what would have to change before it can happen.

Decide first whether a finding can happen at all. Search the callers and trace
the steps that lead there in the product as it is; do not judge by feel. The
likelihood is one of two:
- Likely: someone meets it in normal use. Name the screen or entry point and
  the steps.
- Rare: it takes an unusual but possible situation. Name that situation.
A finding is theoretical when no current caller or real sequence of events
reaches it, when only a synthetic test does, or when someone first has to use
the code in a way it is not meant for. An anti-pattern without a real failure
is theoretical too. Input an attacker can send is a real sequence of events.

Decide the origin by tracing the old behavior with `git show <base>:<path>`,
not by which lines the diff touches. Moved code, a problem that is easier to
reach now and a problem this change fixes only in part are pre-existing. Harm
the change was asked to fix counts as introduced while it remains. Compare
with <base>, never with an earlier commit of the branch.

End with a score out of 10 for the change and whether you are satisfied. Both
rest on the introduced list alone. A pre-existing or theoretical problem never
lowers the score and never blocks the merge, however severe it is.
```

A review of existing code without a change has no base. Leave the origin out,
keep the likelihood and the theoretical list, and score the code as it stands.

End your turn after delegating; do not poll. Each delegate wakes you when its
task completes. Wait until every member has reported before you weigh anything.

## 4. Weigh the results

Collect the responses and summarize:

- the introduced findings that hold up, deduplicated across delegates
- the pre-existing findings that hold up, as a separate list
- the theoretical findings, in one line each
- the points where delegates disagree, with your judgment
- the findings you reject, with the reason
- the recommended next steps

Check a finding against the code before you accept it, its origin against the
base commit, and its likelihood against the callers and the other side of the
call, such as the server that answers it. A delegate's confidence is no
evidence, and neither is the list it put the finding in. A correct reading of
the code is not enough: name how someone runs into the problem, or move the
finding to theoretical. This goes both ways; a theoretical finding with a real
route moves back.

When a finding listed as introduced turns out to be pre-existing or theoretical,
the score that counted it is wrong. Send that delegate a follow-up in its own
context (`task_new`) with your evidence, and ask it to sort its findings again
and give a revised score. The revised score replaces the first one, and the
follow-up is not a new round. Never correct a score yourself.

## 5. Fix and run another round

Fix the introduced findings you agree with, run the relevant checks and start a
fresh round with new agents for the same members. Its prompts name what changed
since the previous round, which earlier findings you rejected and why, and which
are already listed as pre-existing or theoretical, so delegates do not raise
them again without new arguments.

Do not fix theoretical findings, and add no guard or test for them. The extra
code is a cost and solves nothing anyone meets.

Leave pre-existing problems alone in this change, also when the fix looks small,
unless the user asks for it. Such a fix is new behavior nobody requested, and
the next round finds its regressions. When a finding comes from a fix of an
earlier round, first consider taking that fix back instead of adding another on
top.

Each full review pass counts as one round. Continue until all delegates are
satisfied with the outcome. Stop after three rounds, or earlier when a round
brings no new introduced findings that hold up; report what is still open and
ask the user whether another round should follow.

Repeated reviews tend to grow the scope. Hold it to the original request. A
finding outside that request goes into the summary as a follow-up, not into the
change.

## 6. Report

For a code review, record each delegate's score per round. A delegate that
gives no score gets `no score`; never invent one.

If the work ends in a pull request, put the results in the PR description,
before the model and harness line at the end. If the PR is open, edit the
description; do not post a comment for this.

```markdown
## Council review

Rounds: 2

| Delegate | Round 1 | Round 2 |
| --- | --- | --- |
| GPT-6.3 Astra | 7/10 | 9/10 |
| Gemini 4 Neon | 8/10 | 10/10 |
```

Without a PR, put the same table in the final reply only.

List the pre-existing findings that hold up in the final reply, apart from the
scores, each with file, line, severity, likelihood and scenario. Offer to create
issues for them, and create them only when the user says so. Search the open
issues first, so a known problem does not get a second one. Theoretical findings
get one line each in the reply and never an issue.

## Outside Ruimte

Without Ruimte's `agent_start`, use the harness's own subagent tools to start
one delegate per model in parallel. The rest of the skill stays the same,
including the rule to report rather than substitute a missing member.
