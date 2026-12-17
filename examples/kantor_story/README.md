# Kantor story (office example)

Card-character office short, 10 s / 300 f / 1080×1920: Bos walks in and dumps a
folder pile on Raka's desk ("TUGAS TAMBAHAN!" pop board), Dimas games on his
phone the whole time, the wall clock races to 17:00 ("17.00 PULANG!") and Sinta
walks out fast while Raka stays sagging at his desk.

Stills (540×960 proof):
```
npx remotion still examples/kantor_story/index.ts KantorStory out/kantor-30.png  --frame=30  --scale=0.5 --gl=swangle --timeout=120000
npx remotion still examples/kantor_story/index.ts KantorStory out/kantor-90.png  --frame=90  --scale=0.5 --gl=swangle --timeout=120000
npx remotion still examples/kantor_story/index.ts KantorStory out/kantor-170.png --frame=170 --scale=0.5 --gl=swangle --timeout=120000
npx remotion still examples/kantor_story/index.ts KantorStory out/kantor-245.png --frame=245 --scale=0.5 --gl=swangle --timeout=120000
```
Checks (no render): `npx esbuild examples/kantor_story/checks.ts --bundle --platform=node --outfile=out/kantor-checks.cjs && node out/kantor-checks.cjs`

Full render goes to GitHub Actions in parallel frame chunks — see
`github-workflow-kantor.yml` in this folder (copy to `.github/workflows/` in the
render repo; the VM is too weak for a full Remotion render).
