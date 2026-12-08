#!/usr/bin/env bash
# PreToolUse hook: stop Claude from editing secret files and the lock file.
# Exit code 2 blocks the edit and shows the message to Claude.
path=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);process.stdout.write((j.tool_input&&(j.tool_input.file_path||j.tool_input.notebook_path))||"")}catch{}})')
name=$(basename "$path")
case "$name" in
  .env.example) exit 0 ;;
  .env|.env.*)
    echo "Blocked: $name holds secret keys. Ask the person to change it themselves." >&2; exit 2 ;;
  package-lock.json)
    echo "Blocked: package-lock.json is written by npm. Run npm install instead of editing it." >&2; exit 2 ;;
esac
exit 0
