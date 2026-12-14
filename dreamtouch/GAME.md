# DreamTouch games

The track template's shared `../dreamtouch/listen.js?v=5` also loads the Jugar mode for any published track with non-empty `score` and matching `score-times`. Keep the standard page elements and playback functions (`hit`, `reset`, `goHome`, `beginPerformance`) and list new tracks in `catalog.json`; dates use ISO YYYY-MM-DD. Unreleased pieces should not be published early for this feature.

Each song reads its own top 20 from Firebase ARM1. Audio, score and translations stay in the individual piece. The guide scales each piece’s dynamics vertically and brings consecutive targets closer on quick passages. Scores with a single recorded velocity use a visual sweep instead of a line down the middle, without changing any MIDI data. Only completed games submit a personal best. Broken Note keeps its existing standings and approved dedicated interface. The initial local display entries use distinct names per piece, never write to Firebase, and never displace a real score. Newly listed pieces reserve five distinct starting names based on publication date and slug; keep older dates and slugs stable.

## Easy repertoire

- **Cumpleaños feliz**: original simplified accompaniment in C major, 3/4. The anacrusis is light; bar downbeats have the primary accent. Public-domain melody after [Mildred J. Hill](https://imslp.org/wiki/Happy_Birthday_to_You_(Hill,_Mildred)).
- **Noche de paz**: original simplified accompaniment in C major, 6/8. Main accent on the first dotted-quarter beat and secondary accent on the second. The traditional melody and note lengths follow the [Mutopia score](https://www.mutopiaproject.org/ftp/GruberFX/stille_nacht/stille_nacht-a4.pdf), transposed up a whole tone. The listening and game timing are set to half the original DreamTouch tempo (about 38 dotted-quarter beats per minute).
- **Dulce Navidad (Jingle Bells)**: the familiar 16-bar chorus in C, using the melody and onset timing from [RC Digital’s public-domain Piano Learning MIDI](https://piano.rc-digital.it/en/jingle-bells.html) at 100 BPM. DreamTouch adapts the dynamics and keeps quiet bass only on coincident melody attacks.
