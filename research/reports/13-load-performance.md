# Load performance on other devices (2026-11-25)

Question from the owner: the game is one 33 MB HTML file. Is that optimal for loading on other devices, and what would make it load better?

## What the page is made of

Measured on today's build (all splices up to `gvpoker`):

| Part | Size |
|---|---|
| Whole page | 33.3 MB (20.4 MB gzipped) |
| Townsfolk bodies (`asset_mh_*`, base64 GLB) | 10.2 MB |
| Voice clips (`rasVoice`, base64 WebM in JSON) | 5.1 MB |
| Car fleet (`asset_cars4_*`, `agz_cars4_*`) | 5.0 MB |
| World data (`rasData`, JSON) | 2.6 MB |
| Street props (`asset_props2_*`) | 1.4 MB |
| Ground (`groundIn`) | 1.3 MB |
| Landmark models (`asset_lm*` and the other houses) | about 2.5 MB |
| All the game code | 1.8 MB |

Meshes are already meshopt-compressed and textures are already WebP (`12-deep-research-improvements.md`). What is left is how the bytes are packaged and when they are loaded, not the assets themselves.

## Where startup time goes

Profiled on an Apple M5 Pro. Playwright with the page served over local HTTP: ready after 5.6 s, DOMContentLoaded after 5.0 s.

| Self time | Function |
|---|---|
| 2.4 s | `lmsNear` (lmsquare.js) |
| 0.5 s | parsing the 33 MB HTML |
| 0.4 s | `onFirstUse` (shader compile) |
| 0.35 s | `pip` |
| about 0.2 s each | `buildWorld`, `probe`, `texSubImage2D`, the first frames |

- **`lmsNear` is a bug, not a cost.** For every candidate tree or prop point round the square it loops over all of `FX.recs` (about 8,300 buildings) to find the few ids in `LMS.keep`. Filtering those records once before the loop (`const keep=FX.recs.filter(r=>LMS.keep.includes(r.id))`) removes almost all of the 2.4 s, more than 40% of startup.
- **The CPU and network throttling could not be applied in this harness**, so the following are estimates.
  - A mid-range phone runs JS about 4–6 times slower: today's start would be about 20–30 s, and about 10–15 s after the `lmsNear` fix.
  - Network: the whole 20 MB (gzipped) arrives before anything runs. That is about 8 s on fast 4G (20 Mbit/s), 30 s or more on weak mobile, and 33 MB uncompressed where a host does not gzip.

## Is one file optimal?

For sharing (email it, open it offline) it is the simplest possible thing. For loading on other devices it is the worst case, for four reasons:

1. **Nothing can start until all 33 MB is in.** The HTML parser must read every inline `<script>` block, including 10 MB of townsfolk and 5 MB of voices nobody needs in the first minute.
2. **Base64 adds 33%** to every binary asset, and it costs a decode pass plus a second copy in memory. That is risky on iPhones, which kill tabs that use too much memory.
3. **No caching between versions.** Every change to any line of code re-downloads all 33 MB. Separate files keep the unchanged GLBs and voices cached.
4. **No parallel or prioritised download.** One file means one stream, with no way to fetch the world first.

## Recommendations, in order of value per effort

1. **Fix `lmsNear`** (a few lines, any time). About 2.4 s off every start here, about 10 s on phones. Also look at the other boot loops that call `pip` over all buildings (0.35 s).
2. **Ship as a folder, keep the single file as a build option.** `build.sh` would write `index.html` (code and world data) plus `assets/*.glb`, `assets/voice.bin` and similar files.
   - The `ASSETS` seam (`pipeline/assets.js`) already hides where assets come from. `ASSETS.load(name)` would `fetch('assets/'+name+'.glb')` instead of decoding a script tag, so almost no game code changes.
   - Real binary files have no base64 overhead and download in parallel. The host's gzip or Brotli handles text.
   - Free hosts that do all of this: GitHub Pages, Cloudflare Pages, Netlify.
3. **Load in priority order.** World data and code first (about 4–5 MB, about 2 MB gzipped), so you can drive within seconds.
   - Then cars and props.
   - Townsfolk bodies stream in afterwards; the instanced far figures already cover the gap.
   - Voice clips load on first use, by conversation or by mission.
   - Landmarks by distance.
4. **Cache for repeat visits.** A small service worker, or the Cache Storage API, keeps the assets so the second visit starts offline in a second or two. Version the file names (`mh_00.3f2a.glb`) so updates download only what changed.
5. **Cut the biggest asset.** The 37 townsfolk each carry a full mesh and texture (10 MB). Sharing base bodies and varying them by texture or morph (see report 12) is the largest remaining size cut, roughly 10 MB down to 3–4 MB.
6. **Weaker devices at runtime.**
   - Pick the quality tier from `navigator.deviceMemory` and `hardwareConcurrency` before the world is built. `perf2`/`slim` already have the tiers.
   - Load fewer townsfolk bodies on phones.
   - Use KTX2 (Basis) textures if GPU memory on phones turns out to be the limit; WebP is decoded to full RGBA on the GPU.

Items 2–4 are one piece of work, about a day: a `build.sh` flag, the `ASSETS` fetch path, deferred voice loading, and a service worker. Item 1 is minutes.

## How it was measured

`scratchpad/perf/boot.mjs`: Playwright plus the CDP profiler, the page served by `python3 -m http.server`, self time summed per function from navigation to 5 s after the loader hides. The block sizes come from the built page's `<script id=...>` lengths.

## Split build: how to use

Recommendations 2–4 are done as a post-build step, `pipeline/split.py`, so `build.sh` and the single file are unchanged.

```sh
sh pipeline/build.sh /tmp/one.html                 # the single file, as before (offline, double-click, email)
python3 pipeline/split.py /tmp/one.html /tmp/site  # the folder: index.html, sw.js, assets/<id>.<hash>.<ext>
python3 -m http.server 8000 -d /tmp/site           # then open http://localhost:8000/
```

- **Hosting only.** Chrome refuses `fetch()` from `file://`, so the folder must be served over http(s): GitHub Pages, Cloudflare Pages, Netlify or `python3 -m http.server`. Upload the whole folder. To play offline or share one file, use the single-file build.
- **Re-splitting into the same folder** removes asset files the new build no longer names. Unchanged assets keep their hashed names, so a returning visitor downloads only what changed.
- **What loads when.**
  - Before the game script runs, the bootstrap in `index.html` (`pipeline/split.js`) fetches `rasData` and the cars4 fleet geometry, the only blocks read synchronously while the module runs. It puts them back as the same `<script id>` blocks, so their readers are unchanged. The progress bar shows these bytes.
  - Once the world is up, the JSON packs (`rasHurt`, `rasAnim`, `gvpVoice`, `rasCarSnd`, then `rasVoice`) are fetched one by one and inserted as they arrive. Their readers look for the block again on the next call.
  - Everything else (townsfolk, landmarks, props, ground maps, texture atlas, car textures and close-up versions, clothes, animals) is fetched by `ASSETS` on first use. `ASSETS.has()` answers from the file list, so the landmarks still replace their footprints while the world is built.
- **Service worker** (`sw.js`, http(s) only). Cache-first for `assets/` and the pinned jsdelivr modules, network-first for the page. On the first visit the bootstrap waits up to 3 s for the worker to take control, so the assets fetched afterwards are cached. The second visit loads from the cache and also works with no network.
- **A new data block** with no known reader makes `split.py` stop with `unclassified block <id>`. Add it to `BOOT` if its reader runs synchronously at boot, to `LATE` if it is JSON whose reader retries, or read it through `ASSETS.bytes`/`ASSETS.src` so it is fetched on first use.
- **Test:** `node work/test_split.mjs /tmp/site` serves the folder, checks the cold, warm and offline loads, the late townsfolk, voices and `gvpVoice`.

### Measured (2026-11-25)

Single file against split, from the same build. Headless Chrome on Metal (M5 Pro), cold cache, served by a small Node server that gzips html/json/js like a host and shares one throttled link across all requests with 40 ms per request. The three.js CDN is not throttled and not counted. Timings come from the page's clock. *First frame* means the boot screen is gone and the world is drawn. *Playable* means ten frames in a row under 50 ms after that. Transfer is bytes on the wire.

| Link | Build | First frame | Playable | Before first frame | Total |
|---|---|---|---|---|---|
| unthrottled | single | 2.8 s | 3.7 s | 30.1 MB | 30.1 MB |
| unthrottled | split | 3.0 s | 3.9 s | 12.1 MB | 33.4 MB, all in by 3.7 s |
| 20 Mbit/s | single | 14.7 s | 15.6 s | 30.1 MB | 30.1 MB |
| 20 Mbit/s | split | 3.8 s | 4.3 s | 6.8 MB | 33.4 MB, all in by 14.4 s |
| 5 Mbit/s | single | 50.9 s | 51.9 s | 30.1 MB | 30.1 MB |
| 5 Mbit/s | split | 7.6 s | 7.9 s | 4.7 MB | 33.4 MB, all in by 53 s |
| 5 Mbit/s | split, second visit | 3.9 s | 5.0 s | 0.8 MB (the page only) | 0.8 MB |

- **The boot path** is `index.html` (1.9 MB, 0.78 MB gzipped), `rasData` (2.6 MB, 1.06 MB gzipped) and the cars4 geometry (1.3 MB). The rest of what arrives before the first frame is what the world build asks `ASSETS` for: landmarks, ground maps, the atlas and car textures.
- **Unthrottled, split is about 0.1 s slower.** That is the first-visit wait for the service worker plus the extra requests. On any real link it is far ahead.
- **Total transfer is about 10% higher** (33.4 MB against 30.1 MB): the binary GLBs are not gzipped by the host, while gzip squeezes base64 back to about its binary size. Townsfolk and the 12.8 MB (gzipped) voice pack arrive while you already drive.
