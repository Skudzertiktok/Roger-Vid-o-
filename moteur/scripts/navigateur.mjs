// Navigateur sans écran pour le rendu 3D (Edge ou Chrome), sous Windows, Linux ou Mac.
// CHROME_PATH (chemin complet de l'exécutable) passe avant les emplacements habituels.
import fs from "node:fs";

const CHEMINS = [
  process.env.CHROME_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

export function navigateur() {
  const executablePath = CHEMINS.find(p => p && fs.existsSync(p));
  if (!executablePath) throw new Error("Aucun navigateur trouvé : installe Chrome ou Edge, ou donne le chemin de l'exécutable dans la variable CHROME_PATH.");
  const args = [];
  if (process.platform === "win32") args.push("--use-angle=d3d11");                                  // carte graphique par Direct3D
  if (process.platform === "linux") args.push("--use-angle=swiftshader", "--enable-unsafe-swiftshader"); // serveur sans carte graphique : WebGL par le processeur
  if (process.getuid?.() === 0) args.push("--no-sandbox");                                           // Chrome refuse de tourner en root sans cette option
  return { executablePath, args };
}
