# /product:retire-spec

Retire one permanent spec, so that the product model is the only description of its behaviour.

Use the `retire-spec` skill.

- The argument is one spec name, such as `lists` or `openspec:lists`. Without it, run `prodshape specs next`, say what it proposes and why, and wait for the user to confirm.
- Work through the parts of that spec: `prodshape specs show <name> --pending`, one requirement at a time. Compare each part with the model, the code and the tests.
- Record where each part went with `prodshape specs record`, and commit the progress. A part that stays in the model names a test that cites it.
- Ask the user about every contradiction and every product decision. New behaviour enters the model through a Product Change.
- When nothing is pending, show the result of `prodshape specs remove <name> --dry-run` and ask before you delete the spec. Never work on more than one spec in a run.
