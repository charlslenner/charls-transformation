// Stick figures in exercise-specific poses. Only animate simple, unambiguous directions.
function art(e) {
  if (e.pic)
    return (
      '<img class="art" alt="Eigenes Übungsbild" src="' + esc(e.pic) + '">'
    );
  let i = +e.id;
  if (i === 29) return '<div class="breath" id="breath">Ruhig</div>';
  let arms =
      [
        "97,16 104,43 120,54 136,43 143,16",
        "155,54 120,54 155,60",
        "142,65 120,54",
        "101,28 101,55 120,54 139,55 139,28",
        "67,54 120,54 173,54",
      ][i] || "95,90 120,54 145,90",
    legs = "120,94 103,120 95,150 88,150 M120,94 137,120 145,150 152,150",
    torso = "120,54 120,94",
    head = "120 34",
    extra = "",
    arrow = "";
  if ([1, 2, 3, 11, 17, 27].includes(i)) {
    legs = "120,94 154,94 154,142 169,142 M120,94 145,100 145,148 160,148";
    extra = "M93 104H136V153";
  }
  if (e.id === reclinedHero.id) {
    head = "57 140";
    torso = "76,140 128,137";
    arms = "76,139 99,150 130,150";
    legs = "128,137 167,109 174,146 111,150";
  }
  if ([5, 12, 13, 24, 25, 26].includes(i))
    legs = "120,94 151,100 151,149 165,149 M120,94 94,130 67,147 78,147";
  if (i === 16) legs = "120,94 120,150 132,150 M120,94 145,113 131,125";
  if (i === 9) arms = "79,36 94,70 120,54 146,70 161,36";
  if (i === 10) {
    arms = "68,19 120,54 172,19";
    extra = "M45 16H195";
  }
  if (i === 20) {
    arms = "86,24 86,58 120,54 154,58 154,24";
    arrow = "M184 69V30l-6 7m6 -7 6 7";
  }
  if (i === 0) {
    extra = "M70 12H170";
    arrow = "M178 98V50l-6 7m6 -7 6 7";
  }
  if (i === 1 || i === 2)
    arrow = i === 1 ? "M154 39h40l-7 -6m7 6 -7 6" : "M194 40h-40l7 -6m-7 6 7 6";
  if (i === 3) {
    arrow = "M166 68V24l-6 7m6 -7 6 7";
  }
  if (i === 4) arrow = "M145 34h38l-7 -6m7 6 -7 6 M95 34H57l7 -6m-7 6 7 6";
  if (i === 6) {
    head = "99 54";
    torso = "104,73 124,116";
    arms = "104,73 134,86";
    legs = "124,116 158,89 183,122";
    extra = "M128 84h13";
  }
  if (i === 7) {
    extra = "M107 111H133";
    arrow = "M150 104h40l-7 -6m7 6 -7 6";
  }
  if (i === 8 || i === 22 || i === 19) {
    head = "56 111";
    torso = "76,113 124,94";
    arms = "76,113 111,128";
    legs = "124,94 157,73 177,122";
    if (i === 8) {
      legs += " M124,94 169,37";
      extra = "M147 59v24";
    }
    if (i === 22) extra = "M98 115a12 12 0 1 0 .1 0";
    if (i === 19) {
      torso = "76,113 124,113";
      arms = "117,68 76,113 47,143";
      legs = "124,113 148,139 189,139";
    }
  }
  if (i === 11) {
    arms = "120,54 164,74";
    extra += " M105 126l44 -7 22 -44h-14 M165 106a22 22 0 1 0 .1 0";
  }
  if (i === 12) extra = "M45 154h50v-10h50v-10h55";
  if (i === 13) extra = "M48 156H190V65h-22";
  if (i === 17) arrow = "M188 144v-30l-6 7m6 -7 6 7";
  if (i === 18 || i === 28) {
    head = "79 67";
    torso = "97,77 124,65 156,77";
    arms = "97,77 97,142";
    legs = "156,77 156,142 195,142";
    if (i === 28) {
      arms = "97,77 41,81";
      extra = "M30 88H65V150";
      legs = "156,77 169,150";
    }
  }
  if (i === 21) arrow = "M175 34h-30l7 -6m-7 6 7 6";
  if (i === 23 || i === 25 || i === 26) {
    extra = "M171 16V155";
    arms = "120,54 164,62 164,32";
  }
  if (i === 27) legs = "120,94 190,141 197,133 M120,94 145,98 145,148";
  if (i === 14 || i === 15)
    return frame(
      '<path d="M50 128Q71 117 74 36H103L100 79Q123 105 171 104Q201 109 189 128H147Q105 113 87 128Z" fill="#7da0ca"/><path d="' +
        (i === 14 ? "M161 86H112l8 -7m-8 7 8 7" : "M178 90V52l-7 8m7 -8 7 8") +
        '" stroke="#052659" stroke-width="4" fill="none"/>',
    );
  if (e.id !== reclinedHero.id && (!Number.isInteger(i) || i >= 30))
    return "<small>Eigenes Bild im Editor ergänzen.</small>";
  // Simple two-pose loops. Respect the operating system's reduced-motion setting.
  const animate = (attr, a, b) =>
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? ""
      : '<animate attributeName="' +
        attr +
        '" values="' +
        a +
        ";" +
        b +
        ";" +
        a +
        '" dur="4s" repeatCount="indefinite"/>';
  const endArms = {
    1: "130,67 120,54 130,71",
    2: "174,59 120,54",
    3: "110,8 106,26 120,54 134,26 130,8",
    20: "92,9 96,36 120,54 144,36 148,9",
  };
  if (i === 17)
    legs = "120,94 154,94 154,144 172,144 M120,94 145,100 145,149 163,149";
  return frame(
    '<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="' +
      extra +
      '" stroke="#5483B3" stroke-width="6"/><path d="M' +
      legs +
      '" stroke="#052659" stroke-width="11">' +
      (i === 17
        ? animate(
            "d",
            "M" + legs,
            "M120,94 154,90 154,133 172,144 M120,94 145,96 145,138 163,149",
          )
        : "") +
      '</path><polyline points="' +
      torso +
      '" stroke="#5483B3" stroke-width="19">' +
      (i === 18 ? animate("points", torso, "97,77 124,85 156,77") : "") +
      '</polyline><polyline points="' +
      arms +
      '" stroke="#052659" stroke-width="9">' +
      (endArms[i] ? animate("points", arms, endArms[i]) : "") +
      '</polyline><circle cx="' +
      head.split(" ")[0] +
      '" cy="' +
      head.split(" ")[1] +
      '" r="13" fill="#052659">' +
      (i === 21 ? animate("cx", 120, 114) : "") +
      '</circle><path d="' +
      arrow +
      '" stroke="#3974aa" stroke-width="4"><animate attributeName="opacity" values="1;.35;1" dur="2s" repeatCount="indefinite"/></path></g>',
  );
}
function frame(s) {
  return (
    '<svg class="art" viewBox="0 0 240 175" aria-label="Schematische Orientierung"><ellipse cx="120" cy="157" rx="95" ry="5" fill="#d5e7f8"/>' +
    s +
    "</svg><small>Schematische Orientierung. Nur einzelne Bewegungen sind animiert. Details mit der Physio klären.</small>"
  );
}
