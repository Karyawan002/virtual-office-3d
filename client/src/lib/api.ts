// client/src/lib/api.ts
import { createClient } from "@supabase/supabase-js";

export const SERVER_URL = localStorage.getItem("vo-server-url") || import.meta.env.VITE_SERVER_URL || "http://localhost:4000";
export const CLAUDE_OAUTH_URL = import.meta.env.VITE_CLAUDE_OAUTH_URL || "";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export type Role = "Admin" | "Manager" | "Karyawan" | "Tamu";
export interface AvatarConfig { skin: string; hair: string; shirt: string; accessory: string }
export interface User {
  id: string; email: string; name: string; role: Role; jabatan: string;
  avatar: AvatarConfig; graphics: string; lastRoom: string; photo: string;
  status: string; emailVerified: boolean; claudeLinked: boolean;
}
export interface Player {
  id: string; userId: string; name: string; jabatan: string; role: Role;
  avatar: AvatarConfig; status: string; room: string;
  position: [number, number, number]; rotation: number; emote: string; sitting: boolean;
}

export async function api<T = any>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(SERVER_URL + path, {
    ...options,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}
