// Suche im aktiven Run: filtert nach Pokémon (beide Spieler) und Spitzname.
(() => {
const routes = document.querySelector("#routes");
const box = document.createElement("div");
box.id = "search";
box.innerHTML = '<input type="search" placeholder="Pokémon oder Spitzname suchen" aria-label="Pokémon oder Spitzname suchen"><p role="status" hidden>Kein Pokémon gefunden.</p>';
routes.parentElement.querySelector("h2").before(box);
const [input, empty] = box.children;

function filter() {
  const term = input.value.trim().toLowerCase();
  let hits = 0;
  for (const li of routes.children) {
    const fields = [...li.querySelectorAll('[data-f="mon"], [data-f="nick"]')];
    const found = !term || fields.some(f => f.value.toLowerCase().includes(term));
    li.hidden = !found;
    if (found) hits++;
  }
  empty.hidden = !term || hits > 0;
}
input.addEventListener("input", filter);
new MutationObserver(filter).observe(routes, { childList: true });

const style = document.createElement("style");
style.textContent = "#search{position:sticky;top:0;z-index:2;background:var(--bg);padding:6px 0}#search input{width:100%}";
document.head.append(style);
})();
