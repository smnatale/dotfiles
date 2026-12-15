# symlink config files
stow:
    stow -R ghostty git lazygit nvim ripgrep zsh rex worktrunk -t $HOME
    # no folding: link config files only, so claude's runtime state stays out of the repo
    mkdir -p ~/.claude ~/.claude-work
    stow -R --no-folding --ignore='^mods$' -d claude -t ~/.claude .claude
    stow -R --no-folding --ignore='^mods$' -d claude -t ~/.claude-work .claude

# apply macos settings
macos:
    #!/usr/bin/env bash
    set -euo pipefail
    # hyper+1..5 switches to desktop 1..5 (hotkey ids 118..122, mask = cmd+ctrl+opt+shift)
    keycodes=(18 19 20 21 23)
    for i in 0 1 2 3 4; do
        defaults write com.apple.symbolichotkeys AppleSymbolicHotKeys -dict-add $((118 + i)) \
            "<dict><key>enabled</key><true/><key>value</key><dict><key>type</key><string>standard</string><key>parameters</key><array><integer>$((49 + i))</integer><integer>${keycodes[i]}</integer><integer>1966080</integer></array></dict></dict>"
    done
    # keep desktop order fixed so the numbers stay stable
    defaults write com.apple.dock mru-spaces -bool false
    /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings -u
    killall Dock
