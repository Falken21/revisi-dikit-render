// Downloads the free CC0 assets the pirate ship example uses (Poly Haven, https://polyhaven.com, licence CC0) into public/.
// They are not shipped inside the kit: run this once after `npm install`.
//   node scripts/fetch_assets.mjs            (skips files that are already there)
//   node scripts/fetch_assets.mjs --help
// Total download: about 20 MB (three 2k HDRI skies + one 1k cloth texture set).
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const PH = "https://dl.polyhaven.org/file/ph-assets";
const tex = (name, kind, as) => ({ url: `${PH}/Textures/jpg/1k/${name}/${name}_${kind}_1k.jpg`, to: `tex/${name}_${as}_1k.jpg` });
const tex2 = (name, kind, as) => ({ url: `${PH}/Textures/jpg/2k/${name}/${name}_${kind}_2k.jpg`, to: `tex/${name}_${as}_2k.jpg` });
const set2 = (name) => [tex2(name, "diff", "col"), tex2(name, "nor_gl", "nor"), tex2(name, "rough", "rough")];
const sky = (name) => ({ url: `${PH}/HDRIs/hdr/2k/${name}_2k.hdr`, to: `sky/${name}_2k.hdr` });

/** what the example needs: the sail weave (normal map) and the three skies (afternoon, night, dawn) */
const ASSETS = [
  tex("rough_linen", "diff", "col"), tex("rough_linen", "nor_gl", "nor"), tex("rough_linen", "rough", "rough"),
  // kantor_realistis: photo PBR wood floor, plaster wall, worn desk wood (all CC0)
  tex("wood_floor", "diff", "col"), tex("wood_floor", "nor_gl", "nor"), tex("wood_floor", "rough", "rough"),
  tex("painted_plaster_wall", "diff", "col"), tex("painted_plaster_wall", "nor_gl", "nor"), tex("painted_plaster_wall", "rough", "rough"),
  tex("wood_table_worn", "diff", "col"), tex("wood_table_worn", "nor_gl", "nor"), tex("wood_table_worn", "rough", "rough"),
  // kantor_realistis v2 upgrade: 2k photo PBR (floor, bright beige wall, oak desk,
  // carpet, chair leather, linen fabric) — all CC0
  ...set2("wood_floor"), ...set2("beige_wall_001"), ...set2("oak_veneer_01"),
  ...set2("wood_table_worn"), ...set2("dirty_carpet"), ...set2("leather_white"), ...set2("rough_linen"),
  sky("kloppenheim_06_puresky"), sky("rogland_moonlit_night"), sky("spruit_sunrise"),
];

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`fetch_assets.mjs: downloads ${ASSETS.length} CC0 files from Poly Haven into public/\n` + ASSETS.map((a) => `  ${a.to}  <-  ${a.url}`).join("\n"));
  process.exit(0);
}

const exists = async (p) => { try { return (await stat(p)).size > 0; } catch { return false; } };
let failed = 0;
for (const a of ASSETS) {
  const dest = join(ROOT, a.to);
  if (await exists(dest)) { console.log(`ok (already there)  ${a.to}`); continue; }
  try {
    const r = await fetch(a.url); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer()); await mkdir(dirname(dest), { recursive: true }); await writeFile(dest, buf);
    console.log(`downloaded  ${a.to}  (${(buf.length / 1e6).toFixed(1)} MB)`);
  } catch (e) { failed++; console.log(`FAILED  ${a.to}  ${e.message}  (download it by hand from ${a.url})`); }
}
process.exit(failed ? 1 : 0);
