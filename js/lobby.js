// Live room presence and call signals. One visitor's browser acts as the hub:
// the first one in claims a fixed id, everyone else connects to it. When the hub
// leaves, the others notice and one of them takes over.
(() => {
  const HUB = `zetinar-live-lobby-${CONFIG.lobby}`;
  const STALE = 15000;
  const options = () => ({ ...CONFIG.peer, ...(CONFIG.iceServers ? { config: { iceServers: CONFIG.iceServers } } : {}) });
  const wait = (min, max) => min + Math.random() * (max - min);
  const text = (v, n) => String(v ?? "").slice(0, n);

  let running = false, me = null, on = {}, peer = null, conn = null, hub = null, seen = 0, dialedAt = 0, beat = 0, members = [], state = "off";

  const later = (fn, ms) => { const p = peer; setTimeout(() => { if (running && p === peer) fn(); }, ms); };
  const setState = s => { if (s !== state) { state = s; on.change?.(); } };

  // ---------- Hub ----------
  const startHub = p => {
    const seats = new Map();
    const publish = () => { const list = [...seats.values()].filter(s => s.info).map(s => s.info); seats.forEach(s => { if (s.info && s.conn.open) s.conn.send({ t: "list", list }); }); };
    const drop = id => { const s = seats.get(id); if (!s) return; seats.delete(id); s.conn.close(); publish(); };
    p.on("connection", c => {
      if (seats.size >= 200) return c.close();
      const seat = { conn: c, info: null, at: Date.now() };
      seats.set(c.peer, seat);
      c.on("data", m => {
        if (!m || typeof m !== "object") return;
        seat.at = Date.now();
        if (m.t === "hi") {
          seat.info = { id: c.peer, name: text(m.name, 40) || "Guest", role: m.role === "tutor" ? "tutor" : "student", tutorId: text(m.tutorId, 20), status: m.status === "busy" ? "busy" : "free" };
          publish();
        }
        if (m.t === "ping") c.send({ t: "pong" });
        if (m.t === "to" && seat.info) {
          const target = seats.get(m.to);
          if (target?.info && target.conn.open) target.conn.send({ t: "msg", from: seat.info, msg: { k: text(m.msg?.k, 10), room: text(m.msg?.room, 32), busy: !!m.msg?.busy } });
        }
      });
      c.on("close", () => { if (seats.get(c.peer) === seat) drop(c.peer); });
    });
    const sweep = setInterval(() => {
      if (p.destroyed) return clearInterval(sweep);
      seats.forEach((s, id) => { if (Date.now() - s.at > STALE) drop(id); });
    }, 3000);
  };

  const claim = () => {
    if (hub) return later(dial, 1000);
    const p = new Peer(HUB, options());
    hub = p;
    p.on("open", () => { if (!p.started) { p.started = true; startHub(p); dial(); } });
    p.on("disconnected", () => later(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1000));
    p.on("error", e => {
      if (e.type !== "unavailable-id" && p.started) return;
      // Someone else is the hub already.
      p.destroy();
      if (hub === p) hub = null;
      later(dial, wait(300, 1200));
    });
  };

  // ---------- Client ----------
  const hello = () => { if (conn?.open) conn.send({ t: "hi", ...me }); };

  const dial = () => {
    if (!running || !peer || peer.destroyed || conn?.open) return;
    if (peer.disconnected) return restart(1000);
    if (conn) { const old = conn; conn = null; old.close(); }
    const c = peer.connect(HUB, { reliable: true });
    conn = c;
    dialedAt = Date.now();
    c.on("open", () => { if (conn !== c) return; seen = Date.now(); hello(); });
    c.on("data", m => {
      if (conn !== c || !m || typeof m !== "object") return;
      seen = Date.now();
      if (m.t === "list" && Array.isArray(m.list)) { members = m.list; state = "on"; on.change?.(); }
      if (m.t === "msg" && m.from && m.msg) on.message?.(m.from, m.msg);
    });
    c.on("close", () => { if (conn === c) lost(); });
  };

  const lost = () => { conn = null; setState("connecting"); later(dial, wait(200, 1200)); };

  const restart = ms => {
    conn = null;
    const old = peer;
    setState("connecting");
    later(() => { old.destroy(); openPeer(); }, ms);
  };

  const openPeer = () => {
    const p = new Peer(undefined, options());
    peer = p;
    p.on("open", () => { if (peer === p) dial(); });
    p.on("disconnected", () => later(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500));
    p.on("error", e => {
      if (peer !== p || !running) return;
      if (e.type === "peer-unavailable") { conn = null; claim(); }
      else if (!conn?.open && ["network", "server-error", "socket-error", "socket-closed"].includes(e.type)) { restart(4000); setState("offline"); }
    });
  };

  const pulse = () => {
    if (conn?.open) {
      conn.send({ t: "ping" });
      if (Date.now() - seen > STALE) { const c = conn; conn = null; c.close(); lost(); }
    } else if (conn && Date.now() - dialedAt > STALE) { const c = conn; conn = null; c.close(); setState("offline"); later(dial, 500); }
  };

  window.Lobby = {
    start(profile, handlers) {
      me = { status: "free", ...profile };
      on = handlers;
      if (running) return hello();
      running = true;
      state = "connecting";
      members = [];
      beat = setInterval(pulse, 4000);
      openPeer();
    },
    stop() {
      if (!running) return;
      running = false;
      clearInterval(beat);
      peer?.destroy();
      hub?.destroy();
      peer = conn = hub = null;
      members = [];
      state = "off";
    },
    status(status) { if (me && me.status !== status) { me.status = status; if (running) hello(); } },
    send(to, msg) { if (!conn?.open) return false; conn.send({ t: "to", to, msg }); return true; },
    get running() { return running; },
    get state() { return state; },
    get others() { return members.filter(m => m.id !== peer?.id); }
  };
  addEventListener("pagehide", () => window.Lobby.stop());
  addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
})();
