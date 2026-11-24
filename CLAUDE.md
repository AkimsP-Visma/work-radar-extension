<!-- visma-openspec:begin -->
## OpenSpec conventions (mandatory)

This repo uses the Visma OpenSpec conventions. Before planning or making any code change in this
repo, load the `visma-openspec:openspec-conventions` skill and follow it; it decides whether the
change needs a spec. This is required, not optional.

If that skill isn't available (it's missing from your skill list, or loading it fails with
`Unknown skill`), the `visma-openspec` plugin from the visma-plugins marketplace isn't installed.
Don't plan or make the change. Tell the user to run `/plugin install visma-openspec@visma-plugins`
and start a new session, then wait, unless they tell you to proceed without it. A working
`openspec` CLI doesn't prove the plugin is installed: a schema left by an earlier install keeps it
working after the plugin is removed.
<!-- visma-openspec:end -->
