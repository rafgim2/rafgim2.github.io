# DreamTouch performance modes

Each track uses the current shared `../dreamtouch/listen.js` and keeps the standard page elements and playback functions (`hit`, `reset`, `goHome`, `beginPerformance`). Set `data-dt-mode="competition"` on the root HTML element **only** for tracks in Música sencilla (`category: "simple"`). Only these load Jugar and its per-track ARM1 leaderboard. The default for originals, classics, and premieres is Tocar con guía, which does not load Firebase, ask for an alias, or score taps. Mark only catalogued, published easy pieces as competitive. Do not publish unreleased pieces early.

Both modes draw targets from the score’s dynamics and bring adjacent targets together in quick passages. The guided mode uses the recorded onset gaps; it waits for the next tap without penalties, and preserves the original notes. For a score without recorded expression, prefer explicit meter-based accents (downbeats 96, secondary beats 85, regular beats 77, subdivisions 70) and set `data-dynamics="pulse"` on the `score` script. If imported MIDI is flat, the listener can generate the same accents using `data-beat-seconds`, `data-beats-per-bar` and optional absolute `data-downbeat-seconds`. Keep genuine performed expression unchanged.

Competition saves only a completed personal best, reads its own top 20, and uses the existing local benchmark entries without writing them to Firebase. Existing Firebase data is not deleted when a piece switches to the guided mode.

Both modes show a golden arrival cloud on each new target after the first. Keep the current shared `readable.css` (v2 or later) on every track. This effect decorates the new target for up to 800 ms; it never replaces the target, changes timing or scoring, persists after a tap, or runs with reduced motion.

## Easy repertoire

- **Cumpleaños feliz**: original simplified accompaniment in C major, 3/4. The anacrusis is light; bar downbeats have the primary accent. Public-domain melody after [Mildred J. Hill](https://imslp.org/wiki/Happy_Birthday_to_You_(Hill,_Mildred)). The listening and game timing are set to half the original DreamTouch tempo (48 quarter-note beats per minute).
- **Noche de paz**: original simplified accompaniment in C major, 6/8. Main accent on the first dotted-quarter beat and secondary accent on the second. The traditional melody and note lengths follow the [Mutopia score](https://www.mutopiaproject.org/ftp/GruberFX/stille_nacht/stille_nacht-a4.pdf), transposed up a whole tone. The listening and game timing are set to half the original DreamTouch tempo (about 26 dotted-quarter beats per minute).
- **Dulce Navidad (Jingle Bells)**: the familiar 16-bar chorus in C, using the melody and onset timing from [RC Digital’s public-domain Piano Learning MIDI](https://piano.rc-digital.it/en/jingle-bells.html) at 100 BPM. DreamTouch adapts the dynamics and keeps quiet bass only on coincident melody attacks.

- **Campana sobre campana**: one verse and the chorus, G major, 2/4, based on the traditional melody documented in the [IMF-CSIC Traditional Music archive](https://musicatradicional.imf.csic.es/es/piece/69296). DreamTouch adds a light bass and steady metric accents.
- **Frère Jacques**: full traditional French round melody, played once at a beginner tempo, based on the [public-domain MIDI from RC Digital](https://piano.rc-digital.it/en/frere-jacques.html).

- **Himno de la alegría**: the familiar eight-bar Beethoven theme at 80 BPM, transposed to C in [RC Digital's public-domain Piano Learning MIDI](https://piano.rc-digital.it/en/ode-to-joy.html), with a quiet bass and DreamTouch's gentle metric accents.

## Classical imports from Dream It

- **Minueto en sol mayor, BWV Anh. 114** and **Musette en re mayor, BWV Anh. 126** (both from the Notebook for Anna Magdalena Bach) use the exact MusicXML sources configured in [Dream It](../dreamit.html): `Bach Minuet in G major.musicxml` and `Bach Musette in D major.musicxml`. Tone, tempo, note durations, and voice separation are retained; only exact simultaneous duplicates are grouped. Use the optional `score-durations` JSON array for full note lengths in Escuchar when imported from a score.

### Three traditional beginner melodies (14 December 2026)

- [La cucaracha](https://en.wikipedia.org/wiki/La_Cucaracha#Melody): traditional melody, 3/4 at 92 BPM, one-note piano arrangement with pulsed accents.
- [Old MacDonald Had a Farm](https://pianoonline.app/songs/old-macdonald/): traditional melody, 4/4 at 96 BPM, one-note piano arrangement with pulsed accents.
- [Bella ciao](https://en.wikipedia.org/wiki/Bella_ciao#Melody): traditional melody, 4/4 at 82 BPM, one-note piano arrangement with pulsed accents.

### Chopsticks (14 December 2026)

- Euphemia Allan, *The Celebrated Chop Waltz* (1877): [popular 16-bar theme, CC0 reference transcription](https://pianinoapp.com/en/blog/chopsticks-piano/), in C at 104 BPM, 3/4. Both pitches of each pair sound on one DreamTouch tap, with stronger first beats and explicit durations. No film audio or imagery.
- Expanded to A–B–A (48 bars). B uses the contrasting first middle section from the [CC0 transcription of the 1877 solo](https://pianinoapp.com/en/blog/chopsticks-original/), played an octave lower to match the easy theme. A returns verbatim. Length-based leaderboard keys keep the 44-tap and 121-tap arrangements separate.

### Score bar during a game

- The horizontal meter below the pad fills against the attainable perfect score. The gold marker is the next reachable rank threshold. Positions are provisional: they compare this run to a one-time snapshot of the visible leaderboard, one best score per alias at entry, including the player's previous best as a benchmark. Tied scores count as not yet overtaken. The existing example entries count when visible in that snapshot, but are not stored as real submissions. The existing final leaderboard and save behavior are unchanged.

### Duplicate aliases

- A song displays one personal best per nickname (NFKC, case- and whitespace-insensitive). Public and provisional rankings deduplicate older rows across browsers; a new game cannot replace a higher score. Each underlying submission remains attached to its own account for authorization. Queries page past duplicates without changing other apps or collections.

### Top 10 milestones

- Outside the top 10, the single gold target is the tenth visible, distinct score plus one. Once inside, it targets the next higher place. With fewer than ten rivals, the next existing position is the goal. The pad briefly shows only the best newly reached place, behind the active target; the persistent footer and final board remain available.
- The current game's points are compared with the whole visible board, including a previous score with the same nickname. The first-place notice appears only after passing the score leading that snapshot.

### Target visibility

- Both engines use a gold ring and center point with a dark outline so the target remains legible over light backgrounds (including Little Bee) and dark backgrounds. The outline stays fully visible even after the ideal hit time. Target size, motion and scoring are unchanged.

### Readable text

- Track pages load the shared `readable.css` and declare a `data-dt-palette` of `light` or `dark`. Use the palette for result notices, instructions and lyrics. Small labels over artwork use their own contrast surface. Ranking milestone overlays stay translucent, with a palette-specific outline and the solid rank still shown in the footer.
