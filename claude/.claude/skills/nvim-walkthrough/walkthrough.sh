#!/usr/bin/env bash
# Sends a review walkthrough (JSON on stdin) to the Neovim open in this git repo,
# or opens one in a Rex tab when none is. Usage: walkthrough.sh < stops.json
set -euo pipefail
TMPDIR="${TMPDIR:-/tmp}"

here="$(cd "$(dirname "$0")" && pwd)"
lua="$here/walkthrough.lua"
root="$(git rev-parse --show-toplevel)"

# One file per repo, overwritten by the next walkthrough, so nothing piles up.
dir="${TMPDIR%/}/nvim-walkthrough"
mkdir -p "$dir"
json="$dir/$(printf '%s' "$root" | shasum | cut -c1-12).json"
jq -e --arg root "$root" '.root = $root' >"$json.tmp" || {
	echo "error: stdin is not valid JSON" >&2
	exit 1
}
mv "$json.tmp" "$json"

# A Vimscript single-quoted string: a ' inside is written ''.
vim_string() { printf "'%s'" "${1//\'/\'\'}"; }
expr="luaeval('dofile(_A[1]).load(_A[2])', [$(vim_string "$lua"), $(vim_string "$json")])"

# Neovim starts an RPC server by itself; find the one whose cwd is in this repo.
for sock in "${TMPDIR%/}"/nvim."$USER"/*/nvim.*.0; do
	[ -S "$sock" ] || continue
	cwd="$(timeout 2 nvim --server "$sock" --remote-expr 'getcwd()' 2>/dev/null)" || continue
	sock_root="$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null)" || continue
	[ "$sock_root" = "$root" ] || continue
	# Skip a Neovim with no screen attached, such as one left behind when its terminal closed.
	uis="$(timeout 2 nvim --server "$sock" --remote-expr 'luaeval("#vim.api.nvim_list_uis()")' 2>/dev/null)" || continue
	[ "$uis" -gt 0 ] 2>/dev/null || continue

	if ! result="$(timeout 5 nvim --server "$sock" --remote-expr "$expr" 2>&1)"; then
		echo "error: the Neovim at $sock did not answer: $result" >&2
		exit 1
	fi
	case "$result" in
	ok:*)
		echo "loaded ${result#ok:} stops into the Neovim at $sock"
		# Rex gives every terminal REX_BLOCK; Neovim inherits it, so we can bring its tab forward.
		block="$(timeout 2 nvim --server "$sock" --remote-expr '$REX_BLOCK' 2>/dev/null || true)"
		if [ -n "$block" ] && rex block focus "$block" >/dev/null 2>&1; then
			echo "focused its Rex tab"
		fi
		exit 0
		;;
	*)
		echo "error: ${result#error:}" >&2
		exit 1
		;;
	esac
done

# No Neovim open: start one in a Rex tab. rex falls back to the current session when -s is not given.
if ! command -v rex >/dev/null || ! rex window ls ${REX_SESSION:+-s "$REX_SESSION"} >/dev/null 2>&1; then
	echo "error: no Neovim is open in $root and Rex is not reachable, so none can be opened. Open nvim in the repo and run again." >&2
	exit 1
fi

# Check the stops first, so a bad one is reported here and not only inside the new Neovim.
check="$(nvim --headless --clean --cmd "lua io.stdout:write(dofile([==[$lua]==]).check([==[$json]==])) os.exit(0)" 2>&1)"
if [ "$check" != "ok" ]; then
	echo "error: ${check#error:}" >&2
	exit 1
fi

rex window new ${REX_SESSION:+-s "$REX_SESSION"} nvim -c "$root" --keep-open --json -- \
	nvim -c "lua local r = dofile([==[$lua]==]).load([==[$json]==]); if r:sub(1, 6) == 'error:' then vim.notify(r, vim.log.levels.ERROR) end" >/dev/null
echo "opened Neovim in a Rex tab named nvim with the walkthrough loaded"
