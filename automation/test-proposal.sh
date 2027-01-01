set -eu
git(){
 case "$1" in
 show) if [ "$2" = 'HEAD:build/ds-snapshot.json' ] && [ "$TRIAL" != 'merged' ];then cat "$RUNNER_TEMP/previous-snapshot.json";else cat build/ds-snapshot.json;fi;;
 config|switch|add|commit|push|fetch) :;;
 *) exit 21;;
 esac
}
gh(){
 case "$1" in
 auth) :;;
 api) if [ "$TRIAL" = 'duplicate' ];then echo figma/auto-20270101-180000;fi;;
 pr) echo 'proposal' >> "$GITHUB_STEP_SUMMARY";;
 workflow) echo 'checks' >> "$GITHUB_STEP_SUMMARY";;
 *) exit 22;;
 esac
}
source "$1"
