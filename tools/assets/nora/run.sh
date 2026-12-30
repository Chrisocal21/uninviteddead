#!/usr/bin/env bash
# Puts a big sculpted head on a game body: bash run.sh <empty work folder> <big head.glb> <body.glb> <out.glb>
# Nora: the head is Chris's ud_female_01_head_v2.glb (5.8 million triangles, kept as it came, not in this repo); the body is players/her.glb as it was before (commit 9008596).
# About four minutes. Needs Blender 5.2 and Python with numpy, scipy, matplotlib and Pillow. The numbers inside are for these two files.
set -e
W="$1"; HEAD="$2"; BODY="$3"; OUT="$4"; HERE="$(cd "$(dirname "$0")" && pwd)"; BL="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.2/blender.exe}"; b() { "$BL" -b "$@" 2>&1 | grep -E "^T |Error|Traceback" || true; }
mkdir -p "$W"
python -I "$HERE/1_points.py" "$W" "$HEAD"                       # points and colors of the big head
b --python "$HERE/2_thin.blender.py" -- "$W" "$HEAD"             # 5.8 million triangles to 420 thousand
python "$HERE/3_lids.py" "$W"                                    # both eyes, straight on
python "$HERE/4_cut.py" "$W"                                     # eyeballs and shoulders off; hair and skin told apart
b --python "$HERE/5_low.blender.py" -- "$W" 10000                # to ten thousand, most of them in the face
python "$HERE/6_seams.py" "$W"; b --python "$HERE/7_flat.blender.py" -- "$W"
python "$HERE/8_collar.py" "$W" "$BODY"                          # what of the old body is skin
python "$HERE/9_paint.py" "$W"                                   # color and relief from the big head
python "$HERE/10_build.py" "$W" "$BODY" "$OUT" .90,.96,1.07      # neck, ponytail, eyes, lids, glasses, rings, strands, bones
