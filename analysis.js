const average = (a) => (a.length ? sum(a, (x) => x) / a.length : null),
  range = (d, a, b) => d >= a && d <= b,
  span = (n, end = today()) => ({ a: add(end, 1 - n), b: end }),
  everything = () => ({ a: "1900-01-01", b: "2100-12-31" });
let windowA = everything(),
  windowB = span(30, add(today(), -30)),
  compare = false,
  bodyG = 7,
  bodyKey = "kg",
  filterG = "",
  filterId = "",
  metric = "kg",
  bucket = "Woche",
  device = "",
  filterModule = "";
function dates(o, cb) {
  return (
    grid(
      input("Von", o, "a", "date", noop) + input("Bis", o, "b", "date", noop),
    ) +
    B("Anwenden", () => {
      if (valid(o.a) && valid(o.b) && o.a <= o.b) cb();
      else alert("Zeitraum prüfen.");
    })
  );
}
function presets(o) {
  return [7, 30, 90, 365, 0]
    .map((n) =>
      B(n ? n + " T" : "Alle", () => {
        Object.assign(o, n ? span(n) : everything());
        render();
      }),
    )
    .join("");
}
function filters() {
  return (
    fold(
      "Zeitraum & Vergleich · " +
        (windowA.a === "1900-01-01"
          ? "Alle"
          : fmt(windowA.a) + " – " + fmt(windowA.b)),
      presets(windowA) +
        dates(windowA, render) +
        check("Zweiten Zeitraum vergleichen", { compare }, "compare", () => {
          compare = !compare;
          render();
        }) +
        (compare ? dates(windowB, render) : ""),
    ) +
    select(
      "Gruppierung",
      bucket,
      ["Tag", "Woche", "Monat", "Jahr"].map((x) => [x, x]),
      (v) => {
        bucket = v;
        render();
      },
    )
  );
}
const groupDate = (d) =>
    bucket === "Woche"
      ? mon(d)
      : bucket === "Monat"
        ? d.slice(0, 7) + "-01"
        : bucket === "Jahr"
          ? d.slice(0, 4) + "-01-01"
          : d,
  groupBy = (a, f) =>
    a.reduce((m, x) => {
      let k = f(x);
      (m[k] ??= []).push(x);
      return m;
    }, Object.create(null));
function chart(a, label) {
  a = a.filter((x) => Number.isFinite(x.v));
  if (!a.length) return small("Noch keine Werte für " + esc(label) + ".");
  let vs = a.map((x) => x.v),
    lo = Math.min(...vs),
    hi = Math.max(...vs),
    d = Date.parse(a[0].d),
    w = Date.parse(a.at(-1).d) - d,
    pts = a.map((x) => [
      12 + (w ? ((Date.parse(x.d) - d) * 276) / w : 138),
      hi === lo ? 66 : 116 - ((x.v - lo) * 98) / (hi - lo),
    ]);
  return (
    "<h3>" +
    esc(label) +
    "</h3>" +
    row(small("Min. " + num(lo)), small("Max. " + num(hi))) +
    '<svg viewBox="0 0 300 132" width="100%" role="img" aria-label="' +
    esc(label) +
    '"><path d="M10 18H290M10 67H290M10 116H290" stroke="#d9e6f4"/><polyline fill="none" stroke="#5483b3" stroke-width="3" stroke-linejoin="round" points="' +
    pts.join(" ") +
    '"/>' +
    pts
      .map(
        ([x, y]) =>
          '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#052659"/>',
      )
      .join("") +
    "</svg>" +
    row(small(fmt(a[0].d)), small(fmt(a.at(-1).d))) +
    fold("Werte anzeigen", a.map((x) => row(fmt(x.d), num(x.v))).join(""))
  );
}
const series = (a, f) =>
    Object.entries(groupBy(sorted(a), (x) => groupDate(x.d))).map(([d, x]) => ({
      d,
      v: f(x),
    })),
  values = (a, k) => a.map((x) => x[k]).filter(Number.isFinite),
  delta = (a) => (a.length > 1 ? a.at(-1) - a.at(-2) : null),
  change = (v) => (v == null ? "–" : (v > 0 ? "+" : "") + num(v));
function summaryRecord(r) {
  return (
    small(fmt(r.d) + " " + esc(r.time)) +
    "<p>" +
    Object.entries(fields[r.g - 7])
      .filter(([k]) => r[k] != null)
      .map(([k, n]) => n + " " + num(r[k]))
      .join(" · ") +
    "</p>" +
    (r.kg && S.height
      ? "BMI bei " + S.height + " cm · " + num(r.kg / (S.height / 100) ** 2)
      : "") +
    esc(r.note)
  );
}
function body() {
  let g = bodyG,
    f = fields[g - 7];
  if (!f[bodyKey]) bodyKey = Object.keys(f)[0];
  return (
    title("Körperdaten") +
    select("Bereich", g, options(categories).slice(7), (v) => {
      bodyG = +v;
      render();
    }) +
    P("+ " + categories[g] + " erfassen", () => editRecord(g)) +
    (g === 7 ? fold("Beurer CSV importieren", csvInput()) : "") +
    filters() +
    select("Messwert", bodyKey, Object.entries(f), (v) => {
      bodyKey = v;
      render();
    }) +
    [windowA, ...(compare ? [windowB] : [])]
      .map((o, i) => {
        let a = sorted(
            S.records.filter((r) => r.g === g && range(r.d, o.a, o.b)),
          ),
          v = values(a, bodyKey);
        return (
          card(
            title(i ? "Vergleich" : "Letzter Eintrag") +
              (a.length ? summaryRecord(a.at(-1)) : "Noch keine Einträge.") +
              "<p>" +
              f[bodyKey] +
              " · zuletzt " +
              num(v.at(-1)) +
              " · Änderung " +
              change(delta(v)) +
              " · Ø " +
              num(average(v)) +
              "</p>" +
              chart(
                series(a, (x) => average(values(x, bodyKey))),
                f[bodyKey] + " · Mittel pro " + bucket,
              ) +
              (g === 9
                ? chart(
                    series(
                      period(o.a, o.b).filter((l) => done(l).length),
                      (x) => x.length,
                    ),
                    "Trainings pro " + bucket,
                  )
                : "") +
              small(
                "Lücken werden überbrückt. Körperzusammensetzung ist geschätzt.",
              ),
          ) +
          fold(
            "Einträge bearbeiten (" + a.length + ")",
            a
              .reverse()
              .map((r) =>
                L(fmt(r.d) + " " + r.time + " · " + num(r[bodyKey]), () =>
                  editRecord(g, r),
                ),
              )
              .join(""),
          )
        );
      })
      .join("")
  );
}
function volume(r) {
  return r.g === 0 && r.mode !== "Hilfe" && r.kg != null && r.rep != null
    ? r.kg * r.rep * (r.mode === "Pro Hantel" ? 2 : 1)
    : null;
}
function best(a) {
  let out = [];
  for (let rows of Object.values(
    groupBy(
      a.filter((r) => r.g === 0 && r.kg != null && r.rep > 0),
      (r) => JSON.stringify([r.id, r.mode, r.rep]),
    ),
  )) {
    let r = rows.reduce((a, b) =>
      (a.mode === "Hilfe" ? b.kg < a.kg : b.kg > a.kg) ? b : a,
    );
    out.push({
      Übung: r.name,
      Art: weight(r),
      Wdh: r.rep,
      kg: r.kg,
      Datum: r.d,
    });
  }
  return out;
}
function performanceView(a) {
  if (!a.length) return small("Noch keine bestätigten Sätze.");
  let v = values(
      a.map((r) => ({ v: volume(r) })),
      "v",
    ),
    b = best(a),
    last = a.at(-1),
    p = a
      .filter(
        (r) =>
          r.log !== last.log &&
          r.mode === last.mode &&
          r.rep === last.rep &&
          r.kg != null,
      )
      .at(-1);
  return (
    "<p>" +
    a.length +
    " Einträge · Volumen " +
    (v.length ? num(sum(v, (x) => x)) + " kg" : "–") +
    "</p>" +
    small(
      "Volumen nur für bekannte externe Last im Krafttraining, bei zwei Hanteln doppelt. Weniger Hilfe bei gleichen Wiederholungen kann Fortschritt bedeuten.",
    ) +
    (p && last.kg != null
      ? "<p>Letzter Satz gegenüber " +
        fmt(p.d) +
        " bei " +
        last.rep +
        " Wdh. · " +
        weight(last) +
        " " +
        change(last.kg - p.kg) +
        "</p>"
      : "") +
    fold(
      "Bestwerte je Wiederholungszahl",
      b
        .map(
          (x) =>
            "<p>" +
            esc(x.Übung) +
            " · " +
            x.Wdh +
            " × " +
            num(x.kg) +
            " " +
            x.Art +
            " · " +
            fmt(x.Datum) +
            "</p>",
        )
        .join("") || "Noch keine.",
    ) +
    ["kg", "rep"]
      .map((k) =>
        chart(
          a.map((r) => ({ d: r.d, v: r[k] })),
          k === "kg" ? weight(last) : metrics[k],
        ),
      )
      .join("")
  );
}
function stats() {
  return (
    title("Fortschritt") +
    link("Kalender öffnen", "calendar") +
    filters() +
    card(
      select(
        "Modulkategorie",
        filterG,
        [["", "Alle"], ...options(groups)],
        (v) => {
          filterG = v;
          render();
        },
      ) +
        select(
          "Modul",
          filterModule,
          [
            ["", "Alle"],
            ...uniq(S.logs.flatMap((l) => l.rows.map((r) => r.module))).map(
              (x) => [x, x],
            ),
          ],
          (v) => {
            filterModule = v;
            render();
          },
        ) +
        select(
          "Übung",
          filterId,
          [["", "Alle"], ...S.ex.map((e) => [e.id, e.name])],
          (v) => {
            filterId = v;
            render();
          },
        ) +
        select(
          "Ausdauergerät",
          device,
          [
            ["", "Alle"],
            ...uniq(
              S.logs.flatMap((l) =>
                done(l)
                  .map((r) => r.device)
                  .filter(Boolean),
              ),
            ).map((x) => [x, x]),
          ],
          (v) => {
            device = v;
            render();
          },
        ) +
        select(
          "Messgrösse",
          metric,
          Object.entries({
            ...metrics,
            sets: "Einträge",
            volume: "Volumen · kg",
          }),
          (v) => {
            metric = v;
            render();
          },
        ),
    ) +
    [windowA, ...(compare ? [windowB] : [])]
      .map((o, i) => {
        let logs = sorted(period(o.a, o.b)),
          match = (r) =>
            (!filterModule || r.module === filterModule) &&
            (filterG === "" || r.g === +filterG) &&
            (!filterId || r.id === filterId) &&
            (!device || r.device === device),
          a = logs.flatMap((l) =>
            done(l)
              .filter(match)
              .map((r) => ({ ...r, d: l.d, log: l.id })),
          ),
          ls = logs.filter((l) => a.some((r) => r.log === l.id)),
          cardio = a.filter((r) => r.g === 2),
          total = (k) => ["min", "distance", "volume"].includes(k),
          calc = (x) => {
            if (metric === "sets") return x.length;
            let v = x
              .map((r) => (metric === "volume" ? volume(r) : r[metric]))
              .filter(Number.isFinite);
            return v.length
              ? total(metric)
                ? sum(v, (n) => n)
                : average(v)
              : null;
          };
        return (
          card(
            title(i ? "Vergleich" : "Überblick") +
              '<b class="big">' +
              ls.length +
              "</b> Trainings · " +
              num(sum(ls, (l) => l.elapsed) / 60) +
              " Min gesamte Sitzungszeit<p>" +
              num(sum(cardio, (r) => r.min)) +
              " Min Ausdauer · " +
              a.length +
              " bestätigte Einträge</p>" +
              chart(
                series(ls, (x) => x.length),
                "Trainings pro " + bucket,
              ) +
              chart(
                series(cardio, (x) => sum(x, (r) => r.min)),
                "Ausdauer · Minuten pro " + bucket,
              ) +
              chart(
                series(a, calc),
                (metrics[metric] || metric) +
                  " · " +
                  (total(metric) || metric === "sets" ? "Summe" : "Mittel") +
                  " pro " +
                  bucket,
              ) +
              small(
                "Für vergleichbare Lasten eine einzelne Übung auswählen. Nur belegte Zeiträume werden gezeigt.",
              ) +
              fold(
                "Abgeschlossene Module",
                ls
                  .flatMap((l) =>
                    uniq(l.rows.filter(match).map((r) => r.mod))
                      .filter((m) =>
                        l.rows.filter((r) => r.mod === m).every((r) => r.ok),
                      )
                      .map(
                        (m) =>
                          "<p>" +
                          fmt(l.d) +
                          " · " +
                          esc(l.rows.find((r) => r.mod === m).module) +
                          "</p>",
                      ),
                  )
                  .join(""),
              ) +
              (filterId ? performanceView(a) : ""),
          ) +
          card(
            title("Trainingshistorie") +
              (logs
                .reverse()
                .filter((l) => l.rows.some(match))
                .map(logLink)
                .join("") || "Hier erscheinen deine gespeicherten Trainings."),
          )
        );
      })
      .join("") +
    link("KI-Analyse vorbereiten", "export")
  );
}
let exportRange = span(30),
  include = categories.map((_, i) => i < 7);
const selectedGroups = () => categories.filter((_, i) => include[i]),
  promptText = () =>
    "Analysiere meine Daten aus Charls Transformation vom " +
    fmt(exportRange.a) +
    " bis " +
    fmt(exportRange.b) +
    " für " +
    selectedGroups().join(", ") +
    ". Vergleiche belegte Zeiträume, Ziele und Bestleistungen. Trenne bestätigte Leistungen von Plänen und Teiltrainings. Fehlende Werte bleiben unbekannt. Bei gleicher Wiederholungszahl kann weniger Klimmzughilfe Fortschritt bedeuten. Unterscheide Beobachtungen von Vermutungen. Gib realistische Vorschläge ohne Diagnosen. Änderungen an der Physio mit der Fachperson abstimmen.";
function report() {
  let { a, b } = exportRange;
  if (!valid(a) || !valid(b) || a > b || !selectedGroups().length)
    throw Error("Zeitraum und Auswahl prüfen.");
  let sessions = [],
    sets = [],
    actual = [],
    plans = [],
    goals = [],
    measure = [[], [], []];
  S.goals.forEach((v, i) => {
    if (i === 0 ? include[0] && include[1] : include[i + 1])
      goals.push({ Ziel: goalNames[i], proWoche: v });
  });
  for (let l of sorted(period(a, b))) {
    let rows = l.rows.filter((r) => include[r.g]);
    if (!rows.length) continue;
    let id = sessions.length + 1,
      full = rows.length === l.rows.length;
    sessions.push({
      ID: id,
      Datum: l.d,
      Quelle: l.planned ? "Tagesplan" : "spontan",
      Status: rows.every((r) => r.ok)
        ? "Auswahl abgeschlossen"
        : rows.some((r) => r.ok)
          ? "teilweise"
          : "ohne Bestätigung",
      Sekunden: full ? l.elapsed : null,
      Bestätigt: rows.filter((r) => r.ok).length,
    });
    for (let r of rows) {
      let x = {
        ID: id,
        Datum: l.d,
        Kategorie: groups[r.g],
        Modul: r.module,
        Übung: r.name,
        Runde: r.round,
        Satz: r.set,
        Seite: r.side,
        Status: r.ok ? "bestätigt" : r.skip ? "übersprungen" : "offen",
      };
      if (r.ok) {
        actual.push({ ...r, d: l.d, log: id });
        Object.assign(x, {
          Gewichtsart: weight(r),
          Gerät: r.device,
          Band: r.band,
        });
        for (let k in metrics) x[metrics[k]] = r[k] ?? null;
        x.Volumen_kg = volume(r);
      }
      sets.push(x);
    }
  }
  let begin =
      a === "1900-01-01" ? [S.start, ...Object.keys(S.dates)].sort()[0] : a,
    end = b === "2100-12-31" ? today() : b;
  for (let d = begin; d <= end; d = add(d, 1))
    for (let i of scheduled(d)) {
      let m = S.mods[i];
      if (include[m.g])
        plans.push({
          Datum: d,
          Kategorie: groups[m.g],
          Modul: m.name,
          Status: "Kalender laut aktueller Vorlage",
        });
    }
  for (let r of sorted(S.records)) {
    if (!include[r.g] || !range(r.d, a, b)) continue;
    let x = { Datum: r.d, Zeit: r.time };
    for (let [k, t] of Object.entries(fields[r.g - 7])) x[t] = r[k] ?? null;
    if (r.g === 8) x.Notiz = r.note;
    if (r.g === 7) x.OriginalBMI = r.originalBMI;
    measure[r.g - 7].push(x);
  }
  let weeks = Object.entries(groupBy(actual, (r) => mon(r.d))).map(
    ([d, x]) => ({
      Montag: d,
      Trainings: uniq(x.map((r) => r.log)).length,
      Einträge: x.length,
      ...(include[2]
        ? {
            Ausdauerminuten: sum(
              x.filter((r) => r.g === 2),
              (r) => r.min,
            ),
          }
        : {}),
    }),
  );
  weeks.forEach((w, i) => {
    w.ÄnderungTrainings =
      i && add(weeks[i - 1].Montag, 7) === w.Montag
        ? w.Trainings - weeks[i - 1].Trainings
        : null;
  });
  let changes = [];
  for (let x of Object.values(
    groupBy(
      actual.filter((r) => r.g === 0 && r.rep != null && r.kg != null),
      (r) => JSON.stringify([r.id, r.mode, r.rep]),
    ),
  )) {
    let first = x[0],
      last = x.at(-1);
    if (first.log !== last.log)
      changes.push({
        Messwert:
          first.name + " · " + weight(first) + " bei " + first.rep + " Wdh.",
        Erster: first.kg,
        Letzter: last.kg,
        Differenz: last.kg - first.kg,
      });
  }
  measure.forEach((a, i) => {
    for (let k of Object.values(fields[i])) {
      let v = values(a, k);
      if (v.length)
        changes.push({
          Messwert: k,
          Erster: v[0],
          Letzter: v.at(-1),
          Differenz: v.length > 1 ? v.at(-1) - v[0] : null,
        });
    }
  });
  return {
    Auswahl: [
      {
        Von: a,
        Bis: b,
        Bereiche: selectedGroups().join(", "),
        Fokus: [
          "Oberkörper aufbauen",
          "Stabilität verbessern",
          "Ausdauer verbessern",
          "Füsse stabilisieren",
          "Haltung verbessern",
          "Beweglichkeit fördern",
          "Entspannung",
          "Körperentwicklung beobachten",
          "Sicher gehen",
          "Erholung beobachten",
        ]
          .filter((_, i) => include[i])
          .join(", "),
      },
    ],
    Wochenziele: goals,
    Kalender: plans,
    Training: sessions,
    Sätze: sets,
    ...(include[2]
      ? {
          Ausdauer: sets.filter(
            (x) => x.Kategorie === groups[2] && x.Status === "bestätigt",
          ),
        }
      : {}),
    Wochen: weeks,
    Bestwerte: best(actual),
    Veränderungen: changes,
    ...Object.fromEntries(
      measure
        .map((x, i) => [categories[i + 7], x])
        .filter((_, i) => include[i + 7]),
    ),
  };
}
const keys = (a) => uniq(a.flatMap(Object.keys)),
  csvCell = (x) =>
    '"' +
    (typeof x === "string" && /^[\s]*[=+@-]/.test(x) ? "'" : "") +
    String(x ?? "").replaceAll('"', '""') +
    '"',
  csv = (a) =>
    "\ufeff" +
    [keys(a), ...a.map((r) => keysCached(a).map((k) => r[k]))]
      .map((row) => row.map(csvCell).join(";"))
      .join("\r\n"),
  cacheKeys = new WeakMap();
function keysCached(a) {
  if (!cacheKeys.has(a)) cacheKeys.set(a, keys(a));
  return cacheKeys.get(a);
}
function markdown(o) {
  let cell = (x) =>
    String(x ?? "–")
      .replaceAll("|", "\\|")
      .replace(/[\r\n]/g, " ")
      .replaceAll("<", "&lt;");
  return (
    "# Charls Transformation\n\n" +
    promptText() +
    "\n\nNur bestätigte Einträge zählen. Die Sitzungsdauer entfällt bei ausgeblendeten Modulen. Kalender laut aktuellem Plan. Wochen beginnen montags. Bestwerte je Wiederholungszahl. Volumen = externe kg × Wiederholungen, bei zwei Hanteln × 2.\n" +
    Object.entries(o)
      .map(
        ([k, a]) =>
          "\n## " +
          k +
          "\n\n" +
          (a.length
            ? [
                keys(a),
                keys(a).map(() => "---"),
                ...a.map((r) => keysCached(a).map((k) => cell(r[k]))),
              ]
                .map((x) => "| " + x.join(" | ") + " |")
                .join("\n")
            : "Keine Einträge.") +
          "\n",
      )
      .join("")
  );
}
async function send(name, data, share = false) {
  let f = new File([data], name, {
    type: name.endsWith(".json")
      ? "application/json"
      : name.endsWith(".csv")
        ? "text/csv"
        : "text/markdown",
  });
  if (share && navigator.canShare?.({ files: [f] })) {
    try {
      return await navigator.share({ files: [f] });
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  let a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function exportView() {
  return (
    title("KI-Analyse vorbereiten") +
    card(
      presets(exportRange) +
        dates(exportRange, render) +
        categories.map((x, i) => check(x, include, i, render)).join("") +
        small(
          "Nur ausgewählte Daten werden exportiert. Prüfe eigene Namen und Notizen. Keine automatische Übertragung. Bei gemischten Sitzungen entfällt die Dauer, wenn Kategorien fehlen.",
        ) +
        P("Export vorbereiten", () => {
          let o = report(),
            buttons = (n, data) =>
              row(
                B(n, () => send(n, data)),
                B("Teilen", () => send(n, data, true)),
              );
          preview = {
            html: () =>
              title("Analyseexport") +
              card(
                buttons("Analyse.json", JSON.stringify(o, null, 2)) +
                  buttons("Bericht.md", markdown(o)) +
                  Object.entries(o)
                    .filter(([, a]) => a.length)
                    .map(([k, a]) => buttons(k + ".csv", csv(a)))
                    .join(""),
              ) +
              card(
                title("Analyseauftrag") +
                  '<textarea id="prompt">' +
                  esc(promptText()) +
                  "</textarea>" +
                  B("Text kopieren", async () => {
                    $("#prompt").select();
                    await navigator.clipboard.writeText($("#prompt").value);
                    alert("Kopiert.");
                  }),
              ) +
              link("Auswahl ändern", "export"),
          };
          go("preview");
        }),
    )
  );
}
