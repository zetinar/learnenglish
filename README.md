# Zetinar Live English

A working draft of a site for one-on-one, 20-minute live English speaking lessons. No build step: HTML, CSS and plain JavaScript.

## Publish on GitHub Pages

1. Create an empty repository on GitHub (without a README).
2. Inside this folder:

   ```bash
   git init -b main
   git add .
   git commit -m "Initial draft"
   git remote add origin https://github.com/USER/REPO.git
   git push -u origin main
   ```

3. In the repository, set **Settings > Pages > Source** to **GitHub Actions**.
4. If the first workflow ran before that setting and failed, run it again from the **Actions** tab.

The site opens at `https://USER.github.io/REPO/`. On free GitHub accounts, Pages needs a public repository.

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Camera and microphone only work on `localhost` or over HTTPS.

## Try a live lesson

1. Sign up, then open a room with **Dashboard > Open a test room now**.
2. Join, copy the link and open it on a second device.
3. Join as student on one device and tutor on the other. Use headphones if both are in the same physical room.

## Files

| File | Contents |
| --- | --- |
| `js/config.js` | Brand, prices, form address, WhatsApp, connection server |
| `js/data.js` | Tutors, test questions, flashcards, topic cards, FAQ |
| `js/store.js` | Browser storage layer, to be replaced by API calls later |
| `js/room.js` | WebRTC lesson room and speaking share measurement |
| `js/app.js` | Pages and routing |
| `css/style.css` | Styling |

## Limits of this draft

- **Accounts:** There is no server and no password. Sign-ups, bookings and credits stay in one browser, so tutors do not see bookings on their side.
- **Payment:** None is taken. Choosing a package adds the credits directly.
- **Lesson room:** Anyone with the link can enter an open room. Connections are set up through the public PeerJS server, which has no uptime guarantee.
- **Network:** No TURN server is configured. Video may fail to connect on some corporate and mobile networks. Add a TURN server to `iceServers`.
- **Legal texts:** Add a privacy notice (KVKK in Turkey) and terms before collecting real user data.

Third party: PeerJS (MIT) and the Onest typeface (OFL). Licences are in their folders.
