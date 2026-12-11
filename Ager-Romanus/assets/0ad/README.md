# 0 A.D. civilian art

**Wildfire Games and contributors · CC BY-SA 3.0.**
[Licence](https://creativecommons.org/licenses/by-sa/3.0/) · [Wildfire Games](https://wildfiregames.com/) · [0 A.D.](https://play0ad.com/)

Roman, Hellenic, Punic, Gallic and Iberian civilian buildings and Mediterranean, North African, Aegean and Alpine ground
textures, taken from the 0 A.D. repository at commit `14b258b1026030c3c44e49e092a2771f3bff5245` and adapted for this
game. The full notice, with what was changed, is `docs/licenses/0ad-art.txt`. The adapted art stays under
CC BY-SA 3.0; the converter and renderer code around it are MIT. No 0 A.D. program code is used.

## Files

- `originals/`: the unmodified upstream meshes, textures, actor and terrain files, with the upstream licence notices.
- `source-manifest.json`: upstream paths, pinned source URLs and hashes of the originals.
- `dependencies.json`: which upstream files each building needs, and what was kept, rendered or left out. Farm
  props, plants and faction or destruction props are left out.
- `converted/models.json`: the meshes as indexed buffers (position, normal, two UV sets), transforms baked in.
- `converted/*.png`: the Roman building atlas, baked ambient-occlusion maps and legacy terrain maps.
- `converted/*.webp`: regional building atlases and ground textures. `regional-art.json` selects their pinned sources.
- `converted/pack.js`: the same data as a module the build embeds in the game file.
- `converted/previews.js`: thumbnails rendered from the converted models (derived art, CC BY-SA 3.0).
- `conversion.json`, `preview-conversion.json`: conversion parameters and hashes of the results.

## Rebuild

From the project root, with the npm dependencies and Python Pillow installed:

```sh
python3 tools/import-0ad-art.py     # fetches the pinned originals; AGER_0AD_CACHE may point at a local copy
node tools/convert-0ad-art.mjs
python3 tools/audit-0ad-art.py
node tools/serve.mjs &              # the preview renderer needs the game served on port 4173
node tools/render-0ad-previews.mjs
node --test tests/imported-art.test.js
node tests/imported-art.browser.mjs
```

The game needs none of this at run time: the converted art is embedded in the build.
