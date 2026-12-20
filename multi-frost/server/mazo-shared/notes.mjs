const EASY_IDS=['do','re','mi','fa','sol'];
// Enarmonía: mismo MIDI, pero posición y alteración escrita diferentes.
// Posiciones verticales exactas en un pentagrama cuya línea inferior (MI4) es y=118.
const NOTE_LIST=[
 {id:'do',word:'DO',midi:60,y:142},
 {id:'dos',word:'DO♯',midi:61,y:142,acc:'sharp'},
 {id:'reb',word:'RE♭',midi:61,y:130,acc:'flat'},
 {id:'re',word:'RE',midi:62,y:130},
 {id:'res',word:'RE♯',midi:63,y:130,acc:'sharp'},
 {id:'mib',word:'MI♭',midi:63,y:118,acc:'flat'},
 {id:'mi',word:'MI',midi:64,y:118},
 {id:'fa',word:'FA',midi:65,y:106},
 {id:'fas',word:'FA♯',midi:66,y:106,acc:'sharp'},
 {id:'solb',word:'SOL♭',midi:66,y:94,acc:'flat'},
 {id:'sol',word:'SOL',midi:67,y:94},
 {id:'sols',word:'SOL♯',midi:68,y:94,acc:'sharp'},
 {id:'lab',word:'LA♭',midi:68,y:82,acc:'flat'},
 {id:'la',word:'LA',midi:69,y:82},
 {id:'las',word:'LA♯',midi:70,y:82,acc:'sharp'},
 {id:'sib',word:'SI♭',midi:70,y:70,acc:'flat'},
 {id:'si',word:'SI',midi:71,y:70},
 {id:'do5',word:'DO⁵',midi:72,y:58}
];
// Clave de fa, DO3–DO4; líneas SOL2/SI2/RE3/FA3/LA3 (de abajo arriba).
const BASS_EASY_IDS=['bdo3','bre3','bmi3','bfa3','bsol3'];
const BASS_NOTE_LIST=[
 {id:'bdo3',word:'DO',midi:48,y:119},
 {id:'bdos3',word:'DO♯',midi:49,y:119,acc:'sharp'},
 {id:'breb3',word:'RE♭',midi:49,y:107,acc:'flat'},
 {id:'bre3',word:'RE',midi:50,y:107},
 {id:'bres3',word:'RE♯',midi:51,y:107,acc:'sharp'},
 {id:'bmib3',word:'MI♭',midi:51,y:95,acc:'flat'},
 {id:'bmi3',word:'MI',midi:52,y:95},
 {id:'bfa3',word:'FA',midi:53,y:83},
 {id:'bfas3',word:'FA♯',midi:54,y:83,acc:'sharp'},
 {id:'bsolb3',word:'SOL♭',midi:54,y:71,acc:'flat'},
 {id:'bsol3',word:'SOL',midi:55,y:71},
 {id:'bsols3',word:'SOL♯',midi:56,y:71,acc:'sharp'},
 {id:'blab3',word:'LA♭',midi:56,y:59,acc:'flat'},
 {id:'bla3',word:'LA',midi:57,y:59},
 {id:'blas3',word:'LA♯',midi:58,y:59,acc:'sharp'},
 {id:'bsib3',word:'SI♭',midi:58,y:47,acc:'flat'},
 {id:'bsi3',word:'SI',midi:59,y:47},
 {id:'bdo4',word:'DO⁴',midi:60,y:35}
];
const TYPES=Object.fromEntries([...NOTE_LIST,...BASS_NOTE_LIST].map(n=>[n.id,n]));

export {NOTE_LIST,BASS_NOTE_LIST,EASY_IDS,BASS_EASY_IDS,TYPES};
 export const trebleClef='<g transform="matrix(0.08660508 0 0 -0.08660508 25.66975 116.53118)" fill="#182e50">'+
  '<path d="M314 801Q300 854 291.0 906.0Q282 958 282 1012Q282 1059 288.5 1100.5Q295 1142 307 1177Q320 1217 341.0 1252.5Q362 1288 385.5 1311.0Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524.0 1156.0Q534 1106 534 1049Q534 978 515.0 907.5Q496 837 459.5 775.0Q423 713 372 666L407 498Q422 500 432.0 501.0Q442 502 447 502Q508 502 556.0 467.5Q604 433 632.5 377.0Q661 321 661 254Q661 177 621.5 115.5Q582 54 503 25Q508 8 532 -117Q538 -147 541.0 -164.5Q544 -182 545.0 -195.0Q546 -208 546 -225Q546 -275 521.5 -314.5Q497 -354 455.5 -376.0Q414 -398 363 -398Q311 -398 271.0 -378.5Q231 -359 208.0 -324.5Q185 -290 185 -245Q185 -197 211.5 -165.0Q238 -133 287 -133Q329 -133 355.5 -163.5Q382 -194 382 -236Q382 -272 357.0 -299.0Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472.0 -320.0Q511 -275 511 -205Q511 -188 507.0 -159.5Q503 -131 493 -91Q483 -51 477.5 -25.0Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96.0 184.0Q50 266 50 361Q50 451 91 530Q132 609 192.5 675.0Q253 741 314 801ZM341 826Q364 838 390.0 870.5Q416 903 440.0 945.0Q464 987 479.0 1029.5Q494 1072 494 1106Q494 1142 483.0 1163.0Q472 1184 445 1184Q421 1184 398.5 1162.0Q376 1140 358.5 1103.5Q341 1067 331.0 1022.0Q321 977 321 930Q321 898 327.5 872.0Q334 846 341 826ZM398 379Q371 373 347.0 353.5Q323 334 308.5 306.5Q294 279 294 248Q294 223 307.0 196.5Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 301.5 151.0Q271 176 253.5 211.5Q236 247 236 287Q236 330 253.5 370.0Q271 410 302.5 442.0Q334 474 374 490L345 641Q229 547 174.5 456.5Q120 366 120 277Q120 212 154.0 156.0Q188 100 247.0 65.5Q306 31 380 31Q400 31 420.5 35.0Q441 39 464 45ZM495 55Q593 97 593 227Q593 270 571.0 305.5Q549 341 512.0 362.0Q475 383 429 383Z"/></g>';
