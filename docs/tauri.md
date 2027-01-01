# Build Desktop dengan Tauri
Prasyarat: Rust (rustup) dan WebView2 di Windows.
```bash
npm install -D @tauri-apps/cli
npx tauri init
# Application name: Virtual Office 3D
# Window title: Virtual Office 3D Online
# Web assets: ../client/dist
# Dev server URL: http://localhost:5173
npm run build
npx tauri build
```
Hasil installer .exe/.msi ada di src-tauri/target/release/bundle/.
Alternatif Electron: bungkus client/dist dengan BrowserWindow dan muat
file dist/index.html; server tetap online di Railway/Render.
