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
  const face = id => { const t = DATA.tutors.find(x => x.id === id); if (t?.photo) return `<div class="face"><img src="${esc(t.photo)}" alt=""></div>`; const n = Math.max(0, DATA.tutors.findIndex(t => t.id === id)); return `<div class="face${n % 2 ? " warm" : ""}">${portrait(n)}</div>`; };
  const leaf = (a, b, c) => `<svg class="leaf" viewBox="0 0 300 220" aria-hidden="true"><path fill="${a}" d="M20 220C10 120 60 40 150 10c20 90-20 170-130 210z"/><path fill="${b}" d="M40 220c20-90 90-140 190-130-20 80-90 130-190 130z"/><path fill="${c}" d="M60 220c40-50 120-70 230-30-60 40-150 50-230 30z"/><g fill="none" stroke="#ffffff59" stroke-width="3" stroke-linecap="round"><path d="M24 214C50 140 90 80 142 28"/><path d="M50 214c50-40 110-80 168-112"/></g></svg>`;

  // The Zetinar logo in its own colours: navy #000066 and white #f7f7f7. They swap places on dark backgrounds.
  const logo = `<svg class="mark" viewBox="0 0 414 88" role="img" aria-label="${esc(CONFIG.brand)}"><path class="box" d="M0 0h414v88H0z"/><path class="ink" fill-rule="evenodd" transform="translate(16 12) scale(.32) translate(-86 -72)" d="M122 99h128a8 8 0 0 1 8 8v128a8 8 0 0 1-8 8h-128a8 8 0 0 1-8-8v-128a8 8 0 0 1 8-8zM132 117h108v109h-108zM158 135h56a8 8 0 0 1 8 8v56a8 8 0 0 1-8 8h-56a8 8 0 0 1-8-8v-56a8 8 0 0 1 8-8zM168 154h36v35h-36zM144 72h18v27h-18zM144 243h18v29h-18zM177 72h18v27h-18zM177 243h18v29h-18zM210 72h18v27h-18zM210 243h18v29h-18zM86 130h28v18h-28zM258 130h28v18h-28zM86 163h28v18h-28zM258 163h28v18h-28zM86 196h28v18h-28zM258 196h28v18h-28z"/><path class="ink" fill-rule="evenodd" transform="translate(101 20.3)" d="M1.7 47.2C0.9 47.0 0.8 46.9 0.5 46.4L0.1 45.8L0.1 42.8L0.1 39.9L0.3 39.4C0.5 39.2 0.8 38.8 0.9 38.6C1.1 38.4 1.5 38.0 1.7 37.7C2.4 36.8 2.9 36.2 3.3 35.7C3.5 35.5 3.9 35.0 4.2 34.7C4.4 34.4 4.9 33.9 5.1 33.6C5.3 33.2 5.6 32.9 5.7 32.8C6.2 32.3 7.1 31.2 7.2 31.0C7.3 30.9 7.6 30.6 7.8 30.3C8.6 29.4 9.3 28.5 9.5 28.2C9.6 28.0 9.8 27.9 9.9 27.8C10.1 27.8 10.4 27.7 10.7 27.5L11.2 27.3L14.5 27.3L17.8 27.4L18.4 27.7C18.9 27.9 19.0 28.1 19.3 28.6C20.0 29.7 19.8 30.2 18.1 32.2C17.5 32.8 16.9 33.6 16.8 33.8C16.7 34.0 16.4 34.3 16.2 34.6C16.0 34.8 15.5 35.3 15.2 35.6C15.0 36.0 14.5 36.6 14.3 36.8C13.7 37.5 13.3 38.1 13.3 38.3C13.4 38.4 13.8 38.5 25.2 38.5C31.9 38.5 37.0 38.6 37.1 38.6C37.5 38.8 38.2 39.5 38.3 39.8C38.4 40.2 38.4 45.6 38.3 45.9C37.9 46.6 37.5 47.0 36.8 47.2L36.0 47.5L19.2 47.5L2.5 47.5L1.7 47.2zM20.4 19.9C18.6 19.1 18.5 17.4 20.1 15.4C20.2 15.3 20.7 14.7 21.3 14.1C21.8 13.5 22.4 12.7 22.6 12.5C23.3 11.7 24.0 10.8 24.5 10.2C24.8 9.8 25.1 9.5 25.1 9.4L25.1 9.2L13.6 9.1L2.1 9.1L1.6 8.8C1.2 8.5 1.0 8.3 0.8 7.9L0.5 7.4L0.5 4.5C0.5 2.4 0.5 1.6 0.6 1.4C0.8 0.9 1.6 0.2 2.0 0.2C2.8 0.0 36.9 0.1 37.2 0.3C37.3 0.4 37.7 0.7 37.9 0.9L38.4 1.4L38.4 4.5L38.4 7.5L38.1 8.1C37.6 8.7 37.4 9.1 36.0 10.8C35.3 11.5 34.5 12.4 34.3 12.8C34.0 13.1 33.5 13.7 33.1 14.1C32.8 14.5 32.2 15.2 31.9 15.6C30.8 17.0 30.2 17.7 29.1 19.0C28.8 19.2 28.4 19.5 28.2 19.7L27.6 20.0L24.1 20.0C22.1 20.0 20.5 19.9 20.4 19.9zM47.0 46.9C45.7 46.3 45.6 45.9 45.6 42.3L45.6 39.2L46.2 38.6C47.0 37.9 45.9 37.9 63.2 37.9C80.3 37.9 79.8 37.9 80.4 38.5C81.2 39.1 81.3 39.8 81.3 42.5C81.3 45.5 80.9 46.7 79.6 46.9C78.8 47.1 47.4 47.0 47.0 46.9zM47.2 27.9C46.8 27.8 46.5 27.7 46.5 27.7C46.4 27.7 46.2 27.4 46.0 27.1L45.6 26.6L45.6 23.5L45.6 20.4L46.0 19.9C46.3 19.6 46.7 19.2 46.9 19.1L47.3 18.9L61.9 18.9L76.6 18.9L77.2 19.2C77.8 19.6 77.9 19.7 78.2 20.2L78.5 20.9L78.5 23.3C78.5 26.7 78.3 27.4 76.9 27.9C76.0 28.2 48.3 28.2 47.2 27.9zM46.9 8.9C46.4 8.6 46.2 8.4 45.9 8.1L45.6 7.6L45.6 4.6C45.6 2.5 45.6 1.5 45.7 1.4C46.0 0.9 46.7 0.3 47.1 0.2C47.7 0.1 79.2 0.1 79.7 0.2C80.9 0.6 81.3 1.5 81.3 4.5C81.3 7.7 81.1 8.3 80.0 8.9L79.3 9.2L63.4 9.2L47.5 9.2L46.9 8.9zM90.6 8.9C90.3 8.6 90.0 8.3 89.8 7.9L89.5 7.3L89.5 4.8C89.5 1.6 89.5 1.6 90.1 0.9C90.8 0.1 90.8 0.1 95.1 0.1C99.0 0.1 99.2 0.1 99.7 0.7C100.8 1.8 100.9 8.0 99.8 8.6C99.6 8.7 99.3 8.8 99.2 9.0L98.9 9.2L95.0 9.2L91.1 9.2L90.6 8.9zM106.5 47.4C105.6 47.1 105.2 46.9 104.8 46.3L104.5 45.8L104.4 23.9L104.4 2.0L104.6 1.5C105.3 0.0 104.6 0.1 116.2 0.1C121.3 0.1 125.5 0.1 125.6 0.1C125.7 -0.0 127.3 0.2 127.6 0.4C128.5 0.8 128.6 1.3 128.7 4.5C128.7 7.8 128.7 8.2 127.7 8.8L127.2 9.2L120.7 9.2C116.1 9.2 114.1 9.2 114.0 9.3C113.9 9.4 113.9 12.6 113.9 27.2C113.9 44.9 113.9 45.0 113.7 45.6C113.4 46.6 113.2 46.8 112.2 47.2L111.5 47.5L109.2 47.5C107.8 47.5 106.8 47.4 106.5 47.4zM138.1 16.0C137.4 15.7 136.8 15.2 136.8 14.7C136.7 14.5 136.6 14.2 136.6 13.9C136.4 13.3 136.5 2.3 136.7 1.6C136.9 1.2 137.4 0.6 137.9 0.2C138.1 0.1 143.4 0.1 144.2 0.2C145.0 0.3 145.6 0.9 145.7 1.7C145.9 2.5 145.8 14.4 145.7 14.7C145.2 15.4 145.0 15.7 144.5 16.0L143.9 16.3L141.3 16.3C138.8 16.3 138.6 16.3 138.1 16.0zM138.2 46.9C138.1 46.9 137.7 46.7 137.4 46.5C136.5 45.7 136.5 46.1 136.5 36.4C136.5 26.9 136.5 27.3 137.4 26.6C138.2 26.0 138.4 26.0 141.3 26.0L144.0 26.0L144.6 26.4C144.9 26.5 145.2 26.8 145.2 26.9C145.3 27.1 145.4 27.3 145.6 27.4L145.8 27.7L145.8 36.4L145.8 45.1L145.4 45.8C145.2 46.1 145.0 46.4 145.0 46.4C145.0 46.4 144.8 46.5 144.6 46.7L144.2 47.0L141.4 47.0C139.8 47.0 138.4 46.9 138.2 46.9zM186.6 46.6C185.8 46.2 185.6 46.0 185.4 45.7C185.3 45.5 185.1 45.2 185.0 45.0C184.8 44.8 184.5 44.5 184.4 44.3C184.3 44.1 184.0 43.7 183.8 43.5C183.7 43.3 183.4 42.9 183.2 42.7C183.1 42.5 182.9 42.2 182.8 42.1C182.7 42.0 182.5 41.8 182.4 41.6C182.4 41.4 182.1 41.0 181.8 40.7C181.5 40.4 181.3 40.0 181.2 39.9C181.1 39.7 180.9 39.4 180.7 39.1C180.5 38.9 180.1 38.4 179.9 38.0C178.9 36.7 178.1 35.6 176.7 33.8C176.6 33.6 176.3 33.2 176.1 33.0C175.9 32.8 175.8 32.5 175.8 32.5C175.8 32.5 175.7 32.2 175.5 32.0C175.1 31.5 174.2 30.2 173.9 29.9C173.8 29.7 173.5 29.3 173.4 29.1C173.2 28.9 172.9 28.5 172.8 28.4C172.8 28.2 172.4 27.8 172.2 27.4C171.9 27.1 171.5 26.6 171.3 26.3C171.1 26.0 170.7 25.5 170.4 25.2C170.2 24.8 169.9 24.4 169.8 24.2C169.5 23.9 169.2 23.3 168.9 23.0C168.7 22.8 168.2 22.1 166.8 20.2C166.6 19.9 166.3 19.4 166.2 19.3C166.1 19.1 165.9 18.9 165.8 18.8C165.7 18.7 165.6 18.5 165.6 18.5C165.6 18.5 165.3 18.1 165.0 17.7C164.5 17.1 162.8 14.8 162.1 13.8C161.7 13.1 160.8 12.0 160.2 11.1C159.8 10.6 159.2 9.7 158.7 9.0C158.2 8.4 157.8 7.8 157.6 7.6C157.5 7.5 157.2 7.0 156.9 6.5C156.6 6.1 156.3 5.7 156.3 5.7C156.1 5.6 154.9 3.9 154.6 3.3C154.1 2.4 154.1 1.9 154.6 1.1C155.3 0.1 155.1 0.1 159.3 0.1L162.9 0.1L163.3 0.4C163.5 0.6 163.7 0.7 163.7 0.8C163.7 0.9 164.0 1.3 164.7 2.0C164.8 2.2 165.2 2.8 165.6 3.3C165.9 3.8 166.4 4.4 166.5 4.6C167.0 5.2 168.3 7.0 168.8 7.6C169.0 8.0 169.4 8.5 169.5 8.7C169.8 9.1 170.2 9.6 170.6 10.2C171.1 10.8 171.8 11.8 172.2 12.2C172.4 12.5 172.6 12.8 172.7 12.9C172.7 13.1 172.9 13.4 173.1 13.6C173.2 13.7 173.4 14.0 173.5 14.1C173.8 14.5 174.2 15.0 174.5 15.5C174.7 15.7 175.1 16.3 175.4 16.8C175.8 17.2 176.1 17.6 176.1 17.7C176.2 17.7 176.4 18.0 176.6 18.2C177.4 19.4 178.3 20.6 178.5 20.9C178.6 21.1 178.9 21.4 179.1 21.6C179.4 22.1 179.8 22.6 180.3 23.3C180.5 23.6 180.9 24.1 181.2 24.5C181.4 24.8 181.7 25.2 181.8 25.3C181.9 25.5 182.2 25.8 182.4 26.2C184.6 29.1 184.9 29.5 185.3 30.2C185.5 30.6 185.8 30.7 185.9 30.4C186.0 30.4 186.0 23.9 186.0 16.1L186.0 1.9L186.2 1.4C186.9 0.2 187.1 0.1 190.8 0.1C194.2 0.1 194.7 0.3 195.1 1.7C195.4 2.7 195.4 44.0 195.1 45.1C194.9 45.9 194.6 46.3 193.9 46.6L193.3 46.9L190.2 46.9L187.2 46.9L186.6 46.6zM155.5 46.6C155.2 46.3 154.9 46.0 154.6 45.6L154.2 45.0L154.2 36.4L154.2 27.6L154.5 27.2C154.7 26.9 155.1 26.6 155.3 26.4L155.7 26.0L158.8 26.0C163.9 26.0 163.4 25.1 163.5 36.1C163.5 46.2 163.6 45.8 162.2 46.6L161.8 46.9L158.9 46.9L156.1 46.9L155.5 46.6zM202.4 46.9C201.1 46.7 200.5 44.7 201.3 43.1C201.5 42.8 201.6 42.4 201.7 42.2C201.7 42.1 201.8 41.8 201.9 41.7C202.0 41.6 202.1 41.3 202.2 41.0C202.3 40.8 202.4 40.5 202.6 40.2C202.7 40.0 202.8 39.7 202.8 39.5C202.9 39.4 203.1 39.0 203.4 38.7C204.1 37.8 202.9 37.9 219.4 37.9C227.4 37.9 234.0 37.9 234.1 37.8C234.2 37.7 234.0 36.4 233.7 36.0C233.7 35.9 233.5 35.5 233.4 35.2C233.3 34.9 233.2 34.6 233.1 34.5C233.0 34.5 232.9 34.1 232.8 33.7C232.4 32.9 232.0 31.8 231.9 31.6C231.8 31.6 231.7 31.3 231.6 31.0C231.5 30.7 231.3 30.3 231.3 30.2C231.2 30.1 231.1 29.7 231.0 29.5C230.9 29.3 230.8 28.9 230.7 28.8C230.6 28.7 230.5 28.4 230.4 28.2C230.4 28.1 230.2 27.7 230.1 27.4C229.9 27.1 229.8 26.8 229.8 26.7C229.8 26.6 229.7 26.3 229.5 25.9C229.3 25.6 229.2 25.3 229.2 25.2C229.2 25.2 229.1 24.8 228.9 24.5C228.7 24.2 228.6 23.9 228.6 23.8C228.6 23.7 228.5 23.4 228.3 23.1C228.1 22.7 228.0 22.4 228.0 22.3C228.0 22.2 227.9 22.0 227.8 21.8C227.6 21.5 227.5 21.1 227.4 20.9C227.3 20.7 227.2 20.3 227.1 20.2C226.9 20.0 226.8 19.6 226.2 18.1C226.1 17.8 226.0 17.4 225.9 17.4C225.8 17.3 225.7 17.0 225.6 16.6C225.5 16.3 225.4 16.0 225.3 16.0C225.2 15.9 225.0 15.3 224.5 14.1C224.5 13.8 224.3 13.6 224.2 13.5C224.1 13.3 223.9 13.5 223.7 14.1C223.2 15.3 223.0 15.8 222.9 16.0C222.8 16.1 222.7 16.4 222.6 16.7C222.5 16.9 222.4 17.3 222.2 17.5C222.1 17.7 222.0 17.9 222.0 18.0C222.0 18.1 221.9 18.4 221.7 18.8C221.5 19.1 221.4 19.4 221.4 19.5C221.4 19.6 221.3 19.9 221.1 20.1C221.0 20.4 220.8 20.8 220.7 21.0C220.7 21.2 220.6 21.6 220.4 21.8C220.3 22.0 220.2 22.3 220.2 22.4C220.2 22.5 220.0 22.9 219.9 23.3C219.7 23.6 219.5 24.0 219.5 24.1C219.5 24.1 219.4 24.4 219.2 24.7C219.1 24.9 219.0 25.2 219.0 25.3C219.0 25.4 218.9 25.6 218.8 25.8C218.6 25.9 218.5 26.2 218.4 26.4C217.9 27.3 217.5 27.4 214.2 27.5C211.2 27.5 210.4 27.4 209.9 26.9C208.9 26.0 208.9 24.9 209.7 23.2C210.3 21.9 210.5 21.4 210.6 21.1C210.7 20.8 210.8 20.6 210.9 20.4C210.9 20.3 211.1 20.0 211.2 19.7C211.3 19.4 211.5 19.0 211.5 18.9C211.6 18.8 211.7 18.4 211.8 18.1C211.9 17.9 212.1 17.4 212.3 17.1C213.3 14.6 213.7 13.9 214.0 13.5C214.1 13.3 214.2 13.1 214.2 12.9C214.2 12.8 214.3 12.4 214.4 12.2C214.6 11.9 214.7 11.5 214.8 11.3C214.9 11.0 215.0 10.7 215.1 10.6C215.2 10.5 215.3 10.2 215.4 9.9C215.5 9.7 215.6 9.4 215.8 9.2C215.9 8.9 216.0 8.6 216.0 8.4C216.1 8.3 216.2 8.0 216.3 7.7C216.5 7.5 216.6 7.3 216.6 7.2C216.6 7.1 216.7 6.9 216.8 6.6C217.1 6.2 217.6 5.0 217.8 4.3C217.9 4.1 218.1 3.7 218.2 3.5C218.3 3.3 218.4 3.1 218.4 3.0C218.4 2.8 218.5 2.6 218.6 2.4C218.7 2.2 218.9 1.8 219.0 1.6C219.5 0.1 219.7 0.1 224.2 0.1C228.5 0.1 228.8 0.2 229.2 1.7C229.3 1.9 229.4 2.2 229.5 2.3C229.7 2.5 229.8 2.8 229.8 3.0C229.9 3.2 230.0 3.6 230.2 3.7C230.3 3.9 230.4 4.1 230.4 4.2C230.4 4.4 230.5 4.7 230.7 5.0C230.9 5.4 231.0 5.7 231.0 5.8C231.0 5.9 231.3 6.5 231.9 7.8C232.0 8.0 232.2 8.5 232.3 8.8C232.4 9.0 232.6 9.6 232.8 10.1C233.1 10.6 233.3 11.2 233.4 11.5C233.5 11.8 233.7 12.1 233.8 12.3C233.8 12.4 234.0 12.7 234.0 12.9C234.1 13.1 234.3 13.4 234.3 13.5C234.4 13.6 234.5 13.8 234.6 14.1C234.6 14.3 234.7 14.6 234.9 14.8C235.0 15.1 235.1 15.4 235.2 15.7C235.3 15.9 235.4 16.2 235.5 16.3C235.6 16.4 235.7 16.7 235.8 16.9C235.8 17.0 236.0 17.4 236.1 17.7C236.3 18.0 236.4 18.3 236.4 18.4C236.4 18.5 236.5 18.8 236.6 19.0C236.8 19.3 236.9 19.6 237.0 19.8C237.1 20.1 237.2 20.4 237.4 20.7C237.5 20.9 237.6 21.2 237.6 21.3C237.6 21.4 237.7 21.7 237.9 22.0C238.0 22.3 238.2 22.7 238.2 22.8C238.3 23.0 238.4 23.3 238.5 23.4C238.6 23.5 238.7 23.8 238.8 24.1C238.9 24.3 239.0 24.6 239.1 24.8C239.2 24.9 239.3 25.3 239.4 25.5C239.5 25.7 239.6 26.1 239.7 26.3C239.9 26.5 240.0 26.8 240.0 27.1C240.1 27.3 240.2 27.6 240.3 27.7C240.4 27.7 240.5 28.0 240.6 28.3C241.0 29.3 241.3 30.1 241.6 30.5C241.7 30.8 241.8 31.0 241.8 31.1C241.8 31.2 241.9 31.4 242.0 31.7C242.1 31.9 242.3 32.3 242.4 32.5C242.6 33.3 243.3 34.7 243.4 34.8C243.4 34.9 243.5 35.1 243.6 35.4C243.7 35.6 243.8 35.9 243.9 36.0C244.0 36.2 244.1 36.6 244.2 36.8C244.3 37.0 244.4 37.4 244.5 37.5C244.6 37.6 244.7 37.9 244.8 38.1C244.8 38.3 244.9 38.7 245.1 38.9C245.2 39.0 245.3 39.4 245.4 39.6C245.5 39.9 245.6 40.2 245.8 40.5C245.9 40.7 246.0 40.9 246.0 41.0C246.0 41.1 246.1 41.4 246.3 41.7C246.5 42.0 246.6 42.4 246.6 42.5C246.6 42.6 246.7 42.8 246.8 43.0C247.6 44.2 247.4 45.7 246.3 46.6L245.8 47.0L224.2 47.0C212.4 47.0 202.6 46.9 202.4 46.9zM254.0 46.5C253.5 46.2 253.4 46.1 253.2 45.6L252.9 45.0L252.9 34.3C252.8 22.1 252.8 23.1 253.6 22.3C254.2 21.7 253.8 21.7 264.6 21.7C273.1 21.7 274.9 21.7 275.6 21.6C276.1 21.5 276.9 21.3 277.5 21.2C278.1 21.2 278.8 21.0 279.1 20.8C279.4 20.7 279.6 20.6 279.7 20.6C279.7 20.6 279.9 20.5 280.0 20.4C280.1 20.3 280.3 20.2 280.5 20.1C280.6 20.0 280.9 19.8 281.0 19.6C281.2 19.4 281.4 19.1 281.5 19.0C282.3 18.2 282.7 16.8 282.6 15.2C282.5 14.1 282.4 13.7 282.1 12.8C281.8 11.9 279.5 9.8 279.0 9.8C278.8 9.8 278.6 9.7 278.3 9.6C277.6 9.2 277.4 9.2 265.9 9.1L254.8 9.0L254.2 8.7C253.7 8.5 253.5 8.3 253.3 7.9L252.9 7.5L252.9 5.5C252.9 4.4 252.9 3.4 252.9 3.2C252.6 2.1 253.4 0.5 254.2 0.2C255.2 -0.1 278.9 0.1 279.7 0.5C280.0 0.6 280.5 0.7 280.9 0.8C281.3 0.8 281.8 1.0 282.1 1.1C282.4 1.3 282.7 1.4 282.7 1.4C282.8 1.4 283.0 1.5 283.2 1.7C283.4 1.8 283.8 1.9 284.0 2.0C284.2 2.0 284.5 2.2 284.7 2.3C284.9 2.4 285.2 2.7 285.4 2.9C285.6 3.0 286.0 3.3 286.2 3.5C286.4 3.7 286.7 3.8 286.7 3.8C286.9 3.8 289.0 6.0 289.3 6.6C289.3 6.8 289.5 7.0 289.6 7.2C289.8 7.4 290.4 8.4 290.5 8.8C290.6 9.1 290.7 9.3 290.8 9.5C290.8 9.6 290.9 9.9 291.0 10.3C291.1 10.6 291.2 11.1 291.3 11.4C291.9 12.8 291.9 18.9 291.3 20.1C291.2 20.2 291.1 20.6 291.0 20.9C290.8 21.6 290.3 22.7 290.1 22.9C290.0 23.0 289.9 23.1 289.9 23.1C289.9 23.5 287.8 26.1 287.0 26.6C285.1 27.8 284.4 28.3 283.9 28.4C283.1 28.7 283.0 29.2 283.5 29.9C283.7 30.1 283.8 30.3 283.8 30.3C283.8 30.4 283.9 30.5 284.1 30.7C284.3 30.9 284.4 31.2 284.5 31.3C284.6 31.4 284.7 31.7 284.8 31.9C285.4 32.7 285.5 32.9 286.0 33.7C286.3 34.1 286.9 34.9 287.2 35.5C288.0 36.6 288.2 37.0 288.5 37.5C288.6 37.7 288.8 38.0 288.9 38.1C289.3 38.6 291.6 42.1 291.6 42.3C291.6 42.3 291.7 42.5 291.8 42.6C291.9 42.7 292.1 42.9 292.2 43.1C292.3 43.2 292.4 43.5 292.5 43.6C292.8 44.0 292.9 44.9 292.7 45.3C292.3 46.0 292.2 46.2 291.7 46.5L291.1 46.9L287.8 46.9L284.5 46.9L283.9 46.6C283.6 46.5 283.3 46.2 283.1 46.0C282.5 45.1 282.3 44.8 282.0 44.4C281.8 43.9 281.5 43.4 281.1 42.9C281.0 42.7 280.9 42.5 280.8 42.3C280.7 42.2 280.6 41.9 280.4 41.8C280.3 41.6 280.2 41.4 280.2 41.4C280.2 41.3 280.1 41.2 280.0 41.1C279.8 40.9 278.7 39.2 278.4 38.6C278.4 38.4 278.1 38.0 277.9 37.7C277.6 37.4 277.3 37.0 277.2 36.8C277.0 36.3 276.7 35.9 276.1 35.0C275.9 34.6 275.6 34.2 275.5 34.0C275.3 33.7 275.1 33.4 274.6 32.7C274.4 32.3 274.1 31.7 273.8 31.4C273.5 30.6 274.0 30.7 267.8 30.7C263.2 30.7 262.3 30.7 262.2 30.8C262.1 30.9 262.1 32.8 262.1 38.0L262.1 45.0L261.8 45.6C261.5 46.1 261.3 46.3 260.9 46.5L260.4 46.9L257.6 46.9L254.7 46.9L254.0 46.5z"/></svg>`;

  // ---------- Shell ----------
  const shell = () => {
    const { user } = Store.get();
    $("#top").innerHTML = `
      <a class="logo" href="#home">${logo}</a>
      <nav aria-label="Main menu">
        <a href="#live">Live room</a><a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a>${user && role() === "tutor" ? `<a href="#teach">My documents</a>` : ""}
      </nav>
      <button class="theme" data-act="theme" aria-label="${Theme.dark ? "Switch to light mode" : "Switch to dark mode"}" title="${Theme.dark ? "Light mode" : "Dark mode"}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${Theme.dark ? `<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>` : `<path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>`}</svg></button>
      ${user ? `<a class="btn small" href="#dashboard">Dashboard</a>` : `<button class="btn small" data-act="signin">Log in / Sign up</button>`}`;
    $("#foot").innerHTML = `
      <div class="wrap"><div class="footlogo">${logo}<span>${esc(CONFIG.product)}</span></div>
      <nav aria-label="Footer menu"><a href="#live">Live room</a><a href="#tutors">Tutors</a><a href="#packages">Packages</a><a href="#test">Level test</a><a href="#cards">Flashcards</a><a href="#dashboard">Dashboard</a><a href="#teach">For tutors</a>
      ${CONFIG.whatsapp ? `<a href="https://wa.me/${encodeURIComponent(CONFIG.whatsapp)}" rel="noopener">WhatsApp</a>` : ""}</nav>
      <p>Draft version. Sample tutors and prices are placeholders, and no payment is taken.</p></div>`;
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
    const docsButton = t => { const n = Docs.forTutor(t.id).length; return n ? `<button class="btn plain" data-act="book" data-id="${t.id}">${n} document${n === 1 ? "" : "s"}</button>` : ""; };
    const star = t => `<article class="star"><img src="${esc(t.photo)}" alt="Portrait of ${esc(t.name)}" width="480" height="480"><div><p class="badge">Featured tutor</p><h2>${esc(t.name)}</h2><ul class="ticks">${t.facts.map(f => `<li>${esc(f)}</li>`).join("")}</ul>${t.about.map(p => `<p>${esc(p)}</p>`).join("")}<div class="row"><button class="btn hot" data-act="book" data-id="${t.id}">Choose a time</button>${docsButton(t)}</div></div></article>`;
    main.innerHTML = `<section class="wrap page"><h1>Tutors</h1><p class="lead">Times are shown in your own time zone. Profiles named Sample Tutor are placeholders.</p>
      <div class="chips" role="group" aria-label="Filter by goal"><button data-act="focus" data-focus="" aria-pressed="${!focus}">All</button>${Object.entries(DATA.focuses).map(([k, v]) => `<button data-act="focus" data-focus="${k}" aria-pressed="${focus === k}">${v}</button>`).join("")}</div>
      ${list.filter(t => t.featured).map(star).join("")}<div class="people">${list.filter(t => !t.featured).map(t => `<article>${face(t.id)}<h2>${esc(t.name)}</h2><p class="mute">${esc(t.from)}</p><p>${esc(t.bio)}</p><p class="tags">${t.focus.map(f => DATA.focuses[f]).join(", ")}</p><div class="row"><button class="btn" data-act="book" data-id="${t.id}">Choose a time</button>${docsButton(t)}</div></article>`).join("")}</div></section>`;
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
