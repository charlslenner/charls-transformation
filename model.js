const groups = [
    "Oberkörper",
    "Physiotherapie",
    "Ausdauer",
    "Fussstabilität",
    "Mobility & Haltung",
    "Stretching",
    "Entspannung",
  ],
  categories = [...groups, "Körperanalyse", "Fussbeschwerden", "Regeneration"],
  week = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const catalog =
  `Unterstützte Klimmzüge|Assistenzgerät · Rücken, Bizeps|Schultern kontrollieren, Ellbogen nach unten ziehen und langsam absenken. Schwung vermeiden.
Brustpresse|Presse · Brust, Trizeps|Griffe auf Brusthöhe nach vorne drücken und kontrolliert zurückführen. Schultern tief lassen.
Rudern am Kabelzug|Kabel · Rücken, Bizeps|Griff zum Bauch ziehen, Arme langsam strecken. Oberkörper ruhig halten.
Schulterdrücken sitzend|Kurzhanteln · Schulter, Trizeps|Hanteln von Schulterhöhe nach oben drücken und absenken. Hohlkreuz vermeiden.
Reverse Butterfly|Gerät · hintere Schulter, Rücken|Arme leicht gebeugt nach aussen führen und langsam zurückbringen. Schultern nicht hochziehen.
Back Lunges|Freie Fläche · Beine, Gesäss|Zurücktreten, beide Knie beugen und kontrolliert zurückkehren. Vorderes Knie stabil führen.
Russian Twists|Matte, Gewicht · Rumpf|Im Sitz den Oberkörper kontrolliert abwechselnd drehen. Schwung vermeiden.
Banded Sidesteps|Band · seitliche Hüfte|Mit leichter Kniebeugung seitwärts gehen. Knie stabil und Band gespannt halten.
Einbeinige Glute Bridge|Matte, Theraband am Knie · Gesäss|In Rückenlage über ein Standbein das Becken heben und senken. Gegen den Bandzug seitlich stabilisieren. Becken gerade halten.
W-Pulls|Nach Absprache · Schulterblattmuskeln|Arme kontrolliert zur W-Position führen. Nacken locker lassen. Zugrichtung und Band mit der Physio klären.
Shoulder Pass-Throughs|Holzstab oder Besenstiel · Schulter|Stab breit greifen und im angenehmen Bereich über Kopf führen. Kein Ausweichen ins Hohlkreuz. Griffweite abklären.
Fahrradergometer|Ergometer · Beine|Gleichmässig und moderat treten. Becken ruhig halten.
Stairmaster|Treppengerät · Beine|Kontrolliert und moderat steigen. Nicht auf den Griffen abstützen. Bei Beschwerden durch angenehme Fahrradzeit ersetzbar.
Laufband|Laufband · Beine|In angenehmem Tempo aufrecht gehen. Keine erzwungen grossen Schritte. Bei Beschwerden ist Fahrrad eine Alternative.
Short Foot|Stuhl · Fussgewölbe|Im Sitzen den Vorfuss sanft zur Ferse ziehen, fünf Sekunden halten und lösen. Zehen nicht krallen.
Toe Yoga|Stuhl · Zehen|Grosszehe und kleine Zehen abwechselnd anheben. Fuss ruhig halten.
Einbeinstand|Stabile Stütze · Fuss, Hüfte|Neben einer sicheren Stütze Gewicht verlagern und einen Fuss leicht abheben. Bei Bedarf festhalten.
Heel Raises sitzend|Stuhl · Wade|Im Sitzen Fersen gleichmässig anheben und absenken. Füsse nicht wegkippen lassen.
Cat-Cow|Matte · Wirbelsäule|Im Vierfüssler Rücken sanft runden und wieder öffnen. Kopf mitführen, Endposition nicht erzwingen.
Open Book|Matte · Brustwirbelsäule|In Seitenlage Knie zusammenlassen, oberen Arm nach hinten öffnen und zurückführen. Becken ruhig halten.
Wall Angels|Wand · Schulter, Rücken|Rücken anlehnen und gebeugte Arme langsam auf und ab führen. Kein Hohlkreuz erzwingen.
Chin Tucks|Freie Fläche · tiefe Halsmuskeln|Kopf waagrecht zurückschieben, 3–5 Sekunden halten und lösen. Blick gerade lassen.
Brustwirbelsäule mobilisieren|Faszienrolle · oberer Rücken|Rolle quer unter den oberen Rücken legen. Kopf stützen und sanft über die Rolle öffnen. Lendenbereich ruhig halten.
Brustdehnung|Türrahmen · Brust|Unterarm anlegen und Oberkörper leicht wegdrehen. Schulter locker lassen.
Hüftbeugerdehnung|Matte · vordere Hüfte|Im Halbkniestand Becken leicht aufrichten und nach vorne verlagern. Hohlkreuz vermeiden.
Wadendehnung gestreckt|Wand · Wade|Im Ausfallschritt hinteres Knie gestreckt lassen, Ferse am Boden. Langsam nach vorne lehnen.
Wadendehnung gebeugt|Wand · tiefe Wade|Hinteres Knie leicht beugen und Gewicht vorverlagern. Ferse unten halten.
Oberschenkelrückseite|Stuhl · hinterer Oberschenkel|Im Sitzen ein Bein nach vorne stellen. Aus der Hüfte leicht vorbeugen, Rücken lang lassen.
Latissimus-Dehnung|Stabile Ablage · seitlicher Rücken|Eine Hand auflegen, Hüfte zurückführen und Seite lang werden lassen. Schulter nicht erzwingen.
Zwerchfellatmung|Bequemer Sitz · Zwerchfell|Sanft einatmen und etwas länger ausatmen. Dem eigenen Rhythmus folgen, nichts erzwingen.`.split(
    "\n",
  );
const uid = () => crypto.randomUUID(),
  copy = structuredClone.bind(window),
  seq = (n) => Array.from({ length: n }, (_, i) => i),
  today = () =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(
      new Date(),
    ),
  add = (d, n) =>
    new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10),
  day = (d) => (new Date(d).getUTCDay() + 6) % 7,
  mon = (d) => add(d, -day(d)),
  fmt = (d) => d.split("-").reverse().join("."),
  valid = (d) =>
    typeof d === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    isFinite(Date.parse(d)) &&
    add(d, 0) === d;
const fields = [
  {
    kg: "Gewicht · kg",
    fat: "Fett · %",
    mus: "Muskeln · %",
    water: "Wasser · %",
    bone: "Knochen · kg",
    bmi: "BMI der Waage",
  },
  {
    lp: "Schmerz links",
    rp: "Schmerz rechts",
    lb: "Brennen links",
    rb: "Brennen rechts",
    stable: "Gehstabilität",
  },
  {
    sleep: "Schlaf · h",
    quality: "Schlafqualität",
    energy: "Energie",
    stress: "Stress",
  },
];
const mobilityShoulderIds = ["9", "10"];
const foamRollExerciseId = "22";
const hipFlexorStretchId = "24";
const hiddenExerciseIds = [foamRollExerciseId, hipFlexorStretchId];
const reclinedHero = {
  id: "reclined-hero",
  name: "Liegende Heldenpose",
  gear: "Matte · Oberschenkelvorderseite, vordere Hüfte",
  info: "Knie dich mit den Schienbeinen auf die Matte und senke das Gesäss zu den Fersen. Stütze dich mit den Händen ab und lehne dich langsam zurück, bis du einen angenehmen Zug vorne an den Oberschenkeln spürst. Bleib auf den Händen oder Unterarmen abgestützt oder leg den Rücken ab, wenn das bequem geht.",
  g: 5,
  place: "Home",
  sets: 1,
  rep: null,
  sec: 30,
  min: null,
  kg: null,
  rest: 0,
  side: false,
  mode: "Gesamt",
  band: "",
};
function fresh() {
  let ex = catalog.map((s, i) => {
    let [name, gear, info] = s.split("|"),
      id = String(i),
      g = [5, 11, 14, 18, 23, 29, 30].findIndex((n) => i < n);
    return {
      id,
      name,
      gear,
      info,
      g: mobilityShoulderIds.includes(id) ? 4 : g,
      place: g < 3 ? "Gym" : "Home",
      sets: g === 0 ? 3 : g === 3 || i === 21 ? 2 : 1,
      rep:
        [
          12,
          12,
          12,
          12,
          12,
          6,
          20,
          20,
          12,
          12,
          10,
          null,
          null,
          null,
          8,
          10,
          null,
          12,
          10,
          8,
          10,
          10,
          8,
        ][i] ?? null,
      sec: { 14: 5, 16: 20, 21: 4 }[i] ?? (g === 5 ? 30 : null),
      min: g === 2 ? 10 : g === 6 ? 5 : null,
      kg: null,
      rest: g === 0 ? (i < 3 ? 120 : 90) : 0,
      side: [5, 7, 8, 14, 15, 16, 17, 19].includes(i) || g === 5,
      mode: i === 0 ? "Hilfe" : i === 3 ? "Pro Hantel" : "Gesamt",
      band: "",
    };
  });
  let mods = groups.map((name, g) => ({
    name,
    g,
    place: g < 3 ? "Gym" : "Home",
    ids: ex
      .filter((e) => e.g === g && e.id !== foamRollExerciseId)
      .map((e) => (e.id === hipFlexorStretchId ? reclinedHero.id : e.id)),
    rounds: g === 1 ? 4 : 1,
  }));
  ex.push({ ...reclinedHero });
  mods.push(
    { name: "Aufwärmen", g: 2, place: "Gym", ids: ["11"], rounds: 1 },
    {
      name: "Ausdauer danach",
      g: 2,
      place: "Gym",
      ids: ["12", "13"],
      rounds: 1,
    },
  );
  return {
    v: 1,
    physioRoundsUpdated: true,
    mobilityShouldersUpdated: true,
    height: null,
    start: today(),
    goals: [3, 100, 2, 2, 2],
    ex,
    mods,
    plans: [{ name: "Zwei Wochen", days: seq(14).map(() => []) }],
    active: 0,
    dates: {},
    logs: [],
    records: [],
    live: null,
  };
}
function migratePhysioRounds(state) {
  if (state.physioRoundsUpdated === true) return false;
  for (const module of state.mods) {
    if (module.g === 1 && module.name === groups[1] && module.rounds === 3)
      module.rounds = 4;
  }
  state.physioRoundsUpdated = true;
  return true;
}
function migrateState(state) {
  const roundsChanged = migratePhysioRounds(state);
  const shouldersChanged = migrateShoulderMobility(state);
  const stretchChanged = migrateReclinedHero(state);
  let foamRollRemoved = false;
  for (const module of state.mods) {
    if (!module.ids.includes(foamRollExerciseId)) continue;
    module.ids = module.ids.filter((id) => id !== foamRollExerciseId);
    foamRollRemoved = true;
  }
  return roundsChanged || shouldersChanged || foamRollRemoved || stretchChanged;
}
function migrateReclinedHero(state) {
  let changed = false;
  if (!state.ex.some((e) => e.id === reclinedHero.id)) {
    state.ex.push({ ...reclinedHero });
    changed = true;
  }
  for (const module of state.mods) {
    if (!module.ids.includes(hipFlexorStretchId)) continue;
    module.ids = module.ids.map((id) =>
      id === hipFlexorStretchId ? reclinedHero.id : id,
    );
    changed = true;
  }
  return changed;
}
function migrateShoulderMobility(state) {
  if (state.mobilityShouldersUpdated === true) return false;

  const shoulders = state.ex.filter((e) => mobilityShoulderIds.includes(e.id));
  const ids = shoulders.map((e) => e.id);
  for (const e of shoulders) {
    if (e.g === 1) e.g = 4;
  }
  for (const module of state.mods) {
    if (module.g === 1) {
      module.ids = module.ids.filter((id) => !ids.includes(id));
    } else if (module.g === 4 && module.name === groups[4]) {
      module.ids.push(...ids.filter((id) => !module.ids.includes(id)));
    }
  }
  state.mobilityShouldersUpdated = true;
  return true;
}
const cycle = (d) =>
    Math.floor((Date.parse(mon(d)) - Date.parse(mon(S.start))) / 604800000) % 2,
  plan = () => S.plans[S.active],
  scheduled = (d) =>
    S.dates[d] ?? (d < S.start ? [] : plan().days[cycle(d) * 7 + day(d)]),
  exercise = (id) => S.ex.find((e) => e.id === id),
  done = (l) => l.rows.filter((r) => r.ok),
  sum = (a, f) => a.reduce((s, x) => s + (f(x) ?? 0), 0),
  uniq = (a) => [...new Set(a)],
  sorted = (a) =>
    a
      .slice()
      .sort((a, b) =>
        (a.d + (a.time || "")).localeCompare(b.d + (b.time || "")),
      );
function parseCSV(t, old) {
  let lines = t.replace(/\r/g, "").split("\n"),
    h = lines.findIndex((x) => /^"?Datum"?[;,\t]/i.test(x.trim())),
    sep = h < 0 ? "" : lines[h].match(/[;,\t]/)?.[0];
  if (!sep) throw Error("Keine Beurer-Kopfzeile gefunden.");
  let rows = [],
    row = [],
    v = "",
    q = false;
  for (let c of lines.slice(h).join("\n") + "\n") {
    if (c === '"') q = !q;
    else if (!q && (c === sep || c === "\n")) {
      row.push(v.trim());
      v = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else v += c;
  }
  if (q) throw Error("Unvollständiges CSV-Feld.");
  let head = rows.shift().map((x) => x.toLowerCase()),
    map = {
      kg: "kg",
      fat: "körperfett",
      mus: "muskeln",
      water: "wasser",
      bone: "knochen",
      bmi: "bmi",
    };
  if (!head.includes("kg")) throw Error("Spalte kg fehlt.");
  let key = (r) =>
      JSON.stringify([
        r.d,
        r.time || "",
        ...Object.keys(map).map((k) => r[k] ?? null),
      ]),
    seen = new Set(old.filter((r) => r.g === 7).map((r) => r.source || key(r))),
    data = [],
    dup = 0,
    bad = 0,
    missing = 0;
  for (let a of rows) {
    if (!a.some(Boolean)) continue;
    let get = (k) => a[head.indexOf(k)] || "",
      d = get("datum").split(".").reverse().join("-"),
      time = get("uhrzeit")
        .replace(/^(\d):/, "0$1:")
        .replace(/^(\d\d:\d\d):00$/, "$1");
    if (
      !valid(d) ||
      (time && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time))
    ) {
      bad++;
      continue;
    }
    let r = { id: uid(), g: 7, d, time };
    for (let [k, n] of Object.entries(map)) {
      let s = get(n).replace(/\s*%$/, "").replace(",", ".");
      if (!s) continue;
      let x = Number(s);
      if (
        /^\d+(\.\d+)?$/.test(s) &&
        isFinite(x) &&
        x >= 0 &&
        (!["fat", "water", "mus"].includes(k) || x <= 100) &&
        (!["kg", "bmi"].includes(k) || x > 0)
      )
        r[k] = x;
      else missing++;
    }
    if (!Object.keys(map).some((k) => r[k] != null)) {
      bad++;
      continue;
    }
    r.source = key(r);
    r.originalBMI = r.bmi ?? null;
    if (seen.has(r.source)) {
      dup++;
      continue;
    }
    seen.add(r.source);
    data.push(r);
  }
  return { data, dup, bad, missing };
}
