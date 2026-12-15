# config directories
export RIPGREP_CONFIG_PATH="$HOME/.config/ripgrep/.ripgreprc"
export PATH="/Applications/love.app/Contents/MacOS:$PATH"

# deja overrides
export DEJA_ACCEPT_KEY=
export DEJA_CYCLE_KEY=^N
export DEJA_CYCLE_FUZZY_KEY=
export DEJA_CYCLE_FUZZY_BACK_KEY=
export DEJA_TOGGLE_EMPTY_KEY=

# fzf overrides
export FZF_DEFAULT_OPTS='
  --layout=reverse
  --color=fg:#9399b2,hl:#f5e0dc
	--color=fg+:#cdd6f4,bg+:#313244,hl+:#f5e0dc
	--color=border:#45475a,header:#94e2d5,gutter:#1e1e2e
	--color=spinner:#f9e2af,info:#74c7ec
	--color=pointer:#cba6f7,marker:#f38ba8,prompt:#9399b2
'

# editor
export EDITOR="nvim"
export VISUAL="nvim"

# color scheme
export BAT_THEME="Catppuccin Mocha"

# claude code: draw pictures in rex (ghostty-based, not detected by name)
[[ $TERM_PROGRAM == rex ]] && export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1

# claude code: load mods from wherever dots is cloned (this file links into dots/zsh/.config/zsh)
dots=${${(%):-%x}:A:h:h:h:h}
export CLAUDE_CODE_PLUGIN_DIRS="$dots/claude/.claude/mods/readable:$dots/claude/.claude/mods/imageview"
unset dots
