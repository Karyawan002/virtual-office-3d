# Virtual Office 3D Online

Aplikasi virtual office 3D online seperti Gather Town / Spatial, bahasa Indonesia.
Frontend React + Vite + TypeScript + Three.js + React Three Fiber + Drei + Rapier,
backend Node.js + Express + Socket.io, WebRTC untuk voice/video proximity,
login email/password + Google (Supabase) + Asisten Muse AI lewat backend.

> Catatan Muse AI: Anthropic tidak menyediakan OAuth publik "Login with Claude"
> untuk aplikasi pihak ketiga. Tombol **Login dengan Muse AI** mengarah ke
> `VITE_CLAUDE_OAUTH_URL` bila Anda punya penyedia OAuth sendiri; tanpa itu user
> login email lalu mengaktifkan Muse AI di dalam kantor. `CLAUDE_API_KEY` hanya
> di server (`.env`), tidak pernah di frontend.

## Struktur folder
```
virtual-office-3d/
  client/            React + Vite + Three.js (src/App.tsx, components/Scene.tsx, Office.tsx, Avatar3D.tsx)
    public/models/   file GLB avatar & kantor
    public/textures/ tekstur PBR
  server/            Node.js + Express + Socket.io (src/index.js)
  docs/              skema Supabase, panduan GLB, Tauri
  README.md  .env.example  .gitignore  vercel.json  render.yaml  package.json
```

## Jalankan di lokal
```bash
git clone <url-repo-anda> virtual-office-3d
cd virtual-office-3d
npm install
cp .env.example client/.env
cp .env.example server/.env   # isi JWT_SECRET, ADMIN_PASSWORD, CLAUDE_API_KEY (opsional)
npm run dev
```
Buka http://localhost:5173 — daftar akun, verifikasi email (link tampil di mode lokal),
login, lalu masuk kantor. Server jalan di http://localhost:4000.

Perintah terpisah:
```bash
npm run dev:client
npm run dev:server
npm run build        # build frontend ke client/dist
npm start            # jalankan server production
```

## Fitur
- Login wajib (route /login /register /forgot-password /verify-email /profile /office terproteksi),
  ingat saya, kunci akun 15 menit setelah 5x gagal, JWT, auto-logout 30 menit tidak aktif,
  password di-hash scrypt.
- Role Admin/Manager/Karyawan/Tamu; tamu hanya lobi. Profil: foto, nama, email,
  jabatan, status, avatar 3D, ruangan terakhir, pengaturan grafis tersimpan.
- Kantor 3D: lobi, ruang kerja, meeting, direktur (terkunci), santai, pantry,
  musholla, toilet, parkiran, taman. Avatar jalan/lari/lompat/duduk/emote/mengetik.
- Kamera third/first person, zoom, putar 360°, minimap, joystick HP.
- Multiplayer Socket.io, chat global/ruangan/pribadi + emoji + nama file,
  status Online/Meeting/Sibuk/AFK/Offline, undangan link, admin panel
  (kick, pengumuman, kunci ruangan, user online).
- WebRTC voice/video proximity + screen sharing, whiteboard bersama,
  papan pengumuman, presentasi di ruang meeting.
- Asisten Muse AI: panel chat, perintah suara/teks ("Muse, antar saya ke ruang
  meeting"), NPC Muse AI di lobi, riwayat chat per user hanya untuk pemiliknya.
- Grafis Low/Medium/High/Ultra 4K, FPS counter, anti-aliasing, shadow,
  siang-malam mengikuti WIB, responsif HP sampai monitor 4K.

## Deploy online
Frontend ke Vercel:
1. Push repo ke GitHub.
2. Import repo di Vercel, root directory repo ini (vercel.json sudah disiapkan).
3. Environment: `VITE_SERVER_URL=https://server-anda.onrender.com`,
   opsional `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. Deploy.

Backend ke Railway/Render:
1. New Web Service dari repo yang sama, root directory `server`.
2. Build `npm install`, start `npm start` (render.yaml sudah disiapkan).
3. Environment: `CLIENT_ORIGIN=https://domain-vercel-anda.vercel.app`,
   `JWT_SECRET`, `ADMIN_PASSWORD`, `CLAUDE_API_KEY` (opsional).

## Database Supabase / Firebase
Mode bawaan memakai database file JSON di server supaya langsung jalan.
Untuk production pakai Supabase Auth (email, verifikasi, reset, Google) dan
tabel profil di `docs/supabase-schema.sql`. Firebase Auth bisa menggantikan
Supabase dengan pola yang sama di `client/src/lib/api.ts`.

## Build aplikasi desktop (.exe) dan Android (.apk)
Desktop dengan Tauri (lihat `docs/tauri.md`):
```bash
npm install -D @tauri-apps/cli
npx tauri init   # frontendDist: ../client/dist, devUrl: http://localhost:5173
npm run build
npx tauri build  # hasil .exe/.msi di src-tauri/target/release/bundle
```
Android dengan Capacitor:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Virtual Office 3D" com.karyaremaja.virtualoffice --web-dir=client/dist
npm run build && npx cap add android && npx cap sync && npx cap open android
```
Lalu Build APK/AAB dari Android Studio.

## Ganti model GLB (Blender / Sketchfab)
Kantor dan avatar saat ini dibuat dari bentuk dasar Three.js di
`client/src/components/Office.tsx` dan `Avatar3D.tsx` supaya langsung jalan.
Untuk model GLB: taruh file di `client/public/models/`, lalu muat dengan
`useGLTF` dari Drei, contoh lengkap di `docs/model-glb.md`. Tekstur PBR 2K-4K
ditaruh di `client/public/textures/`.
