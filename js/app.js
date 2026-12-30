// Hash-routed views. Works from any sub-path, so GitHub Pages needs no setup.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const main = $("#main"), dialog = $("#dialog"), toastEl = $("#toast");
  const money = n => new Intl.NumberFormat("en-GB", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
  const when = t => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(t);
  const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const tutor = id => DATA.tutors.find(t => t.id === id) || { name: "Tutor" };
  let cleanup = null, pending = null, toastTimer;

  const toast = msg => {
    toastEl.textContent = msg;
    toastEl.className = "on";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = ""; }, 4000);
  };
  const go = hash => { if (location.hash === `#${hash}`) render(); else location.hash = hash; };
  const openDialog = html => { dialog.innerHTML = `<button class="x" data-act="close">Close</button>${html}`; if (!dialog.open) dialog.showModal(); };
  const roomLink = id => `${location.href.split("#")[0]}#lesson-${id}`;
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); toast("Lesson link copied"); }
    catch { openDialog(`<h2>Lesson link</h2><input readonly value="${esc(text)}" aria-label="Lesson link">`); }
  };

  // ---------- Shell ----------
  const shell = () => {
    const { user } = Store.get();
    $("#top").innerHTML = `
      <a class="logo" href="#home"><i></i>${esc(CONFIG.brand)}</a>
      <nav aria-label="Main menu">
        <a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a>
      </nav>
      ${user ? `<a class="btn small" href="#dashboard">Dashboard</a>` : `<button class="btn small" data-act="signin">Log in / Sign up</button>`}`;
    $("#foot").innerHTML = `
      <div class="wrap"><strong>${esc(CONFIG.brand)} ${esc(CONFIG.product)}</strong>
      <nav aria-label="Footer menu"><a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a><a href="#dashboard">Dashboard</a>
      ${CONFIG.whatsapp ? `<a href="https://wa.me/${encodeURIComponent(CONFIG.whatsapp)}" rel="noopener">WhatsApp</a>` : ""}</nav>
      <p>Draft version. Tutors and prices are samples, and no payment is taken.</p></div>`;
  };

  // ---------- Home ----------
  const home = () => {
    const share = DATA.timeline.filter(b => b.who === "s").reduce((s, b) => s + b.to - b.from, 0) / 20;
    const lane = who => DATA.timeline.map((b, i) => b.who === who
      ? `<button class="blk ${who}" data-i="${i}" style="left:${b.from * 5}%;width:${(b.to - b.from) * 5}%" aria-label="Minute ${b.from}: ${esc(b.text)}"></button>` : "").join("");
    main.innerHTML = `
    <section class="hero"><div class="wrap">
      <h1>A 20-minute lesson where you do most of the talking</h1>
      <p class="lead">One-on-one English speaking lessons over video. See live how much each of you is speaking.</p>
      <p class="row"><a class="btn hot" href="#tutors">Book a free trial lesson</a><a class="btn line" href="#test">Check your level</a></p>
      <figure class="score" aria-label="Sample lesson timeline">
        <blockquote id="say" lang="en"></blockquote>
        <div class="lanes"><span>You</span><div class="lane">${lane("s")}</div><span>Tutor</span><div class="lane">${lane("t")}</div><span></span><div class="ruler"><b>0 min</b><b>5</b><b>10</b><b>15</b><b>20 min</b></div></div>
        <figcaption>Sample lesson. The student speaks ${Math.round(share * 100)}% of the time. Select a block to read that moment.</figcaption>
      </figure>
    </div></section>

    <section class="wrap steps"><h2>Three steps to your first lesson</h2><ol>
      <li><h3>Pick a tutor and a time</h3><p>Filter by your goal and book an open slot in the next seven days.</p></li>
      <li><h3>Join with a link</h3><p>The lesson room opens in your browser, with video, chat, screen sharing and topic cards on one screen.</p></li>
      <li><h3>Track your speaking share</h3><p>After each lesson your share is saved to your dashboard. The goal is to speak a little longer every time.</p></li>
    </ol></section>

    <section class="band"><div class="wrap two">
      <div><h2>Practise words between lessons</h2><p>Flip a card and hear how it sounds. The ones you miss come back.</p><a class="btn" href="#cards">Start flashcards</a></div>
      <div class="peek" aria-hidden="true"><b lang="en">to figure out</b><span>to understand or solve</span><em lang="en">I can't figure out this map.</em></div>
    </div></section>

    <section class="wrap duo">
      <article class="kids"><h2>For kids</h2><p>One-on-one lessons built on games and pictures, with tutors who teach children.</p><a class="btn" href="#tutors" data-act="focus" data-focus="kids">See tutors for kids</a></article>
      <article class="corp"><h2>For teams</h2><p>Get a quote for shared lesson credits and regular attendance reports.</p><button class="btn hot" data-act="corp">Request a quote</button></article>
    </section>

    <section class="wrap two ask" id="bilgi">
      <div><h2>Common questions</h2>${DATA.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
      <form data-form="lead"><h2>Get a call back</h2>
        <label>Full name<input id="l-name" name="name" autocomplete="name" required maxlength="80"></label>
        <label>Email<input id="l-mail" name="email" type="email" autocomplete="email" required></label>
        <label>Phone<input id="l-tel" name="phone" type="tel" autocomplete="tel" required pattern="[0-9+ ()\\-]{10,20}" title="A phone number with at least 10 digits"></label>
        <label>Topic<select id="l-topic" name="topic"><option>Individual lessons</option><option>Lessons for kids</option><option>Team quote</option></select></label>
        <label class="check"><input id="l-ok" type="checkbox" name="consent" required> I agree to be called with more information</label>
        <button class="btn hot">Request information</button></form>
    </section>`;

    // Play the sample dialogue until the visitor picks a block.
    let i = 0;
    const show = n => { i = n; const b = DATA.timeline[n]; $("#say").textContent = b.text; $("#say").className = b.who; $$(".blk").forEach(x => x.classList.toggle("on", +x.dataset.i === n)); };
    show(3);
    const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const timer = calm ? 0 : setInterval(() => show((i + 1) % DATA.timeline.length), 3200);
    $(".lanes").addEventListener("click", e => { if (e.target.dataset.i) { clearInterval(timer); show(+e.target.dataset.i); } });
    cleanup = () => clearInterval(timer);
  };

  // ---------- Tutors and booking ----------
  let focus = "";
  const tutors = () => {
    const list = DATA.tutors.filter(t => !focus || t.focus.includes(focus));
    main.innerHTML = `<section class="wrap page"><h1>Tutors</h1><p class="lead">These profiles are samples. Times are shown in your own time zone.</p>
      <div class="chips" role="group" aria-label="Filter by goal"><button data-act="focus" data-focus="" aria-pressed="${!focus}">All</button>${Object.entries(DATA.focuses).map(([k, v]) => `<button data-act="focus" data-focus="${k}" aria-pressed="${focus === k}">${v}</button>`).join("")}</div>
      <div class="people">${list.map(t => `<article><div class="face f${t.id}" aria-hidden="true">${esc(t.name.slice(-1))}</div><h2>${esc(t.name)}</h2><p class="mute">${esc(t.from)}</p><p>${esc(t.bio)}</p><p class="tags">${t.focus.map(f => DATA.focuses[f]).join(", ")}</p><button class="btn" data-act="book" data-id="${t.id}">Choose a time</button></article>`).join("")}</div></section>`;
  };

  const slots = (t, day) => t.off.includes(day.getDay()) ? [] : t.hours.flatMap(h => [0, 30].map(m => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m).getTime()))
    .filter(x => x > Date.now() + 5 * 60000 && !Store.get().lessons.some(l => l.at === x && l.status === "booked"));
  const days = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); });

  const bookDialog = (id, dayIndex) => {
    const t = tutor(id), all = days();
    const d = dayIndex ?? Math.max(0, all.findIndex(x => slots(t, x).length));
    const free = slots(t, all[d]);
    openDialog(`<h2>${esc(t.name)}</h2><p>Choose a day and time. Lessons last ${CONFIG.lessonMinutes} minutes.</p>
      <div class="chips">${all.map((x, i) => `<button data-act="day" data-id="${id}" data-d="${i}" aria-pressed="${i === d}">${new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric" }).format(x)}</button>`).join("")}</div>
      <div class="slots">${free.map(x => `<button data-act="slot" data-id="${id}" data-at="${x}">${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(x)}</button>`).join("") || "<p>No open slots on this day. Try another one.</p>"}</div>`);
  };

  const signIn = why => openDialog(`<form data-form="signin"><h2>Log in or sign up</h2><p>${esc(why || "New accounts get one free trial lesson.")}</p>
    <label>Full name<input id="s-name" name="name" autocomplete="name" required maxlength="80"></label><label>Email<input id="s-mail" name="email" type="email" autocomplete="email" required></label>
    <button class="btn hot">Continue</button><p class="mute">This draft has no passwords. Your details stay in this browser only.</p></form>`);

  const book = (id, at) => {
    const s = Store.get();
    if (!s.user) { pending = () => book(id, at); return signIn("Enter your name and email to book this time."); }
    if (s.credits < 1) { dialog.close(); toast("You have no lesson credits left. Choose a package."); return go("packages"); }
    const lesson = Store.book(id, at);
    if (!lesson) return toast("You already have a lesson at this time.");
    openDialog(`<h2>Your lesson is booked</h2><p>${esc(tutor(id).name)}, ${when(at)}</p><p>Share the link with your tutor. You both join from the same link.</p><p class="row"><button class="btn hot" data-act="copy" data-id="${lesson.id}">Copy link</button><a class="btn" href="#dashboard">Go to dashboard</a></p>`);
  };

  // ---------- Packages ----------
  const packages = () => {
    const max = Math.max(...CONFIG.packages.map(p => p.lessons));
    main.innerHTML = `<section class="wrap page"><h1>Packages</h1><p class="lead">Prices are samples. This draft takes no payment, so choosing a package adds the credits straight away.</p>
      <div class="packs">${CONFIG.packages.map(p => `<article><div><h2>${esc(p.name)}</h2><p class="mute">${esc(p.note)}</p></div><div class="bar"><i style="width:${p.lessons / max * 100}%"></i><b>${p.lessons} lessons</b></div><div class="price"><strong>${money(p.price)}</strong><span>${money(p.price / p.lessons)} per lesson</span></div><button class="btn" data-act="buy" data-id="${p.id}">Choose package</button></article>`).join("")}</div></section>`;
  };

  // ---------- Level test ----------
  const test = () => {
    let n = 0, right = 0;
    const step = () => {
      if (n === DATA.test.length) {
        const level = ["A1", "A1", "A1", "A2", "A2", "B1", "B1", "B2", "B2", "C1", "C1"][right];
        Store.set({ level });
        main.innerHTML = `<section class="wrap page narrow"><h1>Your level is around ${level}</h1><p class="lead">You got ${right} of ${DATA.test.length} right. This short test only checks grammar. Your tutor will assess your speaking in the first lesson.</p><p class="row"><a class="btn hot" href="#tutors">Choose a tutor</a><button class="btn" data-act="retest">Take it again</button></p></section>`;
        return;
      }
      const q = DATA.test[n];
      main.innerHTML = `<section class="wrap page narrow"><h1>Level test</h1><div class="prog"><i style="width:${n * 10}%"></i></div><p class="mute">Question ${n + 1} of ${DATA.test.length}</p><p class="q" lang="en">${esc(q.q)}</p><div class="opts">${q.o.map((o, i) => `<button data-o="${i}" lang="en">${esc(o)}</button>`).join("")}</div></section>`;
      $(".opts").onclick = e => { if (e.target.dataset.o === undefined) return; if (+e.target.dataset.o === q.a) right++; n++; step(); };
    };
    step();
  };

  // ---------- Flashcards ----------
  let deckId = DATA.decks[0].id;
  const cards = () => {
    const deck = DATA.decks.find(d => d.id === deckId);
    let queue = deck.cards.map((_, i) => i).sort((a, b) => box(a) - box(b)), back = false;
    function box(i) { return Store.get().cards[`${deckId}-${i}`] || 0; }
    const draw = () => {
      const known = deck.cards.filter((_, i) => box(i) > 0).length, c = deck.cards[queue[0]];
      main.innerHTML = `<section class="wrap page narrow"><h1>Flashcards</h1><div class="chips">${DATA.decks.map(d => `<button data-act="deck" data-id="${d.id}" aria-pressed="${d.id === deckId}">${esc(d.name)}</button>`).join("")}</div>
        <div class="prog"><i style="width:${known / deck.cards.length * 100}%"></i></div><p class="mute">You know ${known} of ${deck.cards.length} cards</p>
        ${c ? `<button class="card ${back ? "back" : ""}" id="flip"><b>${esc(back ? c[1] : c[0])}</b><span>${back ? esc(c[2]) : "Select to flip"}</span></button>
        <p class="row">${window.speechSynthesis ? `<button class="btn" id="hear">Listen</button>` : ""}${back ? `<button class="btn" id="again">Ask again</button><button class="btn hot" id="know">I know it</button>` : ""}</p>`
        : `<div class="card done"><b>Round complete</b><button class="btn hot" data-act="deck" data-id="${deckId}">Start over</button></div>`}</section>`;
      if (!c) return;
      const mark = v => { const i = queue.shift(); Store.set({ cards: { ...Store.get().cards, [`${deckId}-${i}`]: v } }); if (!v) queue.push(i); back = false; draw(); $("#flip")?.focus(); };
      $("#flip").onclick = () => { back = !back; draw(); $("#flip").focus(); };
      if ($("#hear")) $("#hear").onclick = () => { speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(c[0]), { lang: "en-US", rate: .9 })); };
      if (back) { $("#again").onclick = () => mark(0); $("#know").onclick = () => mark(1); }
    };
    draw();
  };

  // ---------- Student panel ----------
  const panel = () => {
    const s = Store.get();
    if (!s.user) {
      main.innerHTML = `<section class="wrap page narrow"><h1>Dashboard</h1><p class="lead">Log in to see your lessons.</p><button class="btn hot" data-act="signin">Log in / Sign up</button></section>`;
      return;
    }
    const next = s.lessons.filter(l => l.status === "booked").sort((a, b) => a.at - b.at), done = s.lessons.filter(l => l.status === "done");
    main.innerHTML = `<section class="wrap page"><h1>Hello ${esc(s.user.name.split(" ")[0])}</h1>
      <dl class="facts"><div><dt>Lessons left</dt><dd>${s.credits}</dd></div><div><dt>Level</dt><dd>${s.level || `<a href="#test">Take the test</a>`}</dd></div><div><dt>Completed</dt><dd>${done.length}</dd></div></dl>
      <h2>Upcoming lessons</h2>${next.map(l => `<article class="lesson"><div><h3>${when(l.at)}</h3><p class="mute">${esc(tutor(l.tutorId).name)}</p></div><p class="row"><a class="btn hot" href="#lesson-${l.id}">Join lesson</a><button class="btn" data-act="copy" data-id="${l.id}">Copy link</button><button class="btn" data-act="cancel" data-id="${l.id}">Cancel</button></p></article>`).join("") || `<p>You have no lessons booked. <a href="#tutors">Choose a tutor</a></p>`}
      <h2>Your speaking share</h2>${done.map(l => `<div class="hist"><span>${when(l.at)}</span><div class="split"><i style="width:${l.share}%"></i></div><b>${l.share}%</b></div>`).join("") || "<p>This appears after your first lesson.</p>"}
      <p class="row end"><button class="btn" data-act="quick">Open a test room now</button><button class="btn" data-act="signout">Log out</button></p></section>`;
  };

  // ---------- Lesson room ----------
  const room = async id => {
    let live = null, dead = false, media = null;
    cleanup = () => { dead = true; document.body.classList.remove("inroom"); if (live) live.close(); else media?.stream.getTracks().forEach(t => t.stop()); };
    document.body.classList.add("inroom");
    main.innerHTML = `<section class="lobby"><div class="view"><video id="pre" autoplay muted playsinline></video><p id="note">Waiting for camera and microphone permission</p></div>
      <form data-room="join"><h1>Get ready for your lesson</h1><label>Your name<input id="r-name" name="name" required maxlength="40" value="${esc(Store.get().user?.name || "")}"></label>
      <fieldset><legend>Your role</legend><label><input id="r-s" type="radio" name="role" value="student" checked> Student</label><label><input id="r-t" type="radio" name="role" value="tutor"> Tutor</label></fieldset>
      <button class="btn hot" disabled>Join lesson</button><a href="#dashboard">Go back</a></form></section>`;
    media = await LessonRoom.media();
    if (dead) return media.stream.getTracks().forEach(t => t.stop());
    $("#pre").srcObject = media.stream;
    $("#note").textContent = media.has.video && media.has.audio ? "Camera and microphone are ready" : `${[!media.has.video && "camera", !media.has.audio && "microphone"].filter(Boolean).join(" and ")} not available. Check your browser permissions, or join without.`;
    const form = $("form[data-room]");
    $("button", form).disabled = false;
    form.onsubmit = e => { e.preventDefault(); const f = new FormData(form); join(f.get("name").trim() || "Guest", f.get("role")); };

    const join = (name, role) => {
      let partner = role === "tutor" ? "Student" : "Tutor", last = null;
      main.innerHTML = `<section class="room">
        <div class="stage"><video id="far" autoplay playsinline></video><div class="wait" id="wait"><p id="status">Connecting</p><button class="btn hot" data-act="copy" data-id="${esc(id)}">Copy lesson link</button></div><video id="near" autoplay muted playsinline></video><span class="who" id="far-name"></span></div>
        <aside><div class="topic"><h2>Topic card</h2><p id="prompt" lang="en">${esc(DATA.prompts[0])}</p><button class="btn" id="next">New topic</button></div>
          <div class="chat"><div id="log" aria-live="polite"></div><form id="chat"><input id="c-text" aria-label="Message" placeholder="Type a message" autocomplete="off" maxlength="1000"><button class="btn">Send</button></form></div></aside>
        <div class="ctrl"><div class="meter"><span>You <b id="mine">0</b></span><div class="split"><i id="cut" style="width:50%"></i></div><span><b id="theirs">0</b> Partner</span></div>
          <time id="time">00:00</time><p class="row"><button class="btn" id="mic" aria-pressed="true">Microphone on</button><button class="btn" id="cam" aria-pressed="true">Camera on</button><button class="btn" id="scr">Share screen</button><button class="btn stop" id="leave">End lesson</button></p></div></section>`;
      $("#near").srcObject = media.stream;
      const say = (who, text, mine) => { const p = document.createElement("p"); if (mine) p.className = "mine"; const b = document.createElement("b"); b.textContent = who; p.append(b, text); $("#log").append(p); p.scrollIntoView({ block: "nearest" }); };
      const status = { waiting: "Waiting for your partner", connecting: "Connecting", offline: "Can't reach the connection server, trying again" };

      live = new LessonRoom(id, name, role, media.stream, {
        status: s => { if (!dead) { $("#wait").hidden = s === "live" || !!live?.connected; if (status[s]) $("#status").textContent = status[s]; } },
        remote: s => { if (!dead) { $("#far").srcObject = s; $("#far-name").textContent = s ? partner : ""; } },
        message: m => {
          if (dead) return;
          if (m.type === "hello") { partner = String(m.name || partner).slice(0, 40); $("#far-name").textContent = partner; }
          if (m.type === "chat") say(partner, String(m.text).slice(0, 1000));
          if (m.type === "prompt" && DATA.prompts[m.i]) $("#prompt").textContent = DATA.prompts[m.i];
        },
        tick: t => {
          if (dead) return;
          last = t;
          const all = t.talk.me + t.talk.peer, pct = all ? Math.round(t.talk.me / all * 100) : 50;
          $("#cut").style.width = `${pct}%`;
          $("#mine").textContent = all ? `${pct}%` : "";
          $("#theirs").textContent = all ? `${100 - pct}%` : "";
          $(".meter").dataset.who = t.who || "";
          $("#time").textContent = clock(t.seconds);
          $("#time").classList.toggle("over", t.seconds > CONFIG.lessonMinutes * 60);
        },
        screenEnd: () => { if (!dead) $("#scr").textContent = "Share screen"; }
      });

      $("#chat").onsubmit = e => { e.preventDefault(); const box = $("#c-text"), text = box.value.trim(); if (!text) return; if (live.send({ type: "chat", text })) { say("You", text, true); box.value = ""; } else toast("Your partner has not joined yet."); };
      let pi = 0;
      $("#next").onclick = () => { pi = (pi + 1) % DATA.prompts.length; $("#prompt").textContent = DATA.prompts[pi]; live.send({ type: "prompt", i: pi }); };
      const flip = (btn, kind, label) => { btn.onclick = () => { const on = live.toggle(kind); btn.setAttribute("aria-pressed", on); btn.textContent = `${label} ${on ? "on" : "off"}`; }; };
      flip($("#mic"), "audio", "Microphone");
      flip($("#cam"), "video", "Camera");
      $("#scr").onclick = async () => {
        if (live.screen) return live.stopScreen();
        if (!live.connected) return toast("Your partner needs to join before you can share your screen.");
        try { await live.shareScreen(); $("#scr").textContent = "Stop sharing"; } catch { toast("Screen sharing could not start."); }
      };
      $("#leave").onclick = () => {
        const t = last || { talk: { me: 0, peer: 0 }, seconds: 0 }, all = t.talk.me + t.talk.peer;
        const pct = all ? Math.round(t.talk.me / all * 100) : 0;
        if (t.seconds && role === "student") Store.finish(id, pct, Math.round(t.seconds));
        cleanup(); cleanup = null;
        main.innerHTML = `<section class="wrap page narrow"><h1>${all ? `You did ${pct}% of the talking` : "You left the lesson"}</h1>${all ? `<div class="split big"><i style="width:${pct}%"></i></div>` : ""}<p class="lead">${t.seconds ? `The lesson lasted ${clock(t.seconds)}.` : "Your partner did not join, so no lesson credit was used."}</p><p class="row"><a class="btn hot" href="#dashboard">Back to dashboard</a><button class="btn" data-act="rejoin">Rejoin lesson</button></p></section>`;
      };
    };
  };

  // ---------- Actions ----------
  const actions = {
    close: () => dialog.close(),
    signin: () => { pending = null; signIn(); },
    signout: () => { Store.signOut(); shell(); go("home"); },
    focus: d => { focus = d.focus; if (location.hash === "#tutors") tutors(); },
    book: d => bookDialog(d.id),
    day: d => bookDialog(d.id, +d.d),
    slot: d => book(d.id, +d.at),
    copy: d => copy(roomLink(d.id)),
    cancel: d => { Store.cancel(d.id); toast("Lesson cancelled. Your credit is back."); panel(); },
    quick: () => go(`lesson-${Store.roomId()}`),
    rejoin: () => render(),
    retest: () => test(),
    deck: d => { deckId = d.id; cards(); },
    corp: () => { $("#l-topic").value = "Team quote"; $("#bilgi").scrollIntoView(); $("#l-name").focus({ preventScroll: true }); },
    buy: d => {
      const p = CONFIG.packages.find(x => x.id === d.id);
      const add = () => { Store.addCredits(p.lessons); toast(`${p.lessons} lesson credits added. No payment was taken.`); go("dashboard"); };
      if (Store.get().user) add(); else { pending = add; signIn("Log in to add the package to your account."); }
    }
  };
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]");
    if (el) actions[el.dataset.act](el.dataset);
    if (e.target.closest("dialog a")) dialog.close();
  });

  document.addEventListener("submit", async e => {
    const kind = e.target.dataset.form;
    if (!kind) return;
    e.preventDefault();
    const form = e.target, v = Object.fromEntries(new FormData(form));
    if (kind === "signin") {
      Store.signIn(v.name.trim(), v.email.trim().toLowerCase());
      shell();
      dialog.close();
      const next = pending; pending = null;
      if (next) next(); else go("dashboard");
    }
    if (kind === "lead") {
      if (!CONFIG.contactEndpoint) {
        Store.set({ leads: [...Store.get().leads, { ...v, at: Date.now() }] });
        form.reset();
        return toast("Draft: the form was saved in this browser and not sent to anyone.");
      }
      const btn = $("button", form);
      btn.disabled = true;
      try {
        const r = await fetch(CONFIG.contactEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(v) });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        toast("We got your details and will call you.");
      } catch { toast("The form could not be sent. Check your connection and try again."); }
      btn.disabled = false;
    }
  });

  // ---------- Router ----------
  const views = { home, tutors, packages, test, cards, dashboard: panel };
  function render() {
    if (cleanup) cleanup();
    cleanup = null;
    if (dialog.open) dialog.close();
    const h = location.hash.slice(1), lesson = h.match(/^lesson-([a-z0-9]{6,32})$/);
    shell();
    if (lesson) room(lesson[1]); else (views[h] || home)();
    $$("#top nav a").forEach(a => { if (a.hash === `#${h}`) a.setAttribute("aria-current", "page"); });
    scrollTo(0, 0);
  }
  addEventListener("hashchange", render);
  render();
})();
