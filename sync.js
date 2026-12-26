// Gemeinsamer Stand: eine Zeile in Supabase. Änderungen sind kleine Funktionen (ops).
// Hat der andere zuerst gespeichert, werden unsere ops auf seinen Stand angewendet.
function createSync({ initial, onState, onStatus, onLogin }) {
  const cfg = window.CONFIG;
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  let state = local() || initial(), version = 0, pending = [], busy = false;
  const db = cfg.url && cfg.key ? supabase.createClient(cfg.url, cfg.key) : null;
  const table = () => db.from("soullink");

  function take(row) {
    if (row.version <= version) return;
    version = row.version;
    state = row.data;
    pending.forEach(op => op(state));
    onState(state);
  }
  async function pull() {
    const { data, error } = await table().select("data,version").eq("id", 1).maybeSingle();
    if (error) throw error;
    if (data) take(data);
    return data;
  }
  async function flush() {
    if (busy || !version) return;
    busy = true;
    try {
      while (pending.length) {
        onStatus("Speichert …");
        const count = pending.length;
        const { data, error } = await table().update({ data: state, version: version + 1 })
          .eq("id", 1).eq("version", version).select("version");
        if (error) throw error;
        if (data.length) { version = Math.max(version, data[0].version); pending.splice(0, count); }
        else await pull();
      }
      onStatus("Synchron");
    } catch (e) {
      onStatus("Nicht gespeichert, neuer Versuch folgt. Seite offen lassen.");
    }
    busy = false;
  }
  async function connect() {
    try {
      if (!await pull()) {
        // Allererster Start: Stand dieses Browsers hochladen
        const { error } = await table().insert({ id: 1, data: state });
        if (error && error.code !== "23505") throw error;
        if (!await pull()) throw new Error("leer");
      }
    } catch (e) { return onStatus("Laden fehlgeschlagen: " + e.message); }
    onStatus("Synchron");
    db.channel("soullink")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "soullink" }, p => take(p.new))
      .subscribe(s => { if (s === "SUBSCRIBED") pull().catch(() => {}); });
    const refresh = () => pull().then(flush).catch(() => {});
    addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => document.hidden || refresh());
    setInterval(() => pending.length && flush(), 10000);
  }

  return {
    get state() { return state; },
    commit(op) {
      op(state);
      if (!db) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { onStatus("Speichern fehlgeschlagen"); } return; }
      pending.push(op);
      flush();
    },
    async start() {
      if (!db) return onStatus("Nur auf diesem Gerät gespeichert");
      const { data } = await db.auth.getSession();
      if (data.session) return connect();
      onLogin(async (email, password) => {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) return error.message;
        connect();
      });
    }
  };
}
