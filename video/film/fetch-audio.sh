#!/usr/bin/env bash
# Downloads the Mixkit music + sound effects the film uses (free for commercial use under the
# Mixkit licence; not committed because the licence doesn't allow sharing the raw files).
set -e
cd "$(dirname "$0")"; mkdir -p audio
get() { curl -sL --fail -o "audio/$1.mp3" "$2" && ffmpeg -v error -y -i "audio/$1.mp3" -ac 2 -ar 48000 "audio/$1.wav"; }
get song   https://assets.mixkit.co/music/872/872.mp3                          # "Cat Walk", 112 BPM
get typing https://assets.mixkit.co/active_storage/sfx/1387/1387-preview.mp3     # "Fast keyboard typing" (cut into single keys)
get send   https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3     # "Long pop"
get whoosh https://assets.mixkit.co/active_storage/sfx/1491/1491-preview.mp3     # "Arrow whoosh"
get toss   https://assets.mixkit.co/active_storage/sfx/2356/2356-preview.mp3     # "Dry pop up notification alert"
get impact  https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3     # "Big cinematic impact" (the drop)
get swoosh  https://assets.mixkit.co/active_storage/sfx/1461/1461-preview.mp3    # "Short wind swoosh" (cards)
get fill    https://assets.mixkit.co/active_storage/sfx/1492/1492-preview.mp3    # "Cinematic whoosh fast transition" (button fills the page)
get click   https://assets.mixkit.co/active_storage/sfx/1117/1117-preview.mp3    # "Classic click"
get success https://assets.mixkit.co/active_storage/sfx/2865/2865-preview.mp3    # "Success software tone"
get sparkle https://assets.mixkit.co/active_storage/sfx/871/871-preview.mp3     # "Fairy magic sparkle" (the mark)
echo "audio ready in video/film/audio/"
