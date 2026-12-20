#!/bin/bash
# Capture every StudySquad screen the film uses, at 2x, with the saved local session.
cd /home/claude/work
export PW_PATH=$(npm root -g)/playwright
S=/home/claude/film/screens
run() { timeout 300 node shot.mjs "$@" 2>&1 | grep -vE "RGBE|deprecated" | tail -2; }
# 2D dashboard views (parallel)
run "/dashboard" $S/overview.png 6000 2 &
run "/dashboard?tab=syllabus" $S/syllabus.png 6000 2 &
run "/dashboard?tab=history" $S/focus.png 6000 2 &
run "/dashboard" $S/phone.png 6000 2 390 844 &
wait
THEME=imperial-prestige run "/dashboard?tab=sgpa" $S/sgpa_imperial.png 6000 2 &
THEME=cyber-tokyo run "/dashboard?tab=sgpa" $S/sgpa_cyber.png 6000 2 &
THEME=cricket-arena run "/dashboard?tab=sgpa" $S/sgpa_cricket.png 6000 2 &
THEME=zen-monochrome run "/dashboard?tab=sgpa" $S/sgpa_zen.png 6000 2 &
wait
# 3D views, one at a time (software WebGL is slow)
run "/common-room" $S/library.png 60000 2
run "/room/SEM1-7K2" $S/seated.png 50000 2 1440 900 '[{"press":"e"},{"wait":10000}]'
run "/" $S/landing.png 40000 2
ls -la $S
echo CAPTURE_DONE
