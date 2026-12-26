const KEY = "soullink-v1";
const preset = window.PRESETS.platin;
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const route = (name, a="", b="", nick="", d0=false, d1=false, missed=0) =>
  ({ id: uid(), name, mon: [a, b], nick, dead: [d0, d1], missed });

// Bisheriger Stand aus eurer Tabelle: [Bliat, David, Spitzname, tot Bliat, tot David] oder Zahl = verpasst (1 Bliat, 2 David)
const START = [["Sandamer","Dodu","Der Echte"],["Bidifass","Miltank","Gift"],["Natu","Quaputzi","Macha",1],["Burmy","Seedraking","David",1],["Sonnflora","Magcargo","Sonnflora",0,1],["Laschoking","X-Bat","X-Lashes",1],["Klingplim","Walraisa","Gefickt"],["Lanturn","Ponita","E und Ei",0,1],["Tropius","Kikugi","Fruity",0,1],2,["Lahmus","Mampfaxo","Roblox"],["Golking","Voltoball","Alessandro"],1,["Liliep","Snegmak","Wasser"],["Golbat","Evoli","Männlich 3x"],["Dodu","Impoleon","Hope"],["Burmy","Glurak","Nein"],["Volbeat","Arbok","Maaaan"],2,["Tohaido","Kokuna","Raaandom"],["Muntier","Austos","Potenziall"],["Meganie","Raupy","QR-Code"],1,["Kokuna","Noctusca","Eis"],["Schwalbini","Flemmli","IsOk"],1,["Trasla","Magbrand","Bruno"],2,["Iksbat","Arktos","Lufthansa"],["Paras","Krawumms","Tod"],["Tuska","Bummels","Safari"],["Arktos","Dialga","Borris",1]];

function initial() {
  return {
    players: ["Bliat", "David"], attempt: 5,
    routes: preset.routes.map((n, i) => {
      const s = START[i];
      return typeof s === "number" ? route(n, "", "", "", false, false, s)
        : route(n, s[0], s[1], s[2], !!s[3], !!s[4]);
    }),
    milestones: preset.milestones.map(([title, leader, cap]) => ({ title, leader, cap, done: false }))
  };
}

let state;
let editing = false;

function render() {
  const p = state.players.map(esc);
  const deaths = [0, 1].map(i => state.routes.filter(r => r.dead[i]).length);
  const next = state.milestones.find(m => !m.done);
  $("#stats").innerHTML = `
    <div class="cap"><span>Aktuelles Level-Cap</span><b>${next ? next.cap : "🏆"}</b><span>${next ? esc(next.leader) : "Geschafft!"}</span></div>
    <div><span>Versuch</span><b>${state.attempt}</b></div>
    <div><span>Tode ${p[0]}</span><b>${deaths[0]}</b></div>
    <div><span>Tode ${p[1]}</span><b>${deaths[1]}</b></div>
    <div><span>Tode gesamt</span><b>${deaths[0] + deaths[1]}</b></div>`;

  $("#names").innerHTML = editing ? [0, 1].map(i => `<label>Spieler ${i + 1} <input data-player="${i}" value="${p[i]}"></label>`).join("") : "";

  $("#routes").innerHTML = state.routes.map((r, n) => {
    const lost = r.dead[0] || r.dead[1];
    const side = i => `<div class="side s${i}">
      <input data-f="mon" data-i="${i}" value="${esc(r.mon[i])}" placeholder="Pokémon ${p[i]}" aria-label="Pokémon ${p[i]}">
      <label class="check"><input type="checkbox" data-f="dead" data-i="${i}" ${r.dead[i] ? "checked" : ""}> ${p[i]} gestorben</label></div>`;
    return `<li data-id="${r.id}" class="${lost ? "lost" : ""} ${r.missed ? "missed" : ""}">
      <div class="head">
        ${editing ? `<input data-f="name" value="${esc(r.name)}" aria-label="Routenname">` : `<h3>${esc(r.name)}</h3>`}
        <select data-f="missed" aria-label="Fang verpasst">
          <option value="0">Fang möglich</option>
          ${[1, 2].map(v => `<option value="${v}" ${r.missed == v ? "selected" : ""}>Verpasst: ${p[v - 1]}</option>`).join("")}
        </select>
        ${editing ? `<span class="tools"><button data-a="up" ${n ? "" : "disabled"} title="Nach oben">↑</button><button data-a="down" ${n < state.routes.length - 1 ? "" : "disabled"} title="Nach unten">↓</button><button data-a="del" title="Löschen">✕</button></span>` : ""}
      </div>
      <div class="pair">${side(0)}
        <div class="link"><input data-f="nick" value="${esc(r.nick)}" placeholder="Spitzname" aria-label="Spitzname"></div>
        ${side(1)}</div></li>`;
  }).join("");

  $("#milestones").innerHTML = state.milestones.map((m, i) => `
    <li data-m="${i}" class="${m.done ? "done" : ""}">
      <input type="checkbox" data-f="done" ${m.done ? "checked" : ""} aria-label="${esc(m.leader)} besiegt">
      <span class="who"><small>${esc(m.title)}</small>${editing ? `<input data-f="leader" value="${esc(m.leader)}">` : `<strong>${esc(m.leader)}</strong>`}</span>
      ${editing ? `<input type="number" min="1" max="100" data-f="cap" value="${m.cap}">` : `<b>${m.cap}</b>`}
    </li>`).join("");
  $("#add").hidden = !editing;
  $("#edit").textContent = editing ? "Fertig" : "Bearbeiten";
}

const byId = (s, id) => s.routes.find(r => r.id === id);

document.addEventListener("change", e => {
  const t = e.target, f = t.dataset.f, player = t.dataset.player, i = t.dataset.i;
  const rid = t.closest("[data-id]")?.dataset.id, m = t.closest("[data-m]")?.dataset.m;
  const value = t.type === "checkbox" ? t.checked : f === "cap" || f === "missed" ? Number(t.value) : t.value;
  if (!player && !f) return;
  commit(s => {
    if (player) s.players[player] = value;
    else if (rid) {
      const r = byId(s, rid);
      if (!r) return;
      if (i) r[f][i] = value; else r[f] = value;
    } else s.milestones[m][f] = value;
  });
  if (t.type === "checkbox" || t.tagName === "SELECT" || player || f === "cap" || f === "leader") render();
});

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.a || b.id;
  const id = b.closest("[data-id]")?.dataset.id;
  const move = step => commit(s => {
    const i = s.routes.findIndex(r => r.id === id), j = i + step;
    if (i >= 0 && s.routes[j]) [s.routes[i], s.routes[j]] = [s.routes[j], s.routes[i]];
  });
  if (a === "edit") editing = !editing;
  else if (a === "theme") {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("soullink-theme", root.dataset.theme); } catch {}
  }
  else if (a === "up") move(-1);
  else if (a === "down") move(1);
  else if (a === "del" && confirm(`„${byId(state, id).name}“ löschen?`)) commit(s => s.routes = s.routes.filter(r => r.id !== id));
  else if (a === "add") {
    const r = route("Neue Route");
    commit(s => s.routes.push(structuredClone(r)));
  }
  else if (a === "new" && confirm("Neuen Versuch starten? Fänge, Tode und Orden werden geleert.")) {
    const target = state.attempt + 1;
    commit(s => {
      if (s.attempt >= target) return; // der andere war schneller
      s.attempt = target;
      s.routes = s.routes.map(r => ({ ...route(r.name), id: r.id }));
      s.milestones.forEach(m => m.done = false);
    });
  }
  render();
});

// Während jemand tippt, wird erst nach dem Verlassen des Felds neu gezeichnet
const typing = () => document.activeElement?.matches?.("input:not([type=checkbox])");
let stale = false;
document.addEventListener("focusout", () => setTimeout(() => {
  if (stale && !typing()) { stale = false; render(); }
}));

const sync = createSync({
  initial,
  onState: s => { state = s; if (typing()) stale = true; else render(); },
  onStatus: text => $("#status").textContent = text,
  onLogin: login => {
    $("#login").hidden = false;
    document.body.classList.add("locked");
    $("#signin").onclick = async () => {
      const error = await login($("#email").value.trim(), $("#password").value);
      if (error) return $("#status").textContent = "Login fehlgeschlagen: " + error;
      $("#login").hidden = true;
      document.body.classList.remove("locked");
    };
  }
});
state = sync.state;
function commit(op) { sync.commit(op); state = sync.state; }

try { document.documentElement.dataset.theme = localStorage.getItem("soullink-theme") || ""; } catch {}
render();
sync.start();
