# imageview

Shows the images you paste as thumbnails above the prompt, instead of bare `[Image #n]` tags. Ported from [jarrodwatts/claude-image-view](https://github.com/jarrodwatts/claude-image-view) (MIT), keeping only the real-picture path.

- Thumbnails appear as soon as you paste, keep their shape, and shrink to fit the space above the prompt. Any that don't fit become `+N`.
- The row clears when the prompt is sent or the tags are deleted.
- Pastes other than PNG are converted once with macOS's `sips`.

Claude Code decides whether a terminal draws pictures: kitty and Ghostty do, nothing inside tmux or screen does. Elsewhere, set `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1` if the terminal speaks the kitty graphics protocol with Unicode placeholders (Rex should, being built on Ghostty). Without pictures, each tile shows its `[Image #n]` tag dimmed.

## Install

```
/plugin install imageview --marketplace smnatale/claude-mods
```
