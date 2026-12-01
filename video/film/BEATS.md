# Crawler launch film: beat map

## 1. The reference (69s, 1280x720, 24fps), broken into beats
Looked at 2 frames per second on contact sheets (139 frames).

| Time | What happens | How it turns into the next | Camera | Colour / type |
|---|---|---|---|---|
| 0-3s | Cold open montage: scan-line hands, a brain sketch, motion-blurred walkers, a floating man, a collage | Hard cuts on every beat, ~0.5s each | Mostly locked, some fisheye | Grey, cream, B&W |
| 3-4s | A nebula | Cuts to black | Slow push | Deep blue/rainbow |
| 4-6s | "we've been making work easier" types word by word on black | The text shrinks, a patent drawing grows behind it | Locked | White sans (Inter-like), small, centred |
| 6-13s | History montage: patent drawings, factory, old computers, circuit board; subtitles at the bottom | Photo cards slide in one on top of the other | Locked, slight push | B&W archive, white subtitles |
| 13-15s | "And now we're building agents": newspaper words "AI Agents" highlighted | Cut | Macro pan across paper | Newsprint, highlighter |
| 15-17s | Equations on a fresco, a chalk diagram, a rainbow light flare | Light-leak wipe | Push | RGB flare |
| 17-23s | Interviews; a typed glowing mono question "WHAT IS THE FUTURE OF AI INFRASTRUCTURE?" | Cuts between speakers, the question stays | Locked head-and-shoulders | Teal/white mono, RGB split, halftone |
| 23-31s | Data centre, then a rocket launch: "every time technology became more powerful, we built better ways to test it before it reached the real world" | Cuts on the beat; the launch is the big release | Tilt up with the rocket | Warm orange smoke |
| 32-35s | An interview with heavy italic captions "THEY NEVER WILL FORGIVE SOFTWARE FROM MAKING A MISTAKE" | Words stack in | Locked | White italic bold, glow |
| 35-41s | Black. "So how do you test software that can actually behave?" types out, then a circular lab dish lights up | Typed text sits over the dish | Locked | White on black, green glow |
| 41-57s | Announcement montage: listings, headlines, an inbox, error pop-ups, an astronaut | Fast cuts, glitch transitions | Mixed | Full colour |
| 57-67s | "Give agents enterprise apps APIs… that work like production… Work with Salesforce / ServiceNow / NetSuite… state machines" | Word swaps with a blur-in | Locked | White on black, blurred word changes |
| 67-69s | Logo: a white square mark on black | Ends | Locked | Mono |

**What makes it work:** black base, white type, a typed question as the hinge, one big "release" moment (the launch), a mark alone at the end.
**What we do NOT reuse:** its footage (archive film, launches, news clips, real people). Everything in our film is drawn in code.

## 2. Our film: Crawler (crawler.studio), dark mode
Your brief's structure, made from Crawler's own product. One continuous 2D take: every scene is made out of the one before it (shape changes, no fades or cuts).
- **Song:** Mixkit "Cat Walk" (default), measured at **112.06 BPM** (not 130), so 1 beat = 0.535s. The film is **56 beats = 30.0s**: a 24-beat prologue + the 32-beat main story. The film starts on the song's first beat (**0.525s**), and the bass fills in at **19.80s** in the song = the drop, which lands on main beat 12 (film 19.3s).
- **Look:** dark canvas `#0b0b0c`, white UI `#f2f2f0`, Geist only. The "Apple Intelligence" glow is **monochrome silver-white**, because the site's rule is black and white only (no blue/orange/yellow). Say if you want colour back for the film.

### Prologue (added for the 30s version): startups fail and succeed, Crawler catches it
All startups are **fictional**, and the frame says so ("Fictional startups · simulated results").

| Film beats | Time | Scene |
|---|---|---|
| 0-6 | 0-3.2s | "Every day, startups launch." rises; 12 launch cards pop in (name, one line, a status pill, an empty chart) |
| 6-12 | 3.2-6.4s | The charts draw. 4 rise ("1,240 sign-ups", "312 paying"…) and get a white edge; 8 fall and **fold shut** to "Shut down". "Most fail. Few find out why." |
| 12-18 | 6.4-9.6s | **Rewind**: the failed cards spring back open and their charts un-draw ("Before launch"). "Crawler catches it **before** launch." The claw mark sweeps in and stops on each failed card; a tag pops ("Price hidden", "Signup wall", "No proof"…), then a rising chart draws and the pill says "Fixed" |
| 18-24 | 9.6-12.85s | The headline leaves; the other cards part as the camera pushes into **MealMate**, whose card becomes the glowing composer while the mark flies down and becomes its send button (shared elements). The main story starts on the exact same frame |

### Main story (main beats; add 24 for film beats, add 12.85s for film time)

| Beats | Time | Scene | Status |
|---|---|---|---|
| 0-6 | 0-3.2s | **Ask.** A slow push on the glowing composer (2.35x to 2.62x). Typed on three fixed lines with a real keystroke rhythm: "Would people actually buy / from mealmate.app, and what / would stop them?" | **BUILT** |
| 6 | 3.2s | **Send.** The send button presses, white floods out of it and turns the message into the chat bubble; one pull-back reveals the crawler.studio browser window | **BUILT** |
| 6-12 | 3.2-6.4s | **Think.** The send button flies up and grows into the Crawler mark (arrow turns into the claws). "Sampling 100 simulated customers…" rises and shimmers. On beats 8, 9, 10, 11 the mark squashes and tosses out customers who land in a row | **BUILT** |
| 12 | 6.4s | **Drop.** A white circle floods out of the mark edge to edge (~0.35s). Dark customer cards burst from the centre (initials, age + mindset, verdict pill, one-line quote); the strip slides onto "Price hidden until signup", which lifts with a "Biggest blocker" pill | **BUILT** |
| 16-21 | 8.6-11.2s | **Answer.** The white shrinks back into the bubble; the chosen card flies into its slot. "23 of 100 would buy from mealmate.app." / "Biggest blocker: the price is hidden until signup." / "34 of them left at the pricing step." then "Want the fixes, ranked by impact?" with "Show fixes" (white) / "See all 100" (outline), plus a small "Example run · simulated customers, not real buyers". The cursor clicks, spinner, "✓ 5 fixes ranked" | **BUILT** |
| 21-32 | 11.2-17.1s | **Outro.** The white button grows into the whole page while the camera pushes in; its label grows to headline size, then slides out. "You were guessing." (grey) / "Now you know." (black) rise word by word (92px). A customer dot rides a route to a pin, the pin becomes the claw mark, and "crawler" wipes out from behind it, with "Know before you launch." above and "crawler.studio" below. The page is WHITE from here: our button is white, so it inverts the brief's black button | **BUILT** |

## 3. How to render
```
./video/film/fetch-audio.sh                     # Mixkit music + sound effects (not committed)
node video/film/render-film.cjs --stills 1,3.3  # quick stills -> video/film/out/stills/
node video/film/render-film.cjs                 # 60fps, 8 blended sub-frames -> out/film-silent.mp4 + out/events.json
python3 video/film/audio.py                     # each sound placed by its measured peak, -14 LUFS -> out/film-audio.wav
ffmpeg -i video/film/out/film-silent.mp4 -i video/film/out/film-audio.wav -c:v copy -c:a aac -shortest video/film/out/crawler-film-30s.mp4
```
The full 30s film takes about 30 minutes to render in the cloud (14,400 screenshots).
