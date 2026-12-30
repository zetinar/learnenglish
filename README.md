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

## Try the live room

1. Open the site on two devices, or in a normal and a private window.
2. On one, select **Log in / Sign up**, choose **Tutor** and log in. On the other, choose **Student**.
3. Both land in the **Live room**. The student selects **Connect now** on the tutor's card, the tutor selects **Accept**, and the video lesson starts.

## Try a lesson with a link

1. Sign up, then open a room with **Dashboard > Room with a link**.
2. Join, copy the link and open it on a second device.
3. Join as student on one device and tutor on the other. Use headphones if both are in the same physical room.

## Tutor documents

- **For everyone:** put the file in `materials/`, add a line to `materials` in `js/data.js` and push. The site is public, so only add files you may share.
- **From the site:** a tutor opens **For tutors**, picks a profile and uploads files. They show up next to that tutor's times, but only in the same browser.
- **In a lesson:** the tutor selects **Share document**. The file goes straight to the student, who keeps it under **Dashboard > Documents from lessons**.

Uploads take PDF, Word, PowerPoint, Excel, images, text and MP3, up to 20 MB each.

## Files

| File | Contents |
| --- | --- |
| `js/config.js` | Brand, prices, form address, WhatsApp, connection server |
| `js/data.js` | Tutors, test questions, flashcards, topic cards, FAQ |
| `js/docs.js` | Tutor documents: upload, storage and viewing |
| `materials/` | Documents every visitor can open |
| `js/store.js` | Browser storage layer, to be replaced by API calls later |
| `js/lobby.js` | Live room: who is online, calls between student and tutor |
| `js/room.js` | WebRTC lesson room and speaking share measurement |
| `js/app.js` | Pages and routing |
| `img/` | Zetinar logo and browser tab icon |
| `js/theme.js` | Light and dark mode |
| `css/style.css` | Styling, with the colours of both themes at the top |

## Limits of this draft

- **Documents:** Uploads are not sent to a server and the tutor area has no login. A shared library needs a backend with accounts.
- **Live room:** One visitor's browser keeps the list of who is online, and another takes over when it leaves. The name and role are visible to everyone in the room. Anyone can log in as a tutor.
- **Accounts:** There is no server and no password. Sign-ups, bookings and credits stay in one browser, so tutors do not see bookings on their side.
- **Payment:** None is taken. Choosing a package adds the credits directly.
- **Lesson room:** Anyone with the link can enter an open room. Connections are set up through the public PeerJS server, which has no uptime guarantee.
- **Network:** The shared servers that ship with PeerJS are used, with no guarantee. For real use, add your own TURN server to `iceServers`.
- **Legal texts:** Add a privacy notice (KVKK in Turkey) and terms before collecting real user data.

Third party: PeerJS (MIT) and the Plus Jakarta Sans typeface (OFL). Licences are in their folders.
