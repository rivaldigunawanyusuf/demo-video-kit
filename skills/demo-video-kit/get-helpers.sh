#!/usr/bin/env bash
# Downloads the helper skills for the clipping track, at fixed versions, into this kit's own cache folder.
# They are not copied into this repository and not listed as skills, so they cost nothing until they are read.
#   bash get-helpers.sh          download what is missing, then print where everything is
# To update one: change its commit below, read what changed, run this again.
set -euo pipefail
HOME_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/demo-video-kit/skills"
command -v git >/dev/null || { echo "STOP  git is missing"; exit 1; }

get() { # folder, repository, commit, then the paths to keep
  local dir="$HOME_DIR/$1" repo="$2" commit="$3"; shift 3
  if [ "$(cat "$dir/.commit" 2>/dev/null)" != "$commit" ]; then
    local new="$dir.new"; rm -rf "$new"; mkdir -p "$new"
    git -C "$new" init -q
    git -C "$new" remote add origin "https://github.com/$repo"
    git -C "$new" sparse-checkout set --no-cone "$@"
    git -C "$new" -c core.hooksPath=/dev/null fetch -q --depth 1 --filter=blob:none origin "$commit"
    git -C "$new" -c core.hooksPath=/dev/null checkout -q FETCH_HEAD
    rm -rf "$new/.git" "$dir"; echo "$commit" > "$new/.commit"; mv "$new" "$dir"
  fi
}

get ffmpeg-skill kajisho5/ffmpeg-skill 1613a319640d3c7795ead88772e50317bb980723 /SKILL.md /LICENSE /scripts/ /references/ /templates/
get remotion remotion-dev/skills 2d814248b8204fd4ee081ec67a8d334f020a3b88 /skills/remotion-captions/ /skills/remotion-best-practices/

for f in ffmpeg-skill/SKILL.md remotion/skills/remotion-captions/SKILL.md remotion/skills/remotion-best-practices/SKILL.md; do
  [ -s "$HOME_DIR/$f" ] || { echo "STOP  $f did not arrive"; exit 1; }
  echo "$HOME_DIR/$f"
done
