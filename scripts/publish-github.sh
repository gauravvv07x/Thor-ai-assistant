#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${1:-Thor ai assistant}"
APK="public/downloads/thor.apk"

if [ -z "${GH_TOKEN:-}" ]; then
  echo "GH_TOKEN is not set." >&2
  exit 1
fi

OWNER="$(gh api user --jq .login)"
echo "Authenticated as $OWNER"

if gh repo view "$OWNER/$REPO_NAME" >/dev/null 2>&1; then
  echo "Repo already exists: $OWNER/$REPO_NAME"
else
  gh repo create "$REPO_NAME" --private --description "Thor AI Assistant — voice assistant for web and Android" --confirm
fi

git remote remove origin >/dev/null 2>&1 || true
git remote add origin "https://github.com/$OWNER/$REPO_NAME.git"
git branch -M master
git push -u origin master

RAW="https://github.com/$OWNER/$REPO_NAME/raw/master/$APK"
python3 - "$RAW" <<'PY'
import sys, re
raw = sys.argv[1]
p = "README.md"
s = open(p).read()
s = re.sub(r"\[Download thor\.apk\]\([^)]*\)", f"[Download thor.apk]({raw})", s)
s = s.replace("./public/downloads/thor.apk", raw)
open(p, "w").write(s)
PY

git add README.md
git -c user.name="Ideavo AI" -c user.email="bot@ideavo.ai" commit -q -m "Point APK download to raw GitHub link" || true
git push origin master

gh release create "v1.0.0" "$APK#thor.apk" \
  --title "Thor v1.0.0" \
  --notes "Debug APK for Thor. Install on Android 6.0+." || true

echo "Done: https://github.com/$OWNER/$REPO_NAME"
