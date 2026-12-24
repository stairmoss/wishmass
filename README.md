# WishMass

An interactive, stateless, shareable Christmas greeting web app built with vanilla HTML, CSS, and JavaScript — zero backend, zero database, and zero build step.

**Live Site:** https://wishmass.vercel.app/  
**Repository:** https://github.com/stairmoss/wishmass

## Features

1. **Opening Card (Stage 1):** Matte deep crimson greeting card with waving clay-style Santa, ASCII rose borders, and tap-to-unlock audio.
2. **Carol Team Dance (Stage 2):** Animated Kerala-style carol band dancing in front of a tiled-roof house with swaying coconut palms, hanging `nakshathram` star, ascending rockets, multi-ring fireworks, glowing music notes, and `carol.mp3`.
3. **Happy Christmas (Stage 3):** Matte snow-dusted tree with baubles, gifts, and floating ASCII stars, paired with the selected Web Audio melody (`Jingle Bells` by default).
4. **History & Meaning Reel (Stage 4):** Full-portrait animated 4-scene reel with typewriter subtitles, `ke-ke-ke` key clicks, live snow/embers/dust canvas, and its own separate calm ambient soundtrack.
5. **Interactive Snow Globe (Stage 5):** Two-layer circularly clipped fluid snow globe with 3D `DeviceMotion` shake sensing (HTTPS / `localhost`), frame-rate independent physics, drag/tap fallback, and spring wobble.
6. **Wax-Sealed Envelope & Letter (Stage 6):** Tap the forest-green wax seal to reveal your personalized wish with blooming ASCII roses and drifting petals.
7. **Create Your Own & Credits (Stage 7):** Customize recipient, sender, template, custom note, and song; generates ultra-short encoded links (`/#<code>`), shares a personalized 9:16 card photo to WhatsApp/Instagram Stories, and links to GitHub credits.

## Short Share Links

Share links encode customization into a compact, UTF-8 safe hash code:

```text
https://wishmass.vercel.app/#WyJBbGV4IiwiTWF5YSJd
```

Legacy query parameters are also supported:

```text
https://wishmass.vercel.app/?to=Alex&from=Maya&tpl=wholesome&track=jingle&msg=Custom+message
```

- `to` — Recipient name (default: `Friend`)
- `from` — Sender name (default: `stairmoss (Adarsh)`)
- `tpl` — `wholesome`, `funny`, `short`, `bestfriend`, `heartfelt`, `family`
- `track` — `jingle`, `silent`, `wewish`, `cozy`
- `msg` — Optional custom message

## Run Locally

```bash
python3 -m http.server 8799 --bind 0.0.0.0
```

Open `http://localhost:8799/` on your computer, or `http://<your-lan-ip>:8799/` on devices on the same Wi-Fi.

> Note: Mobile browsers require **HTTPS** (e.g. Vercel) or `localhost` for `DeviceMotionEvent` phone shake. Over plain HTTP Wi-Fi, drag or tap the snow globe to shake it.

## License

[MIT](LICENSE) © 2026 [stairmoss](https://github.com/stairmoss)
