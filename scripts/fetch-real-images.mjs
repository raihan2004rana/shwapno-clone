import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "images", "real");
fs.mkdirSync(OUT_DIR, { recursive: true });

const HEADERS = {
  "User-Agent": "ShwapnoEcommerceDemo/1.0 (https://example.com; educational demo)",
  Accept: "application/json",
};

const IMAGE_TARGETS = {
  // Products (existing 34)
  rice_miniket: ["Rice", "Basmati"],
  rice_nazir: ["Jasmine_rice", "Basmati"],
  oil_soya: ["Soybean_oil", "Cooking_oil", "Vegetable_oil"],
  oil_mustard: ["Mustard_oil", "Rapeseed_oil"],
  dal_masoor: ["Lentil", "Dal"],
  atta: ["Atta_(flour)", "Wheat_flour", "Flour"],
  sugar: ["Sugar", "White_sugar"],
  mango: ["Mango", "Alphonso_mango"],
  tomato: ["Tomato"],
  potato: ["Potato"],
  onion: ["Red_onion", "Onion"],
  spinach: ["Spinach"],
  hilsa: ["Ilish", "Hilsa"],
  rui: ["Rohu", "Carp"],
  beef: ["Beef", "Steak"],
  chicken: ["Chicken_as_food", "Poultry"],
  egg: ["Eggs_as_food", "Chicken_egg"],
  milk: ["Milk"],
  butter: ["Butter"],
  turmeric: ["Turmeric"],
  biryani: ["Biryani"],
  tea_black: ["Black_tea", "Assam_tea"],
  coffee: ["Instant_coffee", "Coffee"],
  honey: ["Honey"],
  juice: ["Orange_juice", "Juice"],
  noodles: ["Instant_noodles", "Ramen"],
  biscuit: ["Biscuit", "Cookie"],
  bread: ["Sliced_bread", "White_bread"],
  chips: ["Potato_chip"],
  icecream: ["Vanilla_ice_cream", "Ice_cream"],
  soap: ["Liquid_soap", "Soap"],
  detergent: ["Laundry_detergent", "Detergent"],
  frypan: ["Frying_pan"],
  diaper: ["Diaper", "Cloth_diaper"],

  // Extra authentic Shwapno supermarket items for 6-col carousels
  eggplant: ["Eggplant"],
  cauliflower: ["Cauliflower"],
  cucumber: ["Cucumber"],
  lime: ["Lime_(fruit)"],
  garlic: ["Garlic"],
  chili: ["Chili_pepper"],
  toothpaste: ["Toothpaste"],
  shampoo: ["Shampoo"],
  dishwash: ["Dishwashing_liquid"],
  deodorant: ["Deodorant"],
  soft_drink: ["Soft_drink"],
  snacks: ["Snack"],
  tea_cup: ["Tea"],

  // Wide Hero & Promo Banners (use high-res original/larger thumb)
  banner_hero_1: ["Supermarket", "Grocery_store"],
  banner_hero_2: ["Farmers%27_market", "Market_(place)"],
  banner_veg: ["Vegetable"],
  banner_meat: ["Butcher", "Meat"],
  banner_fish: ["Fish_market"],
  banner_spices: ["Spice"],
  banner_deals: ["Shopping_cart", "Shopping_basket"],
};

function upscaleThumb(url, targetWidth = 400) {
  if (!url) return url;
  return url.replace(/\/\d+px-/, `/${targetWidth}px-`);
}

async function fetchWikiThumb(topic, width) {
  const apiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${topic}`;
  const res = await fetch(apiUrl, { headers: HEADERS });
  if (!res.ok) return null;
  const data = await res.json();
  const src = data.thumbnail?.source || data.originalimage?.source;
  if (!src) return null;
  if (src.toLowerCase().endsWith(".svg")) return null;
  return upscaleThumb(src, width);
}

async function downloadBinary(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": HEADERS["User-Agent"] },
  });
  if (!res.ok) return null;
  const ct = res.headers.get("content-type") || "";
  if (!ct.startsWith("image/") || ct.includes("svg")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1500) return null;
  const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
  return { buf, ext, ct };
}

async function run() {
  const manifest = {};
  const entries = Object.entries(IMAGE_TARGETS);
  let ok = 0;
  let fail = [];

  for (const [key, topics] of entries) {
    const isBanner = key.startsWith("banner_");
    const width = isBanner ? 960 : 320;
    let saved = false;

    for (const topic of topics) {
      try {
        const thumbUrl = await fetchWikiThumb(topic, width);
        if (!thumbUrl) continue;
        // Try upscaled width first, then default 330px if rate-limited/missing
        let dl = await downloadBinary(thumbUrl);
        if (!dl) {
          const fallbackUrl = thumbUrl.replace(/\/\d+px-/, "/330px-");
          dl = await downloadBinary(fallbackUrl);
        }
        if (dl) {
          const fileName = `${key}.${dl.ext}`;
          const outPath = path.join(OUT_DIR, fileName);
          fs.writeFileSync(outPath, dl.buf);
          manifest[key] = {
            path: `/images/real/${fileName}`,
            file: fileName,
            mime: dl.ct.split(";")[0],
            bytes: dl.buf.length,
          };
          console.log(`OK  ${key.padEnd(16)} -> ${fileName} (${(dl.buf.length / 1024).toFixed(1)} KB)`);
          ok++;
          saved = true;
          break;
        }
      } catch (err) {
        // continue to fallback topic
      }
    }

    if (!saved) {
      console.log(`MISS ${key}`);
      fail.push(key);
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nDone! Downloaded ${ok}/${entries.length} real photos. Missing: ${fail.length}`, fail);
}

run();
