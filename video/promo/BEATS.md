# Crawler promo (34s): beat sheet

Same FORMAT and pacing as a reference launch video the founder sent (a 34s launch film for a
clothing-brand AI tool on X). We copied the structure and timing only. Every picture is Crawler's own:
public-domain nature photos (`public/nature`, see docs/photo-credits.md), real screenshots of the
Crawler site (`assets/`, taken from `npm run dev`), a frame of our launch film, and the ASCII
"walking in" loading scene. No footage, logo, music or words from the reference.
Black and white only (the reference glows blue; Crawler's rule is no blue).

| Time | Reference beat | Crawler version |
|---|---|---|
| 0-1.25 | "For 22/94/100 years", footage inside the number | "For 22 -> 94 -> 100 years", B&W ridge photo inside the number |
| 1.25-4 | spaced subtitle words over B&W footage, white flash | "launching a startup meant / guessing what people want." over B&W photos |
| 4-8.25 | typed captions + block cursor, 3x3 tile glitch cuts | "Building the website." / "Paying for ads." (floating $ amounts) / "Asking friends if it's good." |
| 8.25-10 | white flash, "And praying" + typed line | "And hoping" + typed "people would buy it..." |
| 10-11 | scrambled text -> "Until now." | same |
| 11-13 | white vignette flash, logo built from pixels, inverted flash | the claw mark flies in as pixels, "crawler" unscrambles, white invert |
| 13-15 | "Describe the [picture] clothing brand you want," | "Paste the [screenshot] website you want tested," |
| 15-16.75 | product dashboard zooming in | our film's answer screen ("23 of 100 would buy") zooming in |
| 16.75-17.75 | product cards, colour swap | 4 simulated-customer cards, dark -> light swap |
| 17.75-18.75 | footage + "We build your clothing" | B&W grass + "We simulate your customers" |
| 18.75-20.5 | pixel dissolve, websites + spaced words | pixel dissolve, real report screenshots + "Find what stops them buying" |
| 20.5-22.25 | dotted world map, "and handle" -> "Manufacturing" | the ASCII crowd walking into a website, "and rank" -> "every fix." |
| 22.25-24.75 | wall of posts + notification toasts | wall of our screenshots/photos + Crawler toasts (score, fixes, re-test) |
| 24.75-26.5 | 3D carousel of product cards | 3D carousel of the 8 ranked fixes with win-back counts |
| 26.5-30 | "New order" card + rising graph | "Re-test" card (3 checks tick) + graph "23 -> 31 said yes (example)" |
| 30-34 | logo + tagline end card | claw mark + "crawler.studio", "Know before you launch." |

Example numbers are labelled on screen ("Example run · simulated customers").
Music: Mixkit "Cat Walk" from 8.55s, so its drop lands on the logo at 11.25s.

Render (needs `./video/film/fetch-audio.sh` once):
```
PAGE=../promo/promo.html NAME=promo FPS=30 SUB=4 node video/film/render-film.cjs
NAME=promo python3 video/film/audio.py
ffmpeg -i video/film/out/promo-silent.mp4 -i video/film/out/promo-audio.wav -c:v copy -c:a aac -shortest video/film/out/crawler-promo.mp4
```
Stills: `PAGE=../promo/promo.html NAME=promo node video/film/render-film.cjs --stills 0.6,9.5,23.9`
