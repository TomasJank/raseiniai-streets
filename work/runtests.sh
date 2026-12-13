#!/bin/sh
# Runs the suites one at a time against a built page, logs each, prints one line per suite.
# usage: sh work/runtests.sh page.html [suite ...]     (no suites named: every suite in ALL)
# Logs and shots go to work/testlogs/<page>_<time>/ (LOGS=dir to choose), the summary also to summary.txt there.
# The before/after suites need pages built without their step: built from HEAD's pipeline into work/build/bases/<tree>/
# on first use (20 s each), or taken from BASES=dir (the no_*.html and upto_*.html the cases below name).
# For a page built from uncommitted pipeline changes, build those bases from the same tree and pass BASES.
# One browser at a time (LESSONS.md rule 8): do not start a second copy.
W=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$W")
[ -f "$1" ] || { echo "usage: sh work/runtests.sh page.html [suite ...]"; exit 2; }
PAGE=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); shift
ALL="shopsigns wheels ground mhchars fixcar people steps climb fight3 hoops bldg1 bldg2 misc3 terrain2 fight2 fightvox yardprops floatwater doors carentry takepark swim water3 cars2 cars4 carpaint breakables nature pedbush gvidas gvpoker policehit fixshader perf3 trees3 bushes trees4 trees5 water4 edges grass2 kit start goals fun look2 jobs police2 crashsnd lmchurch lmsquare lmcivic lmstation lmvil2 lmvil3 lmmaxx lmpost lmshops lmpublic lmsport house5a maxima gvhouse aivhouse landmarks2 objects partywall parked2 housetypes slim houseshade tex talkrules"
LOGS=${LOGS:-$W/testlogs/$(basename "$PAGE" .html)_$(date +%m%d_%H%M)}; mkdir -p "$LOGS"
TREE=$(git -C "$R" rev-parse --short HEAD:pipeline); BASES=${BASES:-$W/build/bases/$TREE}
LIMIT=${LIMIT:-900}
# an idle Mac sleeps mid-run and the suite in progress stalls with it
command -v caffeinate >/dev/null && caffeinate -is -w $$ &

# base NAME STEP...: HEAD's chain without those steps; base NAME -upto STEP: HEAD's chain cut after STEP
base(){
  f=$BASES/$1.html; [ -s "$f" ] && return 0
  S=$BASES/snap; mkdir -p "$S/work/build"
  [ -d "$S/pipeline" ] || { git -C "$R" archive HEAD pipeline | tar -x -C "$S"
    ln -s "$R/research" "$R/refs" "$S/"; ln -s "$W/voice" "$S/work/"; ln -s "$W/build/v37.html" "$S/work/build/"; }
  n=$1; shift; cp "$S/pipeline/build.sh" "$S/pipeline/build_$n.sh"
  if [ "$1" = -upto ]; then sed -i '' "s/ $2 .*; do python3/ $2; do python3/" "$S/pipeline/build_$n.sh"
  else for s; do sed -i '' "s/ $s / /" "$S/pipeline/build_$n.sh"; done; fi
  sh "$S/pipeline/build_$n.sh" "$f" > "$LOGS/build_$n.log" 2>&1 || { rm -f "$f"; return 1; }
}
# older bases of other trees are 57 MB each
for d in "$W"/build/bases/*/; do [ "$d" = "$W/build/bases/$TREE/" ] || rm -rf "$d"; done

run(){
  t=$1; shift; s=$(date +%s)
  # macOS has no timeout(1): own process group, TERM then KILL at the limit
  perl -e '$t=shift;$p=fork;if(!$p){setpgrp(0,0);exec @ARGV;exit 127}$SIG{ALRM}=sub{$to=1;kill "TERM",-$p;sleep 5;kill "KILL",-$p};alarm $t;1 while waitpid($p,0)==-1&&$!{EINTR};exit($to?124:$?>>8||($?&127?125:0))' \
    "$LIMIT" node "$@" > "$LOGS/$t.log" 2>&1
  c=$?; awk -v t="$t" -v code=$c -v secs=$(($(date +%s)-s)) '
    function nm(x){sub(/ [\[{].*/,"",x);return length(x)>70?substr(x,1,70)"...":x}
    /^SKIP /{skip=skip "\n    " $0;next}
    /^[A-Za-z0-9_]+ \{"ok":(true|false)/{if($2~/^\{"ok":true/)bp++;else{bf++;bn=bn"; "$1}next}
    /^[A-Za-z0-9_]+ (ok|FAIL)( |$)/{if($2=="ok")bp++;else{bf++;bn=bn"; "$1}next}
    /^\{"check":"/{c=substr($0,11);k=index(c,"\",\"ok\":");if(substr(c,k+7,4)=="true")bp++;else{bf++;bn=bn"; "nm(substr(c,1,k-1))}next}
    /^PASS ./{ap++;next}
    # a closing "FAIL name name" line repeats checks already counted
    /^FAIL ./{for(i=2;i<=NF&&($i in seen);i++);if(i>NF)next;seen[$2];af++;an=an"; "nm(substr($0,6));next}
    NF{last=$0}
    END{if(bp+bf){p=bp;f=bf;n=bn}else{p=ap;f=af;n=an}
      v=code==124?"TIMEOUT":(f||code||last~/^FAIL/)?"FAIL":"PASS"
      printf "%-11s %-7s %3d pass %2d fail %4ds", t, v, p, f, secs
      if(f)printf "  %s", substr(n,3)
      else if(v!="PASS")printf "  exit %d: %s", code, substr(last,1,120)
      else if(!p)printf "  no checks, a report only"
      print skip}' "$LOGS/$t.log" | tee -a "$LOGS/summary.txt"
}
skip(){ printf "%-11s SKIP    %s\n" "$1" "$2" | tee -a "$LOGS/summary.txt"; }

for t in ${*:-$ALL}; do
  case $t in
  cars2|cars4) run $t "$W/test_$t.mjs" "$PAGE" "$LOGS/shots_$t/";;
  # these take their shots folder relative to work/
  doors|carentry|mhchars|people|fight2) run $t "$W/test_$t.mjs" "$PAGE" "$(perl -MFile::Spec -e 'print File::Spec->abs2rel(@ARGV)' "$LOGS/shots_$t" "$W")";;
  nature) run nature "$W/test_nature.mjs" "$PAGE" "$W/build/v88.html" "$LOGS/shots_nature";;
  water4) run water4 "$W/test_water4.mjs" "$PAGE" "$W/build/v86.html" "$LOGS/shots_water4";;
  grass2) base no_grass2 grass2 && run grass2 "$W/test_grass2.mjs" "$PAGE" "$BASES/no_grass2.html" "$LOGS/shots_grass2" || skip grass2 "no base: see build_no_grass2.log";;
  edges) base no_edges_grass2 edges grass2 && run edges "$W/test_edges.mjs" "$PAGE" "$BASES/no_edges_grass2.html" "$LOGS/shots_edges" || skip edges "no base: see build_no_edges_grass2.log";;
  housetypes) base no_housetypes housetypes && run housetypes "$W/test_housetypes.mjs" "$BASES/no_housetypes.html" "$PAGE" || skip housetypes "no base: see build_no_housetypes.log";;
  # the chain no longer builds without kit (yardprops needs its defDoor), so kit is tested where it was written: HEAD's
  # chain cut after kit against the chain cut before it. This does not test the page given.
  kit) base upto_kit -upto kit && base upto_perf2 -upto perf2 && run kit "$W/test_kit.mjs" "$BASES/upto_kit.html" "$BASES/upto_perf2.html" - || skip kit "no base: see build_upto_*.log";;
  # nor without slim, houseshade or tex: each runs on HEAD's chain cut after its step against the chain cut just before it,
  # not on the page given
  slim) base upto_slim -upto slim && base upto_hoops -upto hoops && run slim "$W/test_slim.mjs" "$BASES/upto_hoops.html" "$BASES/upto_slim.html" "$LOGS/shots_slim" || skip slim "no base: see build_upto_*.log";;
  houseshade) base upto_houseshade -upto houseshade && base upto_slim -upto slim && run houseshade "$W/test_houseshade.mjs" "$BASES/upto_houseshade.html" "$BASES/upto_slim.html" || skip houseshade "no base: see build_upto_*.log";;
  tex) base upto_tex -upto tex && base upto_props2 -upto props2 && run tex "$W/test_tex.mjs" "$BASES/upto_tex.html" "$BASES/upto_props2.html" || skip tex "no base: see build_upto_*.log";;
  *) [ -f "$W/test_$t.mjs" ] && run $t "$W/test_$t.mjs" "$PAGE" || skip $t "no work/test_$t.mjs";;
  esac
done
echo "logs: $LOGS"
! grep -qE "^[a-z0-9]+ +(FAIL|TIMEOUT) " "$LOGS/summary.txt"
