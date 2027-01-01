# DreamTouch performance modes

Each published song offers Escuchar and Tocar with a local personal rating. Only Música sencilla offers Competir, online ranking and live positions: enable that with data-dt-mode="competition" on simple songs. Original works and classics (including classical or original premieres) instead offer the optional unscored Tocar con guía with no names or Firebase ranking. Omit both data-dt-mode and data-dt-guided-option for these routes. Preserve old scores in storage and do not list or announce unreleased songs early.

Use listen.js?v=27 (loads game.js?v=20 for competition only, or guided.js?v=3 for unscored guidance), readable.css?v=2, and interpret.js?v=5 with interpret.css?v=1 or later. For future track templates, copy the free-play assessment hooks from an existing track: capture each accepted note group with index and vertical intensity, clear on reset/home, show after the last group. Escuchar and guide modes never receive free-play ratings. Tocar uses a local assessment (relative rhythm 45%, phrasing 40%, principal downbeat accents 15%; neutral reweight if no reliable meter or downbeat marks. The evaluator allows steady phrase endings, brief breaths and gradual slowing, while penalizing very long pauses or isolated stumbles away from phrase endings and does not grade alternating subdivisions), with a 0–100 count-up, five partial-fill stars, and synchronized soft sparkle chimes. No alias, score persistence or ranking in Tocar.

Competir uses the existing per-song ARM1 leaderboard, saves completed best scores, and keeps the existing names and scores of the practice benchmarks, explained once below the table. Benchmarks are local, not Firebase submissions. Optional guided play shows the targets without registering, saving, or scoring. Both target modes use the approved golden arrival cloud, with no change to music and no cloud on the old target.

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

- **El lago de los cisnes**: The Swan theme from the Act II Scène, Op. 20 No. 10: first eight bars of the [public-domain PDMX melody](https://playablenotes.com/library/tchaikovsky-swan-lake-theme-op-20), B minor, 4/4 at 72 BPM; light bass on the downbeat.
- **En la gruta del rey de la montaña**: A–B–A from measures 2–25 of [Grieg’s public-domain arrangement](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1888), B minor, 86 BPM; original themes moved up two octaves, simplified bass and a tonic close. New length-based score key preserves the old board in storage.
- **Boléro**: A–B–A using both full themes from [Nicolas Sceaux’s CC0 transcription](https://github.com/nsceaux/Ravel_Bolero/blob/master/common.ily), 3/4, 68 BPM, ties and tuplets preserved, light bass. The per-score 0.20 s minimum spacing preserves subdivisions. The new 289-attack board remains separate from the prior A–A–B–B board.
- **Can-can (Galop infernal)**: Jacques Offenbach, familiar dance theme in G, 2/4 at 88 BPM. Melody adapted from measures 46–62 of the [CC0 Noctave transcription of the Heugel 1862 edition](https://noctavepiano.com/partitions/offenbach-galop-infernal/); light original bass on the downbeats, simplified pickup and ending. The easy version is in Música sencilla.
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

- Both engines use a gold ring and center point with a dark outline so the target remains legible over light backgrounds (including Little Bee) and dark backgrounds. The outline stays fully visible even after the ideal hit time. In Competir and Tocar con guía, the target reaches a visibly larger minimum at the perfect beat (normally about 42–56 CSS pixels across) and holds that size thereafter. A fixed concentric inner ring shows that same diameter from the first frame; the rings visibly merge at the beat. A green cue turns on about 155 ms before the beat and remains briefly after it, without changing the perfect window. The unscored guide retains each original inter-note interval and never adds ranks or points.

### Readable text

- Track pages load the shared `readable.css` and declare a `data-dt-palette` of `light` or `dark`. Use the palette for result notices, instructions and lyrics. Small labels over artwork use their own contrast surface. Ranking milestone overlays stay translucent, with a palette-specific outline and the solid rank still shown in the footer.

### Playback text by category

In Música sencilla, leave the verses array and each localized verses array empty, and hide the verse container. This applies to listening as well as playing. Keep controls, song title, instructions, scores, and translations for those controls. In original compositions and classics, retain the existing poetic or explanatory playback text.

## Optional metronome for Música sencilla

Every simple track loads metronome.js?v=2 before listen.js?v=28. Declare data-met-beat (seconds per audible tick), data-met-bar (ticks per bar), and data-met-offset (first downbeat in the score, for pickups) on the score script. These do not modify interpretation scoring. Tocar has a steady, accented pulse; Competir follows the cue’s clock without changing scoring. Noche de paz marks the six eighth-note subdivisions softly, with a second interior accent. The metronome is on by default for Tocar and Competir. The cover and performance toggle share the current song visit’s preference; listening never runs the metronome. Audio stops when leaving a take or switching away. Do not add it to classical or original tracks unless requested.

Safari on iOS: listen.js?v=27 activates the WebKit playback audio session on an explicit performance gesture when the API is present, releases it on exit/background, and leaves the existing Web Audio path alone in other browsers. No scoring, notes, or meter logic changes.

The competition results board (game.js?v=21 via listen.js?v=28) reads scores independently of saving the current run. Keep the last server snapshot visible on a connection failure, with clear reload and save-retry buttons. No writing failures or timeouts change the player’s best-score comparison rule.

Piano level: listen.js?v=29 (or later) provides dtPianoMix. New tracks must route makeVoice notes through dtPianoMix.output(ac,master) and use dtPianoMix.level(vel) with the existing fallback, just as on the published tracks. The same piano-only gain and peak ceiling are applied in Escuchar; do not boost the metronome or results sounds.

### Synchronized notation in Música sencilla

Only easy songs with notation opt in with `data-dt-notation`, use `listen.js?v=30`
(which selects `game.js?v=22` for these pages), and call
`window.dtNotationTap?.(idx-1,chordAt)` at note onset. The notation view is on by
default but can be hidden from the song cover, independently of the metronome.
The approved La cucaracha view uses its original melody-only script; the other
songs use `dreamtouch/partitura.js` with pre-engraved `dt-display-score` JSON.
Entries contain start, length, existing attack index (−1 for a rest), treble
pitches as [diatonic position from middle C, alteration], value denominator,
dots, triplet flag and tie continuation flag. Positions are in ticks of 1/12
quarter note. Regenerate the display data if the arrangement changes. These
are visual-only references: the piano notes, audio clock, dianas, scores and
Firebase records are unaffected. Where an arrangement has separate bass, the
display focuses on the melody/treble part.

Both notation renderers use a fixed number of horizontal units per rhythmic tick
across the entire song, including pickups and system breaks. The blue playhead
reads exactly the same coordinate formula as the noteheads. It waits at the next
attack in interactive modes if the player has not touched yet.

### Five additional easy arrangements

- Greensleeves: traditional English tune; treble line from [Mutopia's public-domain edition](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1247), in 6/8.
- El patio de mi casa: traditional Spanish circle song; [CSIC traditional-song entry](https://musicatradicional.imf.csic.es/es/piece/66852) and [monophonic classroom reference](https://www.imageneseducativas.com/wp-content/uploads/2019/01/Recopilatorio-de-canciones-para-cantar-tocar-y-divertirse-2.pdf#page=3), in 2/4.
- Auld Lang Syne: traditional Scottish melody, verse and chorus transposed to C from the [ABC folk archive](https://trillian.mit.edu/~jc/music/abc/song/Auld_Lang_Syne.abc).
- Guillermo Tell: Gioachino Rossini's overture gallop, first theme in two phrases and a repeat; melody checked against the [Nottingham Music Database](https://abc.sourceforge.net/NMD/nmd/reelsu-z.txt) and the [public-domain score](https://www.loc.gov/item/2023858140/), in 2/4 at quarter note = 78.
- Mary Had a Little Lamb: familiar traditional American melody in C, eight bars, four melody pitches, not Lowell Mason's alternate historical setting.

The new covers are original inline SVGs. Notes and notation are generated from
the same rhythms; fast-note spacing preserves the written gallop. No existing
song, database, or weekly release plan was changed.

### Ten international easy arrangements

Short original DreamTouch arrangements, with localized titles, artwork,
synchronized notation, and individual Competition boards. Melody sources:

- London Bridge Is Falling Down: [traditional English melody](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fbook%2FEverydaySongBook%2F018_London_Bridge%2F0000).
- Row, Row, Row Your Boat: traditional round, melody only, in compound duple meter.
- Au clair de la lune: [traditional French song](https://portenotes.lacultureataporte.fr/piano/repertoire/au-clair-de-la-lune?version=au-clair-de-la-lune).
- Sakura Sakura: traditional Japanese song. Melody checked against [Shin-Itchiro Yokoyama's engraving](https://imslp.org/wiki/Sakura_Sakura_(Traditional_Japanese)) (CC BY 3.0). Engraving and lyrics not reused.
- Oh! Susanna: [Stephen Foster, early edition](https://www.loc.gov/item/2023801323/). Melody-only, with verse and chorus.
- Fifth Symphony: [Beethoven, Op. 67, I](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=941). Condensed opening motif, written-out pauses and echo.
- Eine kleine Nachtmusik: [Mozart, K. 525, violin I](https://imslp.org/wiki/Eine_kleine_Nachtmusik,_K.525_(Mozart,_Wolfgang_Amadeus)). Opening phrase transposed down an octave and given a short ending.
- The Blue Danube: [Johann Strauss II, Op. 314](https://imslp.org/wiki/An_der_sch%C3%B6nen_blauen_Donau,_Op.314_(Strauss_Jr.,_Johann)). A monophonic reduction of the main waltz phrases.
- Spring: [Vivaldi, RV 269, I](https://imslp.org/wiki/Violin_Concerto_in_E_major,_RV_269_(Vivaldi,_Antonio)). Opening ritornello transposed to C, with a simplified ending.
- La donna è mobile: [Verdi, Rigoletto](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2FItaly%2Fsong%2FLaDonnaEMobile_G%2F0000). Melody only, short cadence.

Playback audio is made by DreamTouch, not taken from third-party recordings.

### Fifty easy arrangements

Nineteen additions. The sources identify the melodies; DreamTouch uses its own short arrangements and generated playback.

- When the Saints Go Marching In: [melody source](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fmirror%2Fmusicaviva.com%2Fusa%2Fwhen-the-saints%2F0000).
- This Old Man: [melody source](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fmirror%2Fmusicaviva.com%2Fanon%2Fthis-old-man%2Fthis-old-man-1%2F0000).
- Skip to My Lou: [melody source](https://abcnotation.com/tunePage?a=raw.githubusercontent.com%2Feconrad003%2Fmusic-abc%2Fmaster%2FSkipToMyLou%2F0000).
- O Tannenbaum: [melody source](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fmirror%2Fgulfweb.net%3A34043%2F~rlwalker%2Fabc%2Fchristmas%2Foct%2F0000).
- We Wish You a Merry Christmas: [melody source](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fxmas%2Fsong%2FWe_Wish_You_a_Merry_Christmas-G-16-wW%2F0000).
- The Entertainer: [melody source](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263).
- Coro nupcial · Wagner: [melody source](https://www.centrecoral.org/Pdf/MarxaNupWagner.pdf).
- Arirang: [melody source](https://trillian.mit.edu/~jc/music/abc/Korea/Arirang_G.abc).
- Mo Li Hua · Flor de jazmín: [melody source](https://trillian.mit.edu/~jc/music/abc/China/MoLiHua_F.abc).
- Santa Lucia: [melody source](https://trillian.mit.edu/~jc/music/abc/waltz/Santa_Lucia_C.abc).
- Scarborough Fair: [melody source](https://trillian.mit.edu/~jc/music/abc/mirror/musicaviva.com/england/scarborough-fair-02.abc).
- Waltzing Matilda: [melody source](https://www.vfmc.org.au/FiresideFiddlers/WaltzingMatildaCowanC.pdf).
- Jarabe tapatío: [melody source](https://www.franzdorfer.com/Noten/Mexican%20Hat%20Dance-C.pdf).
- Ave Maria · Schubert: [melody source](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1054).
- Nana de Brahms: [melody source](https://www.mutopiaproject.org/ftp/BrahmsJ/LullabyBrahms-C/LullabyBrahms-C-a4.pdf).
- Aria para la cuerda de sol: [melody source](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1534).
- Aleluya · Händel: [melody source](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=459).
- Habanera · Carmen: [melody source](https://s9.imslp.org/files/imglnks/usimg/8/8f/IMSLP851704-PMLP15769-Bizet%2C_Carmen%2C_Habanera.pdf#page=2).
- Danza del Hada de Azúcar: [melody source](https://s9.imslp.org/files/imglnks/usimg/e/ea/IMSLP308889-PMLP499386-Sugarplum.pdf).

Two revised excerpts (earlier rankings remain stored separately because the notes and attainable scores changed):

- Primer ritornello completo (cc. 1–13), con la respuesta y los ecos de la partitura. [Score](https://s9.imslp.org/files/imglnks/usimg/4/40/IMSLP747617-PMLP126432-00._Concerto_for_Violin_in_E_major%2C_RV269_-_Conductor_Score.pdf#page=3).
- Tema de apertura completo hasta la fermata del compás 21, siguiendo el motivo cuando va pasando de un instrumento a otro. [Score](https://www.mutopiaproject.org/ftp/BeethovenLv/O67/Symphony5_1/Symphony5_1-let.pdf).

#### The Entertainer: corrected first strain

The main strain (pick-up into bar 5 through the first ending of bar 20)
was derived note by note from [the Mutopia public-domain edition of Joplin's 1902 score](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263).
For octave doublings, the melody uses the lower of the written octave notes.
Written ties remain visible, and tied continuations do not add targets.
The terminal pickup leading to the repeated strain is replaced by a rest.
All sixteen measures use the original 2/4 time; the game keeps both
leaderboards and the existing competition tempo.

### Five more easy melodies · 16 December 2026

Practice and competition share each faithful, steady-tempo arrangement; no existing song or ranking is changed.

- **La Bamba**: Traditional Veracruz melody, Ottis Loan, La música mágica 1, p. 112; recast in the original 6/8. Starts at the sung copla and includes the contrasting refrain, not the pop recording. The silent first eighth is removed from the countdown; the remaining five eighths are shown as a pickup. [Musical source](https://www.ottisloan.com/wp-content/uploads/2025/03/La-Musica-Magica-1o-2021-muestra.pdf#page=113).
- **Kalinka**: Public-domain transcription, opening refrain, steady 4/4 (the source’s extended last bar is regularized for play). [Musical source](https://commons.wikimedia.org/wiki/File:Kalinka_-_trascrizione_per_pianoforte.pdf).
- **La mañana · Grieg**: Peer Gynt Suite No. 1, Op. 46, Morning Mood, Peters orchestral score, flute and oboe mm. 1–8 with both cadences. Transposed from E to C and grace notes simplified. [Musical source](https://imslp.org/wiki/Peer_Gynt_Suite_No.1%2C_Op.46_(Grieg%2C_Edvard)).
- **Marcha del toreador**: Bizet, Carmen, Act II Toreador Song, historical vocal score pp. 5–6, cross-checked against the Schirmer 1895 Prelude quotation (Mutopia #635). Includes the full march refrain and its tonic cadence; grace notes and rapid subdivisions simplified. [Musical source](https://www.sheetmusicsinger.com/wp-content/uploads/2025/04/Song-of-the-Toreador.pdf#page=5).
- **My Bonnie Lies Over the Ocean**: Traditional verse and chorus. Checked against the printed edition and the customary tune catalogued in Digital Tradition as MYBONNIE. [Musical source](https://hymnary.org/media/fetch/110733).

### 50th easy melody · 16 December 2026

- **Largo del Nuevo Mundo**: Dvořák, Symphony No. 9, Op. 95, Largo, opening English horn solo, mm. 7–18, original instrumental part p. 3. Complete solo and response, excluding the introductory chords, transposed from sounding D-flat to C, original rhythm and Largo quarter = 52. [Musical source](https://s9.imslp.org/files/imglnks/usimg/5/5e/IMSLP27735-PMLP08710-Dvorak_-_Symphony_No._9_%28oboe_2_and_eh%29.pdf#page=3).

## Daily competition rankings
- Real submissions use a date-prefixed song key in the existing ARM1 scores collection, separate by arrangement length and target mode. Madrid civil midnight switches the public and provisional tables, with cache and in-flight reads scoped to the same date. A run counts on the date it finishes.
- The existing built-in rows remain day-independent. The top ten and daily personal best per alias are unchanged. During the release date only, previously earned marks from that date are merged by their server timestamp.
- Competition pages load listen.js?v=40, which loads game.js?v=41.

### Duración de las notas

`listen.js` loads `duration.js` on each playable track after the existing game/guide. A persistent, default-off Duration option beside the metronome and score toggles does not open the performance. Only pressing Tocar starts the chosen mode. Listen and guided/competitive modes remain independent. This scored practice keeps the original scene, dynamic bands, score strip, header and progress. There is no countdown, target or deadline: wait indefinitely and tap anywhere on the performance except its controls; the ring appears under the held touch and fills with progressively richer particles. No vibration. The first accepted touch begins the interpretation and anchors the optional metronome once so it keeps a steady tempo instead of resetting at every note. The circle and score use the score-timed nominal duration capped at the next attack, minus a 40% release/repress margin (100–420 ms, capped at 48% for very short notes). The slightly larger ring fills with luminous green when full and stays green through the safe release window; the normal rhythmic interval remains unchanged. Full scores reward releasing inside that window (with early tolerance), while early or excessively late releases reduce the score (0–100), with a separate local best. Vertical dynamics remain touch-controlled. The existing score follows the duration playhead; its current note highlight and cursor fill green from the same clock as the touch ring, resetting on release. The fallback score highlight uses the same progress. a rolling two-clef excerpt of the exact loaded pitches is used if no visible notation strip exists. It uses written durations from `dt-display-score` where present, then existing `score-durations`, otherwise the playable score's successive onset intervals (estimated final duration). One note/group sounds at press and releases at lift, respecting the original vertical dynamics. No Firebase writes. Touch, mouse and keyboard are supported, and cancellation/backgrounding safely releases the current group without advancing it. Random-song continuation preserves Duration mode.
