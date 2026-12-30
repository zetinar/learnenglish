// Browser-only persistence. Swap these functions for API calls when a backend exists.
(() => {
  const KEY = "zetinar.v1";
  const empty = { user: null, credits: 0, level: "", lessons: [], cards: {}, leads: [] };
  let state;
  try { state = { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { state = { ...empty }; }

  // The signed-in person is kept per tab, so a tutor and a student can be tested side by side.
  try { const u = sessionStorage.getItem("zetinar.user"); if (u) state.user = JSON.parse(u); } catch { /* storage blocked */ }

  const save = () => { try { sessionStorage.setItem("zetinar.user", JSON.stringify(state.user)); localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };
  const roomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

  window.Store = {
    get: () => state,
    roomId,
    signIn({ name, email, role, tutorId }) {
      // The free trial is granted once per email in this browser.
      if (!state.user || state.user.email !== email) state = { ...empty, leads: state.leads, credits: 1 };
      state.user = { name, email, role, tutorId };
      save();
    },
    signOut() { state.user = null; save(); },
    set(patch) { Object.assign(state, patch); save(); },
    addCredits(n) { state.credits += n; save(); },
    book(tutorId, at) {
      if (state.credits < 1 || state.lessons.some(l => l.at === at && l.status === "booked")) return null;
      const lesson = { id: roomId(), tutorId, at, status: "booked" };
      state.credits -= 1;
      state.lessons.push(lesson);
      save();
      return lesson;
    },
    cancel(id) {
      const l = state.lessons.find(x => x.id === id && x.status === "booked");
      if (!l) return;
      l.status = "cancelled";
      state.credits += 1;
      save();
    },
    finish(id, share, seconds) {
      let l = state.lessons.find(x => x.id === id);
      // Lessons started from the live room have no booking.
      if (!l) { l = { id, at: Date.now() - seconds * 1000, status: "live" }; state.lessons.push(l); }
      // A short rejoin must not overwrite the result of the real lesson.
      if (l.status === "done" && l.seconds >= seconds) return;
      Object.assign(l, { status: "done", share, seconds });
      save();
    }
  };
})();
