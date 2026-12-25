# ColorOS Large-Icon Color Extraction, Texture Compositing, and DesktopGo Comparison

Analysis date: 2026-11-02. Target: this machine's `OplusLauncher.apk` 17.3.12. This document is based on REA/JADX static decompilation, the raw PNG data inside the APK, and necessary DEX instruction checks; the Launcher, emulator, or DesktopGo were not run, and no screenshot testing was used.

## 1. Core conclusions

The fallback background for ordinary ColorOS large app icons is composed of a **two-dimensional grayscale texture corresponding to the size, plus a dominant-color overlay at 178/255 opacity**, followed by the centered app icon on top. This explains the soft brightness variation in the background.

This fallback chain is neither a single solid color nor a blurred copy of the original image stretched over the background. The brightness distribution is stored in three PNGs inside the APK and is not regenerated per app. The dominant color sets the hue, while the base image retains about 30.2% of the spatial brightness variation.

But this conclusion must not be generalized to every large icon: dedicated large-icon assets, user-selected icon packs, third-party themes, monochrome themes, and dark-mode redraws have independent branches. Some branches do use `GradientDrawable` to generate linear gradients, and some use fully opaque solid-color backgrounds.

Before the change, DesktopGo had only a dominant-color fill layer, without these three textures and the corresponding compositing steps; its color-extraction algorithm also differed from ColorOS. On 2026-11-02, the ordinary fallback path was implemented for color, with the specific implementation, verification, and compatibility differences recorded in Section 11.

## 2. Analysis object and reproducible evidence

| Item               | Value                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| APK                | `D:/Project/other/ColorOS-AVD/work/rom-root/system_ext/priv-app/OplusLauncher/OplusLauncher.apk` |
| Package / version        | `com.android.launcher` / `17.3.12`, versionCode `170030012`                                      |
| APK SHA-256        | `4a91e6e1e25efd0486095a658ca71ecf8e5cd50422232e02d35ee93f3decf828`                               |
| Tool               | REA CLI `6.8.0`, JADX headless MCP JAR `0.7.1`, Java `24.0.2`                                    |
| Package scale           | 19,803 top-level classes, 5,862 resource entries                                                                |
| This round's REA output      | 56 complete Evidence JSON files, plus the fetched method sources saved separately                                                    |
| DesktopGo comparison version | `3889dd1be04c0285f73a10a6e008bf2c23d60dae`                                                       |

This session did not connect to the REA MCP; the installed public REA CLI completed the analysis without modifying client registration configuration.

Evidence directory: `D:/Project/other/ColorOS-AVD/work/rea-large-icon-20261102`.

- [Complete evidence index](D:/Project/other/ColorOS-AVD/work/rea-large-icon-20261102/evidence-index.json): records each Evidence ID, parameters, APK hash, and source availability.
- [Texture data statistics](D:/Project/other/ColorOS-AVD/work/rea-large-icon-20261102/texture-analysis.json): directly parses the PNGs inside the APK, recording dimensions, grayscale ranges, two-dimensional samples, and file hashes.
- [DEX arithmetic check](D:/Project/other/ColorOS-AVD/work/rea-large-icon-20261102/dominant-color-dex-arithmetic.txt): supplements verification of the floating-point division and neighborhood loops that JADX decompilation can obscure.
- `query.ps1`, `analyze-textures.py`, and `dex-math.py` in the directory preserve the evidence-gathering steps. PNG and DEX parsing are supplementary static evidence from ordinary tools and are not presented as REA Evidence.

## 3. Call chain from large-icon loading to fallback background

The key chain located is as follows; the symbols `vr.m` and `vr.b` are obfuscated class names in this APK, and method responsibilities come from method bodies and log strings.

```text
vr.m.n0(context, morphIconInfo)      // loadMorphUxIcon
  ├─ Select a dedicated-asset loader by theme, icon pack, and edit state
  └─ Ordinary app gets no result from dedicated assets
       vr.m.s(context, info)       // createMorphCoverup
         ├─ D → k → j             // Obtain icon, compress, transparent-edge handling
         ├─ vr.m.q(...)           // createCoverupBgDrawable
         │    ├─ Select ux_icon_mt_layer_<span>.png
         │    ├─ Scale the texture and draw it into an ARGB_8888 bitmap
         │    ├─ vr.m.l(drawable)  // compressBeforeGetColor
         │    ├─ vr.b.a(bitmap)    // getDominantColor
         │    └─ drawColor(0xB2000000 | (color & 0x00FFFFFF))
         ├─ Generate the centered foreground bitmap
         └─ q.b → q.a → UxMorphAdaptiveIconDrawable
              Draw background first, then foreground, clipped uniformly by the shape path
```

`vr.m.D` preferentially reads the Activity icon, then the Application icon, and finally uses the supplied fallback bitmap. The generic fallback does not mean only the background layer of an Android AdaptiveIconDrawable is read; the icon drawable actually drawn is passed for color extraction.

`vr.m.s` generates foreground and background separately. Its layout constants include `0.74` for the short side of wide sizes and `0.49` for the height of 2×2 sizes, drawn centered; this differs from DesktopGo's `object-contain` of the original image onto the entire surface. The JADX output for this method has duplicate control flow, and this document treats only these two constants and the separate foreground compositing as static observations, not as the final screen size for every theme or device.

## 4. The true source of brightness variation: three grayscale PNGs

`vr.m.q` explicitly selects the following resources by span, then scales them to the actual target size given by `vr.m.P(iconFormat)`.

| Desktop span | APK member                                           | Original pixel dimensions | Grayscale range | Number of distinct grayscale values |
| -------- | -------------------------------------------------- | ------------ | -------- | -------------- |
| 1×2      | `res/drawable-xxxhdpi-v4/ux_icon_mt_layer_1x2.png` | 240×820      | 166–255  | 90             |
| 2×1      | `res/drawable-xxxhdpi-v4/ux_icon_mt_layer_2x1.png` | 820×240      | 166–248  | 83             |
| 2×2      | `res/drawable-xxxhdpi-v4/ux_icon_mt_layer_2x2.png` | 704×704      | 166–255  | 90             |

All three resources are **8-bit, fully opaque grayscale PNGs**, not highlight masks with transparency. Their original dimensions are also not the final desktop display sizes.

`vr.m.P` preferentially uses the valid width and height from `iconFormat`; without valid values, the three spans fall back to internal canvas sizes of `108×288`, `288×108`, and `288×288`. This fallback value is directly proven by the smali in `q.<clinit>` and must not be treated as a fixed dp value or actual device pixel count.

The following are grayscale samples from the 2×2 resource at horizontal and vertical positions of 0%, 25%, 50%, 75%, and 100%, with rows top to bottom and columns left to right:

| Y / X |  0% | 25% | 50% | 75% | 100% |
| ----- | --: | --: | --: | --: | ---: |
| 0%    | 220 | 253 | 242 | 192 |  166 |
| 25%   | 212 | 246 | 234 | 188 |  166 |
| 50%   | 180 | 199 | 194 | 173 |  166 |
| 75%   | 166 | 177 | 194 | 190 |  170 |
| 100%  | 167 | 188 | 220 | 212 |  177 |

Multiple grayscale values appear in the same row, and middle columns first darken then brighten, so this cannot accurately be equated with an ordinary top-to-bottom linear gradient. Each span has its own base image, and 1×2 and 2×1 must not be assumed to be a simple rotation of the same texture.

Resource SHA-256:

```text
1x2 60e6dacc74a7bba70ce404f3d71113fbdb869b4f5b87d79fc58f1e96d32cea32
2x1 a2783fe013876cbdaa5cf1b9377a67ca5ae088b5caaaec6c842d5c9bf854a908
2x2 9b6f64432e7ae29df81548a62839023714cd0145c165b1ddec05370b701f7dd8
```

## 5. How the dominant color composites with the base image

`vr.m.q` first draws the texture, then executes:

```java
int primaryColor = b.a(l(drawable));
int alphaFgColor = (primaryColor & 0x00FFFFFF) | 0xB2000000;
canvas.drawColor(alphaFgColor);
```

The signed constant `-1308622848` in the decompilation corresponds to `0xB2000000`. The alpha is `178 / 255 ≈ 69.804%`, not exactly 70%.

Under the default source-over compositing relationship, each color channel can approximately be written as:

```text
Background(x, y) ≈ (178/255) × dominant color + (77/255) × texture grayscale(x, y)
```

The base image is fully opaque, so the composited background is also fully opaque. This process must not be implemented as "the whole icon has opacity=0.7"; that would bleed the wallpaper through, whereas ColorOS bleeds grayscale texture here.

Using the grayscale ranges for 1×2 / 2×2 as examples, ignoring integer rounding and scaling-interpolation differences:

| Extracted dominant color | Approximate composited range        | Explanation                                           |
| ---------- | ------------------------- | ---------------------------------------------- |
| `#000000`  | `#323232` to `#4D4D4D`    | The ordinary fallback branch produces dark gray with brightness variation rather than a solid block of pure black |
| `#FFFFFF`  | `#E4E4E4` to `#FFFFFF`    | White still retains soft shadow layers                     |
| `#FF0000`  | Approximately `#E43232` to `#FF4D4D` | Keeps the red tendency while producing brightness variation and lowering saturation     |

The final color difference here does not come from HSV adjustment; it comes from layering the grayscale base image with a semi-transparent dominant color. HSV saturation computation is used for the dominant-color selection scoring below.

## 6. ColorOS dominant-color algorithm

### 6.1 Sampling

`vr.m.l` first draws the drawable into a bitmap; inputs over 60px are shrunk to a maximum edge of 60px, and inputs of 60×60 or smaller are used directly. This differs from DesktopGo's pre-change 32px sampling.

### 6.2 Excluding pixels with large local color variation

`vr.b.a` checks, for each non-transparent pixel, the neighborhood at X/Y offsets `-3…3`, i.e. a 7×7 range:

- Skip the center pixel, out-of-bounds neighbors, and fully transparent neighbors.
- When the squared RGB distance between the two points is `< 1936` (distance `< 44`), count it as similar.
- When the number of valid neighbors is non-zero and the similar ratio is `< 0.85`, the center pixel does not participate in color extraction.
- When there are no valid neighbors, the center pixel is not excluded solely for that reason.

This reduces the influence of color boundaries and fine detail on the extraction result. It checks only local neighborhoods, with no analysis of whole-image connected regions or semantic foreground segmentation.

### 6.3 Coarse quantization, saturation, and scoring

Retained pixels' RGB channels are bucketed in steps of 64: `floor(channel / 64) × 64`, with 4 levels per channel and at most 64 color buckets. Each bucket accumulates the actual RGB, pixel count, and saturation.

```text
S(pixel) = maxRGB > 0 ? (maxRGB - minRGB) / maxRGB : 0
score(bucket) = (1 + 0.15 × averageS) × ln(pixelCount + 1)
```

The highest-scoring bucket is selected, and the arithmetic mean of the actual RGB in that bucket is output, truncated when converting to integers. It does not directly output the quantized bucket's 0/64/128/192 color values, nor does it only select the bucket with the most pixels. At equal counts, a more saturated bucket receives at most 15% extra weight.

Non-transparent pixels participate by count here, without DesktopGo's alpha weighting. Black, white, and gray are not uniformly excluded.

When the `bitmap` is null or recycled, black is returned; when there is no valid winning bucket or computation throws, the code falls back to `WallpaperColors.fromBitmap(bitmap).getPrimaryColor().toArgb()`. This handles the icon bitmap passed in and does not mean the current desktop wallpaper is read for coloring.

### 6.4 Decompilation-error checks

JADX shows `(iMax - iMin) / iMax` at the saturation point, which looks like integer division, and the neighborhood loop also has duplicate code. Copying that Java directly would produce errors.

The original instructions in APK `classes7.dex` were additionally checked for `Lvr/b;->a(Landroid/graphics/Bitmap;)I`:

- `code_item` file offset `0xc0c74`.
- Instruction code-unit offsets `0x016b`/`0x016c` are `int-to-float`, and `0x016d` is `div-float/2addr`: saturation is indeed computed as float.
- `0x00f2…0x00f5` verifies the neighborhood similarity ratio uses float division and `0.85f`.
- The `0x01c5` constant is `0.15f`; `0x01ca` calls `androidx.compose.ui.platform.j0.a(FFFF)F`.
- REA's independent decompilation of that helper confirms the formula `((a × b) + c) × d`, from which the scoring formula above is restored.

The DEX SHA-256 for this supplementary evidence is `23360828ad95937ce7754ff4518042b223dc135a0a308c2bb6549ff712de9091`. This supplementary evidence avoids treating a decompiler type-display error as the actual algorithm.

## 7. Different theme and asset branches

### 7.1 Ordinary fallback background `vr.m.q`

This function always first tries to draw the size-appropriate grayscale base image, then overlays colors in the following order:

| Condition                                                            | Overlay color                    | Effect on the texture                              |
| --------------------------------------------------------------- | --------------------------- | ----------------------------------------- |
| `m0`: theme=3 and the default-theme condition holds                                | `G(context, iconConfig)[0]` | Uses the theme color; this function does not uniformly change it to `0xB2` alpha |
| `j0`: theme=7 and the default-theme condition holds                                | Opaque `#0F0F0F`            | Completely covers the texture                              |
| `l0`: theme=2, darkModeIcon enabled, and alwaysNight or the night condition holds | Opaque `#151515`            | Completely covers the texture                              |
| Other ordinary branches                                                    | Dominant color with `0xB2` alpha     | Retains about 30.2% of the grayscale texture                     |

Therefore it cannot be claimed that "all dark large icons in ColorOS follow a dominant-color gradient."

### 7.2 Dedicated assets and genuine linear gradients

`vr.m.n0` also selects the following loaders by configuration:

- `morphicon.g`: the user-edited selected icon-pack resource, reading `<drawable>_<spanX>x<spanY>`.
- `morphicon.j`: icon-pack mapping and the corresponding span resource.
- `morphicon.t`: dedicated icons for third-party themes, or the generic theme background `morph_bg_<spanX>x<spanY>.png`.
- `morphicon.n`: monochrome icon assets and theme colors.
- `morphicon.e / r`: built-in/local assets and the waiting/retry branches for downloaded assets.

These branches may directly use designed color images that already contain gradients and highlights, and such effects must not be attributed to the dominant-color algorithm.

The built-in asset loader `morphicon.e.a → e.b` explicitly calls `vr.m.n` for dark redraws, passing `#383838` and `#151515`. `vr.m.n` sets `GradientDrawable`'s `gradientType=0`, calls `setColors` for two or more colors, and `setColor` for a single color. This is genuinely a linear gradient; the function does not explicitly set a direction, and this document does not guess a fixed custom angle as an APK-fixed default.

The feature-large-icon branch of `n0` may also use a dark gradient, `#0F0F0F`, `#262C40 → #181C29`, `#F5F6F7`, or dedicated background assets. These belong to neighboring branches and must not be conflated with the ordinary `createMorphCoverup → q` rules.

## 8. Differences from DesktopGo's pre-change implementation

| Stage     | ColorOS ordinary fallback path                                       | DesktopGo pre-change implementation                       |
| -------- | ---------------------------------------------------------- | ------------------------------------------ |
| Input     | System Activity/Application drawable, with compression and transparent-edge handling chain | The already-fetched flat `icon_base64` image            |
| Sampling | Maximum-edge target 60px                                            | Maximum edge 32px                                |
| Transparency filtering | Excludes alpha=0; retained pixels are not alpha-weighted                      | Excludes alpha<32, and the rest are alpha-weighted           |
| Spatial information | 7×7 neighborhood, squared distance<1936, similarity ratio≥0.85                     | No neighborhood check; accumulates colors over the whole image               |
| Bucketing     | 4 levels per channel, at most 64 buckets                                    | 16 levels per channel, at most 4096 buckets                 |
| Winning score | `ln(n+1) × (1+0.15×average saturation)`                            | Largest alpha total weight                           |
| Output dominant color | Arithmetic mean of actual RGB in the winning bucket                                      | Alpha-weighted mean of RGB in the winning bucket                 |
| Background     | Each of the three spans has its own grayscale texture, then a `178/255` dominant color is layered on top                  | One `backgroundColor` span                                |
| Black effect | The ordinary branch mixes out dark gray with brightness layers                                 | A solid pure-black block when the dominant color is black and opacity=1            |
| Original-image size | Foreground is scaled and composited independently, centered                                     | `object-contain` fills the entire icon surface          |
| Theme branches | Dedicated assets, monochrome, dark redraws, night colors, and others are handled separately                   | Extracted color is not adjusted by theme; the underlying glass material changes by theme |
| Opacity   | The extraction layer's alpha is a texture-compositing parameter, and the composited background remains opaque              | The fill layer and foreground image each apply the user's icon opacity separately   |

The following paths correspond to the pre-change modules; their file contents have since been updated, and the old behavior is authoritative at comparison commit `3889dd1be04c0285f73a10a6e008bf2c23d60dae`:

- [iconDominantColor.ts](D:/Project/SelfProject/DesktopGo/src/components/icon-grid/domain/iconDominantColor.ts:2): transparency filtering, high-4-bit RGB bucketing, alpha weighting.
- [iconColor.ts](D:/Project/SelfProject/DesktopGo/src/components/icon-grid/services/iconColor.ts:3): 32px sampling, 128-entry cache, 10-second timeout, and failure retry.
- [IconArtwork.tsx](D:/Project/SelfProject/DesktopGo/src/components/icon-grid/views/IconArtwork.tsx:19): dominant-color span and `object-contain` foreground.
- [IconGhostArtwork.tsx](D:/Project/SelfProject/DesktopGo/src/components/icon-grid/views/IconGhostArtwork.tsx:27): drag previews reuse the same artwork.
- [folderVisualPolicy.ts](D:/Project/SelfProject/DesktopGo/src/components/icon-grid/views/folderVisualPolicy.ts:26): the underlying glass surface; it cannot substitute for texture compositing inside the icon.

## 9. Adoptable optimization approach

The following approach was proposed at the research stage. With later authorization it was implemented, finally using CSS background layering for equivalent source-over compositing, as recorded in Section 11.

Recommended implementation order:

1. **Add background compositing first.** Prepare separate two-dimensional grayscale textures for 1×2, 2×1, and 2×2; in an off-screen canvas, draw the texture first, then overlay the dominant color at `178/255` alpha; keep the composited result opaque. This directly addresses the color difference the user perceives.
2. **Then adjust color extraction.** Make spatial-neighborhood filtering, 64-bucket quantization, and saturation scoring an independent pure function; input must carry width and height, since the current interface accepting only an RGBA array cannot express neighborhoods. Keep explicit fallbacks for exceptions and no-candidate cases.
3. **Keep a clean foreground.** Scale foreground and background separately, with clipping unified by the shell. If ColorOS's centered small foreground is referenced, handle it as an additional display change, not by changing icon size casually while changing only color extraction.
4. **Reuse existing async and caching.** Cache extraction results by image; cache composited backgrounds by image, span, theme branch, and texture version. Desktop, drag, and drop-position previews continue to share `IconArtwork`, avoiding different backgrounds generated separately.
5. **Distinguish the two alphas.** `178/255` controls only the internal blend between dominant color and texture; user-set icon opacity applies to the completed icon layer, avoiding the base color accidentally becoming wallpaper bleed-through.

Simply adding a `linear-gradient(dominant color, light color)` can only approximate part of the feel and cannot reproduce the two-dimensional texture distribution established by this investigation. If generating textures independently is chosen, design the brightness distribution separately for the three spans and state explicitly that this is a DesktopGo implementation choice, not a claim of complete consistency with the APK resources.

## 10. Core REA Evidence index and boundaries

| Use                                        | Evidence ID                                                           |
| ------------------------------------------- | --------------------------------------------------------------------- |
| Package identity                                      | `ev_e998d9ea10513aca967c2e5a9b1404e74b3f6d72f38f95bfec152d2007865c2f` |
| Ordinary background `vr.m.q`                           | `ev_a60a5033a0ea93e8a74af72f6498d6363202420f42338db059ea29ae4a9cb95b` |
| Color extraction `vr.b.a`                               | `ev_c8a8df3a52433afbbb7960c103fe9be51a8ff4e55aa3ee09a57e38dee98ecb79` |
| 60px sampling `vr.m.l`                          | `ev_038d895591f4282c7ee12688f4569e869f8cb660b29b623682455661cf73174e` |
| Scoring helper `j0.a`                          | `ev_26c4751eacb8842c6af8e508b3efa0867b6b1e1ec05a24a403f5d96d64e69302` |
| Ordinary fallback assembly `vr.m.s`                       | `ev_b556f01de2ffd14870e62053558f22270dbda54d43ea0c2139dc56eba9b6d26a` |
| Loader dispatch `vr.m.n0`                       | `ev_07163bb2217444a600872a83f2a2d6c75a7c86357f6b66c68323d1a7eadc4f56` |
| Gradient construction `vr.m.n`                           | `ev_2e864ce2b3a0a9b651474474d8aee3436dc2659c9cd69574d3722d212c3574d1` |
| Built-in assets and theme branches `e.a`                    | `ev_5b7aab20162d0bce161cf14e93b83ea3f82b521392ce137e02d3ef51c845ab30` |
| Dark background generation `e.b`                          | `ev_fff6c0ee3f81c9d6d3cd48a24dc3769fedc53d4180b3b33cfa56499d0d1943c1` |
| Final drawing `UxMorphAdaptiveIconDrawable.draw` | `ev_d509133010a7f7d570dfbbc351aeb77d4fe4cf1c020dcb0ac819013a45b6540d` |
| Default canvas parameters `q.<clinit>`                   | `ev_93d95ff3d159807088ce32bc1463fbdc310f85016943757a65193fa7d46c39a6` |

Evidence status for this issue:

- Answered: the source of brightness variation for ordinary large icons, resource dimensions and grayscale ranges, overlay alpha, extraction thresholds and scoring, the main different handling by theme, and differences from the current project.
- Static derivation: the black/white/red composited ranges. Actual screens are also affected by scaling interpolation, integer rounding, color management, and device display.
- Not observed: which loader a specific app on the user's phone currently selects, downloaded assets, theme switches, and display output. Without device runtime evidence, it cannot be asserted that every phone icon follows the fallback path above.
- JADX's complex methods have duplicate control flow and type-display errors; the core color-extraction math has been additionally checked against DEX, while other theme-loading details are not claimed to be dynamically verified line by line.
- The research-stage verification scope was evidence identity, file integrity, PNG data parsing, and decompilation/DEX cross-checks; subsequent implementation tests and build records are in Section 11.

## 11. DesktopGo first implementation record (historical approach; current implementation is in Section 12)

This implementation corresponds to **fallback color handling for ordinary large app icons**. 1×2, 2×1, and 2×2 share the same extraction strategy, each using its corresponding texture.

### 11.1 Completed

- [x] `iconColor.ts` changed the maximum sampling edge to 60px; small images are not enlarged, preserving aspect ratio.
- [x] `iconDominantColor.ts` accepts width-and-height-bearing RGBA data and implements the 7×7 neighborhood, squared distance strictly below 1936, and similarity ratio of at least 0.85 filtering.
- [x] Only alpha=0 is excluded, with no alpha weighting; uses 64 RGB buckets, saturation-weighted logarithmic scoring, the arithmetic mean of actual RGB in the winning bucket, and integer truncation.
- [x] The three original APK textures are included in `src/assets/coloros-large-icons/`, with hashes exactly matching Section 4; the README in the same directory records the provenance.
- [x] Added `iconColorFill.ts`, responsible only for selecting the base image by span and generating the background style. The texture is stretched to the entire surface, overlaid with the `0xB2` dominant color; neutral colors such as black and white also retain two-dimensional brightness variation.
- [x] Desktop, drag, and drop-position previews continue to reuse `IconArtwork`, explicitly passing the grid span, guaranteeing the same base image is selected.
- [x] The existing per-source-image 128-entry extraction cache, request deduplication, 10-second timeout, failure retry, and discarding of stale asynchronous results are retained. Changing size only changes the texture, without re-extracting color.
- [x] The original image's display size, shell corner radius, right-click outline, and handle keep their existing implementation; 1×1, in-folder previews, and the Dock do not gain a fill.

### 11.2 Compositing implementation and performance

Two layers of a single background element using CSS background:

```text
Top layer: linear-gradient(#RRGGBBb2, #RRGGBBb2)
Bottom layer: the ux_icon_mt_layer_<span>.png corresponding to the size
```

The two identical color stops make the top layer a uniform semi-transparent color with no spatial gradient; all brightness distribution comes from the grayscale PNG. This matches the APK's source-over relationship of first drawing an opaque texture and then drawing the dominant color at `0xB2` alpha. The browser handles texture scaling and compositing, so there is no need to generate an off-screen background bitmap on every resize or for every icon, and no per-size base64-image cache is added.

Once the PNG has loaded, the background composite itself is opaque; before loading, an opaque dominant color serves as fallback. The existing `--launchpad-icon-opacity` takes effect after the background's internal compositing completes, and the foreground image still applies the user's opacity as before. The internal `178/255` blending parameter and user settings are independent.

The new static resources total 127,021 bytes (about 124 KiB); Vite uses independently hashed resource files, and icons of the three sizes reuse the browser's resource cache.

### 11.3 Explicit compatibility differences

1. **No-candidate fallback**: Android's `WallpaperColors.fromBitmap` is not a Web API. If local filtering leaves no candidates, DesktopGo reuses the same 64 buckets and scoring over all non-transparent pixels, avoiding mixing different hues directly. Fully transparent, invalid data, or decode failure still returns no result, preserving the original surface. This is this project's fallback choice, not a claim of complete consistency with Android's fallback.
2. **Ties and numeric precision**: on equal scores, the first encountered bucket is kept, and computation uses JavaScript floats; Android HashMap iteration order, all float32 rounding, and image-scaling interpolation details are not simulated.
3. **Input and foreground**: still reads the existing `icon_base64` and does not copy Android's Activity/Application drawable acquisition and transparent-edge handling chain; this change only modifies color and does not introduce the 0.74 / 0.49 foreground scaling rules.
4. **Themes**: DesktopGo's light/dark modes are not mapped to ColorOS theme IDs, darkModeIcon, or downloaded-asset state. Dedicated theme assets and dark redraws are outside this ordinary fallback color implementation.

### 11.4 Verification

- Focused tests: `node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test --test-reporter=spec src/components/icon-grid/domain/iconDominantColor.test.js src/components/icon-grid/services/iconColor.test.js src/components/icon-grid/views/iconColorFill.test.js src/components/icon-grid/hooks/gridItemResize.test.js src/components/icon-grid/views/folderDropGeometry.test.js`, 27 passed.
- `pnpm.cmd test`: 342 passed, 0 failed.
- `pnpm.cmd build`: TypeScript check and Vite production build passed; all three textures entered the build artifacts. The build still notes existing expired Browserslist data, mixed static/dynamic imports, and large chunks.
- `pnpm.cmd lint`: still has 17 existing errors and 8 warnings; the errors are in `usePagedDragLifecycle.ts`, `DockBar.tsx`, `OuterGridView.tsx`, `FocusedItemMenu.tsx`, and `useFocusedItemMenu.ts`, none of which were modified in this round.
- Separately linted changed TypeScript/TSX files passed ESLint; `node .codex/skills/maintain-modular-code/scripts/check-changed-files.mjs` passed.

Tests cover extraction boundaries, transparency handling, fine-color filtering, scoring, no-candidate fallback, 60px sampling and not enlarging small images, shared cache/eviction/retry, stale asynchronous results, per-size texture selection, and desktop/drag consistency. Per project constraints, the app or browser was not launched and no screenshot verification was used; final device display effect has not yet been runtime-confirmed.

## 12. Current implementation: soft brightness layers, no grayscale texture

Based on the user's latest feedback, the original 32px sampling and alpha-weighted extraction were retained, and a smooth CSS brightness gradient was added on the large-icon dominant-color fill layer in `IconArtwork`.

- Top-left radial brightening: centered at 20% width and 0% height, white alpha fades smoothly from 14% to 0%, with the fade-out endpoint at 70%.
- Downward darkening: black alpha increases smoothly from 0% at 35% height to 9% at the bottom.
- Both gradient layers cover the whole background, with no tiled grain and no grayscale texture image loaded; this is DesktopGo's soft brightness treatment, not an APK texture replica.
- Desktop, drag, and drop-position previews continue to share `IconArtwork`, still applying the existing user opacity setting, and the foreground image remains sharp.

Verification: 17 related tests passed; `pnpm.cmd exec tsc --noEmit`, modified-file ESLint, file line-count checks, and `git diff --check` all passed. The app was not launched and no screenshot verification was used.
