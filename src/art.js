export const logo = `<svg viewBox="0 0 60 60" width="54" height="54"><defs><linearGradient id="gold" x2=".15" y2="1"><stop stop-color="#ffe696"/><stop offset="1" stop-color="#ffad2d"/></linearGradient></defs>
<g fill="url(#gold)"><path d="M5 33a25 25 0 1 1 50 0c-3-4-6-7-11-9C32 18 24 24 17 31c6-1 11-2 16-1-4-3-10-3-10-3 10-6 22 0 29 9-8-3-13-1-20 1C20 42 10 40 3 34l2-1Z"/><path d="M5 39c15 6 21 3 33 0 7-2 12-1 17 1-9 0-13 2-22 5-12 4-22 0-28-6Zm7 9c19 6 26-6 39-4-9 3-13 10-24 10-6 0-11-2-15-6Z"/></g>
<path d="m11 24 9-11 4 5 6-8 12 10-11-5-5 7-6-4Z" fill="#69461c" opacity=".72"/></svg>`;
const arts = [
  `<path d="M19 20Q53 40 84 18Q75 26 68 35L54 50 48 61 40 66 43 54 41 45 29 34Z" fill="#657ab8"/>
<path d="M9 20C5 5 74 1 87 13 97 24 70 30 43 29 67 26 78 22 79 18 73 8 14 14 9 20Z" fill="url(#g0)"/>
<path d="M17 17C27 22 67 23 75 16 64 28 25 27 17 23L10 20C14 33 50 34 73 28 58 39 11 38 17 17Z" fill="url(#g0)"/>
<path d="M24 32Q37 42 73 33 62 44 34 41L25 37Q39 50 62 41 51 51 39 48L32 45Q41 55 57 48 55 52 45 55L40 53Q48 59 53 54 49 63 41 65L32 65 40 61 39 54Q36 49 31 46Z" fill="url(#g0)"/>
<path d="M29 18q20-5 34-2-5 4-34 2" fill="#d2e7ff"/><path d="M76 36q10-1 14-8M9 31q3 6 12 9M30 55l-7 3M75 7l8 1" fill="none" stroke="#a6bdfc" stroke-width="2"/>`,
  `<path d="M3 59C26 53 26 21 43 12 62 1 84 8 88 27 71 17 59 34 67 45 73 54 79 46 85 51L96 61Z" fill="url(#g1)"/>
<path d="M5 58Q21 57 32 37T57 15Q40 28 40 46 45 29 58 26 43 45 63 54L78 56 86 59H5Z" fill="#1077e5"/><path d="M4 55Q26 53 34 29 32 44 19 54L36 50 30 56 55 56 64 61 8 61Z" fill="#61f2ff"/>
<path d="M27 33Q30 18 41 14L39 10 47 11 48 7 57 8 65 4 68 8Q83 7 88 18L84 17Q92 23 86 32L81 25 79 30 75 24 68 25 71 21Q66 19 57 25 61 18 71 18 68 15 57 16L58 12 47 18 48 14 39 23 39 19Z" fill="#e0feff"/>
<path d="M59 46Q69 54 77 44L77 48 85 46 83 50 94 55 85 55 87 57Z" fill="white"/>
<g fill="#cafcff"><circle cx="19" cy="41" r="2"/><circle cx="31" cy="13" r="1.7"/><circle cx="91" cy="36" r="1.8"/><circle cx="23" cy="24" r="2.6"/></g>`,
  `<path d="M4 51 25 32 46 29 35 41 45 47 30 63Z M55 31 76 30 97 49 50 63 59 48 48 42Z" fill="url(#g2)"/>
<path d="M6 53 29 65 40 52 26 56 16 49ZM57 55 87 44 96 50 49 65Z" fill="#f47917"/>
<path d="M17 41 11 24 28 18 32 29 36 15 48 15 45 29 36 36ZM60 29 60 14 78 19 73 38 66 35 68 29Z" fill="url(#g2)"/>
<path d="M17 27 26 24M19 32 28 29M21 37 30 34M65 21 73 23M64 26 72 28" stroke="#723820" stroke-width="2.7"/>
<path d="M5 16H31L37 10 43 17 51 2 54 26 60 10 70 10 76 6 79 10H94" stroke="#ffcf68" stroke-width="2.7" fill="none"/>
<path d="M8 31 3 35 8 37ZM83 24 89 20 93 27 86 31ZM47 57 52 49 46 49Z" fill="#ffec98"/>`,
  `<path d="M16 34 46 10 39 21 87 2 61 20 98 10 69 31 83 27 47 55C20 77 0 56 16 34Z" fill="#ff4125"/>
<path d="M14 42Q26 25 49 22L40 29 73 16 54 33 73 27 48 49Q25 72 14 42" fill="url(#g3)"/>
<circle cx="31" cy="46" r="15" fill="#ffe39b"/>
<path d="M17 42 23 34 35 33 45 42 42 52 33 59 21 56 16 49Z" fill="#d73d21"/><path d="M17 43 26 37 32 40 27 45 38 43 41 48 32 56 20 53Z" fill="#603033"/><path d="M22 40 27 42 22 48 18 47ZM35 34 41 41 35 40Z" fill="#ff9251"/>
<path d="M11 28 25 18M59 56 77 44M81 36 90 30M31 17 43 7" stroke="#ff8546" stroke-width="2.3"/><path d="M7 47 10 40 5 40ZM53 18 59 11 62 13ZM61 61 68 55 71 57Z" fill="#ffd483"/>`,
];
export const accents = ["#a6b5ff", "#48deff", "#ffbf51", "#ff714a", "#ff524a"];
export const icons = arts.map(
  (a, i) =>
    `<svg class="art" viewBox="0 0 100 70"><defs><linearGradient id="g${i}" x1="0" y1="0" x2=".44" y2="1"><stop stop-color="white"/><stop offset=".4" stop-color="${accents[i]}"/><stop offset="1" stop-color="${["#7989e7", "#188cff", "#ff9525", "#ffe067"][i]}"/></linearGradient></defs>${a}</svg>`,
);
