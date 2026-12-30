// Hash-routed views. Works from any sub-path, so GitHub Pages needs no setup.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const main = $("#main"), dialog = $("#dialog"), toastEl = $("#toast");
  const money = n => new Intl.NumberFormat("en-GB", { style: "currency", currency: "TRY", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(n);
  const when = t => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(t);
  const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const tutor = id => DATA.tutors.find(t => t.id === id) || { name: "Tutor" };
  const role = () => Store.get().user?.role === "tutor" ? "tutor" : "student";
  let autoJoin = "";
  let cleanup = null, pending = null, toastTimer;

  const toast = msg => {
    toastEl.textContent = msg;
    toastEl.className = "on";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = ""; }, 4000);
  };
  const go = hash => { if (location.hash === `#${hash}`) render(); else location.hash = hash; };
  const openDialog = (html, wide = false) => { dialog.className = wide ? "wide" : ""; dialog.innerHTML = `<button class="x" data-act="close">Close</button>${html}`; if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; };
  const roomLink = id => `${location.href.split("#")[0]}#lesson-${id}`;
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); toast("Lesson link copied"); }
    catch { openDialog(`<h2>Lesson link</h2><input readonly value="${esc(text)}" aria-label="Lesson link">`); }
  };

  const size = n => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
  const kind = d => d.file ? (Docs.ext(d.name) === "html" ? "Worksheet" : Docs.ext(d.name).toUpperCase()) : `${Docs.ext(d.name).toUpperCase()}, ${size(d.size)}`;
  const docList = (docs, extra = () => "") => `<ul class="docs">${docs.map(d => `<li><button class="doc" data-act="view" data-id="${d.id}"><b>${esc(d.title)}</b><span>${esc(kind(d))}</span></button>${extra(d)}</li>`).join("")}</ul>`;

  // ---------- Document viewer ----------
  const viewDoc = async id => {
    const d = Docs.get(id);
    if (!d) return toast("This document is no longer available.");
    const url = esc(Docs.url(d)), e = Docs.ext(d.name), title = esc(d.title);
    const text = e === "txt" && d.blob ? await d.blob.text() : "";
    const body = /^(png|jpe?g|webp|gif)$/.test(e) ? `<img src="${url}" alt="${title}">`
      : e === "mp3" ? `<audio controls src="${url}"></audio>`
      : text ? `<pre>${esc(text)}</pre>`
      : /^(pdf|html|txt)$/.test(e) ? `<iframe src="${url}" title="${title}"></iframe>`
      : "<p>This file type can't be shown here. Download it to open it.</p>";
    const inRoom = document.body.classList.contains("inroom");
    openDialog(`<h2>${title}</h2><div class="viewer">${body}</div><p class="row">${d.file ? `<a class="btn" href="${url}" target="_blank" rel="noopener">Open in a new tab</a>` : `<a class="btn" href="${url}" download="${esc(d.name)}">Download</a>`}${d.tutorId && !inRoom && location.hash === "#tutors" ? `<button class="btn" data-act="book" data-id="${d.tutorId}">Back to times</button>` : ""}</p>`, true);
  };

  // ---------- Drawings ----------
  // Simple portraits, one look per tutor profile. Replace with photos later.
  const LOOKS = [
    ["#f2c7a5", "#5b3a26", "#0a7a4b", 0], ["#d99f74", "#1f1a1a", "#ff7f1f", 1], ["#8d5a3b", "#1c1513", "#f5b32e", 2],
    ["#f0c09a", "#b5622a", "#23608f", 3], ["#e6b18a", "#33231c", "#c9473a", 1], ["#f7d3b8", "#c98a3c", "#0a7a4b", 0], ["#e3a982", "#2b1d18", "#ff7f1f", 3]
  ];
  const HAIR = [
    c => `<path fill="${c}" d="M24 48c-3-24 8-35 26-35s29 11 26 35c-3-9-8-15-14-18-9 6-24 6-32 3-3 4-5 9-6 15z"/>`,
    c => `<path fill="${c}" d="M22 76c-6-44 4-64 28-64s34 20 28 64c-8 3-12-1-12-8 6-14 3-28-3-36-9 5-19 6-26 4-6 9-8 20-3 32 0 7-4 11-12 8z"/>`,
    c => `<g fill="${c}"><circle cx="32" cy="27" r="12"/><circle cx="45" cy="19" r="12"/><circle cx="59" cy="20" r="12"/><circle cx="69" cy="30" r="11"/><path d="M25 42c4-14 46-14 50 0l-2-14H28z"/></g>`,
    c => `<path fill="${c}" d="M25 46c-4-20 6-33 27-32 17 1 26 12 23 32-2-6-4-9-7-12-14 2-26-1-33-7-4 6-8 11-10 19z"/>`
  ];
  const portrait = n => {
    const [skin, hair, shirt, cut] = LOOKS[n % LOOKS.length];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${shirt}" d="M10 104c0-22 16-30 40-30s40 8 40 30z"/><path fill="${skin}" d="M41 62h18v14c0 9-18 9-18 0z"/>${cut === 1 ? HAIR[1](hair) : ""}<ellipse cx="50" cy="46" rx="22" ry="25" fill="${skin}"/>${cut === 1 ? `<path fill="${hair}" d="M27 44c0-20 10-28 23-28s23 8 23 28c-4-8-8-12-12-14-9 5-18 5-24 2-5 3-8 7-10 12z"/>` : HAIR[cut](hair)}<g fill="#10302a"><circle cx="42" cy="48" r="2.4"/><circle cx="58" cy="48" r="2.4"/></g><path d="M42 57c4 6 12 6 16 0z" fill="#fff"/><path d="M42 57c4 6 12 6 16 0" fill="none" stroke="#10302a" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  };
  const face = id => { const n = Math.max(0, DATA.tutors.findIndex(t => t.id === id)); return `<div class="face${n % 2 ? " warm" : ""}">${portrait(n)}</div>`; };
  const leaf = (a, b, c) => `<svg class="leaf" viewBox="0 0 300 220" aria-hidden="true"><path fill="${a}" d="M20 220C10 120 60 40 150 10c20 90-20 170-130 210z"/><path fill="${b}" d="M40 220c20-90 90-140 190-130-20 80-90 130-190 130z"/><path fill="${c}" d="M60 220c40-50 120-70 230-30-60 40-150 50-230 30z"/><g fill="none" stroke="#ffffff59" stroke-width="3" stroke-linecap="round"><path d="M24 214C50 140 90 80 142 28"/><path d="M50 214c50-40 110-80 168-112"/></g></svg>`;

  // ---------- Shell ----------
  const shell = () => {
    const { user } = Store.get();
    $("#top").innerHTML = `
      <a class="logo" href="#home"><i></i>${esc(CONFIG.brand)}</a>
      <nav aria-label="Main menu">
        <a href="#live">Live room</a><a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a>${user && role() === "tutor" ? `<a href="#teach">My documents</a>` : ""}
      </nav>
      <button class="theme" data-act="theme" aria-label="${Theme.dark ? "Switch to light mode" : "Switch to dark mode"}" title="${Theme.dark ? "Light mode" : "Dark mode"}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${Theme.dark ? `<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>` : `<path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>`}</svg></button>
      ${user ? `<a class="btn small" href="#dashboard">Dashboard</a>` : `<button class="btn small" data-act="signin">Log in / Sign up</button>`}`;
    $("#foot").innerHTML = `
      <div class="wrap"><strong>${esc(CONFIG.brand)} ${esc(CONFIG.product)}</strong>
      <nav aria-label="Footer menu"><a href="#live">Live room</a><a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a><a href="#dashboard">Dashboard</a><a href="#teach">For tutors</a>
      ${CONFIG.whatsapp ? `<a href="https://wa.me/${encodeURIComponent(CONFIG.whatsapp)}" rel="noopener">WhatsApp</a>` : ""}</nav>
      <p>Draft version. Tutors and prices are samples, and no payment is taken.</p></div>`;
  };

  // ---------- Home ----------
  const home = () => {
    const share = DATA.timeline.filter(b => b.who === "s").reduce((s, b) => s + b.to - b.from, 0) / 20;
    const lane = who => DATA.timeline.map((b, i) => b.who === who
      ? `<button class="blk ${who}" data-i="${i}" style="left:${b.from * 5}%;width:${(b.to - b.from) * 5}%" aria-label="Minute ${b.from}: ${esc(b.text)}"></button>` : "").join("");
    main.innerHTML = `
    <section class="hero">${leaf("#23a866", "#0b5637", "#ff7f1f")}${leaf("#ff7f1f", "#23a866", "#0b5637")}<div class="wrap">
      <div><p class="pill"><i></i>Live lessons, one tutor, one student</p>
      <h1>A 20-minute lesson where you do most of the talking</h1>
      <p class="lead">One-on-one English speaking lessons over video. See live how much each of you is speaking.</p>
      <p class="row"><a class="btn hot" href="#live">See who is live now</a><a class="btn line" href="#tutors">Book a lesson</a></p>
      <ul class="ticks"><li>First lesson free</li><li>Nothing to install</li><li>Worksheets included</li></ul></div>
      <figure class="score" aria-label="Sample lesson timeline"><div class="bar3" aria-hidden="true"><i></i><i></i><i></i><span>Sample lesson</span></div><div class="in">
        <div class="tiles" aria-hidden="true"><div data-tile="s"><span>You</span>${portrait(6)}</div><div data-tile="t"><span>Tutor</span>${portrait(1)}</div></div>
        <blockquote id="say" lang="en"></blockquote>
        <div class="lanes"><span>You</span><div class="lane">${lane("s")}</div><span>Tutor</span><div class="lane">${lane("t")}</div><span></span><div class="ruler"><b>0 min</b><b>5</b><b>10</b><b>15</b><b>20 min</b></div></div>
        <figcaption>The student speaks ${Math.round(share * 100)}% of the time here. Select a block to read that moment.</figcaption>
      </div></figure>
    </div></section>
    <section class="wrap stats" aria-label="At a glance"><dl><div><dt>minutes per lesson</dt><dd>${CONFIG.lessonMinutes}</dd></div><div><dt>tutor to student</dt><dd>1:1</dd></div><div><dt>free worksheets</dt><dd>${DATA.materials.length}</dd></div><div><dt>apps to install</dt><dd>0</dd></div></dl></section>

    <section class="wrap steps"><h2>Three steps to your first lesson</h2><ol>
      <li><h3>Pick a tutor and a time</h3><p>Filter by your goal and book an open slot in the next seven days.</p></li>
      <li><h3>Join with a link</h3><p>The lesson room opens in your browser, with video, chat, screen sharing and topic cards on one screen.</p></li>
      <li><h3>Track your speaking share</h3><p>After each lesson your share is saved to your dashboard. The goal is to speak a little longer every time.</p></li>
    </ol></section>

    <section class="band">${leaf("#0a7a4b", "#23a866", "#ffd3a6")}<div class="wrap two">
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
    const show = n => { i = n; const b = DATA.timeline[n]; $("#say").textContent = b.text; $("#say").className = b.who; $$(".blk").forEach(x => x.classList.toggle("on", +x.dataset.i === n)); $$("[data-tile]").forEach(x => x.classList.toggle("on", x.dataset.tile === b.who)); };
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
      <div class="people">${list.map(t => `<article>${face(t.id)}<h2>${esc(t.name)}</h2><p class="mute">${esc(t.from)}</p><p>${esc(t.bio)}</p><p class="tags">${t.focus.map(f => DATA.focuses[f]).join(", ")}</p><div class="row"><button class="btn" data-act="book" data-id="${t.id}">Choose a time</button><button class="btn plain" data-act="book" data-id="${t.id}">${Docs.forTutor(t.id).length} document${Docs.forTutor(t.id).length === 1 ? "" : "s"}</button></div></article>`).join("")}</div></section>`;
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
      <div class="slots">${free.map(x => `<button data-act="slot" data-id="${id}" data-at="${x}">${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(x)}</button>`).join("") || "<p>No open slots on this day. Try another one.</p>"}</div>
      <h3 class="dochead">Documents from this tutor</h3>${Docs.forTutor(id).length ? docList(Docs.forTutor(id)) : "<p>No documents yet.</p>"}
      <p class="mute">Are you this tutor? <a href="#teach" data-act="teachas" data-id="${id}">Add documents</a></p>`);
  };

  const signIn = (why, asTutor = false) => openDialog(`<form data-form="signin"><h2>Log in or sign up</h2><p>${esc(why || "Choose how you want to join.")}</p>
    <fieldset class="roles"><legend>I am a</legend><label><input id="s-st" type="radio" name="role" value="student"${asTutor ? "" : " checked"}> Student</label><label><input id="s-tu" type="radio" name="role" value="tutor"${asTutor ? " checked" : ""}> Tutor</label></fieldset>
    <label class="for-tutor">Tutor profile<select id="s-prof" name="tutorId">${DATA.tutors.map(t => `<option value="${t.id}">${esc(t.name)}, ${esc(t.from)}</option>`).join("")}</select></label>
    <label>Full name<input id="s-name" name="name" autocomplete="name" required maxlength="80"></label><label>Email<input id="s-mail" name="email" type="email" autocomplete="email" required></label>
    <button class="btn hot">Continue</button><p class="mute">This draft has no passwords. Your details stay in this browser only.</p></form>`);

  const book = (id, at) => {
    const s = Store.get();
    if (!s.user) { pending = () => book(id, at); return signIn("Enter your name and email to book this time."); }
    if (role() === "tutor") return toast("Log in as a student to book a lesson.");
    if (s.credits < 1) { dialog.close(); toast("You have no lesson credits left. Choose a package."); return go("packages"); }
    const lesson = Store.book(id, at);
    if (!lesson) return toast("You already have a lesson at this time.");
    openDialog(`<h2>Your lesson is booked</h2><p>${esc(tutor(id).name)}, ${when(at)}</p><p>Share the link with your tutor. You both join from the same link.</p><p class="row"><button class="btn hot" data-act="copy" data-id="${lesson.id}">Copy link</button><a class="btn" href="#dashboard">Go to dashboard</a></p>`);
  };

  // ---------- Tutor documents ----------
  let teachId = DATA.tutors.some(t => t.id === Store.get().teachId) ? Store.get().teachId : DATA.tutors[0].id;
  const setTeacher = id => { teachId = id; Store.set({ teachId: id }); };
  const teach = () => {
    const docs = Docs.forTutor(teachId);
    main.innerHTML = `<section class="wrap page narrow"><h1>Your documents</h1><p class="lead">Upload worksheets, slides or audio. They appear next to your available times and in your lesson room.</p>
      <label>Tutor profile<select id="t-who">${DATA.tutors.map(t => `<option value="${t.id}"${t.id === teachId ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
      <label class="drop" id="drop"><b>Choose files or drop them here</b><span>PDF, Word, PowerPoint, Excel, images, text or MP3, up to 20 MB each</span><input id="t-files" type="file" multiple accept="${Docs.accept}"></label>
      <p class="notice"><b>Draft:</b> uploads are stored in this browser. Students on other devices get them when you share them in the lesson room.</p>
      <h2>${esc(tutor(teachId).name)}</h2>${docs.length ? docList(docs, d => d.file ? `<span class="mute">Visible to everyone</span>` : `<button class="btn small" data-act="deldoc" data-id="${d.id}" aria-label="Delete ${esc(d.title)}">Delete</button>`) : "<p>No documents yet.</p>"}</section>`;
    $("#t-who").onchange = e => { setTeacher(e.target.value); teach(); $("#t-who").focus(); };
    $("#t-files").onchange = e => upload(e.target.files);
    const drop = $("#drop");
    drop.ondragover = e => { e.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove("over"); upload(e.dataTransfer.files); };
  };
  const upload = async files => {
    const errors = [], owner = teachId;
    let added = 0;
    for (const f of [...files]) {
      const bad = Docs.check(f.name, f.size);
      if (bad) { errors.push(bad); continue; }
      try { await Docs.add(f.name, f, { tutorId: owner }); added++; } catch { errors.push(`${f.name}: could not be saved. This browser's storage may be full.`); }
    }
    if (location.hash === "#teach") teach();
    toast([added && `${added} document${added === 1 ? "" : "s"} added.`, ...errors].filter(Boolean).join(" "));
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
    if (role() === "tutor") {
      main.innerHTML = `<section class="wrap page narrow"><h1>Hello ${esc(s.user.name.split(" ")[0])}</h1><p class="lead">You are logged in as a tutor with the profile ${esc(tutor(s.user.tutorId).name)}.</p><p class="row"><a class="btn hot" href="#live">Go live</a><a class="btn" href="#teach">My documents</a><button class="btn" data-act="signout">Log out</button></p></section>`;
      return;
    }
    const next = s.lessons.filter(l => l.status === "booked").sort((a, b) => a.at - b.at), done = s.lessons.filter(l => l.status === "done");
    main.innerHTML = `<section class="wrap page"><h1>Hello ${esc(s.user.name.split(" ")[0])}</h1>
      <dl class="facts"><div><dt>Lessons left</dt><dd>${s.credits}</dd></div><div><dt>Level</dt><dd>${s.level || `<a href="#test">Take the test</a>`}</dd></div><div><dt>Completed</dt><dd>${done.length}</dd></div></dl>
      <h2>Upcoming lessons</h2>${next.map(l => `<article class="lesson"><div><h3>${when(l.at)}</h3><p class="mute">${esc(tutor(l.tutorId).name)}</p></div><p class="row"><a class="btn hot" href="#lesson-${l.id}">Join lesson</a><button class="btn" data-act="copy" data-id="${l.id}">Copy link</button><button class="btn" data-act="cancel" data-id="${l.id}">Cancel</button></p></article>`).join("") || `<p>You have no lessons booked. <a href="#tutors">Choose a tutor</a></p>`}
      <h2>Your speaking share</h2>${done.map(l => `<div class="hist"><span>${when(l.at)}</span><div class="split"><i style="width:${l.share}%"></i></div><b>${l.share}%</b></div>`).join("") || "<p>This appears after your first lesson.</p>"}
      <h2>Documents from lessons</h2>${Docs.received().length ? docList(Docs.received(), d => `<button class="btn small" data-act="deldoc" data-id="${d.id}" aria-label="Delete ${esc(d.title)}">Delete</button>`) : "<p>Files your tutor shares in a lesson are saved here.</p>"}
      <p class="row end"><a class="btn hot" href="#live">Open the live room</a><button class="btn" data-act="quick">Room with a link</button><button class="btn" data-act="signout">Log out</button></p></section>`;
  };

  // ---------- Live room ----------
  let outgoing = null, incoming = null, ring = 0;
  const pageTitle = document.title;
  const liveRoom = () => {
    const { user } = Store.get();
    if (!user) {
      main.innerHTML = `<section class="wrap page narrow"><h1>Live room</h1><p class="lead">See which tutors are online and start a lesson with one click. Log in as a student or a tutor to go in.</p><button class="btn hot" data-act="signin">Log in / Sign up</button></section>`;
      return;
    }
    main.innerHTML = `<section class="wrap page"><h1>Live room</h1><p class="lead">${role() === "tutor" ? "Students can see you and call you. Keep this site open to stay online." : "Choose a tutor who is online. Your video lesson starts when they accept."}</p>
      <div class="me"><i id="dot"></i><p id="net" role="status"></p><button class="btn small" data-act="offline">Go offline</button></div><div id="folk"></div></section>`;
    Lobby.start({ name: user.name.slice(0, 40), role: role(), tutorId: user.tutorId || "" }, { change: lobbyChanged, message: lobbyMessage });
    drawLobby();
  };
  const drawLobby = () => {
    if (!$("#folk")) return;
    const user = Store.get().user, on = Lobby.state === "on";
    $("#dot").className = Lobby.state;
    $("#net").textContent = on ? `You are online as ${user.name}, ${role()}` : Lobby.state === "offline" ? "Can't reach the live room, trying again" : "Connecting to the live room";
    const tutors = Lobby.others.filter(m => m.role === "tutor"), students = Lobby.others.filter(m => m.role !== "tutor");
    const badge = m => `<span class="badge ${m.status === "busy" ? "busy" : ""}">${m.status === "busy" ? "In a lesson" : "Online"}</span>`;
    const card = m => { const t = DATA.tutors.find(x => x.id === m.tutorId); return `<article><div class="row">${face(m.tutorId)}${badge(m)}</div><h3>${esc(m.name)}</h3><p class="mute">${esc(t ? t.from : "Tutor")}</p><p>${esc(t ? t.bio : "")}</p>${role() === "student" ? `<button class="btn hot" data-act="call" data-id="${esc(m.id)}"${m.status === "busy" ? " disabled" : ""}>Connect now</button>` : ""}</article>`; };
    const html = !on ? "" : `<h2>Tutors online</h2>${tutors.length ? `<div class="people">${tutors.map(card).join("")}</div>` : `<p>${role() === "tutor" ? "No other tutors are online." : "No tutor is online right now. This list updates by itself."}</p>`}
      <h2>Students online</h2>${students.length ? `<ul class="docs">${students.map(m => `<li class="folk"><b>${esc(m.name)}</b>${badge(m)}</li>`).join("")}</ul>` : "<p>No other students are online.</p>"}`;
    if ($("#folk").dataset.html !== html) { $("#folk").dataset.html = html; $("#folk").innerHTML = html; }
  };
  const lobbyChanged = () => {
    drawLobby();
    if (Lobby.state !== "on") return;
    const here = id => Lobby.others.some(m => m.id === id);
    if (outgoing && !here(outgoing.to)) { endCall(); toast("The tutor went offline."); }
    if (incoming && !here(incoming.from.id)) { endCall(); toast("The student went offline."); }
  };
  const endCall = () => {
    clearTimeout(outgoing?.timer);
    clearInterval(ring);
    outgoing = incoming = null;
    document.title = pageTitle;
    if (dialog.open && dialog.dataset.call) dialog.close();
    delete dialog.dataset.call;
  };
  const enterRoom = id => { endCall(); autoJoin = id; go(`lesson-${id}`); };
  const callTutor = id => {
    const m = Lobby.others.find(x => x.id === id);
    if (!m || outgoing || incoming) return;
    const roomId = Store.roomId();
    if (!Lobby.send(id, { k: "call", room: roomId })) return toast("The connection dropped. Try again in a moment.");
    outgoing = { to: id, room: roomId, timer: setTimeout(() => { Lobby.send(id, { k: "cancel" }); endCall(); toast(`${m.name} did not answer.`); }, 30000) };
    openDialog(`<h2>Calling ${esc(m.name)}</h2><p>Your camera and microphone turn on when the tutor accepts.</p><button class="btn" data-act="close">Cancel call</button>`);
    dialog.dataset.call = "out";
  };
  const acceptCall = () => {
    if (!incoming) return;
    const { from, room: id } = incoming;
    if (!Lobby.send(from.id, { k: "accept", room: id })) return toast("The connection dropped. Try again in a moment.");
    enterRoom(id);
  };
  const beep = () => {
    try {
      const a = new AudioContext(), o = a.createOscillator(), g = a.createGain();
      g.gain.value = .08; o.frequency.value = 660; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .25); o.onended = () => a.close();
    } catch { /* no sound available */ }
  };
  const lobbyMessage = (from, msg) => {
    if (msg.k === "call" && /^[a-z0-9]{12}$/.test(msg.room)) {
      if (role() !== "tutor" || incoming || outgoing || document.body.classList.contains("inroom")) return Lobby.send(from.id, { k: "decline", busy: true });
      incoming = { from, room: msg.room };
      openDialog(`<h2>${esc(from.name)} is calling</h2><p>Accept to start the video lesson. Your camera and microphone turn on.</p><p class="row"><button class="btn hot" data-act="accept">Accept</button><button class="btn" data-act="close">Decline</button></p>`);
      dialog.dataset.call = "in";
      document.title = `${from.name} is calling`;
      beep();
      ring = setInterval(beep, 2000);
    }
    if (msg.k === "cancel" && incoming?.from.id === from.id) { endCall(); toast(`${from.name} cancelled the call.`); }
    if (outgoing?.to !== from.id) return;
    if (msg.k === "accept" && msg.room === outgoing.room) enterRoom(outgoing.room);
    if (msg.k === "decline") { endCall(); toast(msg.busy ? `${from.name} is busy right now.` : `${from.name} can't take the call right now.`); }
  };
  // Closing the call window in any way cancels or declines the call.
  dialog.addEventListener("close", () => {
    if (!dialog.dataset.call) return;
    if (outgoing) Lobby.send(outgoing.to, { k: "cancel" });
    if (incoming) Lobby.send(incoming.from.id, { k: "decline" });
    endCall();
  });

  // ---------- Lesson room ----------
  const room = async id => {
    let live = null, dead = false, media = null;
    cleanup = () => { dead = true; Lobby.status("free"); document.body.classList.remove("inroom"); if (live) live.close(); else media?.stream.getTracks().forEach(t => t.stop()); };
    document.body.classList.add("inroom");
    main.innerHTML = `<section class="lobby"><div class="view"><video id="pre" autoplay muted playsinline></video><p id="note">Waiting for camera and microphone permission</p></div>
      <form data-room="join"><h1>Get ready for your lesson</h1><label>Your name<input id="r-name" name="name" required maxlength="40" value="${esc(Store.get().user?.name || "")}"></label>
      <fieldset><legend>Your role</legend><label><input id="r-s" type="radio" name="role" value="student"${role() === "student" ? " checked" : ""}> Student</label><label><input id="r-t" type="radio" name="role" value="tutor"${role() === "tutor" ? " checked" : ""}> Tutor</label></fieldset>
      <button class="btn hot" disabled>Join lesson</button><a href="#dashboard">Go back</a></form></section>`;
    media = await LessonRoom.media();
    if (dead) return media.stream.getTracks().forEach(t => t.stop());
    $("#pre").srcObject = media.stream;
    $("#note").textContent = media.has.video && media.has.audio ? "Camera and microphone are ready" : `${[!media.has.video && "camera", !media.has.audio && "microphone"].filter(Boolean).join(" and ")} not available. Check your browser permissions, or join without.`;
    const form = $("form[data-room]");
    $("button", form).disabled = false;
    form.onsubmit = e => { e.preventDefault(); const f = new FormData(form); join(f.get("name").trim() || "Guest", f.get("role")); };

    const join = (name, role) => {
      Lobby.status("busy");
      let partner = role === "tutor" ? "Student" : "Tutor", last = null;
      main.innerHTML = `<section class="room">
        <div class="stage"><video id="far" autoplay playsinline></video><div class="wait" id="wait"><p id="status">Connecting</p><button class="btn hot" data-act="copy" data-id="${esc(id)}">Copy lesson link</button></div><video id="near" autoplay muted playsinline></video><span class="who" id="far-name"></span></div>
        <aside><div class="topic"><h2>Topic card</h2><p id="prompt" lang="en">${esc(DATA.prompts[0])}</p><div class="row"><button class="btn" id="next">New topic</button>${role === "tutor" ? `<button class="btn" id="share">Share document</button>` : ""}</div></div>
          <div class="chat"><div id="log" aria-live="polite"></div><form id="chat"><input id="c-text" aria-label="Message" placeholder="Type a message" autocomplete="off" maxlength="1000"><button class="btn">Send</button></form></div></aside>
        <div class="ctrl"><div class="meter"><span>You <b id="mine">0</b></span><div class="split"><i id="cut" style="width:50%"></i></div><span><b id="theirs">0</b> Partner</span></div>
          <time id="time">00:00</time><p class="row"><button class="btn" id="mic" aria-pressed="true">Microphone on</button><button class="btn" id="cam" aria-pressed="true">Camera on</button><button class="btn" id="scr">Share screen</button><button class="btn stop" id="leave">End lesson</button></p></div></section>`;
      $("#near").srcObject = media.stream;
      const say = (who, text, mine) => { const p = document.createElement("p"); if (mine) p.className = "mine"; const b = document.createElement("b"); b.textContent = who; p.append(b, text); $("#log").append(p); p.scrollIntoView({ block: "nearest" }); };
      const sayDoc = (who, d, mine) => { say(who, "", mine); const b = document.createElement("button"); b.className = "doc"; b.dataset.act = "view"; b.dataset.id = d.id; const t = document.createElement("b"); t.textContent = d.title; const k = document.createElement("span"); k.textContent = kind(d); b.append(t, k); $("#log").lastElementChild.append(b); b.scrollIntoView({ block: "nearest" }); };
      const status = { waiting: "Waiting for your partner", connecting: "Connecting", offline: "Can't reach the connection server, trying again" };

      live = new LessonRoom(id, name, role, media.stream, {
        status: s => { if (!dead) { if (s === "live") status.waiting = "Your partner left. You can wait here or end the lesson."; $("#wait").hidden = s === "live" || !!live?.connected; if (status[s]) $("#status").textContent = status[s]; } },
        remote: s => { if (!dead) { $("#far").srcObject = s; $("#far-name").textContent = s ? partner : ""; } },
        message: m => {
          if (dead) return;
          if (m.type === "hello") { partner = String(m.name || partner).slice(0, 40); $("#far-name").textContent = partner; }
          if (m.type === "chat") say(partner, String(m.text).slice(0, 1000));
          if (m.type === "doc") receive(m);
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

      const receive = async m => {
        const file = String(m.name || "").slice(0, 120), from = partner;
        // Worksheets that ship with the site are sent as a reference only.
        const site = m.site && DATA.materials.some(x => x.file === m.site) && Docs.all().find(d => d.file === m.site);
        if (site) return sayDoc(from, site);
        const data = m.data instanceof ArrayBuffer || ArrayBuffer.isView(m.data) ? m.data : null;
        if (!data || Docs.check(file, data.byteLength)) return;
        try { const d = await Docs.add(file, data, { lessonId: id }); if (!dead) { sayDoc(from, d); toast(`${from} shared ${d.title}`); } }
        catch { toast("A shared document could not be saved. This browser's storage may be full."); }
      };
      const sendDoc = async d => {
        const msg = d.file ? { type: "doc", site: d.file } : { type: "doc", name: d.name, data: await d.blob.arrayBuffer() };
        dialog.close();
        if (!live.send(msg)) return toast("Your partner has not joined yet.");
        sayDoc("You", d, true);
      };
      if ($("#share")) $("#share").onclick = () => {
        const groups = DATA.tutors.map(t => [t, Docs.forTutor(t.id)]).filter(g => g[1].length).sort((a, b) => (b[0].id === teachId) - (a[0].id === teachId));
        openDialog(`<h2>Share a document</h2><label class="drop"><b>Choose a file</b><span>Up to 20 MB</span><input id="r-file" type="file" accept="${Docs.accept}"></label>${groups.map(([t, docs]) => `<h3 class="dochead">${esc(t.name)}</h3><ul class="docs">${docs.map(d => `<li><button class="doc" data-send="${d.id}"><b>${esc(d.title)}</b><span>${esc(kind(d))}</span></button></li>`).join("")}</ul>`).join("")}`);
        $$("[data-send]", dialog).forEach(b => { b.onclick = () => sendDoc(Docs.get(b.dataset.send)); });
        $("#r-file").onchange = async e => {
          const f = e.target.files[0], bad = f && Docs.check(f.name, f.size);
          if (!f) return;
          if (bad) return toast(bad);
          try { sendDoc(await Docs.add(f.name, f, { tutorId: teachId })); } catch { toast("The file could not be saved. This browser's storage may be full."); }
        };
      };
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
        main.innerHTML = `<section class="wrap page narrow"><h1>${all ? `You did ${pct}% of the talking` : "You left the lesson"}</h1>${all ? `<div class="split big"><i style="width:${pct}%"></i></div>` : ""}<p class="lead">${t.seconds ? `The lesson lasted ${clock(t.seconds)}.` : "Your partner did not join, so no lesson credit was used."}</p><p class="row">${Lobby.running ? `<a class="btn hot" href="#live">Back to the live room</a>` : `<a class="btn hot" href="#dashboard">Back to dashboard</a>`}<button class="btn" data-act="rejoin">Rejoin lesson</button></p></section>`;
      };
    };
    // Both sides already agreed to the call, so skip the preparation screen.
    if (autoJoin === id && Store.get().user) { autoJoin = ""; join(Store.get().user.name.slice(0, 40), role()); }
  };

  // ---------- Actions ----------
  const actions = {
    close: () => dialog.close(),
    signin: () => { pending = null; signIn(); },
    call: d => callTutor(d.id),
    accept: () => acceptCall(),
    theme: () => { Theme.toggle(); shell(); markPage(); $(".theme").focus(); },
    offline: () => { Lobby.stop(); toast("You are offline now."); go("dashboard"); },
    signout: () => { Lobby.stop(); Store.signOut(); shell(); go("home"); },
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
    view: d => viewDoc(d.id),
    teachas: d => setTeacher(d.id),
    deldoc: async (d) => { try { await Docs.remove(d.id); toast("Document deleted."); } catch { toast("The document could not be deleted."); } render(); },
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
    if (e.target.closest("dialog a:not([target],[download])")) dialog.close();
  });

  document.addEventListener("submit", async e => {
    const kind = e.target.dataset.form;
    if (!kind) return;
    e.preventDefault();
    const form = e.target, v = Object.fromEntries(new FormData(form));
    if (kind === "signin") {
      Lobby.stop();
      Store.signIn({ name: v.name.trim(), email: v.email.trim().toLowerCase(), role: v.role, tutorId: v.role === "tutor" ? v.tutorId : "" });
      if (v.role === "tutor") setTeacher(v.tutorId);
      shell();
      dialog.close();
      const next = pending; pending = null;
      if (next) next(); else go("live");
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
  const views = { home, live: liveRoom, tutors, packages, test, cards, teach, dashboard: panel };
  function markPage() { $$("#top nav a").forEach(a => { if (a.hash === location.hash) a.setAttribute("aria-current", "page"); }); }
  function render() {
    if (cleanup) cleanup();
    cleanup = null;
    if (dialog.open) dialog.close();
    const h = location.hash.slice(1), lesson = h.match(/^lesson-([a-z0-9]{6,32})$/);
    shell();
    if (lesson) room(lesson[1]); else (views[h] || home)();
    markPage();
    scrollTo(0, 0);
  }
  addEventListener("hashchange", render);
  // Uploaded documents load from disk first, so counts are right on the first paint.
  Docs.ready.then(render);
})();
