// Build satu file HTML untuk APK: JS+CSS inline, tanpa ES module,
// supaya jalan di WebView Android lama (file:// memblokir module).
import { build } from "../node_modules/esbuild/lib/main.js";
import fs from "node:fs";
await build({
  entryPoints: ["client/src/main.tsx"], bundle: true, format: "iife",
  target: ["es2017"], minify: true, outfile: "/tmp/vo-app.js",
  define: { "process.env.NODE_ENV": '"production"', global: "window", "import.meta.env": "__VO_ENV__" },
  loader: { ".css": "css" }, banner: { js: "var __VO_ENV__={};" },
});
const js = fs.readFileSync("/tmp/vo-app.js", "utf8");
const cssFile = fs.readdirSync("client/dist/assets").find(f => f.endsWith(".css"));
const css = cssFile ? fs.readFileSync("client/dist/assets/" + cssFile, "utf8") : "";
const html = `<!doctype html><html lang="id"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
<title>Virtual Office 3D Online</title><style>${css}</style></head>
<body><div id="root"></div>
<script>window.onerror=function(m,s,l){var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#fff;color:#b91c1c;padding:24px;font-family:sans-serif;z-index:9999;white-space:pre-wrap';d.textContent='Maaf, aplikasi gagal dimuat di HP ini.\\n\\n'+m+' (baris '+l+')\\n\\nKirim screenshot ini ke Davina.';document.body.appendChild(d);};</script>
<script>${js.replace(/<\/script>/g, "<\\/script>")}</script></body></html>`;
fs.rmSync("android/app/src/main/assets", { recursive: true, force: true }); fs.mkdirSync("android/app/src/main/assets", { recursive: true });
fs.writeFileSync("android/app/src/main/assets/index.html", html);
console.log("single html", html.length);
