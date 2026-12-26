// Badge-Sammlung: Champ abgehakt = ein Abzeichen für diesen Run (liegt in state.trophies).
(() => {
const P = window.PRESETS;
const COLORS = { 1: "#c0392b", 2: "#c79a1c", 3: "#1f8a5b", 4: "#7a8aa8", 5: "#444b5a" };
const open = document.createElement("button");
open.id = "badge-open";
const panel = document.createElement("aside");
panel.id = "badges";
panel.hidden = true;
document.body.append(open, panel);

const medal = (gen, won) => `<svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true">
  <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="${won ? COLORS[gen] || "#6a4c93" : "none"}" stroke="${won ? "var(--soul)" : "var(--line)"}" stroke-width="2.5"/>
  <text x="20" y="26" text-anchor="middle" font-size="17" font-weight="700" fill="${won ? "#fff" : "var(--muted)"}">${gen}</text></svg>`;

function draw() {
  const all = Object.values(state?.trophies || {});
  open.textContent = `🏆 ${all.length}`;
  open.setAttribute("aria-label", "Badges ein- oder ausklappen");
  const gens = [...new Set(Object.values(P).map(p => p.gen))].sort();
  panel.innerHTML = "<h2>Badges</h2>" + gens.map(g => {
    const won = all.filter(t => t.gen === g);
    return `<h3>Gen ${g}</h3>` + (won.length ? won.map(t =>
      `<div class="trophy">${medal(g, true)}<span>${esc(t.name)}<small>Versuch ${t.attempt}, ${esc(t.date)}</small></span></div>`).join("")
      : `<div class="trophy">${medal(g, false)}<small>Noch kein Sieg</small></div>`);
  }).join("");
}
open.addEventListener("click", () => { panel.hidden = !panel.hidden; open.style.left = panel.hidden ? "8px" : "238px"; });

document.addEventListener("change", e => {
  const t = e.target, row = t.closest("[data-m]");
  if (t.dataset.f !== "done" || !row) return;
  const i = Number(row.dataset.m);
  if (state.milestones[i]?.title !== "Champ") return;
  const id = Math.random().toString(36).slice(2, 9), won = t.checked;
  const preset = P[state.preset || "platin"];
  const entry = { gen: preset.gen, name: preset.name, attempt: state.attempt, date: new Date().toLocaleDateString("de-DE") };
  commit(s => {
    const champ = s.milestones[i];
    s.trophies ||= {};
    if (champ.trophy) delete s.trophies[champ.trophy];
    delete champ.trophy;
    if (won) { champ.trophy = id; s.trophies[id] = entry; }
  });
  draw();
});
// Beim neuen Versuch die Verknüpfung lösen, damit alte Badges erhalten bleiben
const original = commit;
commit = op => original(s => {
  const before = s.attempt, game = s.preset;
  op(s);
  if (s.attempt !== before && s.preset === game) s.milestones.forEach(m => delete m.trophy);
});

new MutationObserver(draw).observe(document.querySelector("#routes"), { childList: true });
draw();

const style = document.createElement("style");
style.textContent = `#badge-open{position:fixed;left:8px;top:50%;z-index:6}
#badges{position:fixed;left:0;top:0;bottom:0;width:230px;max-height:none;overflow:auto;z-index:5;background:var(--card);border-right:2px solid var(--soul);padding:14px}
#badges[hidden]{display:none}
.trophy{display:flex;gap:10px;align-items:center;margin:6px 0}.trophy span{display:flex;flex-direction:column}
.locked #badge-open,.locked #badges{display:none}`;
document.head.append(style);
})();
