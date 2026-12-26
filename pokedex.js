// Pokémon-Infos (PokéAPI). Eigenständig: ergänzt "Infos"-Knöpfe in der Routentabelle.
(() => {
const API = "https://pokeapi.co/api/v2/";
const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv";
let GEN = 4, NATIVE = 493; // richtet sich nach dem aktiven Preset
const ROMAN = ["","i","ii","iii","iv","v","vi","vii","viii","ix"];

// Angriffstyp: [deutsch, Farbe, sehr effektiv, nicht sehr effektiv, wirkungslos]
const T = {
 normal:["Normal","#8a8a72","","rock steel","ghost"], fire:["Feuer","#d9662b","grass ice bug steel","fire water rock dragon"],
 water:["Wasser","#4a7fd4","fire ground rock","water grass dragon"], electric:["Elektro","#b8951a","water flying","electric grass dragon","ground"],
 grass:["Pflanze","#4e9a3c","water ground rock","fire grass poison flying bug dragon steel"], ice:["Eis","#3f9da3","grass ground flying dragon","fire water ice steel"],
 fighting:["Kampf","#b3362f","normal ice rock dark steel","poison flying psychic bug","ghost"], poison:["Gift","#8d3f91","grass","poison ground rock ghost","steel"],
 ground:["Boden","#a8863a","fire electric poison rock steel","grass bug","flying"], flying:["Flug","#7d6fd0","grass fighting bug","electric rock steel"],
 psychic:["Psycho","#d94874","fighting poison","psychic steel","dark"], bug:["Käfer","#82901c","grass psychic dark","fire fighting poison flying ghost steel"],
 rock:["Gestein","#96822f","fire ice flying bug","fighting ground steel"], ghost:["Geist","#604d85","psychic ghost","dark steel","normal"],
 dragon:["Drache","#5b35d6","dragon","steel"], dark:["Unlicht","#5f4c41","psychic ghost","fighting dark steel"],
 steel:["Stahl","#75758f","ice rock","fire water electric steel"]
};
T.fairy = ["Fee","#c66a90","fighting dragon dark","fire poison steel"];
T.poison[2] += " fairy"; T.steel[2] += " fairy";
T.fighting[3] += " fairy"; T.bug[3] += " fairy"; T.dark[3] += " fairy"; T.dragon[4] = "fairy";
const has = (list, x) => (list || "").split(" ").includes(x);
const factor = (atk, defs) => defs.reduce((f, d) => f * (has(T[atk][4], d) ? 0 : has(T[atk][2], d) ? 2 : has(T[atk][3], d) ? .5 : 1), 1);

const cache = {};
const get = url => cache[url] ||= fetch(url.startsWith("http") ? url : API + url)
  .then(r => { if (!r.ok) throw new Error(r.status); return url === CSV ? r.text() : r.json(); })
  .catch(e => { delete cache[url]; throw e; });
const norm = s => s.trim().toLowerCase();
let names;
async function loadNames() {
  if (names) return names;
  let list;
  try { list = JSON.parse(localStorage.getItem("dex-de")); } catch {}
  if (!list) {
    list = [];
    for (const line of (await get(CSV)).split("\n")) {
      const [id, lang, name] = line.split(",");
      if (lang === "6") list[id - 1] = name;
    }
    try { localStorage.setItem("dex-de", JSON.stringify(list)); } catch {}
  }
  names = list;
  data.innerHTML = list.map(n => `<option value="${n}">`).join("");
  return list;
}
// Tippfehler-Abstand für "Meintest du"
function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
const german = async url => (await get(url)).names.find(n => n.language.name === "de")?.name || "?";
async function how(d) {
  const parts = [];
  if (d.min_level) parts.push("Level " + d.min_level);
  if (d.item) parts.push(await german(d.item.url));
  if (d.trigger.name === "trade") parts.push("Tausch");
  if (d.held_item) parts.push("trägt " + await german(d.held_item.url));
  if (d.min_happiness) parts.push("Freundschaft");
  if (d.min_beauty) parts.push("Schönheit");
  if (d.known_move) parts.push("kennt " + await german(d.known_move.url));
  if (d.location) parts.push("besonderer Ort");
  if (d.time_of_day) parts.push(d.time_of_day === "day" ? "tagsüber" : "nachts");
  if (d.gender) parts.push(d.gender === 1 ? "nur weiblich" : "nur männlich");
  return parts.join(", ") || "Sonderbedingung, siehe Bisafans";
}
const idOf = url => Number(url.split("/").filter(Boolean).pop());
async function evolutions(node, list) {
  const rows = [];
  for (const next of node.evolves_to) {
    const from = idOf(node.species.url), to = idOf(next.species.url);
    if (list[from - 1] && list[to - 1]) {
      const ways = [...new Set(await Promise.all(next.evolution_details.map(how)))];
      rows.push(`<li><button data-mon="${list[from - 1]}">${list[from - 1]}</button> zu <button data-mon="${list[to - 1]}">${list[to - 1]}</button><small>${ways.join(" oder ")}${to > NATIVE ? " (neuer als das Spiel)" : ""}</small></li>`);
    }
    rows.push(...await evolutions(next, list));
  }
  return rows;
}

const dialog = document.createElement("dialog");
const data = document.createElement("datalist");
data.id = "dex";
document.body.append(dialog, data);
const chip = (t, extra = "") => `<span class="type" style="background:${T[t][1]}">${T[t][0]}${extra}</span>`;
const shell = html => dialog.innerHTML = `<button data-close>Schließen</button>${html}`;

let latest = 0;
async function show(input) {
  const request = ++latest;
  GEN = window.PRESETS[state.preset || "platin"].gen;
  NATIVE = [0,151,251,386,493,649,721,809,905,1025][GEN];
  T.ghost[3] = GEN >= 6 ? "dark" : "dark steel";
  T.dark[3] = GEN >= 6 ? "fighting dark fairy" : "fighting dark steel fairy";
  shell("<p>Lädt …</p>");
  if (!dialog.open) dialog.showModal();
  try {
    const list = await loadNames();
    const id = list.findIndex(n => n && norm(n) === norm(input)) + 1;
    if (!id) {
      const close = list.filter(Boolean).map(n => [distance(norm(input), norm(n)), n]).sort((a, b) => a[0] - b[0]).slice(0, 3);
      const p = document.createElement("p"); p.textContent = `„${input}“ kenne ich nicht. Meintest du:`;
      return shell(p.outerHTML + close.map(c => `<button data-mon="${c[1]}">${c[1]}</button> `).join("") + "<p>Zum Übernehmen den Namen in der Tabelle ändern.</p>");
    }
    const [mon, species] = await Promise.all([get("pokemon/" + id), get("pokemon-species/" + id)]);
    // Werte und Typen auf den Stand der Spielgeneration zurücksetzen
    const past = arr => (arr || []).map(p => ({ ...p, gen: ROMAN.indexOf(p.generation.name.split("-")[1]) }))
      .filter(p => id <= NATIVE && p.gen >= GEN).sort((a, b) => b.gen - a.gen);
    const types = (past(mon.past_types).pop()?.types || mon.types).map(t => t.type.name);
    const stats = Object.fromEntries(mon.stats.map(s => [s.stat.name, s.base_stat]));
    past(mon.past_stats).forEach(p => p.stats.forEach(s => { if (s.stat.name in stats) stats[s.stat.name] = s.base_stat; }));
    const group = (title, items) => `<h3>${title}</h3><p>${items.join(" ") || "keine"}</p>`;
    const known = Object.keys(T).filter(t => t !== "fairy" || GEN >= 6 || types.includes("fairy"));
    const defense = test => known.map(t => [t, factor(t, types)]).filter(x => test(x[1])).map(([t, f]) => chip(t, f === 4 ? " ×4" : f === .25 ? " ×¼" : ""));
    const chain = await evolutions((await get(species.evolution_chain.url)).chain, list);
    if (request !== latest) return;
    const gen4 = mon.sprites.versions?.["generation-iv"]?.platinum?.front_default;
    const label = { hp: "KP", attack: "Angriff", defense: "Verteidigung", "special-attack": "Sp.-Angriff", "special-defense": "Sp.-Vert.", speed: "Initiative" };
    shell(`<h2>${list[id - 1]} <small>Nr. ${id}</small></h2>
      <img src="${gen4 || mon.sprites.front_default || mon.sprites.other?.["official-artwork"]?.front_default}" alt="${list[id - 1]}" width="120" height="120">
      <p>${types.map(t => chip(t)).join(" ")}</p>
      ${group("Schwach gegen", defense(f => f > 1))}
      ${group("Resistent gegen", defense(f => f > 0 && f < 1))}
      ${group("Immun gegen", defense(f => f === 0))}
      ${group("Eigene Typen sind sehr effektiv gegen", known.filter(d => types.some(a => has(T[a][2], d))).map(t => chip(t)))}
      <h3>Basiswerte (Summe ${Object.values(stats).reduce((a, b) => a + b, 0)})</h3>
      ${Object.entries(stats).map(([k, v]) => `<div class="stat"><span>${label[k]}</span><b>${v}</b><meter max="180" value="${v}"></meter></div>`).join("")}
      <h3>Entwicklungen</h3><ul>${chain.join("") || "<li>Entwickelt sich nicht.</li>"}</ul>
      <p><a href="https://www.bisafans.de/pokedex/${String(id).padStart(3, "0")}.php" target="_blank" rel="noopener">Eintrag bei Bisafans öffnen</a></p>`);
  } catch {
    if (request === latest) shell("<p>Laden fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.</p>");
  }
}

document.addEventListener("click", e => {
  const t = e.target;
  if (t === dialog || t.dataset.close !== undefined) return dialog.close();
  if (t.dataset.mon) show(t.dataset.mon);
  else if (t.classList.contains("info")) {
    const name = t.previousElementSibling.value.trim();
    if (name && name !== "-") show(name);
  }
});

// Knöpfe nach jedem Neuzeichnen der Tabelle wieder ergänzen
const routes = document.querySelector("#routes");
function decorate() {
  routes.querySelectorAll('input[data-f="mon"]').forEach(input => {
    if (input.nextElementSibling?.classList.contains("info")) return;
    input.setAttribute("list", "dex");
    input.insertAdjacentHTML("afterend", '<button type="button" class="info">Infos</button>');
  });
}
new MutationObserver(decorate).observe(routes, { childList: true });
decorate();
loadNames().catch(() => {});

const style = document.createElement("style");
style.textContent = `.info{align-self:flex-start;font-size:.85rem;padding:2px 10px}
dialog{width:min(440px,94vw);max-height:90vh;overflow:auto;background:var(--card);color:var(--ink);border:2px solid var(--soul);border-radius:12px}
dialog::backdrop{background:#000a}dialog>button[data-close]{float:right}dialog h3{margin-top:12px}dialog p{margin:6px 0}
dialog ul{padding:0}dialog li small{display:block}
.type{display:inline-block;color:#fff;border-radius:4px;padding:1px 8px;margin:2px 0;font-size:.9rem}
.stat{display:grid;grid-template-columns:100px 36px 1fr;align-items:center}.stat meter{width:100%}`;
document.head.append(style);
})();
