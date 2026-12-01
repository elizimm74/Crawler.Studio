#!/usr/bin/env bash
# Downloads the Mixkit music + sound effects the film uses (free for commercial use under the
# Mixkit licence; not committed because the licence doesn't allow sharing the raw files).
set -e
cd "$(dirname "$0")"; mkdir -p audio
get() { curl -sL --fail -o "audio/$1.mp3" "$2" && ffmpeg -v error -y -i "audio/$1.mp3" -ac 2 -ar 48000 "audio/$1.wav"; }
get song   https://assets.mixkit.co/music/872/872.mp3                          # "Cat Walk", 112 BPM
get typing https://assets.mixkit.co/active_storage/sfx/1387/1387-preview.mp3     # soft typing (cut into single keys)
get send   https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3     # pop
get whoosh https://assets.mixkit.co/active_storage/sfx/1491/1491-preview.mp3     # fast transition whoosh
get toss   https://assets.mixkit.co/active_storage/sfx/2356/2356-preview.mp3     # small bubble pop
echo "audio ready in video/film/audio/"
