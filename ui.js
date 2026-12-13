let S,
  db,
  actions = [],
  page = location.hash.slice(1) || "home",
  arg,
  offline = false,
  selected = today(),
  combo = [],
  draft,
  preview,
  timer = null,
  remaining = 0,
  kind = "",
  notice = "",
  revision = 0,
  persisted = 0,
  blocked = false;
const $ = (s) => document.querySelector(s),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  card = (x) => "<section>" + x + "</section>",
  fold = (t, x) =>
    "<details><summary>" + esc(t) + "</summary>" + x + "</details>",
  row = (a, b) => '<div class="row">' + a + b + "</div>",
  grid = (x) => '<div class="grid">' + x + "</div>",
  small = (x) => "<small>" + x + "</small>",
  title = (x) => "<h2>" + esc(x) + "</h2>",
  bind = (f) => actions.push(f) - 1,
  B = (t, f, c = "", attrs = "") =>
    '<button type="button" class="' + c + '" data-click="' + bind(f) + '" ' +
    attrs + ">" + t + "</button>",
  P = (t, f) => B(t, f, "primary wide"),
  L = (t, f) =>
    B('<span>' + esc(t) + '</span><span aria-hidden="true">›</span>', f, "link wide"),
  link = (t, p, a) => L(t, () => go(p, a)),
  num = (x) => (x == null ? "–" : Number(x.toFixed(2)).toLocaleString("de-CH")),
  clock = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
function input(t, o, k, type = "text", cb = null, attrs = "") {
  let check = type === "checkbox",
    fn = (el) => {
      if (
        !el.validity.valid ||
        (type === "date" && !valid(el.value)) ||
        (type === "number" &&
          el.value === "" &&
          ["sets", "rounds", "elapsed"].includes(k))
      ) {
        el.reportValidity();
        return;
      }
      o[k] = check
        ? el.checked
        : type === "number"
          ? el.value === ""
            ? null
            : +el.value
          : el.value;
      if (cb) cb();
      else save();
    };
  return (
    "<label>" +
    esc(t) +
    '<input type="' +
    type +
    '" ' +
    (check && o[k] ? "checked " : "") +
    (type === "number" ? 'min="0" step="any" inputmode="decimal" ' : "") +
    attrs +
    ' value="' +
    esc(o[k]) +
    '" data-input="' +
    bind(fn) +
    '"></label>'
  );
}
const N = (t, o, k, cb, attrs = "") => input(t, o, k, "number", cb, attrs),
  check = (t, o, k, cb) => input(t, o, k, "checkbox", cb),
  noop = () => {};
function select(t, v, opts, f) {
  return (
    "<label>" +
    esc(t) +
    '<select data-change="' +
    bind((el) => f(el.value)) +
    '">' +
    opts
      .map(
        ([k, n]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (String(v) === String(k) ? "selected" : "") +
          ">" +
          esc(n) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
const options = (a) => a.map((x, i) => [i, x]),
  file = (t, f, accept = ".json") =>
    "<label>" +
    t +
    '<input type=file accept="' +
    accept +
    '" data-change="' +
    bind((el) => el.files[0] && f(el.files[0])) +
    '"></label>';
for (let ev of ["click", "change", "input"])
  document.addEventListener(ev, async (e) => {
    let el = e.target.closest("[data-" + ev + "]");
    if (el)
      try {
        await actions[el.dataset[ev]](el);
      } catch (err) {
        alert(err.message);
      }
  });
function fail() {
  blocked = true;
  alert(
    "Speichern fehlgeschlagen oder eine zweite Ansicht hat Daten geändert. Diese Ansicht bleibt im Speicher. Sichere sie unter Einstellungen und öffne die App erneut.",
  );
}
function save() {
  if (blocked) return;
  if ($("#saved")) $("#saved").textContent = "Speichert …";
  let tx = db.transaction("state", "readwrite", { durability: "strict" }),
    store = tx.objectStore("state"),
    r = store.get("revision"),
    expected = revision++,
    snapshot = copy(S);
  store.put(snapshot, "data");
  store.put(expected + 1, "revision");
  r.onsuccess = () => {
    if ((r.result || 0) !== expected) tx.abort();
  };
  tx.onabort = fail;
  tx.oncomplete = () => {
    persisted = expected + 1;
    if ($("#saved"))
      $("#saved").textContent =
        persisted === revision ? "Lokal gespeichert" : "Speichert …";
  };
}
let openDB = indexedDB.open("charls-transformation", 1);
openDB.onupgradeneeded = (e) => {
  if (e.oldVersion < 1) openDB.result.createObjectStore("state");
};
openDB.onerror = () => alert("Lokale Datenbank nicht verfügbar.");
openDB.onsuccess = () => {
  db = openDB.result;
  let tx = db.transaction("state"),
    s = tx.objectStore("state"),
    a = s.get("data"),
    b = s.get("revision");
  tx.oncomplete = () => {
    S = a.result || fresh();
    persisted = revision = b.result || 0;
    if (!a.result || migrateState(S)) save();
    if (page === "live" && !S.live) page = "train";
    if (!tabs.includes(page) && page !== "live") page = "home";
    render();
  };
};
if (navigator.serviceWorker) {
  let sw = navigator.serviceWorker;
  sw.onmessage = (e) => {
    offline = e.data;
    offlineStatus();
  };
  sw.register("./sw.js", { scope: "./" })
    .then(() => sw.ready)
    .then((r) => r.active.postMessage("check"))
    .catch(() => offlineStatus());
}
function offlineStatus() {
  if ($("#status"))
    $("#status").textContent =
      (navigator.onLine ? "Online" : "Offline") +
      " · " +
      (offline
        ? "Alle App-Dateien offline bereit"
        : "Offline-Paket noch nicht bestätigt");
}
ononline = onoffline = offlineStatus;
const tabs = ["home", "train", "stats", "body", "settings"],
  labels = ["Start", "Training", "Verlauf", "Körper", "Einstellungen"],
  icons = [
    "M3 10L12 3l9 7v11h-6v-7H9v7H3Z",
    "M2 10v4m3-7v10m3-5h8m3-5v10m3-7v4M8 6v12m8-12v12",
    "M4 20V13m6 7V8m6 12V5m5 15H2",
    "M3 12h5l3-8 4 16 2-8h4",
    "M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4",
  ];
function go(p, a) {
  if (p !== page)
    document.querySelectorAll("details[open]").forEach((x) => (x.open = false));
  page = p;
  arg = a;
  history.replaceState(
    null,
    "",
    "#" + (tabs.includes(p) || p === "live" ? p : "home"),
  );
  render();
  scrollTo(0, 0);
}
// Keep a dated copy of a scheduled workout once it starts, even when the cycle changes.
function commit(p, a) {
  save();
  if (p) go(p, a);
  else render();
}
function render() {
  let expanded = Array.from(
    document.querySelectorAll("details[open] summary"),
  ).map((x) => x.textContent.split(" · ").slice(0, 2).join(" · "));
  renderId++;
  actions = [];
  let t = today(),
    active = tabs.includes(page)
      ? page
      : ["statsDetail", "history"].includes(page)
        ? "stats"
        : ["record"].includes(page)
          ? "body"
          : ["export", "plans", "module", "preview"].includes(page)
            ? "settings"
            : "train";
  $("main").dataset.screen = page;
  $("main").innerHTML =
    '<header class="app-header"><span class="brand"><img src="192.png" alt="">Charls <span>Transformation</span></span>' +
    (page === "live"
      ? B("Übersicht", () => go("home"), "quiet")
      : B("Kalender", () => {
          selected = today();
          go("calendar");
        }, "quiet")) +
    "</header>" +
    (blocked ? card("Speicherfehler. Bitte Backup erstellen.") : "") +
    (S.live && !["home", "live", "train"].includes(page)
      ? B("Training fortsetzen", () => go("live"), "resume wide")
      : "") +
    (
      {
        home,
        train,
        pick,
        calendar,
        plans,
        module: moduleView,
        library,
        detail,
        live,
        history: historyView,
        stats,
        body,
        record,
        settings,
        export: exportView,
        preview: () => preview.html(),
      }[page] || home
    )();
  $("nav").innerHTML = tabs
    .map((p, i) =>
      B(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
          icons[i] +
          '"/></svg>' +
          labels[i],
        () => go(p),
        p === active ? "on" : "",
        p === active ? 'aria-current="page"' : "",
      ),
    )
    .join("");
  document.querySelectorAll("details").forEach((x) => {
    if (
      expanded.includes(
        x.firstElementChild.textContent.split(" · ").slice(0, 2).join(" · "),
      )
    )
      x.open = true;
  });
  offlineStatus();
  tick();
}
const names = (ids) => ids.map((i) => S.mods[i].name).join(" · ") || "Ruhetag",
  logsOn = (d) => S.logs.filter((l) => l.d === d),
  bar = (v, m, label = "Fortschritt") =>
    '<progress aria-label="' + esc(label) + '" value="' + v +
    '" max="' + (m || 1) + '"></progress>',
  period = (a, b) => S.logs.filter((l) => l.d >= a && l.d <= b),
  goalNames = [
    "Kraft & Physio",
    "Ausdauer · Minuten",
    "Fussstabilität",
    "Mobility",
    "Stretching",
  ];
function days(ds, focus) {
  return (
    '<div class="days">' +
    week.map((x) => small(x)).join("") +
    ds.map((d) => {
      if (!d) return "<span></span>";
      const logs = logsOn(d);
      const status = logs.some((l) => l.complete)
        ? "done"
        : logs.length
          ? "partial"
          : scheduled(d).length
            ? "planned"
            : "free";
      const label = { done: "Abgeschlossen", partial: "Training gespeichert", planned: "Geplant", free: "Frei" };
      const symbol = { done: "✓", partial: "◐", planned: "•", free: "–" };
      return B(
        "<b>" + Number(d.slice(-2)) + '</b><span aria-hidden="true">' + symbol[status] + "</span>",
        () => {
          selected = d;
          go("calendar");
        },
        "day day-" + status + (d === focus ? " selected" : ""),
        'aria-label="' + esc(fmt(d) + " · " + label[status]) + '"' +
          (d === today() ? ' aria-current="date"' : ""),
      );
    }).join("") +
    "</div>"
  );
}
let displayedDay = "";
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && S && page === "home" && displayedDay !== today())
    render();
});
function home() {
  displayedDay = today();
  const d = displayedDay,
    m = mon(d),
    ids = scheduled(d),
    logs = period(m, add(m, 6)),
    goalCount = (g) => logs.filter((l) => l.finished.includes(g)).length,
    strengthPhysioDays = new Set(
      logs
        .filter((l) => l.d <= d && l.rows.some((r) => r.ok && (r.g === 0 || r.g === 1)))
        .map((l) => l.d),
    ),
    values = [
      strengthPhysioDays.size,
      sum(logs, (l) => sum(done(l), (r) => (r.g === 2 ? r.min : 0))),
      goalCount(3),
      goalCount(4),
      goalCount(5),
    ],
    ds = seq(7).map((i) => add(m, i)),
    planned = ds.filter((x) => scheduled(x).length),
    trained = new Set(logs.filter((l) => l.d <= d && done(l).length).map((l) => l.d)),
    next = seq(370)
      .map((i) => add(d < S.start ? add(S.start, -1) : d, i + 1))
      .find((x) => scheduled(x).length),
    last = sorted(S.records.filter((r) => r.g === 7)).pop(),
    main = ids.filter((i) => !["Aufwärmen", "Ausdauer danach"].includes(S.mods[i].name)),
    mins = sum(ids, (i) => {
      const module = S.mods[i];
      return module.g === 2
        ? count(module.rounds) * sum(module.ids, (id) => {
            const exercisePlan = exercise(id);
            return count(exercisePlan.sets) * (exercisePlan.min || 0);
          })
        : 0;
    }),
    session = S.live;
  const headline = session ? session.rows[session.pos].name : names(main.length ? main : ids);
  const sessionInfo = session
    ? done(session).length + " von " + session.rows.length + " Einträgen bestätigt"
    : [uniq(ids.map((i) => S.mods[i].place)).join(" + "), mins ? num(mins) + " Min Ausdauer" : ""]
        .filter(Boolean).join(" · ");
  const nextPlan = next
    ? L("Als Nächstes · " + fmt(next) + " · " + names(scheduled(next)), () => {
        selected = next;
        go("calendar");
      })
    : "";
  return (
    '<div class="page-intro"><p class="eyebrow">' + week[day(d)] + " · " + fmt(d) +
    '</p><h1>Heute</h1></div><div class="dashboard">' +
    '<section class="hero dashboard-hero"><p class="eyebrow">' +
      (session ? "Laufendes Training" : d < S.start ? "Planstart " + fmt(S.start) : "Planwoche " + (cycle(d) + 1) + " von 2") +
      "</p><h2>" + esc(headline) + "</h2>" +
      (sessionInfo ? '<p class="hero-meta">' + esc(sessionInfo) + "</p>" : "") +
      (session ? bar(done(session).length, session.rows.length, "Bestätigte Einträge") : "") +
      B(session ? "Training fortsetzen" : ids.length ? "Training starten" : "Training auswählen",
        () => session ? go("live") : ids.length ? start(ids, d, true) : go("train"), "hero-action wide") +
    "</section>" +
    '<section class="dashboard-goals">' +
      title("Wochenziele") +
      values.map((v, i) =>
        '<div class="goal">' +
        row(esc(goalNames[i]), "<b>" + num(v) + " / " + S.goals[i] + "</b>") +
        bar(v, S.goals[i], goalNames[i]) + "</div>",
      ).join("") +
    "</section>" +
    '<section class="dashboard-week">' +
      title("Diese Woche") +
      days(ds, d) +
      '<div class="week-summary">' +
      small(planned.length + (planned.length === 1 ? " geplanter Tag" : " geplante Tage")) +
      small(trained.size + (trained.size === 1 ? " Trainingstag erfasst" : " Trainingstage erfasst")) +
      "</div>" +
      nextPlan +
    "</section>" +
    '<section class="dashboard-body">' +
      title("Körper & Erholung") +
      (last ? summaryRecord(last) : "<p>Du hast noch keine Messung erfasst.</p>") +
      L("Regeneration erfassen", () => editRecord(9)) +
      link("Körperdaten öffnen", "body") +
    "</section>" +
    (!S.profile
      ? '<section class="dashboard-setup">' + title("Persönlicher Start") +
        link("Startdatum und Gewichte importieren", "settings") + "</section>"
      : "") +
    "</div>"
  );
}
function calendar() {
  let d = selected,
    m = d.slice(0, 7) + "-01",
    ids = scheduled(d),
    move = { d: add(d, 1) };
  return (
    title("Trainingskalender") +
    card(
      row(
        B("‹", () => {
          selected = add(m, -1);
          render();
        }) +
          " " +
          m.slice(5, 7) +
          " / " +
          m.slice(0, 4),
        B("›", () => {
          selected = add(m, 32).slice(0, 7) + "-01";
          render();
        }),
      ) +
        days(
          [
            ...Array(day(m)).fill(null),
            ...seq(31)
              .map((i) => add(m, i))
              .filter((x) => x.slice(0, 7) === m.slice(0, 7)),
          ],
          d,
        ) +
        small("• geplant   ✓ abgeschlossen   ◐ teilweise   – frei") +
        input("Datum", { d }, "d", "date", () => {}, 'id="datePick"') +
        B("Datum öffnen", () => {
          if (valid($("#datePick").value)) {
            selected = $("#datePick").value;
            render();
          }
        }),
    ) +
    card(
      title(fmt(d)) +
        esc(names(ids)) +
        (ids.length ? P("Plan starten", () => start(ids, d, true)) : "") +
        link("Tagesplan ersetzen", "pick", d) +
        B("Überspringen / Ruhetag", () => {
          S.dates[d] = [];
          commit();
        }) +
        B("Vorlage übernehmen", () => {
          delete S.dates[d];
          commit();
        }) +
        fold(
          "Training verschieben",
          input("Zieldatum", move, "d", "date", noop) +
            B("Am Ziel ergänzen", () => {
              if (valid(move.d) && move.d !== d) {
                S.dates[move.d] = scheduled(move.d).concat(ids);
                S.dates[d] = [];
                selected = move.d;
                commit();
              }
            }),
        ) +
        logsOn(d).map(logLink).join(""),
    )
  );
}
function train() {
  const recent = sorted(S.logs).reverse().slice(0, 6), l = S.live;
  return (
    '<div class="page-intro"><h1>Training</h1></div>' +
    (l ? card(
      title(l.rows[l.pos].module) +
      small(done(l).length + " von " + l.rows.length + " Einträgen bestätigt") +
      P("Training fortsetzen", () => go("live")) +
      fold("Training stoppen", P("Speichern & beenden", () => finishTraining(l)) +
        B("Training verwerfen", () => discardTraining(l), "danger wide"))
    ) : "") +
    '<div class="training-grid">' +
    ["Gym", "Home"].map((p) =>
      '<section class="module-list">' + title(p === "Gym" ? "Im Gym" : "Zu Hause") +
      S.mods.map((m, i) =>
        m.place === p
          ? '<details class="module-tile"><summary><span><strong>' + esc(m.name) + '</strong>' +
              small(m.ids.length + " Übungen" + (m.rounds > 1 ? " · " + m.rounds + " Runden" : "")) +
              '</span></summary>' +
              (l || !m.ids.length ? "" : P("Training starten", () => start([i], today(), false))) +
              m.ids.map((id) => {
                const e = exercise(id), sets = count(e.sets);
                const info = describe({ ...e, side: e.side ? "je Seite" : "" });
                return "<p>" + esc(e.name) + small(sets + (sets === 1 ? " Satz" : " Sätze") +
                  (info ? " · " + esc(info) : "")) + "</p>";
              }).join("") + "</details>"
          : "",
      ).join("") +
      "</section>",
    ).join("") +
    "</div>" +
    card(
      B("Module kombinieren", () => {
        combo = [];
        go("pick");
      }, "wide") +
      link("Übungen ansehen", "library") +
      link("Trainingsplan öffnen", "plans"),
    ) +
    card(
      title("Zuletzt trainiert") +
      (recent.length ? recent.map(logLink).join("") : "<p>Deine gespeicherten Trainings erscheinen hier.</p>"),
    )
  );
}
function reorder(a, labels) {
  return a
    .map(
      (v, i) =>
        "<div>" +
        esc(labels(v)) +
        "<br>" +
        B("↑", () => {
          if (i) {
            a.splice(i - 1, 0, ...a.splice(i, 1));
            commit();
          }
        }) +
        B("↓", () => {
          if (i < a.length - 1) {
            a.splice(i + 1, 0, ...a.splice(i, 1));
            commit();
          }
        }) +
        B("Entfernen", () => {
          a.splice(i, 1);
          commit();
        }) +
        "</div>",
    )
    .join("");
}
function pick() {
  let a = arg ? (S.dates[arg] ??= scheduled(arg).slice()) : combo;
  return (
    title(arg ? "Tagesplan" : "Spontanes Training") +
    card(
      reorder(a, (i) => S.mods[i].name) +
        (arg
          ? P("Fertig", () => commit("calendar"))
          : P("Auswahl starten", () => start(a, today(), false))),
    ) +
    card(
      title("Modul hinzufügen") +
        S.mods
          .map((m, i) =>
            L("+ " + m.name, () => {
              a.push(i);
              commit();
            }),
          )
          .join(""),
    )
  );
}
function plans() {
  let p = plan();
  return (
    title("Trainingspläne") +
    card(
      select(
        "Aktiver Plan",
        S.active,
        options(S.plans.map((p) => p.name)),
        (v) => {
          S.active = +v;
          commit();
        },
      ) +
        input("Planname", p, "name") +
        B("Duplizieren", () => {
          let q = copy(p);
          q.name += " Kopie";
          S.active = S.plans.push(q) - 1;
          commit();
        }) +
        B("Neuer Plan", () => {
          S.active =
            S.plans.push({ name: "Neuer Plan", days: seq(14).map(() => []) }) -
            1;
          commit();
        }) +
        small("Module sind planübergreifend. Tagesausnahmen haben Vorrang.") +
        p.days
          .map((a, i) =>
            fold(
              "W" + (i < 7 ? 1 : 2) + " · " + week[i % 7] + " · " + names(a),
              reorder(a, (j) => S.mods[j].name) +
                select(
                  "Modul ergänzen",
                  "",
                  [["", "Auswählen"], ...options(S.mods.map((m) => m.name))],
                  (v) => {
                    if (v !== "") {
                      a.push(+v);
                      commit();
                    }
                  },
                ),
            ),
          )
          .join(""),
    ) +
    card(
      title("Module") +
        S.mods.map((m, i) => link(m.name, "module", i)).join(""),
    )
  );
}
function moduleView() {
  const m = S.mods[arg];
  return (
    title(m.name) +
    card(
      small((m.place === "Gym" ? "Gym" : "Zu Hause") + " · " + m.rounds + (m.rounds === 1 ? " Runde" : " Runden")) +
      m.ids.map((id) => link(exercise(id).name, "detail", id)).join("") +
      link("Zurück zum Trainingsplan", "plans"),
    )
  );
}
function library() {
  return (
    title("Übungen") +
    groups.map((g, i) => {
      const list = S.ex.filter((e) => e.g === i && !hiddenExerciseIds.includes(e.id));
      return list.length
        ? fold(g + " · " + list.length,
            list.map((e) => link(e.name + (e.archived ? " · archiviert" : ""), "detail", e.id)).join(""))
        : "";
    }).join("")
  );
}
const metrics = {
    kg: "kg",
    rep: "Wdh.",
    sec: "Halten · s",
    min: "Minuten",
    pulse: "Puls · bpm",
    speed: "km/h",
    distance: "km",
    level: "Stufe",
    res: "Widerstand",
  },
  weight = (r) =>
    r.mode === "Hilfe"
      ? "Unterstützung · kg"
      : r.mode === "Pro Hantel"
        ? "kg pro Hantel"
        : "Gewicht · kg",
  describe = (r) =>
    [
      r.side,
      ...Object.keys(metrics)
        .filter((k) => r[k] != null)
        .map((k) => num(r[k]) + " " + (k === "kg" ? weight(r) : metrics[k])),
      r.band,
    ]
      .filter(Boolean)
      .join(" · "),
  past = (id) =>
    sorted(S.logs).flatMap((l) =>
      done(l)
        .filter((r) => r.id === id)
        .map((r) => ({ ...r, d: l.d, log: l.id })),
    );
function viewInfo(e, g = e.g) {
  const hint = [
    "Ziel etwa 8–12 Wiederholungen, rund 60 Minuten für das Modul.",
    "Ausführung und Band mit der Physio klären. Keine automatische Steigerung.",
    "Moderates Tempo. Gerät bei Bedarf wechseln.",
    "Vorläufiger Vorschlag. Mit der Physio abstimmen.",
    "",
    "Nur angenehm und schmerzfrei dehnen.",
    "Ruhig und ohne Druck atmen.",
  ][g];
  return (
    art(e) +
    "<p>" +
    esc(e.gear) +
    "</p><p>" +
    esc(e.info) +
    "</p>" +
    (hint ? small(hint) : "")
  );
}
function detail() {
  let e = exercise(arg),
    a = past(arg);
  return (
    title(e.name) +
    card(
      small(groups[e.g] + " · " + e.place) +
        viewInfo(e) +
        "<p>" +
        e.sets +
        " Satz/Sätze · " +
        esc(describe({ ...e, side: e.side ? "je Seite" : "" })) +
        "</p>" +
        link("Alle Übungen", "library"),
    ) +
    card(
      title("Entwicklung") +
        performanceView(a) +
        a
          .reverse()
          .map((r) => link(fmt(r.d) + " · " + describe(r), "history", r.log))
          .join(""),
    )
  );
}
const count = (n) => Math.max(1, Math.min(100, Math.floor(n || 1)));
function makeRows(
  e,
  g = e.g,
  mod = uid(),
  round = 1,
  name = groups[g],
  block = uid(),
) {
  let a = past(e.id).filter((r) => r.mode === e.mode && r.g === g),
    last = a.filter((r) => r.log === a.at(-1)?.log);
  return seq(count(e.sets)).flatMap((i) =>
    (e.side ? ["links", "rechts"] : [""]).map((side) => {
      let prev =
          last.find(
            (r) => r.side === side && r.set === i + 1 && r.round === round,
          ) || last.find((r) => r.side === side),
        r = {
          id: e.id,
          name: e.name,
          mode: e.mode,
          g,
          mod,
          module: name,
          block,
          round,
          set: i + 1,
          side,
          rest: e.rest || 0,
          band: prev?.band ?? e.band ?? "",
          ok: false,
          device: e.g === 2 ? e.name : "",
        };
      for (let k of Object.keys(metrics))
        r[k] = ["kg", "rep", "sec", "min"].includes(k)
          ? (prev?.[k] ?? e[k] ?? null)
          : null;
      return r;
    }),
  );
}
function start(ids, d, planned) {
  if (S.live) return go("live");
  let rows = ids.flatMap((i) => {
    let m = S.mods[i],
      mod = uid(),
      blocks = m.ids.map(uid);
    return seq(count(m.rounds)).flatMap((n) =>
      m.ids.flatMap((id, j) =>
        makeRows(exercise(id), m.g, mod, n + 1, m.name, blocks[j]),
      ),
    );
  });
  if (!rows.length) return alert("Zuerst ein Modul mit Übungen wählen.");
  if (planned) S.dates[d] = ids.slice();
  S.live = {
    id: uid(),
    d,
    planned,
    rows,
    pos: 0,
    elapsed: 0,
    since: Date.now(),
    finished: [],
    complete: false,
  };
  commit("live");
}
const elapsed = (l) =>
  l.elapsed +
  (l.since ? Math.max(0, Math.floor((Date.now() - l.since) / 1000)) : 0);
function pause(l) {
  l.elapsed = elapsed(l);
  l.since = null;
}
function run(n, t) {
  if (!(n > 0)) return alert("Bitte eine Dauer angeben.");
  kind = t;
  remaining = n;
  timer = Date.now() + 1000 * n;
  tick();
}
function tick() {
  let l = S?.live;
  if ($("#elapsed") && l) $("#elapsed").textContent = clock(elapsed(l));
  let a = $("aside"),
    n = timer ? Math.max(0, Math.ceil((timer - Date.now()) / 1000)) : remaining;
  if ($("#breath")) {
    $("#breath").classList.toggle(
      "pulse",
      kind === "Atmung" && !!timer && n > 0,
    );
    $("#breath").textContent =
      kind === "Atmung" && timer && n
        ? (remaining - n) % 10 < 4
          ? "Einatmen"
          : "Ausatmen"
        : "Ruhig";
  }
  if (!kind) {
    a.innerHTML = "";
    return;
  }
  if (
    a.dataset.generation !== String(renderId) ||
    !a.firstChild ||
    a.dataset.mode !== String(!!timer)
  ) {
    a.dataset.generation = String(renderId);
    a.dataset.mode = String(!!timer);
    a.innerHTML =
      "<b></b>" +
      B(timer ? "Pause" : "Weiter", () => {
        if (timer) {
          remaining = Math.max(0, Math.ceil((timer - Date.now()) / 1000));
          timer = null;
        } else if (remaining) timer = Date.now() + remaining * 1000;
        tick();
      }) +
      B("Ende", () => {
        timer = null;
        kind = "";
        tick();
      });
  }
  a.firstChild.textContent = kind + " · " + (n ? clock(n) : "Fertig");
}
let renderId = 0;
setInterval(tick, 300);
function entry(r) {
  let core =
      r.g === 2
        ? ["min", "pulse", "speed", "distance", "res", "level"]
        : r.g === 6
          ? ["min"]
          : r.g === 0
            ? ["kg", "rep"]
            : ["rep", "sec", "kg"],
    f = (k) => N(k === "kg" ? weight(r) : metrics[k], r, k);
  return (
    (r.g === 2 ? input("Gerät", r, "device") : "") +
    grid(core.map(f).join("")) +
    ([1, 3].includes(r.g) ? input("Band / Widerstand", r, "band") : "")
  );
}
function confirmRow(r) {
  if (
    !Object.keys(metrics).some((k) => r[k] != null) ||
    ([2, 6].includes(r.g) && !(r.min > 0)) ||
    (r.g === 0 && !(r.rep > 0))
  ) {
    alert("Bitte die tatsächliche Leistung eintragen.");
    return false;
  }
  r.ok = true;
  r.skip = false;
  return true;
}
function discardTraining(l) {
  if (S.live !== l || !confirm("Training wirklich verwerfen?")) return;
  S.live = null;
  timer = null;
  kind = "";
  commit("train");
}
function finishTraining(l) {
  if (S.live !== l || (!done(l).length && !confirm("Ohne bestätigte Leistung speichern?"))) return;
  pause(l);
  finishFlags(l);
  S.logs.push(l);
  S.live = null;
  timer = null;
  kind = "";
  commit("history", l.id);
}
function live() {
  const l = S.live;
  if (!l) return train();
  const r = l.rows[l.pos],
    e = exercise(r.id),
    previous = past(r.id),
    last = previous.filter((x) => x.log === previous.at(-1)?.log),
    prior =
      last.find((x) => x.round === r.round && x.set === r.set && x.side === r.side) ||
      last.find((x) => x.set === r.set && x.side === r.side) ||
      last[0],
    confirmed = done(l).length,
    skipped = l.rows.filter((x) => !x.ok && x.skip).length,
    pending = l.rows.length - confirmed - skipped,
    sameExercise = (x) => r.block ? x.block === r.block : x.mod === r.mod && x.id === r.id,
    canSkip = l.rows.some((x) => sameExercise(x) && !x.ok && !x.skip),
    move = (i) => {
      l.pos = i;
      commit();
      scrollTo(0, 0);
    },
    next = () => {
      let i = l.rows.findIndex((x, i) => i > l.pos && !x.ok && !x.skip);
      if (i < 0) i = l.rows.findIndex((x) => !x.ok && !x.skip);
      if (i >= 0) move(i);
      else {
        commit();
        $("#finish").scrollIntoView({ block: "nearest" });
      }
    },
    confirmAndContinue = () => {
      const invalid = $("main input:invalid");
      if (invalid) invalid.reportValidity();
      else if (confirmRow(r)) next();
    },
    saveTraining = () => finishTraining(l);
  return (
    '<section class="session-progress">' +
      row(
        '<div><p class="eyebrow">Laufendes Training</p><strong id="elapsed">' + clock(elapsed(l)) + "</strong></div>",
        B(l.since ? "Pausieren" : "Zeit starten", () => {
          if (l.since) pause(l);
          else l.since = Date.now();
          commit();
        }, "quiet"),
      ) +
      bar(confirmed + skipped, l.rows.length, "Bearbeitete Trainingseinträge") +
      row(
        small(confirmed + " / " + l.rows.length + " bestätigt" + (skipped ? " · " + skipped + " übersprungen" : "")),
        '<small id="saved" role="status">' + (persisted === revision ? "Lokal gespeichert" : "Speichert …") + "</small>",
      ) +
    "</section>" +
    '<section class="exercise-session">' +
      '<p class="eyebrow">' + esc(r.module) + "</p><h1>" + esc(r.name) + "</h1>" +
      '<p class="step-meta">' +
        "Runde " + r.round + " · Satz " + r.set + (r.side ? " · " + esc(r.side) : "") +
        (r.ok ? " · bestätigt" : r.skip ? " · übersprungen" : "") +
      "</p>" +
      (prior ? '<p class="previous-value">Zuletzt · ' + esc(describe(prior)) + "</p>" : "") +
      (r.g === 6 ? art(e) : "") +
      entry(r) +
      '<div class="workout-tools">' +
        (r.g === 6
          ? B("Atmung starten", () => run(r.min * 60, "Atmung"), "quiet")
          : r.sec != null
            ? B("Haltetimer", () => run(r.sec, "Halten"), "quiet")
            : "") +
        (r.rest > 0 ? B("Pausentimer", () => run(r.rest, "Pause"), "quiet") : "") +
      "</div>" +
      '<div id="finish" class="workout-actions">' +
        (!pending
          ? P("Training speichern & beenden", saveTraining)
          : P(r.ok ? "Weiter zum nächsten Satz" : "Satz bestätigen & weiter", confirmAndContinue)) +
        (!pending && r.skip
          ? B("Übersprungenen Satz bestätigen", confirmAndContinue, "quiet wide")
          : "") +
        (canSkip
          ? B("Übung überspringen", () => {
              l.rows.forEach((x) => {
                if (sameExercise(x) && !x.ok) x.skip = true;
              });
              next();
            }, "quiet wide")
          : "") +
      "</div>" +
      '<div class="step-controls">' +
        B("‹ Voriger Satz", () => move(l.pos - 1), "quiet", l.pos === 0 ? "disabled" : "") +
        small((l.pos + 1) + " / " + l.rows.length) +
        B("Nächster Satz ›", () => move(l.pos + 1), "quiet", l.pos === l.rows.length - 1 ? "disabled" : "") +
      "</div>" +
    "</section>" +
    fold("Ausführung & Hinweise", r.g === 6 ? esc(e.info) : viewInfo(e, r.g)) +
    fold(
      "Trainingsübersicht",
      l.rows.map((x, i) =>
        B(
          '<span>' + (x.ok ? "✓ " : x.skip ? "– " : "") + esc(x.name) +
          small("Runde " + x.round + " · Satz " + x.set + (x.side ? " · " + esc(x.side) : "")) +
          '</span><span aria-hidden="true">›</span>',
          () => move(i),
          "link wide" + (i === l.pos ? " current-step" : ""),
          i === l.pos ? 'aria-current="step"' : "",
        ),
      ).join(""),
    ) +
    fold(
      "Satzoptionen",
      N("Satzpause · Sekunden", r, "rest") +
      B("Pausentimer starten", () => run(r.rest, "Pause")) +
      B("Zusätzlichen Satz erfassen", () => {
        l.rows.splice(l.pos + 1, 0, {
          ...r,
          set: Math.max(...l.rows.filter((x) => sameExercise(x) && x.round === r.round).map((x) => x.set)) + 1,
          ok: false,
          skip: false,
        });
        move(l.pos + 1);
      }) +
      (l.rows.length > 1
        ? B("Diesen Satz entfernen", () => {
            if (confirm("Diesen Satz entfernen?")) {
              l.rows.splice(l.pos, 1);
              move(Math.min(l.pos, l.rows.length - 1));
            }
          }, "danger")
        : "") +
      B("Laufendes Training verwerfen", () => discardTraining(l), "danger"),
    ) +
    (pending ? B("Training speichern & beenden", saveTraining, "quiet wide finish-later") : "")
  );
}
function finishFlags(l) {
  l.complete = l.rows.every((r) => r.ok);
  l.finished = uniq(
    l.rows
      .filter((r) => l.rows.every((y) => y.mod !== r.mod || y.ok))
      .map((r) => r.g),
  );
}
const logLink = (l) =>
  link(
    fmt(l.d) +
      " · " +
      uniq(l.rows.map((r) => r.module)).join(" / ") +
      " · " +
      (l.complete ? "fertig" : "teilweise"),
    "history",
    l.id,
  );
function historyView() {
  let l = S.logs.find((x) => x.id === arg);
  return (
    title("Trainingsübersicht") +
    card(
      fmt(l.d) +
        " · " +
        clock(l.elapsed) +
        " · " +
        (l.complete ? "abgeschlossen" : "teilweise") +
        "<p>" +
        done(l).length +
        " bestätigte Einträge · " +
        num(sum(done(l), (r) => (r.g === 2 ? r.min : 0))) +
        " Min Ausdauer</p>" +
        fold(
          "Datum oder Dauer korrigieren",
          input("Datum", l, "d", "date", () => {
            if (valid(l.d)) save();
          }) +
            N("Sekunden", l, "elapsed", () => {
              l.elapsed ??= 0;
              save();
            }),
        ) +
        l.rows
          .map((r) =>
            fold(
              (r.ok ? "✓ " : "Offen · ") +
                r.name +
                " " +
                r.round +
                "." +
                r.set +
                " · " +
                describe(r),
              entry(r) +
                B(r.ok ? "Bestätigung entfernen" : "Bestätigen", () => {
                  if (r.ok) r.ok = false;
                  else confirmRow(r);
                  finishFlags(l);
                  commit();
                }),
            ),
          )
          .join("") +
        B(
          "Training löschen",
          () => {
            if (confirm("Gesamtes Training löschen?")) {
              S.logs = S.logs.filter((x) => x !== l);
              commit("stats");
            }
          },
          "danger",
        ) +
        link("Zum Verlauf", "stats"),
    )
  );
}
function editRecord(g, r) {
  draft = r
    ? copy(r)
    : {
        g,
        id: uid(),
        d: today(),
        time: new Intl.DateTimeFormat("de-CH", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Zurich",
        }).format(new Date()),
      };
  go("record");
}
function record() {
  let r = draft,
    g = r.g,
    idx = S.records.findIndex((x) => x.id === r.id);
  return (
    title(categories[g]) +
    card(
      grid(
        input("Datum", r, "d", "date", noop) +
          input("Uhrzeit", r, "time", "time", noop, 'step="1"'),
      ) +
        small(
          g === 8
            ? "Schmerz und Brennen von 0 (keine) bis 10 (sehr stark). Stabilität von 0 (sehr unsicher) bis 10 (sehr stabil)."
            : g === 9
              ? "Qualität, Energie und Stress von 1 (sehr niedrig) bis 5 (sehr hoch)."
              : "Die Körperzusammensetzung ist eine Schätzung.",
        ) +
        Object.entries(fields[g - 7])
          .map(([k, t]) =>
            g === 8 || (g === 9 && k !== "sleep")
              ? select(
                  t,
                  r[k] ?? "",
                  [
                    ["", "Keine Angabe"],
                    ...seq(g === 8 ? 11 : 5).map((i) => [
                      g === 8 ? i : i + 1,
                      g === 8 ? i : i + 1,
                    ]),
                  ],
                  (v) => (r[k] = v === "" ? null : +v),
                )
              : N(t, r, k, noop),
          )
          .join("") +
        (g === 8 ? input("Notiz", r, "note", "text", noop) : "") +
        (r.originalBMI != null
          ? small("Importierter Original-BMI " + num(r.originalBMI))
          : "") +
        P("Speichern", () => {
          if (
            !valid(r.d) ||
            (!Object.keys(fields[g - 7]).some((k) => r[k] != null) &&
              !r.note) ||
            r.sleep > 24 ||
            ["fat", "mus", "water"].some((k) => r[k] > 100) ||
            r.kg === 0
          )
            return alert("Datum und Werte prüfen.");
          if (idx < 0) S.records.push(r);
          else S.records[idx] = r;
          bodyG = g;
          commit("body");
        }) +
        (idx >= 0
          ? B("Löschen", () => {
              if (confirm("Messung löschen?")) {
                S.records.splice(idx, 1);
                commit("body");
              }
            })
          : ""),
    )
  );
}
async function decode(f) {
  let a = new Uint8Array(await f.arrayBuffer());
  if (a[0] === 255 && a[1] === 254)
    return new TextDecoder("utf-16le").decode(a);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(a);
  } catch {
    return new TextDecoder("windows-1252").decode(a);
  }
}
function csvInput() {
  return file(
    "Beurer-Datei auswählen",
    async (f) => {
      let p = parseCSV(await decode(f), S.records),
        msg =
          p.data.length +
          " neu · " +
          p.dup +
          " Duplikate · " +
          p.bad +
          " ungültige Zeilen · " +
          p.missing +
          " ungültige Felder ausgelassen";
      preview = {
        html: () =>
          title("Importvorschau") +
          card(
            msg +
              (p.data.length
                ? P("Messungen importieren", () => {
                    S.records.push(...p.data);
                    bodyG = 7;
                    windowA = everything();
                    commit("body");
                    alert("Import abgeschlossen. " + msg);
                  })
                : "") +
              link("Abbrechen", "body"),
          ) +
          p.data
            .slice(0, 10)
            .map((r) => card(summaryRecord(r)))
            .join("") +
          small("Vorschau der ersten zehn neuen Messungen."),
      };
      go("preview");
    },
    ".csv,text/csv,text/plain",
  );
}
async function digest(x) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(x)),
      ),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
async function backup() {
  let data = copy(S);
  return JSON.stringify({
    format: "Charls",
    version: 1,
    data,
    sha256: await digest(data),
  });
}
function validate(s) {
  let ids = new Set(s.ex.map((e) => e.id)),
    okIds = (a) =>
      Array.isArray(a) && a.every((i) => Number.isInteger(i) && s.mods[i]),
    goodG = (g) => Number.isInteger(g) && g >= 0 && g < 7;
  if (
    s.v !== 1 ||
    !valid(s.start) ||
    !s.plans[s.active] ||
    s.goals.length !== 5 ||
    !s.goals.every((n) => Number.isFinite(n) && n >= 0) ||
    ids.size !== s.ex.length ||
    !s.ex.every(
      (e) =>
        typeof e.name === "string" &&
        goodG(e.g) &&
        (!e.pic || /^data:image\/(png|jpeg|gif|webp);base64,/.test(e.pic)),
    ) ||
    !s.mods.every((m) => goodG(m.g) && m.ids.every((id) => ids.has(id))) ||
    !s.plans.every((p) => p.days.length === 14 && p.days.every(okIds)) ||
    !Object.entries(s.dates).every(([d, a]) => valid(d) && okIds(a)) ||
    !s.records.every(
      (r) =>
        valid(r.d) &&
        [7, 8, 9].includes(r.g) &&
        Object.keys(fields[r.g - 7]).every(
          (k) => r[k] == null || Number.isFinite(r[k]),
        ),
    ) ||
    ![...s.logs, ...(s.live ? [s.live] : [])].every(
      (l) =>
        valid(l.d) &&
        Array.isArray(l.finished) &&
        Number.isFinite(l.elapsed) &&
        l.rows[l.pos] &&
        l.rows.every(
          (r) =>
            ids.has(r.id) &&
            goodG(r.g) &&
            typeof r.ok === "boolean" &&
            Object.keys(metrics).every(
              (k) => r[k] == null || Number.isFinite(r[k]),
            ),
        ),
    )
  )
    throw Error("Ungültige Datenstruktur.");
  return s;
}
async function unpack(x) {
  if (
    x.format !== "Charls" ||
    x.version !== 1 ||
    x.sha256 !== (await digest(x.data))
  )
    throw Error("Backup-Version oder Prüfsumme ungültig.");
  return validate(x.data);
}
async function restore(f) {
  let s = await unpack(JSON.parse(await f.text()));
  preview = {
    html: () =>
      title("Backup prüfen") +
      card(
        s.logs.length +
          " Trainings · " +
          s.records.length +
          " Messungen · " +
          s.ex.length +
          " Übungen · " +
          s.plans.length +
          " Pläne · " +
          (s.live ? "mit" : "ohne") +
          " laufendes Training." +
          P("Lokale Daten ersetzen", () => {
            if (
              confirm(
                "Alle aktuellen lokalen Daten durch dieses Backup ersetzen?",
              )
            ) {
              migrateState(s);
              S = s;
              kind = "";
              commit("home");
            }
          }) +
          link("Abbrechen", "settings"),
      ),
  };
  go("preview");
}
async function profile(f) {
  let p = JSON.parse(await f.text());
  if (
    p.type !== "charls-profile" ||
    p.v !== 1 ||
    !valid(p.start) ||
    !(p.height > 0) ||
    p.weights.length !== 7 ||
    !p.weights.every((x) => x === null || Number.isFinite(x)) ||
    !Array.isArray(p.days) ||
    p.days.length !== 14 ||
    !p.days.every(
      (a) =>
        Array.isArray(a) &&
        a.every((i) => Number.isInteger(i) && i >= 0 && i < 9),
    ) ||
    ![3, 4].includes(p.rounds)
  )
    throw Error("Ungültiges Profil.");
  if (
    confirm(
      "Start " +
        fmt(p.start) +
        ", " +
        p.height +
        " cm und Startgewichte übernehmen? Ein eigener Zwei-Wochen-Plan wird aktiviert. Bestehende Tagesausnahmen bleiben.",
    )
  ) {
    let base = fresh();
    S.start = p.start;
    S.height = p.height;
    p.weights.forEach((x, i) => (exercise(String(i)).kg = x));
    if (
      S.profile ||
      JSON.stringify(S.mods) !== JSON.stringify(base.mods) ||
      JSON.stringify(plan().days) !== JSON.stringify(base.plans[0].days)
    ) {
      let n = S.mods.length;
      S.mods.push(...base.mods);
      S.active =
        S.plans.push({
          name: "Persönlicher Zyklus",
          days: p.days.map((a) => a.map((i) => i + n)),
        }) - 1;
      S.mods[n + 1].rounds = p.rounds;
    } else {
      plan().days = p.days;
      plan().name = "Persönlicher Zyklus";
      S.mods[1].rounds = p.rounds;
    }
    S.profile = true;
    commit("home");
  }
}
function settings() {
  return (
    '<div class="page-intro"><h1>Einstellungen</h1></div>' +
    card(
      title("Trainingsplan") +
      link("Plan und Trainingstage", "plans") +
      input("Zyklusbeginn · Woche 1", S, "start", "date", () => {
        if (valid(S.start)) save();
        else S.start = today();
      }) +
      fold(
        "Wochenziele anpassen",
        goalNames.map((x, i) =>
          N(x, S.goals, i, () => {
            S.goals[i] ??= 0;
            save();
          }),
        ).join(""),
      ),
    ) +
    card(
      title("Datensicherung") +
      '<p class="status-line"><b id="status"></b></p>' +
      P("Backup herunterladen", async () =>
        send("Charls-Backup-" + today() + ".json", await backup()),
      ) +
      B("Backup teilen / in Dateien sichern", async () =>
        send("Charls-Backup-" + today() + ".json", await backup(), true),
      "quiet wide") +
      fold(
        "Backup wiederherstellen",
        "<p>Beim Wiederherstellen werden die lokalen Daten durch das gewählte Backup ersetzt.</p>" +
        file("Backup-Datei wählen", restore),
      ) +
      small("Ein Backup kann private Angaben und Bilder enthalten und ist unverschlüsselt."),
    ) +
    card(
      title("Import & Auswertung") +
      fold("Startdatum und Gewichte importieren", file("Private Konfiguration wählen", profile)) +
      fold(
        "Körperdaten",
        N("Körpergrösse · cm", S, "height") + csvInput(),
      ) +
      link("KI-Analyse vorbereiten", "export"),
    ) +
    fold(
      "Datenschutz & Installation",
      "<p>Trainings und Messungen bleiben auf diesem Gerät. Inhalte werden über einen von dir gewählten Export weitergegeben. Safari kann die App über Teilen zum Home-Bildschirm hinzufügen.</p>" +
      B(
        "Alle lokalen Nutzdaten löschen",
        () => {
          if (
            prompt("Zur endgültigen Löschung LÖSCHEN eingeben") === "LÖSCHEN" &&
            confirm("Auch laufendes Training und Medien löschen?")
          ) {
            S = fresh();
            timer = null;
            kind = "";
            preview = draft = null;
            commit("home");
          }
        },
        "danger",
      ),
    )
  );

}
