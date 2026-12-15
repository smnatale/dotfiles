# symlink config files
stow:
    stow -R ghostty git lazygit nvim ripgrep zsh rectangle rex worktrunk -t $HOME
    # no folding: link config files only, so claude's runtime state stays out of the repo
    mkdir -p ~/.claude ~/.claude-work
    stow -R --no-folding --ignore='^mods$' -d claude -t ~/.claude .claude
    stow -R --no-folding --ignore='^mods$' -d claude -t ~/.claude-work .claude
