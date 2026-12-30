// Everything you are likely to change first lives in this file.
window.CONFIG = {
  brand: "Zetinar",
  product: "Live English",
  lessonMinutes: 20,

  // Lead form target, e.g. a Formspree URL. Empty: leads stay in this browser only.
  contactEndpoint: "",

  // Digits only with country code, e.g. "905xxxxxxxxx". Empty: the link is hidden.
  whatsapp: "",

  // Signaling server. Empty object: the free public PeerJS cloud.
  // Own server: { host: "peer.example.com", port: 443, path: "/", secure: true }
  peer: {},

  // Visitors with the same name here meet in the same live room.
  lobby: "main",

  // null: the shared STUN and TURN servers that PeerJS ships with. For real use,
  // put your own here: [{ urls: "turn:...", username: "...", credential: "..." }]
  iceServers: null,

  // Placeholder prices in TRY.
  packages: [
    { id: "p8", name: "Starter", lessons: 8, price: 2400, note: "2 lessons a week, 1 month" },
    { id: "p24", name: "Steady", lessons: 24, price: 6000, note: "2 lessons a week, 3 months" },
    { id: "p60", name: "Intensive", lessons: 60, price: 12000, note: "5 lessons a week, 3 months" }
  ]
};
