// One-to-one lesson room over WebRTC. The first person in owns the room id,
// the second one calls them. No media passes through a server of ours.
(() => {
  const VOICE_LEVEL = 0.018;

  class LessonRoom {
    constructor(id, name, role, stream, on) {
      Object.assign(this, { id, name, role, stream, on });
      this.hostId = `zetinar-live-${id}`;
      this.talk = { me: 0, peer: 0 };
      this.startedAt = 0;
      this.closed = false;
      this.audio = new (window.AudioContext || window.webkitAudioContext)();
      this.audio.resume().catch(() => {});
      this.myMeter = this.meter(stream);
      this.tick = setInterval(() => this.measure(), 200);
      this.open(this.hostId);
    }

    // Camera or microphone may be missing. Placeholder tracks keep the call negotiable.
    static async media() {
      const tries = [{ video: true, audio: true }, { audio: true }, { video: true }];
      let stream = null;
      for (const c of tries) {
        try { stream = await navigator.mediaDevices.getUserMedia(c); break; } catch { /* try the next set */ }
      }
      stream = stream || new MediaStream();
      const has = { video: stream.getVideoTracks().length > 0, audio: stream.getAudioTracks().length > 0 };
      if (!has.video) {
        const c = Object.assign(document.createElement("canvas"), { width: 320, height: 180 });
        c.getContext("2d").fillRect(0, 0, 320, 180);
        if (c.captureStream) stream.addTrack(c.captureStream(1).getVideoTracks()[0]);
      }
      if (!has.audio) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        stream.addTrack(ctx.createMediaStreamDestination().stream.getAudioTracks()[0]);
      }
      return { stream, has };
    }

    open(id) {
      if (this.closed) return;
      const peer = new Peer(id, { ...CONFIG.peer, ...(CONFIG.iceServers ? { config: { iceServers: CONFIG.iceServers } } : {}) });
      this.peer = peer;
      const isHost = id === this.hostId;
      peer.on("open", () => {
        this.on.status(isHost ? "waiting" : "connecting");
        if (!isHost) this.dial();
      });
      peer.on("connection", c => (this.busy(c.peer) ? c.close() : this.useData(c)));
      peer.on("call", call => {
        if (this.busy(call.peer)) return call.close();
        this.partner = call.peer;
        call.answer(this.stream);
        this.useCall(call);
      });
      peer.on("disconnected", () => { this.later(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on("error", e => {
        if (this.closed) return;
        if (e.type === "unavailable-id" && isHost) { peer.destroy(); this.open(undefined); }
        else if (e.type === "peer-unavailable") { peer.destroy(); this.later(() => this.open(this.hostId), 1500); }
        else if (["network", "server-error", "socket-error", "socket-closed"].includes(e.type)) {
          this.on.status("offline");
          if (!this.connected) { peer.destroy(); this.later(() => this.open(this.hostId), 4000); }
        }
      });
    }

    later(fn, ms) { setTimeout(() => { if (!this.closed) fn(); }, ms); }
    busy(peerId) { return this.partner && this.partner !== peerId; }

    dial() {
      this.partner = this.hostId;
      this.useData(this.peer.connect(this.hostId, { reliable: true }));
      this.useCall(this.peer.call(this.hostId, this.stream));
    }

    useData(conn) {
      this.partner = conn.peer;
      this.data = conn;
      conn.on("open", () => this.send({ type: "hello", name: this.name, role: this.role }));
      conn.on("data", m => { if (m && typeof m === "object") this.on.message(m); });
      conn.on("close", () => { if (this.data === conn) this.lost(); });
    }

    useCall(call) {
      this.call = call;
      call.on("stream", s => {
        if (this.remote === s) return;
        this.remote = s;
        this.connected = true;
        this.startedAt = this.startedAt || Date.now();
        this.peerMeter = this.meter(s);
        this.on.remote(s);
        this.on.status("live");
      });
      call.on("close", () => { if (this.call === call) this.lost(); });
    }

    // The partner dropped. Go back to the start so either side can rejoin.
    lost() {
      if (this.closed || !this.partner) return;
      this.partner = this.call = this.data = this.remote = this.peerMeter = null;
      this.connected = false;
      this.on.remote(null);
      this.on.status("waiting");
      if (this.peer.id !== this.hostId) { this.peer.destroy(); this.later(() => this.open(this.hostId), 1000); }
    }

    send(m) { if (this.data && this.data.open) { this.data.send(m); return true; } return false; }

    meter(stream) {
      if (!stream.getAudioTracks().length) return null;
      const node = this.audio.createAnalyser();
      node.fftSize = 1024;
      const source = this.audio.createMediaStreamSource(stream);
      source.connect(node);
      const buf = new Float32Array(node.fftSize);
      return { source, level() { node.getFloatTimeDomainData(buf); return Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length); } };
    }

    measure() {
      const me = this.myMeter ? this.myMeter.level() : 0;
      const peer = this.peerMeter ? this.peerMeter.level() : 0;
      // Echo makes both sides look active, so only the louder one counts.
      const who = Math.max(me, peer) < VOICE_LEVEL ? null : me >= peer ? "me" : "peer";
      if (this.connected && who) this.talk[who] += 0.2;
      this.on.tick({ who, talk: this.talk, seconds: this.startedAt ? (Date.now() - this.startedAt) / 1000 : 0 });
    }

    toggle(kind) {
      const t = this.stream.getTracks().find(x => x.kind === kind);
      if (!t) return false;
      t.enabled = !t.enabled;
      return t.enabled;
    }

    async shareScreen() {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screen.getVideoTracks()[0];
      await this.swapVideo(track);
      this.screen = track;
      track.onended = () => this.stopScreen();
    }

    async stopScreen() {
      if (!this.screen) return;
      this.screen.stop();
      this.screen = null;
      await this.swapVideo(this.stream.getVideoTracks()[0]);
      this.on.screenEnd();
    }

    async swapVideo(track) {
      const pc = this.call && this.call.peerConnection;
      const sender = pc && pc.getSenders().find(s => s.track && s.track.kind === "video");
      if (!sender) throw new Error("not connected");
      await sender.replaceTrack(track);
    }

    close() {
      if (this.closed) return;
      this.closed = true;
      clearInterval(this.tick);
      if (this.screen) this.screen.stop();
      this.stream.getTracks().forEach(t => t.stop());
      this.peer.destroy();
      this.audio.close().catch(() => {});
    }
  }

  window.LessonRoom = LessonRoom;
})();
