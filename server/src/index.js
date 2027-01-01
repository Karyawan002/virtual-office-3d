// server/src/index.js — Express + Socket.io + Auth JWT + Proxy Muse AI
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { Server } from "socket.io";

dotenv.config();
const PORT = process.env.PORT || 4000;
const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-ganti-di-production";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, "..", "data", "db.json");
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
let db = { users: [], aiHistory: {}, announcements: ["Selamat datang di Virtual Office 3D!"] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) }; } catch {}
const saveDb = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

const app = express();
app.use(cors({ origin: ORIGIN.split(","), credentials: true }));
app.use(express.json({ limit: "2mb" }));
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: ORIGIN.split(","), credentials: true } });

/* ---------- password hashing (scrypt, bukan teks biasa) ---------- */
const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return salt + ":" + crypto.scryptSync(pw, salt, 64).toString("hex");
};
const verifyPassword = (pw, stored) => {
  const [salt, hash] = String(stored).split(":");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), crypto.scryptSync(pw, salt, 64));
};
const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, role: u.role, jabatan: u.jabatan,
  avatar: u.avatar, graphics: u.graphics, lastRoom: u.lastRoom, photo: u.photo || "",
  status: u.status || "Online", emailVerified: !!u.emailVerified, claudeLinked: !!u.claudeLinked,
});
const signToken = (u, remember) =>
  jwt.sign({ sub: u.id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: remember ? "7d" : "30m" });

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: "Sesi berakhir, silakan login lagi." }); }
}
const findUser = (email) => db.users.find((u) => u.email === String(email || "").toLowerCase());

app.get("/health", (_req, res) => res.json({ ok: true, users: db.users.length, online: io.engine.clientsCount }));

app.post("/auth/register", (req, res) => {
  const { email, password, name, jabatan, role } = req.body || {};
  if (!email || !password || password.length < 6) return res.status(400).json({ error: "Email dan password minimal 6 karakter wajib diisi." });
  if (findUser(email)) return res.status(409).json({ error: "Email sudah terdaftar." });
  const verifyToken = crypto.randomBytes(24).toString("hex");
  const user = {
    id: crypto.randomUUID(), email: email.toLowerCase(), password: hashPassword(password),
    name: name || email.split("@")[0], jabatan: jabatan || "Karyawan",
    role: ["Admin", "Manager", "Karyawan", "Tamu"].includes(role) ? role : "Karyawan",
    avatar: { skin: "#f2c29b", hair: "#222222", shirt: "#2563eb", accessory: "none" },
    graphics: "High", lastRoom: "Lobi", photo: "", status: "Online",
    emailVerified: false, verifyToken, failed: 0, lockedUntil: 0, claudeLinked: false,
  };
  db.users.push(user); saveDb();
  // Di production kirim verifyToken lewat email/Supabase Auth. Mode lokal: kembalikan link verifikasi.
  res.status(201).json({ user: publicUser(user), verifyUrl: `/verify-email?token=${verifyToken}&email=${user.email}` });
});

app.post("/auth/login", (req, res) => {
  const { email, password, remember } = req.body || {};
  const user = findUser(email);
  if (!user) return res.status(401).json({ error: "Email atau password salah." });
  if (user.lockedUntil > Date.now())
    return res.status(423).json({ error: "Akun dikunci sementara 15 menit karena 5 kali gagal login." });
  if (!verifyPassword(password || "", user.password)) {
    user.failed = (user.failed || 0) + 1;
    if (user.failed >= 5) { user.lockedUntil = Date.now() + 15 * 60 * 1000; user.failed = 0; }
    saveDb();
    return res.status(401).json({ error: "Email atau password salah." });
  }
  user.failed = 0; saveDb();
  res.json({ token: signToken(user, remember), user: publicUser(user) });
});

/* Login dengan Muse AI: OAuth eksternal bila CLAUDE_OAUTH_* diisi di server.
   Anthropic tidak menyediakan OAuth publik "Login with Claude" untuk aplikasi pihak ketiga,
   jadi alur resminya: user login email di sini, lalu akun ditandai claudeLinked dan
   Asisten Muse AI aktif lewat CLAUDE_API_KEY di server (tidak pernah ke frontend). */
app.post("/auth/claude-link", auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.sub);
  user.claudeLinked = true; saveDb();
  res.json({ user: publicUser(user), aiEnabled: !!process.env.CLAUDE_API_KEY });
});

app.post("/auth/forgot-password", (req, res) => {
  const user = findUser(req.body?.email);
  if (user) { user.resetToken = crypto.randomBytes(24).toString("hex"); saveDb(); }
  res.json({ message: "Jika email terdaftar, link reset password telah dikirim.",
    resetUrl: user ? `/forgot-password?token=${user.resetToken}&email=${user.email}` : undefined });
});
app.post("/auth/reset-password", (req, res) => {
  const user = findUser(req.body?.email);
  if (!user || user.resetToken !== req.body?.token) return res.status(400).json({ error: "Token reset tidak valid." });
  user.password = hashPassword(req.body.password); user.resetToken = ""; saveDb();
  res.json({ message: "Password berhasil diganti, silakan login." });
});
app.post("/auth/verify-email", (req, res) => {
  const user = findUser(req.body?.email);
  if (!user || user.verifyToken !== req.body?.token) return res.status(400).json({ error: "Token verifikasi tidak valid." });
  user.emailVerified = true; user.verifyToken = ""; saveDb();
  res.json({ message: "Email berhasil diverifikasi." });
});
app.get("/auth/me", auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ error: "User tidak ditemukan." });
  res.json({ user: publicUser(user) });
});
app.post("/auth/refresh", auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.sub);
  res.json({ token: signToken(user, false) });
});
app.put("/profile", auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.sub);
  for (const k of ["name", "jabatan", "avatar", "graphics", "lastRoom", "photo", "status"])
    if (req.body?.[k] !== undefined) user[k] = req.body[k];
  saveDb(); res.json({ user: publicUser(user) });
});

/* ---------- Asisten Muse AI (backend perantara, API key aman) ---------- */
function localAiReply(prompt) {
  const p = prompt.toLowerCase();
  if (p.includes("jadwal") || p.includes("meeting"))
    return "Siap, saya buatkan jadwal meeting: " + prompt.replace(/.*meeting/i, "Meeting") +
      ". Agenda: pembukaan, pembahasan utama, keputusan, dan tindak lanjut. Undangan bisa dibagikan lewat link ruangan.";
  if (p.includes("rangkum") || p.includes("notulen"))
    return "Ringkasan meeting: poin utama dibahas, keputusan diambil bersama, dan tindak lanjut dibagi ke penanggung jawab masing-masing. (Aktifkan CLAUDE_API_KEY di server untuk ringkasan AI penuh dari transkrip chat.)";
  if (p.includes("pengumuman"))
    return "Draf pengumuman: Halo tim, mohon perhatian untuk informasi berikut. " + prompt + " Terima kasih atas kerja samanya.";
  if (p.includes("presentasi") || p.includes("dokumen"))
    return "Kerangka dokumen/presentasi: 1) Latar belakang 2) Tujuan 3) Pembahasan 4) Data pendukung 5) Kesimpulan & rekomendasi. Sebutkan topiknya, saya kembangkan isinya.";
  return "Halo, saya Asisten Muse AI di kantor ini. Saya bisa membantu membuat jadwal meeting, dokumen, presentasi, notulen, pengumuman, dan menjawab pertanyaan. Coba perintah: \"Muse, buatkan jadwal meeting jam 10\" atau \"Muse, antar saya ke ruang meeting\".";
}
app.post("/api/ai/chat", auth, async (req, res) => {
  const prompt = String(req.body?.prompt || "").slice(0, 4000);
  if (!prompt) return res.status(400).json({ error: "Prompt kosong." });
  let reply;
  if (process.env.CLAUDE_API_KEY) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": process.env.CLAUDE_API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: process.env.CLAUDE_MODEL || "claude-sonnet-4-5", max_tokens: 1024,
          system: "Kamu Asisten Muse AI di Virtual Office 3D. Jawab dalam Bahasa Indonesia, ringkas dan membantu karyawan.",
          messages: [{ role: "user", content: prompt }] }),
      });
      const data = await r.json();
      reply = data?.content?.map((c) => c.text || "").join("") || localAiReply(prompt);
    } catch { reply = localAiReply(prompt); }
  } else reply = localAiReply(prompt);
  const hist = db.aiHistory[req.user.sub] || (db.aiHistory[req.user.sub] = []);
  hist.push({ role: "user", text: prompt, at: Date.now() }, { role: "assistant", text: reply, at: Date.now() });
  saveDb();
  res.json({ reply });
});
app.get("/api/ai/history", auth, (req, res) => res.json({ history: db.aiHistory[req.user.sub] || [] }));

/* ---------- Multiplayer Socket.io ---------- */
const players = new Map(); // socketId -> player
const roomPasswords = { "Ruang Direktur": process.env.DIRECTOR_ROOM_PASSWORD || "direktur123", "Ruang Meeting": "" };
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth?.token || "", JWT_SECRET); next(); }
  catch { next(new Error("unauthorized")); }
});
io.on("connection", (socket) => {
  const account = db.users.find((u) => u.id === socket.user.sub);
  socket.on("join", (profile) => {
    const player = { id: socket.id, userId: socket.user.sub, name: profile?.name || account?.name || "Tamu",
      jabatan: profile?.jabatan || account?.jabatan || "", role: account?.role || "Karyawan",
      avatar: profile?.avatar || account?.avatar, status: "Online", room: "Lobi",
      position: [0, 0, 8], rotation: 0, emote: "", sitting: false };
    players.set(socket.id, player);
    socket.join("global"); socket.join("room:Lobi");
    socket.emit("welcome", { id: socket.id, players: [...players.values()], announcements: db.announcements });
    socket.broadcast.emit("player-joined", player);
  });
  socket.on("move", (data) => {
    const p = players.get(socket.id); if (!p) return;
    Object.assign(p, { position: data.position, rotation: data.rotation, emote: data.emote || "", sitting: !!data.sitting });
    const room = data.room || p.room;
    if (room !== p.room) {
      if (p.role === "Tamu" && ["Ruang Meeting", "Ruang Direktur"].includes(room)) {
        socket.emit("room-denied", { room, reason: "Tamu hanya boleh masuk lobi." }); return;
      }
      if (roomPasswords[room] && data.password !== roomPasswords[room]) {
        socket.emit("room-denied", { room, reason: "Ruangan terkunci, password salah." }); return;
      }
      socket.leave("room:" + p.room); p.room = room; socket.join("room:" + room);
      socket.emit("room-changed", { room });
    }
    socket.broadcast.emit("player-moved", p);
  });
  socket.on("status", (status) => { const p = players.get(socket.id); if (p) { p.status = status; io.emit("player-moved", p); } });
  socket.on("chat", ({ scope, text, to, fileName }) => {
    const p = players.get(socket.id); if (!p || !text) return;
    const msg = { id: crypto.randomUUID(), from: p.name, fromId: socket.id, scope, text: String(text).slice(0, 1000), fileName: fileName || "", at: Date.now() };
    if (scope === "global") io.emit("chat", msg);
    else if (scope === "room") io.to("room:" + p.room).emit("chat", msg);
    else if (scope === "private" && to) { io.to(to).emit("chat", msg); socket.emit("chat", msg); }
  });
  socket.on("whiteboard", (stroke) => { const p = players.get(socket.id); if (p) socket.to("room:" + p.room).emit("whiteboard", stroke); });
  socket.on("webrtc-signal", ({ to, signal }) => io.to(to).emit("webrtc-signal", { from: socket.id, signal }));
  socket.on("admin", ({ action, targetId, text, password }) => {
    const p = players.get(socket.id);
    const isAdmin = p?.role === "Admin" || password === (process.env.ADMIN_PASSWORD || "admin123");
    if (!isAdmin) return socket.emit("admin-denied");
    if (action === "kick" && targetId) io.sockets.sockets.get(targetId)?.disconnect(true);
    if (action === "announce" && text) { db.announcements.unshift(text); saveDb(); io.emit("announcement", text); }
    if (action === "lock-room") roomPasswords[text.room] = text.password || "";
  });
  socket.on("disconnect", () => { players.delete(socket.id); io.emit("player-left", socket.id); });
});

httpServer.listen(PORT, () => console.log(`Virtual Office server jalan di http://localhost:${PORT}`));
