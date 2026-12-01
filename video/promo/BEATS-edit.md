# Crawler edit (50s): beat sheet

The EDITING STYLE of a 74s TikTok startup edit the founder sent (spaced subtitle words, huge serif
punch words over grainy black-and-white footage, an engraved encyclopedia drawing with labels,
taped photo collages, floating tilted photo cards, a counter ring, an oscilloscope, a digital
counter, giant words cropped off the edges, an end card with slashes through the name).
NOT reused: its footage (it shows real founders and public figures, news clips, film, money, and
carries another creator's watermark). Everything here is Crawler's own: public-domain nature
photos, real Crawler screenshots, our film frame, the MealMate example screens, the ASCII crowd,
the claw mark. Script = our own words. Font: Bodoni Moda (SIL Open Font Licence) + Geist.

| Time | Style move | Crawler words |
|---|---|---|
| 0-1.3 | spaced words over a B&W photo | "the best way to launch a" |
| 1.3-2.3 | serif punch over a taped screenshot | "startup" |
| 2.3-4.2 | engraved drawing on paper, ( brackets ), outlined word behind | "is to know ( claw mark ) who buys", CRAWLER |
| 4.2-5.5 | fast push on a blurred photo | "before you launch." |
| 5.5-6.6 | serif punch | "CUSTOMERS decide in seconds." |
| 6.6-8.2 | white burst + punch | "launches usually die from 2 THINGS" |
| 8.2-9.8 | taped collage drops in + "#1" | "nobody gets what it does." |
| 9.8-11.4 | giant cropped word sliding | "#2 PRICE hidden until sign-up." |
| 11.4-13.2 | floating tilted cards | "and you only find out" |
| 13.2-14.8 | giant cropped word + italic line | "TOO LATE after launch day" |
| 14.8-17.2 | engraved anatomy diagram with fig. labels | "the anatomy of a launch page" |
| 17.2-19.8 | counter ring 0 -> 100 | "so we built a crowd." |
| 19.8-21.6 | the drop: claw scratches tear in + CRAWLER | (music drop at 19.8s) |
| 21.6-23.8 | floating report cards | "100 customers visit your site" |
| 23.8-26 | ASCII crowd walking in | "before anyone real does." |
| 26-28 | BUY / MAYBE / NO punches over MealMate screens | |
| 28-30.4 | oscilloscope (monochrome) | "and every one tells you why." |
| 30.4-33 | typed serif quote | "Why do I have to sign up just to see the price?" (Priya, 29, simulated) |
| 33-35.4 | digital counter | "23 of 100 would buy" (example) |
| 35.4-37.8 | giant cropped word | "FIX IT show the price up front." |
| 37.8-40.2 | line graph 23 -> 31 | "same 100 customers. re-tested." (example) |
| 40.2-42.6 | giant cropped word + italic | "KNOW before launch day" |
| 42.6-45.6 | spaced words + italic punch | "the startups that last are the ones that listened first." |
| 45.6-50 | claw slashes cut across the name, search bar types | "crawler.studio", "Know before you launch." |

Film grain over everything (24 changes a second), white flashes on the big cuts.
Music: Mixkit "Cat Walk" from the top; its drop (19.80s) hits the CRAWLER reveal.

Render:
```
PAGE=../promo/edit.html NAME=edit FPS=30 SUB=4 node video/film/render-film.cjs
NAME=edit python3 video/film/audio.py
ffmpeg -i video/film/out/edit-silent.mp4 -i video/film/out/edit-audio.wav -c:v copy -c:a aac -shortest video/film/out/crawler-edit-50s.mp4
```
