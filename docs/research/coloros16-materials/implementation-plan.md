# DesktopGo Soft-Mist Material Subsequent Implementation Plan

Date: 2026-11-11. **Execution status: Section 4 Launcher baseline implemented; subsequently adapted according to visual references and translucency feedback, with both themes changed to blending blurred wallpaper with semi-transparent neutral color; Section 5 notification-style recipe still not integrated.** Factual basis is in [Analysis Summary Report](analysis.md), [Desktop Report](launcher.md), and [System Card Report](systemui.md), and current algorithm and verification are in [Soft-Mist Implementation Record](../../coloros-folder-material.md). The original plan's targets, selection conditions, and acceptance constraints are retained below; subsequent adaptation parameters are not rewritten as native facts.

Baseline phase executed: deleted the additional mist-color function and its calls, removed light and dark full-surface gradients, unified CSS and the synchronizer to a single-layer texture, and updated related formulas and rendering tests. Subsequently, `applyLauncherFolderMaterialColors` is retained as the native reference, while the product entry shares blending logic: light is 60% blurred wallpaper with 40% neutral light gray, dark is 50% blurred wallpaper with 50% near-black. Both themes' fallbacks are synchronized to their respective semi-transparent veils; successful texture already includes the background, so texture or container opacity is no longer reduced. The explicit light reference and subsequent dark translucency feedback overturned the previous direction of compressing background differences; the current goal is to restore background light/dark and translucency, with parameters still belonging to adaptation. Corner radius, layout, screening glass, focus outlines, and setting compatibility values keep their existing behavior. Evidence excerpts are archival-time snapshots and are not rewritten as implementation changes.

## 1. First Determine Which Surface to Reproduce

The user's original goal was desktop folder material, requiring folders, Dock, and the search box to be consistent. Therefore the recommendation is to first establish an explainable baseline from the **Launcher folder's normal blur branch**; do not secretly switch to the notification recipe just because notification cards are darker.

| Implementation target | Approach | Boundary that must be made explicit |
| --- | --- | --- |
| Align with Launcher folder normal blur | Retain the verified day/night two-step formula, remove additional mist colors and full-surface gradients without native basis, and re-examine sampling and branches | Cannot promise it will necessarily be darker; the dark formula raises the darkest tones |
| Adopt notification-style dark appearance | Use the SystemUI four-step recipe as an independent candidate material strategy, with explicit rules for both light and dark | This is a DesktopGo design borrowing from system notifications, not the Launcher folder's original recipe |
| Confirm the target device takes the ordinary background branch | Implement semi-transparent base colors and the no-blur state per evidence | Cannot pretend this branch still has Gaussian blur, nor stack fallback black on top of normal material |

This plan recommends the first item first. If the target later clearly becomes "dark charcoal system cards," then implement the second item; there is no need to immediately add user settings, persistence fields, or new material names for research comparison. A candidate strategy can first be fixed by pure functions and tests with fixed inputs, and only the selected behavior is integrated.

## 2. Product Requirements to Retain

- Folder corner radius, continuous curvature, size, icon layout, and click regions follow the existing implementation.
- Folders, Dock, and the top search box continue to share one material strategy and the same texture-generation process; different positions sample the wallpaper beneath each.
- The search box outer layer draws the material, while the input remains transparent; retain the filter button's own glass base color, border, and hover style.
- The focus outline continues to fit the surface, with `outline-offset: 0`; no gap between the focus ring and the surface must be introduced.
- The user-visible name remains "柔雾" (Soft Mist). The existing persistence value `coloros` is retained only as a compatibility identifier and is not automatically migrated by this research.
- Opened folder panels, search result panels, filter menus, and ordinary app icons are not included in this material change.
- Do not replace native conditional highlights with a prominent white frame present in all states; retain functional hints such as dragging and keyboard focus.

## 3. Implement in Existing Modules

| Existing file | Responsibility | Where subsequent changes should go |
| --- | --- | --- |
| [folderMaterialPolicy.ts](../../../src/lib/folderMaterialPolicy.ts) | Setting value validation, wallpaper light/dark branches, native parameters, geometry mapping | Fixed recipes and explicit strategy selection; retain compatibility values and do not copy theme judgments into each component |
| [folderMaterialColor.ts](../../../src/lib/folderMaterialColor.ts) | DOM-free pure color transforms | Native blending formulas; remove or isolate DesktopGo additional layers; if adopting the notification recipe, implement it here or in a cohesive adjacent pure module |
| [folderMaterialTexture.ts](../../../src/lib/folderMaterialTexture.ts) | Canvas framing, edge extension, blur, blending, and encoding | One unified generation process; do not create a Canvas separately in folder, Dock, and search components |
| [folderMaterialSurfaceSync.ts](../../../src/lib/folderMaterialSurfaceSync.ts) | Texture lifecycle, theme refresh, coordinate alignment, motion, and portal copies | Update cache keys and shared surfaces; handle drawing synchronization only, not color rules encoding |
| [folderMaterialAppearance.ts](../../../src/lib/folderMaterialAppearance.ts) | Wallpaper decoding, light/dark sampling, cancellation, and failure recovery | Retain async lifecycle; diagnose theme, wallpaper, and fallback branches |
| [folder-material.css](../../../src/styles/folder-material.css) | Surface rules, fallback base colors, auxiliary display, and focus | Remove unsupported light/dark layers, retaining geometry, focus, filter glass, and auxiliary display rules |

For a Launcher-baseline-only correction, no new abstraction is needed. If a multi-step notification recipe is introduced, split out a blending-algorithm module only when the existing color module begins to assume clearly different responsibilities; views must not become the reverse dependency of shared color rules.

Implementation state at archival: the dark extra veil was already disabled, and the CSS dark gradient was also disabled; light still had RGB224, an 18% neutral layer, and a top white 7%/bottom black 5.5% gradient. Current blur 32 CSS px and texture longest side 1024 are both DesktopGo adaptation values.

## 4. Launcher Baseline Plan

### 4.1 Recipe and Order

The following are Android ARGB values, first converted to normalized RGB and alpha:

| Theme/wallpaper | First step | Second step |
| --- | --- | --- |
| Light ordinary wallpaper | MIX `#3D2E3033` | DODGE_BG `#FF37393E` |
| Light bright wallpaper | MIX `#1A000000` | Transparent second step, with no color effect |
| Dark, both wallpaper types | MIX `#33999999` | OVERLAY `#A3737373` |

Maintain `applyFolderMaterialColors`' native formula responsibility. If a strict Launcher baseline is selected, remove `applyFolderMaterialVeil`'s additional gray effect from the normal texture generation chain and disable full-surface vertical gradients for both themes. Delete only functions/variables that no longer have a use; do not incidentally refactor geometry or synchronization logic.

After removing the gray additional layer, update light test expectations that depended on it. For example, a uniform `#096692` with no mask has a native ordinary light output of `#1773A3` and a bright-wallpaper branch of `#085C83`; `#3B87AE` after the current additional mist color must no longer be used as the strict native baseline.

The dark baseline value remains `#096692 → #23698D`. Implementation acceptance must not simultaneously require this native value and require all backgrounds to be visibly darker than the original image.

### 4.2 Base Image and Fallback Do Not Double-Stack Colors

Retain desktop cover framing, the existing user background mask, edge extension, and Gaussian blur, then perform one color transform. Whether the user mask participates is DesktopGo's sampling contract; it must match the actually displayed background and be documented; do not quietly add an extra material-specific mask to pursue a darker appearance.

The normal result is an already-blended opaque texture; ordinary background provides only alternative display for not-yet-decoded, render-failed, or no-wallpaper cases. The night fallback `#4C000000` must not be drawn again above a successful texture. After successful error recovery, the old fallback must be replaced, so one surface does not retain both color-processing sets.

Retain the current WebView2 approach of a shared Canvas not depending on `backdrop-filter`. The native parameter units for 800 and 450 are unknown, and they must not be used directly as CSS blur values; changing 32 CSS px requires an independent adaptation rationale.

### 4.3 Known Boundaries of Wallpaper Classification

The native Java branch brightness threshold is 196; the project currently uses 32×32 sampling and alpha-weighted brightness. Retain the 195/196 boundary tests, but state that JNI's actual brightness measure was not resolved; do not claim this approximation is identical for all wallpaper classification.

A uniform solid color through Gaussian blur does not spontaneously produce texture. Do not increase the radius indefinitely or add gray merely because "blur is invisible." Surface separation on solid-color backgrounds is a recipe target and must be explicitly distinguished from the native baseline.

## 5. If Notification-Style Material Is Selected, How to Implement It

### 5.1 Use the Complete Recipe; Do Not Splice Parts of Two Surfaces

At `blurAmount=1`, ordinary notifications run the selected parameters in the following order; top/bottom denote only blending layers:

| Order | Light | Dark |
| --- | --- | --- |
| Panel first step | LUMINOSITY `#99333333` | LUMINOSITY `#A6404040` |
| Panel second step | OVERLAY `#80999999` | OVERLAY `#80999999` |
| Card first step | LUMINOSITY `#B3CCCCCC` | LUMINOSITY `#CC262626` |
| Card second step | DODGE `#73BFBFBF` | OVERLAY `#66383838` |

This is an alternative color strategy; it must not be appended after Launcher's two steps to form six steps, nor should `#CC333333` mask be added again. Ordinary, floating, low-Gaussian, and stacked-layer notification recipes differ; this project need not implement the entire Android state system when it has no such states.

If only dark is finally replaced with notification-style while light continues using Launcher, this must be explicitly recorded as a DesktopGo mixed design and tested for theme switching; it must not be described as a complete day/night recipe of a native control.

### 5.2 Blending Algorithm Contract

Input is already blurred opaque RGB; compute in floating point, and quantize uniformly to 8-bit only after the selected steps. Color parsing centrally handles Android ARGB, avoiding reading alpha as the red channel.

For original color `d`, parameter color `s`, and parameter alpha `a`:

```text
MIX(d, s, a) = d × (1-a) + s × a

OVERLAY(s, d) = d < 0.5
  ? 2 × s × d
  : 1 - 2 × (1-s) × (1-d)
Result = MIX(d, OVERLAY(s,d), a)

DODGE_BG(s, d) = d / (1-s+1e-8)
Result = MIX(d, DODGE_BG(s,d), a)
```

DODGE_BG must not be clamped early before alpha interpolation; Canvas `color-dodge` must not be used directly as a substitute. SystemUI's DODGE (shader number 4) is another alpha-bearing `colorDodgeBlend`; the final light-notification step must handle its call parameters and alpha according to the archived shader, and must not be replaced with the above DODGE_BG (number 3). The complete source strings for both are collected in [System Evidence Excerpt](evidence/systemui.md), searchable by `BLUR_DRAWABLE_SHADER_STRING_ALGORITHM_DODGE`.

LUMINOSITY computes over the entire RGB vector:

```text
L(v) = 0.3R + 0.59G + 0.11B
target = L(s)
c = d + target - L(d)

If min(c) < 0:
  c = target + (c-target) × target / (target-min(c))
Else if max(c) > 1:
  c = target + (c-target) × (1-target) / (max(c)-target)

Result = d × (1-a) + c × a
```

The native if / else-if out-of-range handling semantics must be retained, handling degenerate black/white inputs and ensuring finite output. Do not approximate this formula with independent HSL adjustments, reducing saturation, or ordinary gray coverage.

**LUMINOSITY must not use the current per-channel independent 256-entry lookup table.** Luminance and out-of-range correction depend on all three channels of the same pixel; process per pixel during shared texture generation, in a single `getImageData` / `putImageData`. Launcher's separable two steps can retain channel LUTs. Do not redo color transforms every frame, for every folder, or on every scroll.

SystemUI's actual shader allows legacy bg/fg parameters to be appended before the four-step array. This candidate implements only the explicitly selected four steps and does not claim to cover all device backends. Corresponding formula reference values: mid-gray `#808080 → #262626`, white `#FFFFFF → #2E2E2E`, blue `#096692 → #012F44`, valid only under the input assumptions declared in the summary report.

## 6. Synchronization, Performance, and Accessibility Display

1. Reuse one shared texture and retain unified synchronization for `.folder-icon-surface, .launchpad-material-surface`.
2. The cache must invalidate on wallpaper, viewport, theme, background mask, and blur-parameter changes; if a switchable strategy is added, the strategy must also participate in the cache key, rather than relying on a manual material switch to refresh.
3. Dragging and scrolling update texture coordinates only; stop continuous refreshing after movement/animation ends. Rebuild the texture only on window-size changes.
4. Right-click foreground copies and portal nodes must refresh the shared background, clearing copied old local textures and `important` overrides, so copy colors do not remain on the old theme.
5. When disabling vertical gradients, synchronize checks of background layer counts and size/position lists; a transparent `none` layer may be retained to preserve the existing synchronization contract, and simplified only after confirming it is unused; do not change only CSS and shift the wallpaper layer.
6. Retain reduce-transparency and forced-colors modes: the former provides a stable solid color, the latter uses system colors and necessary boundaries, restoring readable search foreground color.
7. On no wallpaper, decode timeout, unavailable Canvas, read failure, rapid switching, and cancellation, old observers/resources must be released and recovery allowed.

## 7. Implementation Order and Verification

The following is the check order for actually implementing materials; the Launcher baseline has now been integrated following this process, and subsequent candidate strategies should follow the same verification requirements.

| Phase | Work | Completion condition |
| --- | --- | --- |
| 1: Fix target | Clarify adoption of Launcher baseline or notification-style strategy, recording sampling and color-space assumptions | Test expectations match the target recipe, replacing vague "more similar" with parameter contracts |
| 2: Pure color layer | Update recipe, necessary vector algorithms, and additional-layer handling | Native vectors, black/white boundaries, colored input, alpha, and invalid-input handling pass |
| 3: Shared texture | Integrate the single color entry point and update cache and fallback | Three surfaces share one texture; switching, cancellation, and failure recovery are correct |
| 4: Surface rules | Remove unnecessary light/dark layers, retaining focus, filters, and geometry | DOM/style state introduces no extra fill, border, or focus gap |
| 5: Check and record | Run relevant tests, lint, build, and scale checks, updating the implementation record | Report actual results and remaining issues; do not treat historical results as this round's passes |

Prioritize updating existing tests:

- [folderMaterialColor.test.js](../../../src/lib/folderMaterialColor.test.js): branch recipes, exact vectors, gray continuity, dark no double gray stacking; for the notification plan, add cross-channel colored input and out-of-range correction tests.
- [folderMaterialRendering.test.js](../../../src/lib/folderMaterialRendering.test.js): drawing order, shared texture, theme invalidation, coordinates, portals, failure recovery, CSS geometry, and accessibility display.
- [folderMaterial.test.js](../../../src/lib/folderMaterial.test.js): configuration and wallpaper light/dark boundaries; keep compatibility assertions when persistence semantics are not modified.
- [LaunchpadSearchBar.test.js](../../../src/components/launchpad/LaunchpadSearchBar.test.js): single material container, input focus, filter button, and keyboard callbacks.

Color tests use independent formula reference vectors and meaningful property assertions; they must not merely copy the implementation algorithm and call that validation. Screenshots, screenshot snapshots, pixel comparison, and image regression are not used for testing or acceptance.

Suggested check commands (relative to the project root):

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/lib/folderMaterialColor.test.js src/lib/folderMaterialRendering.test.js src/lib/folderMaterial.test.js src/lib/settingsStore.folderMaterial.test.js src/components/launchpad/LaunchpadSearchBar.test.js
pnpm.cmd test
pnpm.cmd lint
pnpm.cmd exec eslint src/lib/folderMaterialColor.ts src/lib/folderMaterialPolicy.ts src/lib/folderMaterialTexture.ts src/lib/folderMaterialSurfaceSync.ts --max-warnings 0
pnpm.cmd build
node .codex/skills/maintain-modular-code/scripts/check-changed-files.mjs
git diff --check
```

If other files are actually added or modified, add them to targeted lint and Prettier checks. No Rust/IPC changes require repeating the whole Rust check suite. The previous whole-project lint had 16 errors and 3 warnings in unrelated files; this is a historical record, subsequent runs take the current output as authoritative, and the material modification scope must not be expanded to fix unrelated issues.

The application is started and stopped by the user; implementers do not start DesktopGo, Vite, Tauri, or browsers on their own. After an explicit runtime-check request, state can be confirmed through DOM, computed styles, configuration, drawing commands, and logs; these checks are not directly equated with real-device visual consistency.

## 8. Acceptance Boundaries and Shortcuts Not to Use

The completion description must simultaneously answer: which surface recipe was adopted, what platform adaptations exist, which checks actually passed, and which real-device differences remain unknown.

Shortcuts not to use include: adding an arbitrary 20%/25% black after the dark formula and calling it a native parameter; stacking fallback color on top of a complete texture; whitening or blackening only the search box; translating top/bottom into upper/lower gradients; treating app icon dark base images as folders; solving textureless solid-color backgrounds by Gaussian blur radius; or writing identical static formulas as if screen appearance were already consistent.

If locating a specific phone's "darker" cause is needed later, prioritize obtaining direct evidence such as that device's theme/icon settings, material and stroke switches, capability branches, wallpaper, and sampling state. Existing unknowns do not disappear automatically because of document archival or passing numerical tests.
