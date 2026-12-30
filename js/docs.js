// Tutor documents. Three sources: files shipped with the site (everyone sees them),
// uploads kept in this browser's IndexedDB, and files received during a lesson.
(() => {
  const MAX_BYTES = 20 * 1024 * 1024;
  // The type always comes from this list, never from the file itself, so an
  // uploaded or received file can not run as a web page on this site.
  const TYPES = {
    pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
    txt: "text/plain;charset=utf-8", mp3: "audio/mpeg",
    docx: "application/octet-stream", pptx: "application/octet-stream", xlsx: "application/octet-stream"
  };
  const ext = name => (String(name).match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
  const shipped = DATA.materials.map((m, i) => ({ id: `site-${i}`, name: m.file.split("/").pop(), ...m }));
  const urls = {};
  let stored = [], db = null;

  const request = (mode, run) => new Promise((resolve, reject) => {
    const tx = db.transaction("docs", mode);
    const r = run(tx.objectStore("docs"));
    tx.oncomplete = () => resolve(r.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });

  const ready = new Promise(resolve => {
    try {
      const open = indexedDB.open("zetinar-docs", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("docs", { keyPath: "id" });
      open.onerror = open.onblocked = () => resolve();
      open.onsuccess = async () => { db = open.result; try { stored = await request("readonly", s => s.getAll()); } catch { stored = []; } resolve(); };
    } catch { resolve(); }
  });

  // Returns an error message, or an empty string when the file is fine.
  const check = (name, size) => {
    if (!TYPES[ext(name)]) return `${name}: this file type is not supported.`;
    if (!size) return `${name}: the file is empty.`;
    if (size > MAX_BYTES) return `${name}: files can be up to 20 MB.`;
    return "";
  };

  window.Docs = {
    ready, check, ext,
    accept: Object.keys(TYPES).map(e => `.${e}`).join(","),
    all: () => [...shipped, ...stored],
    get: id => shipped.find(d => d.id === id) || stored.find(d => d.id === id),
    forTutor: tutorId => [...stored.filter(d => d.tutorId === tutorId), ...shipped.filter(d => d.tutorId === tutorId)],
    received: () => stored.filter(d => d.lessonId).sort((a, b) => b.at - a.at),

    // meta: { tutorId } for uploads, { lessonId } for files received in a lesson.
    async add(name, data, meta) {
      const blob = new Blob([data], { type: TYPES[ext(name)] });
      const doc = { id: `doc-${Store.roomId()}`, name, title: name.replace(/\.[^.]+$/, ""), size: blob.size, at: Date.now(), blob, ...meta };
      // Without storage the document still works until the page is closed.
      if (db) await request("readwrite", s => s.put(doc));
      stored.push(doc);
      return doc;
    },
    async remove(id) {
      if (db) await request("readwrite", s => s.delete(id));
      stored = stored.filter(d => d.id !== id);
      if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
    },
    url(doc) { return doc.file || (urls[doc.id] = urls[doc.id] || URL.createObjectURL(doc.blob)); }
  };
})();
