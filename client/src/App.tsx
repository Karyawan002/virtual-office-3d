// client/src/App.tsx — login wajib, lobby, kantor 3D, chat, AI, admin
import { useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import Scene from "./components/Scene";
import { ROOMS } from "./components/Office";
import { api, supabase, SERVER_URL, CLAUDE_OAUTH_URL, type Player, type User } from "./lib/api";

const inputCls = "w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900";
const btnCls = "rounded-xl bg-blue-600 px-4 py-2.5 font-bold text-white hover:bg-blue-500 disabled:opacity-50";
const ghostCls = "rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20";

function AuthPage({ route, go, onLogin }: any) {
  const [form, setForm] = useState({ email: "", password: "", name: "", jabatan: "Karyawan", role: "Karyawan", remember: true });
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const params = new URLSearchParams(location.search);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: any) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      if (route === "/register") {
        const r = await api("/auth/register", { method: "POST", body: JSON.stringify(form) });
        setMsg("Akun dibuat. Verifikasi email: " + r.verifyUrl); go("/login");
      } else if (route === "/forgot-password") {
        if (params.get("token")) {
          const r = await api("/auth/reset-password", { method: "POST", body: JSON.stringify({ email: params.get("email"), token: params.get("token"), password: form.password }) });
          setMsg(r.message); go("/login");
        } else {
          const r = await api("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: form.email }) });
          setMsg(r.message + (r.resetUrl ? " Link lokal: " + r.resetUrl : ""));
        }
      } else if (route === "/verify-email") {
        const r = await api("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: params.get("email"), token: params.get("token") }) });
        setMsg(r.message); go("/login");
      } else {
        const r = await api("/auth/login", { method: "POST", body: JSON.stringify(form) });
        onLogin(r.token, r.user, form.remember);
      }
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  async function googleLogin() {
    if (supabase) await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/office" } });
    else setMsg("Login Google aktif setelah VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY diisi (lihat README).");
  }
  function claudeLogin() {
    if (CLAUDE_OAUTH_URL) { location.href = CLAUDE_OAUTH_URL; return; }
    setMsg("Login dengan Muse AI: masuk dulu dengan email akun Anda, lalu tombol \"Aktifkan Muse AI\" di dalam kantor menghubungkan Asisten Muse AI. Anthropic tidak menyediakan OAuth publik Login with Claude, jadi API key diamankan di server.");
  }
  function demoLogin() {
    onLogin("demo", { id: "demo", email: "demo@kantor.id", name: form.name || "Tuan", jabatan: "Direktur",
      role: "Admin", avatar: { skin: "#f2c29b", hair: "#222222", shirt: "#2563eb", accessory: "headset" },
      graphics: "Medium", lastRoom: "Lobi", photo: "", status: "Online", emailVerified: true, claudeLinked: true }, true);
  }
  const title = route === "/register" ? "Daftar Akun Baru" : route === "/forgot-password" ? "Lupa Password" : route === "/verify-email" ? "Verifikasi Email" : "Login Virtual Office 3D";
  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-violet-950 p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="text-center text-5xl">🏢</div>
        <h1 className="mt-2 text-center text-2xl font-black text-slate-900">{title}</h1>
        <p className="mb-5 text-center text-sm text-slate-500">Kantor virtual 3D online — wajib login sebelum masuk.</p>
        {route === "/register" && <>
          <input className={inputCls + " mb-3"} placeholder="Nama lengkap" value={form.name} onChange={(e) => set("name", e.target.value)} required />
          <input className={inputCls + " mb-3"} placeholder="Jabatan" value={form.jabatan} onChange={(e) => set("jabatan", e.target.value)} />
          <select className={inputCls + " mb-3"} value={form.role} onChange={(e) => set("role", e.target.value)}>
            {["Admin", "Manager", "Karyawan", "Tamu"].map((r) => <option key={r}>{r}</option>)}
          </select></>}
        {route !== "/verify-email" && <input className={inputCls + " mb-3"} type="email" placeholder="Email" value={form.email} onChange={(e) => set("email", e.target.value)} required={route !== "/forgot-password" || !params.get("token")} />}
        {route !== "/verify-email" && !(route === "/forgot-password" && !params.get("token")) &&
          <input className={inputCls + " mb-3"} type="password" placeholder="Password" value={form.password} onChange={(e) => set("password", e.target.value)} required />}
        {route === "/login" && <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={form.remember} onChange={(e) => set("remember", e.target.checked)} /> Ingat saya (remember me)</label>}
        {msg && <div className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 break-words">{msg}</div>}
        <button className={btnCls + " w-full"} disabled={busy}>{busy ? "Memproses…" : title}</button>
        {route === "/login" && <>
          <button type="button" onClick={claudeLogin} className="mt-3 w-full rounded-xl bg-violet-600 px-4 py-2.5 font-bold text-white hover:bg-violet-500">🤖 Login dengan Muse AI</button>
          <button type="button" onClick={demoLogin} className="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white hover:bg-emerald-500">▶️ Masuk Mode Demo (offline, tanpa server)</button>
          <input className={inputCls + " mt-3"} placeholder="Alamat server (opsional, contoh https://server-anda.onrender.com)"
            defaultValue={localStorage.getItem("vo-server-url") || ""} onChange={(e) => localStorage.setItem("vo-server-url", e.target.value.trim())} />
          <button type="button" onClick={googleLogin} className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-700">Login dengan Google</button>
          <div className="mt-4 flex justify-between text-sm text-blue-600">
            <button type="button" onClick={() => go("/register")}>Daftar akun baru</button>
            <button type="button" onClick={() => go("/forgot-password")}>Lupa password?</button>
          </div></>}
        {route !== "/login" && <button type="button" className="mt-4 text-sm text-blue-600" onClick={() => go("/login")}>← Kembali ke login</button>}
      </form>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(location.protocol === "file:" || location.pathname === "/" ? "/login" : location.pathname);
  const [token, setToken] = useState(localStorage.getItem("vo-token") || sessionStorage.getItem("vo-token") || "");
  const [user, setUser] = useState<User | null>(JSON.parse(localStorage.getItem("vo-user") || "null"));
  const go = (r: string) => { if (location.protocol !== "file:") history.pushState({}, "", r); setRoute(r); };
  useEffect(() => { const f = () => setRoute(location.pathname); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  function onLogin(t: string, u: User, remember: boolean) {
    (remember ? localStorage : sessionStorage).setItem("vo-token", t);
    localStorage.setItem("vo-user", JSON.stringify(u));
    setToken(t); setUser(u); go("/office");
  }
  function logout() {
    localStorage.removeItem("vo-token"); sessionStorage.removeItem("vo-token"); localStorage.removeItem("vo-user");
    setToken(""); setUser(null); go("/login");
  }
  // proteksi route + auto logout 30 menit tidak aktif
  useEffect(() => {
    if (!token) { if (route === "/office" || route === "/profile") go("/login"); return; }
    let timer: any;
    const reset = () => { clearTimeout(timer); timer = setTimeout(logout, 30 * 60 * 1000); };
    const events = ["pointerdown", "keydown", "touchstart"];
    events.forEach((e) => addEventListener(e, reset)); reset();
    if (token === "demo") return () => { clearTimeout(timer); events.forEach((e) => removeEventListener(e, reset)); };
    const refresh = setInterval(() => api("/auth/refresh", { method: "POST" }, token)
      .then((r) => { localStorage.setItem("vo-token", r.token); setToken(r.token); }).catch(logout), 20 * 60 * 1000);
    return () => { clearTimeout(timer); clearInterval(refresh); events.forEach((e) => removeEventListener(e, reset)); };
  }, [token, route]);

  if (!token || !user) return <AuthPage route={["/register", "/forgot-password", "/verify-email"].includes(route) ? route : "/login"} go={go} onLogin={onLogin} />;
  if (route === "/profile") return <ProfilePage user={user} token={token} go={go} setUser={setUser} logout={logout} />;
  return <OfficePage user={user} token={token} go={go} setUser={setUser} logout={logout} />;
}

function ProfilePage({ user, token, go, setUser, logout }: any) {
  const [form, setForm] = useState(user);
  async function save() {
    const r = await api("/profile", { method: "PUT", body: JSON.stringify(form) }, token);
    setUser(r.user); localStorage.setItem("vo-user", JSON.stringify(r.user)); alert("Profil tersimpan.");
  }
  return <div className="min-h-full bg-slate-950 p-4 text-white"><div className="mx-auto max-w-xl rounded-3xl bg-slate-900 p-6">
    <h1 className="text-2xl font-black">Profil Saya</h1>
    <div className="my-4 flex items-center gap-4">
      <div className="flex h-20 w-20 items-center justify-center rounded-full text-4xl" style={{ background: form.avatar.shirt }}>
        {form.photo ? <img src={form.photo} className="h-20 w-20 rounded-full object-cover" /> : "🧑"}</div>
      <div><b>{user.name}</b><div className="text-sm text-slate-400">{user.email}</div>
        <div className="text-sm">{user.jabatan} • {user.role} • {user.status} {user.emailVerified ? "• ✓ email terverifikasi" : ""}</div></div>
    </div>
    <label className="text-sm">Nama</label><input className={inputCls + " mb-3"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
    <label className="text-sm">Jabatan</label><input className={inputCls + " mb-3"} value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} />
    <label className="text-sm">Foto profil (URL)</label><input className={inputCls + " mb-3"} value={form.photo} onChange={(e) => setForm({ ...form, photo: e.target.value })} />
    <div className="grid grid-cols-3 gap-3">
      {(["skin", "hair", "shirt"] as const).map((k) => <label key={k} className="text-sm capitalize">{k === "skin" ? "Warna kulit" : k === "hair" ? "Rambut" : "Baju"}
        <input type="color" className="h-11 w-full" value={form.avatar[k]} onChange={(e) => setForm({ ...form, avatar: { ...form.avatar, [k]: e.target.value } })} /></label>)}
    </div>
    <label className="text-sm">Aksesoris</label>
    <select className={inputCls + " mb-4"} value={form.avatar.accessory} onChange={(e) => setForm({ ...form, avatar: { ...form.avatar, accessory: e.target.value } })}>
      <option value="none">Tidak ada</option><option value="glasses">Kacamata</option><option value="hat">Topi</option><option value="headset">Headset</option>
    </select>
    <div className="flex gap-2"><button className={btnCls} onClick={save}>Simpan</button>
      <button className={ghostCls} onClick={() => go("/office")}>Masuk Kantor</button>
      <button className={ghostCls} onClick={logout}>Keluar</button></div>
  </div></div>;
}

function OfficePage({ user, token, go, setUser, logout }: any) {
  const socketRef = useRef<Socket | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [myId, setMyId] = useState("");
  const [room, setRoom] = useState(user.lastRoom || "Lobi");
  const [pos, setPos] = useState<[number, number, number]>([0, 0, 8]);
  const [chat, setChat] = useState<any[]>([]);
  const [chatText, setChatText] = useState(""), [scope, setScope] = useState("global"), [privateTo, setPrivateTo] = useState("");
  const [panel, setPanel] = useState("chat");
  const [cameraMode, setCameraMode] = useState("third");
  const [quality, setQuality] = useState(user.graphics || "High");
  const [status, setStatus] = useState(user.status || "Online");
  const [emote, setEmote] = useState(""), [sitting, setSitting] = useState(false);
  const [joy, setJoy] = useState({ x: 0, y: 0 });
  const [teleport, setTeleport] = useState<any>(undefined);
  const [announcements, setAnnouncements] = useState<string[]>([]);
  const [fps, setFps] = useState(0);
  const [aiChat, setAiChat] = useState<any[]>([]), [aiText, setAiText] = useState("");
  const [adminPw, setAdminPw] = useState(""), [announceText, setAnnounceText] = useState("");
  const [roomPw, setRoomPw] = useState("");
  const [mediaOn, setMediaOn] = useState(false);
  const localVideo = useRef<HTMLVideoElement>(null);
  const peers = useRef<Record<string, RTCPeerConnection>>({});
  const localStream = useRef<MediaStream | null>(null);
  const boardRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (token === "demo") { setChat([{ id: 1, from: "Sistem", scope: "global", text: "Mode demo offline: kantor 3D jalan di HP ini. Untuk multiplayer online, isi alamat server di halaman login." }]); return; }
    const socket = io(SERVER_URL, { auth: { token } });
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("join", user));
    socket.on("welcome", (d) => { setMyId(d.id); setPlayers(d.players.filter((p: Player) => p.id !== d.id)); setAnnouncements(d.announcements || []); });
    socket.on("player-joined", (p) => setPlayers((ps) => [...ps.filter((x) => x.id !== p.id), p]));
    socket.on("player-moved", (p) => setPlayers((ps) => ps.map((x) => x.id === p.id ? p : x)));
    socket.on("player-left", (id) => setPlayers((ps) => ps.filter((x) => x.id !== id)));
    socket.on("chat", (m) => setChat((c) => [...c.slice(-120), m]));
    socket.on("announcement", (t) => setAnnouncements((a) => [t, ...a]));
    socket.on("room-denied", (d) => alert(d.reason));
    socket.on("room-changed", (d) => setRoom(d.room));
    socket.on("whiteboard", (s) => drawStroke(s, false));
    socket.on("webrtc-signal", async ({ from, signal }) => {
      const pc = ensurePeer(from);
      if (signal.sdp) { await pc.setRemoteDescription(signal.sdp); if (signal.sdp.type === "offer") { const ans = await pc.createAnswer(); await pc.setLocalDescription(ans); socket.emit("webrtc-signal", { to: from, signal: { sdp: pc.localDescription } }); } }
      if (signal.candidate) await pc.addIceCandidate(signal.candidate).catch(() => {});
    });
    api("/api/ai/history", {}, token).then((r) => setAiChat(r.history || [])).catch(() => {});
    return () => { socket.disconnect(); };
  }, []);
  useEffect(() => {
    let frames = 0, last = performance.now(), raf: number;
    const loop = () => { frames++; const now = performance.now(); if (now - last >= 1000) { setFps(frames); frames = 0; last = now; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);
  const nearby = useMemo(() => players.filter((p) => Math.hypot(p.position[0] - pos[0], p.position[2] - pos[2]) < 7), [players, pos]);

  function onMove(position: [number, number, number], rotation: number, newRoom: string) {
    setPos(position);
    socketRef.current?.emit("move", { position, rotation, room: newRoom, password: roomPw, emote, sitting });
    if (newRoom !== room) {
      setRoom(newRoom);
      api("/profile", { method: "PUT", body: JSON.stringify({ lastRoom: newRoom }) }, token).catch(() => {});
    }
  }
  function sendChat(fileName = "") {
    if (!chatText.trim() && !fileName) return;
    socketRef.current?.emit("chat", { scope, text: chatText || ("📎 " + fileName), to: privateTo, fileName });
    setChatText("");
  }
  function gotoRoom(name: string) {
    const r = ROOMS.find((x) => x.name === name)!;
    if (user.role === "Tamu" && ["Ruang Meeting", "Ruang Direktur"].includes(name)) return alert("Tamu hanya boleh masuk lobi.");
    setTeleport({ x: r.x, z: r.z, n: Date.now() }); setRoom(name);
  }
  async function askAi(promptRaw?: string) {
    const prompt = (promptRaw ?? aiText).trim(); if (!prompt) return;
    setAiText(""); setAiChat((c) => [...c, { role: "user", text: prompt }]);
    const lower = prompt.toLowerCase();
    const roomTarget = ROOMS.find((r) => lower.includes(r.name.toLowerCase()));
    if (lower.includes("antar") && roomTarget) gotoRoom(roomTarget.name);
    try {
      const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ prompt }) }, token);
      setAiChat((c) => [...c, { role: "assistant", text: r.reply }]);
      speechSynthesis?.speak(new SpeechSynthesisUtterance(r.reply.slice(0, 220)));
    } catch (e: any) { setAiChat((c) => [...c, { role: "assistant", text: "Siap, saya bantu: " + prompt + ". (Mode lokal — hubungkan server + CLAUDE_API_KEY untuk AI penuh.)" }]); }
  }
  function voiceCommand() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return alert("Perintah suara tidak didukung browser ini.");
    const rec = new SR(); rec.lang = "id-ID"; rec.onresult = (e: any) => askAi(e.results[0][0].transcript); rec.start();
  }
  async function activateClaude() {
    const r = await api("/auth/claude-link", { method: "POST", body: "{}" }, token);
    setUser(r.user); localStorage.setItem("vo-user", JSON.stringify(r.user));
    alert(r.aiEnabled ? "Muse AI aktif dengan API key server." : "Muse AI aktif mode lokal. Isi CLAUDE_API_KEY di server untuk AI penuh.");
  }
  function ensurePeer(id: string) {
    if (peers.current[id]) return peers.current[id];
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    localStream.current?.getTracks().forEach((t) => pc.addTrack(t, localStream.current!));
    pc.onicecandidate = (e) => e.candidate && socketRef.current?.emit("webrtc-signal", { to: id, signal: { candidate: e.candidate } });
    pc.ontrack = (e) => {
      const v = document.createElement("video"); v.autoplay = true; v.playsInline = true; v.srcObject = e.streams[0];
      v.className = "h-24 w-32 rounded-xl bg-black object-cover"; v.id = "video-" + id;
      document.getElementById("remote-videos")?.appendChild(v);
      // proximity voice: volume mengikuti jarak
      const p = players.find((x) => x.id === id);
      if (p) v.volume = Math.max(0.05, 1 - Math.hypot(p.position[0] - pos[0], p.position[2] - pos[2]) / 14);
    };
    peers.current[id] = pc; return pc;
  }
  async function startMedia(screen = false) {
    try {
      localStream.current = screen ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        : await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideo.current) localVideo.current.srcObject = localStream.current;
      setMediaOn(true);
      for (const p of nearby) {
        const pc = ensurePeer(p.id);
        localStream.current.getTracks().forEach((t) => pc.addTrack(t, localStream.current!));
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        socketRef.current?.emit("webrtc-signal", { to: p.id, signal: { sdp: pc.localDescription } });
      }
    } catch { alert("Izin kamera/mikrofon ditolak browser."); }
  }
  function drawStroke(s: any, emit = true) {
    const c = boardRef.current; if (!c) return;
    const ctx = c.getContext("2d")!; ctx.strokeStyle = s.color || "#111"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    if (emit) socketRef.current?.emit("whiteboard", s);
  }
  const inviteLink = location.origin + "/office?room=" + encodeURIComponent(room);

  return (
    <div className="relative h-full overflow-hidden bg-slate-950 text-white">
      <Scene user={{ ...user, status }} players={players} controls={{ joy, emote, sitting, teleport }}
        cameraMode={cameraMode} quality={quality} onMove={onMove} onNearClaude={() => setPanel("ai")} />
      {/* header */}
      <div className="absolute left-3 top-3 max-w-[92vw] rounded-2xl bg-slate-950/75 p-3 backdrop-blur">
        <b>🏢 Virtual Office 3D</b> <span className="text-sm text-slate-300">{room} • {fps} FPS • {quality}</span>
        <div className="text-sm">{user.photo && <img src={user.photo} className="mr-1 inline h-6 w-6 rounded-full" />}
          {user.name} • {user.jabatan} • {user.role} • {status}</div>
        <div className="mt-1 text-xs text-amber-200">📢 {announcements[0] || ""}</div>
        <div className="mt-2 flex flex-wrap gap-1">
          <select className="rounded-lg bg-slate-800 px-2 py-1 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); socketRef.current?.emit("status", e.target.value); }}>
            {["Online", "Meeting", "Sibuk", "AFK", "Offline"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className={ghostCls} onClick={() => setCameraMode(cameraMode === "third" ? "first" : "third")}>{cameraMode === "third" ? "👁️ First Person" : "🎥 Third Person"}</button>
          <button className={ghostCls} onClick={() => go("/profile")}>Profil</button>
          <button className={ghostCls} onClick={logout}>Keluar</button>
        </div>
      </div>
      {/* minimap */}
      <div className="absolute right-3 top-3 hidden rounded-2xl bg-slate-950/70 p-2 sm:block">
        <svg width="150" height="118" viewBox="-32 -20 64 56">
          {ROOMS.map((r) => <g key={r.name}><rect x={r.x - r.w / 2} y={r.z - r.d / 2} width={r.w} height={r.d} fill={r.color} opacity="0.75" />
            <text x={r.x} y={r.z} fontSize="2.4" textAnchor="middle" fill="#0f172a">{r.name}</text></g>)}
          <circle cx={pos[0]} cy={pos[2]} r="1.4" fill="#dc2626" />
          {players.map((p) => <circle key={p.id} cx={p.position[0]} cy={p.position[2]} r="1.1" fill="#2563eb" />)}
        </svg>
      </div>
      {/* video proximity */}
      <div className="absolute left-3 top-44 flex gap-2">
        <video ref={localVideo} autoPlay muted playsInline className={`h-24 w-32 rounded-xl bg-black object-cover ${mediaOn ? "" : "hidden"}`} />
        <div id="remote-videos" className="flex gap-2" />
      </div>
      {/* panel kanan */}
      <div className="absolute bottom-3 right-3 flex max-h-[72vh] w-[min(360px,92vw)] flex-col rounded-2xl bg-slate-950/82 p-3 backdrop-blur">
        <div className="mb-2 flex flex-wrap gap-1">
          {[["chat", "💬 Chat"], ["ai", "🤖 Muse AI"], ["rooms", "🚪 Ruangan"], ["board", "🖊️ Whiteboard"], ["settings", "⚙️ Grafis"], ["admin", "🛡️ Admin"]].map(([k, label]) =>
            <button key={k} className={ghostCls + (panel === k ? " !bg-blue-600" : "")} onClick={() => setPanel(k)}>{label}</button>)}
        </div>
        {panel === "chat" && <>
          <div className="mb-2 flex gap-1">
            <select className="rounded-lg bg-slate-800 px-2 py-1 text-sm" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="global">Global</option><option value="room">Ruangan</option><option value="private">Pribadi</option>
            </select>
            {scope === "private" && <select className="rounded-lg bg-slate-800 px-2 py-1 text-sm" value={privateTo} onChange={(e) => setPrivateTo(e.target.value)}>
              <option value="">Pilih user</option>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
          </div>
          <div className="min-h-28 flex-1 overflow-y-auto text-sm">{chat.map((m) => <div key={m.id}><b>{m.from}</b> <span className="text-slate-400">[{m.scope}]</span>: {m.text}</div>)}</div>
          <div className="mt-2 flex gap-1">
            <input className="min-w-0 flex-1 rounded-xl bg-slate-800 px-3 py-2" placeholder="Tulis pesan… 😀" value={chatText}
              onChange={(e) => setChatText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} />
            <label className={ghostCls + " cursor-pointer"}>📎<input type="file" className="hidden" onChange={(e) => sendChat(e.target.files?.[0]?.name || "")} /></label>
            <button className={btnCls} onClick={() => sendChat()}>Kirim</button>
          </div></>}
        {panel === "ai" && <>
          {!user.claudeLinked && <button className="mb-2 rounded-xl bg-violet-600 px-4 py-2 font-bold" onClick={activateClaude}>🤖 Aktifkan Muse AI</button>}
          <div className="min-h-28 flex-1 overflow-y-auto text-sm">{aiChat.map((m, i) =>
            <div key={i} className={m.role === "user" ? "text-right" : ""}><b>{m.role === "user" ? "Saya" : "Muse AI"}:</b> {m.text}</div>)}</div>
          <div className="mt-2 flex gap-1">
            <input className="min-w-0 flex-1 rounded-xl bg-slate-800 px-3 py-2" placeholder="Muse, buatkan jadwal meeting jam 10"
              value={aiText} onChange={(e) => setAiText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && askAi()} />
            <button className={ghostCls} onClick={voiceCommand}>🎙️</button>
            <button className={btnCls} onClick={() => askAi()}>Tanya</button>
          </div></>}
        {panel === "rooms" && <div className="overflow-y-auto">
          <input className="mb-2 w-full rounded-xl bg-slate-800 px-3 py-2" placeholder="Password ruangan terkunci" value={roomPw} onChange={(e) => setRoomPw(e.target.value)} />
          <div className="grid grid-cols-2 gap-1">{ROOMS.map((r) =>
            <button key={r.name} className={ghostCls} onClick={() => gotoRoom(r.name)}>{r.name}{r.name === "Ruang Direktur" ? " 🔒" : ""}</button>)}</div>
          <button className={ghostCls + " mt-2 w-full"} onClick={() => { navigator.clipboard.writeText(inviteLink); alert("Link undangan disalin: " + inviteLink); }}>🔗 Salin link undangan ruangan</button>
          <div className="mt-2 text-sm">Online ({players.length + 1}): {user.name}{players.map((p) => ", " + p.name + " (" + p.status + ")")}</div>
        </div>}
        {panel === "board" && <div>
          <canvas ref={boardRef} width={320} height={220} className="w-full rounded-xl bg-white"
            onPointerMove={(e) => { if (e.buttons) { const r = e.currentTarget.getBoundingClientRect();
              drawStroke({ x1: e.clientX - r.left - e.movementX, y1: e.clientY - r.top - e.movementY, x2: e.clientX - r.left, y2: e.clientY - r.top, color: "#111" }); } }} />
          <div className="mt-2 flex gap-1">
            <button className={ghostCls} onClick={() => startMedia(false)}>🎥 Voice/Video dekat</button>
            <button className={ghostCls} onClick={() => startMedia(true)}>🖥️ Screen Sharing</button>
          </div>
          <p className="mt-1 text-xs text-slate-400">Video/voice aktif untuk avatar berdekatan ({nearby.length} orang dekat). Whiteboard tersinkron per ruangan.</p>
        </div>}
        {panel === "settings" && <div className="text-sm">
          <label>Kualitas grafis</label>
          <select className="mb-2 w-full rounded-xl bg-slate-800 px-3 py-2" value={quality}
            onChange={(e) => { setQuality(e.target.value); api("/profile", { method: "PUT", body: JSON.stringify({ graphics: e.target.value }) }, token).catch(() => {}); }}>
            {["Low", "Medium", "High", "Ultra 4K"].map((q) => <option key={q}>{q}</option>)}
          </select>
          <p>FPS: {fps} • Resolusi render mengikuti layar sampai 4K 3840×2160 pada Ultra.<br />
          Kontrol: WASD/panah jalan, Shift lari, Spasi lompat, seret kanan putar kamera 360°, roda mouse zoom.</p>
        </div>}
        {panel === "admin" && <div className="text-sm">
          <input className="mb-2 w-full rounded-xl bg-slate-800 px-3 py-2" type="password" placeholder="Password admin (jika bukan role Admin)" value={adminPw} onChange={(e) => setAdminPw(e.target.value)} />
          <input className="mb-2 w-full rounded-xl bg-slate-800 px-3 py-2" placeholder="Pengumuman baru" value={announceText} onChange={(e) => setAnnounceText(e.target.value)} />
          <button className={btnCls + " mb-2 w-full"} onClick={() => socketRef.current?.emit("admin", { action: "announce", text: announceText, password: adminPw })}>Kirim Pengumuman</button>
          <div>User online:</div>
          {players.map((p) => <div key={p.id} className="flex items-center justify-between py-1"><span>{p.name} • {p.room}</span>
            <button className={ghostCls} onClick={() => socketRef.current?.emit("admin", { action: "kick", targetId: p.id, password: adminPw })}>Kick</button></div>)}
        </div>}
      </div>
      {/* joystick + aksi */}
      <div className="absolute bottom-5 left-5 h-28 w-28 rounded-full bg-white/10 backdrop-blur"
        onPointerMove={(e) => { if (e.buttons) { const r = e.currentTarget.getBoundingClientRect();
          setJoy({ x: Math.max(-1, Math.min(1, (e.clientX - r.left - 56) / 44)), y: Math.max(-1, Math.min(1, (e.clientY - r.top - 56) / 44)) }); } }}
        onPointerUp={() => setJoy({ x: 0, y: 0 })} onPointerLeave={() => setJoy({ x: 0, y: 0 })}>
        <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/90" />
      </div>
      <div className="absolute bottom-36 left-5 flex gap-1">
        <button className={ghostCls} onClick={() => setSitting(!sitting)}>{sitting ? "Berdiri" : "🪑 Duduk"}</button>
        {[["wave", "👋"], ["clap", "👏"], ["thumbs", "👍"]].map(([k, label]) =>
          <button key={k} className={ghostCls} onClick={() => { setEmote(k); setTimeout(() => setEmote(""), 2500); }}>{label}</button>)}
      </div>
    </div>
  );
}
