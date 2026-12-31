import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import esbuild from "esbuild";

const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, ".standalone-tmp");
const REAL_IMG_DIR = path.join(ROOT, "public", "images", "real");
fs.mkdirSync(TMP_DIR, { recursive: true });

const FIREBASE_BLOCK = `<script>
  // =========================================================================
  // FIREBASE CLOUD SYNC CONFIGURATION (DEMO TEMPLATE)
  // =========================================================================
  // Replace these demo placeholders with your real Firebase Web App config
  // from Firebase Console -> Project Settings -> Your Apps -> Web App.
  // Supported modes: "firestore" (Cloud Firestore REST) or "rtdb" (Realtime DB).
  //
  // While demo placeholders are present (DEMO_API_KEY / demo-shwapno), the app
  // runs 100% offline using localStorage + embedded demo data with zero network
  // requests and zero console errors.
  //
  // Once real credentials are provided, live sync auto-activates across both
  // User Panel and Admin Panel, auto-seeds empty collections, and syncs
  // catalog, orders, reviews, announcements, and careers in real time.
  window.__FIREBASE_CONFIG__ = {
    enabled: true,
    mode: "firestore", // "firestore" | "rtdb"
    apiKey: "DEMO_API_KEY",
    authDomain: "demo-shwapno.firebaseapp.com",
    databaseURL: "https://demo-shwapno-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "demo-shwapno",
    storageBucket: "demo-shwapno.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:demo000000000000",
    collectionPrefix: "shwapno_v1"
  };
</script>`;

console.log("1) Embedding real photographs from public/images/real/...");
const realImages = {};
let imgBytes = 0;
for (const file of fs.readdirSync(REAL_IMG_DIR)) {
  if (!/\.(jpg|jpeg|png|webp|svg)$/i.test(file)) continue;
  const full = path.join(REAL_IMG_DIR, file);
  const buf = fs.readFileSync(full);
  imgBytes += buf.length;
  const key = file.replace(/\.(jpg|jpeg|png|webp|svg)$/i, "");
  const mime = file.endsWith(".png")
    ? "image/png"
    : file.endsWith(".webp")
    ? "image/webp"
    : file.endsWith(".svg")
    ? "image/svg+xml"
    : "image/jpeg";
  realImages[key] = `data:${mime};base64,${buf.toString("base64")}`;
}
console.log(`   -> Embedded ${Object.keys(realImages).length} real photos (${(imgBytes / 1024).toFixed(1)} KB raw)`);

const REAL_IMAGES_SCRIPT = `<script>window.__REAL_IMAGES__ = ${JSON.stringify(realImages)};</script>`;

console.log("2) Compiling Tailwind CSS...");
const cssOut = path.join(TMP_DIR, "styles.css");
execSync(
  `npx.cmd tailwindcss -i "${path.join(ROOT, "src/app/globals.css")}" -o "${cssOut}" --minify`,
  { stdio: "inherit" }
);
const compiledCss = fs.readFileSync(cssOut, "utf8");

function buildHtml(entryRel, outFolder, outFile, title) {
  console.log(`3) Bundling ${outFile}...`);
  const result = esbuild.buildSync({
    entryPoints: [path.join(ROOT, entryRel)],
    bundle: true,
    minify: true,
    format: "iife",
    target: ["es2019"],
    platform: "browser",
    write: false,
    jsx: "automatic",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    alias: {
      "@": path.join(ROOT, "src"),
    },
  });

  const jsCode = result.outputFiles[0].text.replace(/<\/script>/gi, "<\\/script>");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  ${realImages.shwapno_logo ? `<link rel="icon" type="image/png" href="${realImages.shwapno_logo}" />` : ""}
  ${FIREBASE_BLOCK}
  <style>${compiledCss}</style>
</head>
<body>
  <div id="root"></div>
  ${REAL_IMAGES_SCRIPT}
  <script>${jsCode}</script>
</body>
</html>`;

  const dir = path.join(ROOT, outFolder);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, outFile);
  fs.writeFileSync(target, html, "utf8");
  const sizeKb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
  console.log(`   -> Wrote ${target} (${sizeKb} KB)`);
}

buildHtml(
  "src/standalone/user-entry.tsx",
  "User-Panel",
  "Shwapno-User-Panel.html",
  "Shwapno — Online Supermarket & Grocery Store (Offline-Ready)"
);

buildHtml(
  "src/standalone/admin-entry.tsx",
  "Admin-Panel",
  "Shwapno-Admin-Panel.html",
  "Shwapno — Admin & POS Command Center (Offline-Ready)"
);

fs.rmSync(TMP_DIR, { recursive: true, force: true });
console.log("Done! Both standalone offline HTML exports with REAL photos are ready.");
