#!/bin/bash
# Compact status line: 5h · 7d │ ctx · cache  ...  branch · model, stretched to the terminal width
# Catppuccin Mocha foregrounds only; background stays the terminal's.
input=$(cat)

fg() { printf '\033[38;2;%d;%d;%dm' "0x${1:0:2}" "0x${1:2:2}" "0x${1:4:2}"; }
RESET=$'\033[0m'
MAUVE=$(fg cba6f7)
GREEN=$(fg a6e3a1)
YELLOW=$(fg f9e2af)
RED=$(fg f38ba8)
SUBTEXT=$(fg a6adc8)
OVERLAY=$(fg 6c7086)
SAPPHIRE=$(fg 74c7ec)
TEAL=$(fg 94e2d5)

# Label in subtext, percentage colored green/yellow/red by usage.
pct() {
  local n color
  n=$(printf '%.0f' "$2")
  if [ "$n" -ge 80 ]; then color=$RED
  elif [ "$n" -ge 50 ]; then color=$YELLOW
  else color=$GREEN; fi
  printf '%s%s %s%s%%%s' "$SUBTEXT" "$1" "$color" "$n" "$RESET"
}

# Time until an epoch-seconds moment: 3d4h, 2h14m, 9m. Fails if it has passed.
time_until() {
  local s=$(( ${1%.*} - $(date +%s) )) d h m
  [ "$s" -gt 0 ] || return 1
  d=$((s / 86400)) h=$((s % 86400 / 3600)) m=$((s % 3600 / 60))
  if [ "$d" -gt 0 ]; then printf '%dd%dh' "$d" "$h"
  elif [ "$h" -gt 0 ]; then printf '%dh%dm' "$h" "$m"
  else printf '%dm' "$m"; fi
}

# Time until a rate limit resets, in overlay. Silent if past.
until_reset() {
  local t
  t=$(time_until "$1") && printf ' %s(%s)%s' "$OVERLAY" "$t" "$RESET"
}

# Token count, short: 850, 45k, 1.2M.
tokens() {
  local n=${1%.*}
  if [ "$n" -ge 1000000 ]; then printf '%d.%dM' $((n / 1000000)) $((n % 1000000 / 100000))
  elif [ "$n" -ge 1000 ]; then printf '%dk' $((n / 1000))
  else printf '%d' "$n"; fi
}

# Join args with a separator (first arg), skipping empty ones.
join() {
  local sep=$1 out="" p
  shift
  for p in "$@"; do [ -n "$p" ] && out=${out:+$out$sep}$p; done
  printf '%s' "$out"
}

# Visible width in columns: colors stripped, multibyte characters counted once.
width() {
  local s
  s=$(printf '%s' "$1" | sed $'s/\033\\[[0-9;]*m//g')
  printf '%d' "${#s}"
}

# One jq call, one field per line.
{ read -r model; read -r five; read -r five_reset; read -r week; read -r week_reset; read -r ctx; read -r cached; read -r warm; read -r cache_expires; read -r recache; read -r dir; } < <(
  jq -r '
    .model.display_name,
    .rate_limits.five_hour.used_percentage,
    .rate_limits.five_hour.resets_at,
    .rate_limits.seven_day.used_percentage,
    .rate_limits.seven_day.resets_at,
    .context_window.used_percentage,
    .prompt_cache.caching_observed,
    .prompt_cache.warm,
    .prompt_cache.expires_at,
    .prompt_cache.recache_tokens_if_cold,
    (.workspace.current_dir // .cwd)
    | . // ""' <<< "$input")

model_seg="" five_seg="" five_rs="" week_seg="" week_rs="" ctx_seg="" cache_seg="" git_seg=""
[ -n "$model" ] && model_seg="${MAUVE}${model}${RESET}"
[ -n "$five" ] && five_seg=$(pct 5h "$five") && five_rs=${five_reset:+$(until_reset "$five_reset")}
[ -n "$week" ] && week_seg=$(pct 7d "$week") && week_rs=${week_reset:+$(until_reset "$week_reset")}
# Context, once it's past half full.
[ -n "$ctx" ] && [ "$(printf '%.0f' "$ctx")" -ge 50 ] && ctx_seg=$(pct ctx "$ctx")

# Prompt cache: time until it goes cold, or "cold" with the tokens the next message re-caches.
# Hidden until caching has been seen, while more than 10m is left, and when re-caching is under 20k.
if [ "$cached" = true ]; then
  if [ "$warm" = true ] && [ -n "$cache_expires" ] && t=$(time_until "$cache_expires"); then
    [ $(( ${cache_expires%.*} - $(date +%s) )) -lt 600 ] && cache_seg="${SUBTEXT}cache ${GREEN}${t}${RESET}"
  elif [ -z "$recache" ]; then
    cache_seg="${SUBTEXT}cache ${RED}cold${RESET}"
  elif [ "${recache%.*}" -ge 20000 ]; then
    cache_seg="${SUBTEXT}cache ${RED}cold${RESET} ${OVERLAY}($(tokens "$recache"))${RESET}"
  fi
fi

# Git status for the session dir, styled like the p10k prompt: branch ⇣1⇡2 *1 ~1 +1 !2 ?3
# (behind/ahead, stashes, conflicts, staged, unstaged, untracked).
# Silent outside a repo.
if [ -n "$dir" ] && [ -d "$dir" ]; then
  g=(git -C "$dir" --no-optional-locks)
  if status=$("${g[@]}" status --porcelain=v2 --branch 2>/dev/null); then
    branch="" oid="" ahead=0 behind=0 staged=0 unstaged=0 untracked=0 conflicted=0
    while read -r kind a b c _; do
      case "$kind" in
        '#') case "$a" in
               branch.head) branch=$b ;;
               branch.oid) oid=$b ;;
               branch.ab) ahead=${b#+} behind=${c#-} ;;
             esac ;;
        1|2) [ "${a:0:1}" != . ] && staged=$((staged + 1))
             [ "${a:1:1}" != . ] && unstaged=$((unstaged + 1)) ;;
        u) conflicted=$((conflicted + 1)) ;;
        '?') untracked=$((untracked + 1)) ;;
      esac
    done <<< "$status"
    [ "$branch" = "(detached)" ] && branch="@${oid:0:8}"
    stashes=$("${g[@]}" rev-list --walk-reflogs --count refs/stash 2>/dev/null)

    seg="${SAPPHIRE}${branch}"
    if [ "$behind" -gt 0 ] || [ "$ahead" -gt 0 ]; then
      seg+=" "
      [ "$behind" -gt 0 ] && seg+="⇣${behind}"
      [ "$ahead" -gt 0 ] && seg+="⇡${ahead}"
    fi
    [ "${stashes:-0}" -gt 0 ] && seg+=" *${stashes}"
    [ "$conflicted" -gt 0 ] && seg+=" ${RED}~${conflicted}"
    [ "$staged" -gt 0 ] && seg+=" ${YELLOW}+${staged}"
    [ "$unstaged" -gt 0 ] && seg+=" ${YELLOW}!${unstaged}"
    [ "$untracked" -gt 0 ] && seg+=" ${TEAL}?${untracked}"
    git_seg="${seg}${RESET}"
  fi
fi

# Usage on the left, git and model pinned right, stretched to the terminal width. Claude Code
# passes the width in COLUMNS and cuts lines within 4 columns of it, so stay inside that. If it
# doesn't fit, drop the reset times, then fall back to one joined line.
dot=" ${OVERLAY}·${RESET} "
bar=" ${OVERLAY}│${RESET} "
session=$(join "$dot" "$ctx_seg" "$cache_seg")
right=$(join "$dot" "$git_seg" "$model_seg")
max=$(( ${COLUMNS:-0} - 4 ))
for limits in "$(join "$dot" "$five_seg$five_rs" "$week_seg$week_rs")" "$(join "$dot" "$five_seg" "$week_seg")"; do
  left=$(join "$bar" "$limits" "$session")
  gap=$(( max - $(width "$left") - $(width "$right") ))
  [ "$gap" -ge 2 ] && break
done
if [ "$gap" -ge 2 ]; then
  printf '%s%*s%s\n' "$left" "$gap" "" "$right"
else
  printf '%s\n' "$(join "$bar" "$left" "$right")"
fi
