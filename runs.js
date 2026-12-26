// Preset-Auswahl: der aktive Run liegt wie bisher im Stand, pro weiterer Gen einer in state.saved.
(() => {
const P = window.PRESETS;
const active = s => s.preset || "platin";
const names = id => [...P[id].routes, ...(P[id].more || [])];
const blank = id => ({ preset: id, attempt: 1, routes: names(id).map(n => route(n)),
  milestones: P[id].milestones.map(([title, leader, cap]) => ({ title, leader, cap, done: false })) });

// Änderungen gelten nur für das Spiel, in dem sie gemacht wurden
const original = commit;
commit = op => { const before = state.preset; original(s => { if (s.preset === before) op(s); }); };

const bar = document.createElement("div");
bar.id = "runs";
bar.innerHTML = '<select aria-label="Generation"></select><select aria-label="Edition"></select><button id="openrun"></button><button id="fill">Fehlende Routen ergänzen</button><button id="wipe">Run löschen</button>';
document.querySelector("#stats").before(bar);
const [gen, ed, open, fill] = bar.children;

const gens = [...new Set(Object.values(P).map(p => p.gen))].sort();
gen.innerHTML = gens.map(g => `<option value="${g}">Gen ${g}</option>`).join("");
const slot = g => P[active(state)].gen == g ? active(state) : state.saved?.[g]?.preset;
function editions(choice) {
  ed.innerHTML = Object.keys(P).filter(id => P[id].gen == gen.value).map(id => `<option value="${id}">${P[id].name}</option>`).join("");
  ed.value = choice || slot(gen.value) || ed.options[0].value;
  label();
}
function label() {
  const running = ed.value === active(state);
  open.textContent = running ? "Aktiver Run" : slot(gen.value) === ed.value ? "Run öffnen" : "Leeren Run anlegen";
  open.disabled = running;
}
gen.onchange = () => editions();
ed.onchange = label;
open.onclick = () => {
  const id = ed.value, g = P[id].gen, old = slot(g);
  if (old && old !== id && !confirm(`Der gespeicherte Run für Gen ${g} (${P[old].name}) wird gelöscht. Fortfahren?`)) return;
  const empty = blank(id);
  commit(s => {
    const current = P[active(s)].gen;
    s.saved ||= {};
    s.saved[current] = { preset: active(s), attempt: s.attempt, routes: s.routes, milestones: s.milestones };
    const run = s.saved[g]?.preset === id ? s.saved[g] : empty;
    delete s.saved[g];
    Object.assign(s, structuredClone(run));
  });
  render();
};
fill.onclick = () => {
  const have = new Set(state.routes.map(r => r.name));
  const missing = names(active(state)).filter(n => !have.has(n)).map(n => route(n));
  commit(s => s.routes.push(...structuredClone(missing)));
  render();
};

bar.querySelector?.("#wipe")?.addEventListener("click", () => {
  const id = active(state);
  if (!confirm(`Aktuellen Run (${P[id].name}) wirklich löschen? Fänge, Tode, Orden, eigene Routen und der Versuchszähler gehen für euch beide verloren.`)) return;
  const empty = blank(id);
  commit(s => Object.assign(s, structuredClone(empty)));
  render();
});

let shown;
function sync() {
  if (shown === active(state)) return label();
  shown = active(state);
  gen.value = P[shown].gen;
  editions(shown);
}
new MutationObserver(sync).observe(document.querySelector("#routes"), { childList: true });
sync();
const style = document.createElement("style");
style.textContent = "#runs{display:flex;gap:8px;flex-wrap:wrap}.locked #runs{display:none}";
document.head.append(style);
})();
