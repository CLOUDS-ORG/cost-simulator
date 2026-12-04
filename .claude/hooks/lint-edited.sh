#!/usr/bin/env bash
# PostToolUse hook: run ESLint on the JS/TS file Claude just changed.
# Exit code 2 sends the lint errors back to Claude so it fixes them.
path=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);process.stdout.write((j.tool_input&&j.tool_input.file_path)||"")}catch{}})')
case "$path" in
  *.js|*.jsx|*.mjs|*.ts|*.tsx) ;;
  *) exit 0 ;;
esac
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -f "$path" ] || exit 0
[ -x node_modules/.bin/eslint ] || exit 0   # packages not installed: skip quietly
if ! out=$(node_modules/.bin/eslint --no-warn-ignored "$path" 2>&1); then
  echo "ESLint found problems in $path:" >&2
  echo "$out" >&2
  exit 2
fi
exit 0
