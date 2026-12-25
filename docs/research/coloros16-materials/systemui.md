# ColorOS 16 Control Center and COUI Card Material Deep Analysis (2026-11-11)

> In-project archive: 2026-11-11. Original report from `D:/Project/other/ColorOS16/analysis/qs-material-deep-findings-20261111.md`; the body preserves the investigation-time conclusions and limitations, and source links now point to in-project evidence excerpts with original line numbers. "This round" in the historical context refers to the analysis phase; this archive did not implement material changes. See [README](README.md) for the reading entry, and [Implementation Plan](implementation-plan.md) for the subsequent plan.

This analyzes only the existing firmware and new targeted decompilation results. It did not modify DesktopGo material code, run APKs, desktops, or services, or take screenshots or image regression tests. All color values below are Android **AARRGGBB**. The SystemUI.apk SHA-256 was rechecked as `376e29fe98139720c8d696cfdc0f48d9c3494ed92cecbfcfb0323e33d6fb86e2`; the version is the 16.99.12 recorded in the existing inventory. Ordinary JADX output is not falsely presented as REA Evidence.

## 1. Conclusions

The Control Center has multiple material paths; a global style cannot be reconstructed from one gray token:

- Platform-blurred tiles use **two-step blending for the whole panel, plus two steps of blending of the tile itself**. Dark tiles have explicit dark-gray luminance-blending parameters, different from the desktop folder's MIX/OVERLAY recipe.
- `topLayerColor` / `bottomLayerColor` denote blending parameter layers, not the card's upper and lower screen colors. There is no evidence here supporting painting a fixed "white above, black below" gradient on cards.
- The `FluidGlass` setting has a separate skin directly referencing WebP highlight backgrounds. Resource binding is verified; not every component whose name contains FluidGlass should be interpreted as real-time refraction.
- COUI settings-page ordinary cards are another class of surface: an explicit Dark theme uses a black page and low-opacity white cards to form a very dark neutral color, which is not the same recipe as wallpaper-driven blurred folders.

## 2. Platform-Blurred QS Recipe

`QSBlurConfigProvider` uses `MixColorWithShader(topMode, topColor, bottomMode, bottomColor)`; the constructor explicitly stores the four parameters into the corresponding fields. Sources:

- [QSBlurConfigProvider.java](evidence/systemui.md#source-054)
- [MixColorWithShader.java](evidence/systemui.md#source-053)
- SystemUI's own [ShaderBlendParam.java](evidence/systemui.md#source-045) confirms mode 5=`LUMINOSITY`, 2=`OVERLAY`, 4=`DODGE`, 3=`DODGE_BG`; 4 and 3 must not be conflated.

| Object/mode | First-step parameter (top) | Second-step parameter (bottom) | Source lines |
| --- | --- | --- | --- |
| Whole panel, light | LUMINOSITY `#99333333` (60%) | OVERLAY `#80999999` (50.2%) | NotifiAndQsPlatformBlurExKt:17 |
| Whole panel, dark | LUMINOSITY `#A6404040` (65.1%) | OVERLAY `#80999999` (50.2%) | Same file:18 |
| Inactive tile, light | LUMINOSITY `#4D8C8C8C` (30.2%) | OVERLAY `#80B2B2B2` (50.2%) | QSBlurConfigProvider:31–40 |
| Inactive tile, dark | LUMINOSITY `#66262626` (40%) | OVERLAY `#66383838` (40%) | Same file:35–40 |
| Active tile, same local recipe for light/dark | LUMINOSITY `#B3E6E6E6` (70.2%) | DODGE `#80CCCCCC` (50.2%) | Same file:20, 59 |
| Separated-mode empty placeholder, light | LUMINOSITY `#1AE6E6E6` (10.2%) | OVERLAY `#14838383` (7.8%) | Same file:41–46 |
| Separated-mode empty placeholder, dark | LUMINOSITY `#5C1F1F1F` (36.1%) | OVERLAY `#3D383838` (23.9%) | Same file:43–46 |

Whole-panel parameters come from [NotifiAndQsPlatformBlurExKt.java](evidence/systemui.md#source-026). `panelElementPlatformMixWithShaderConfig` lines 78–86 selects panel parameters by day/night and builds `BlurMixMultiWithShader(component, panel)`.

The blending-array construction order is verified as: panel top → panel bottom → component top → component bottom. `ShaderBlendParamHelper.updateMixMultiShaderParams` lines 20–43 puts these four items into the array in order; only the two panel items have their alpha scaled by the passed `f`, while the component items retain their original alpha. The independent lambda explicitly uses `ColorUtils.setAlphaComponent(color, (int)(Color.alpha(color)*f))`, not RGB multiplication.

Evidence: [ShaderBlendParamHelper.java](evidence/systemui.md#source-059), [alpha lambda](evidence/systemui.md#source-052).

`QSBlurConfigProvider.getSepEmptyHolderBlurDrawable` lines 158–165 actually creates `BlurDrawable(context, SurfaceControl)`, sets the shader array, blur parameters, and corner radius; the default platform-blur integer comes from [integers.xml:19](evidence/systemui.md#source-015), value 450, which cannot yet be converted to CSS px. `getStd/Sep/SeekBar Active/Inactive` all delegate to a shared method, so this recipe is not limited to one placeholder control; whether each component enables this path on a specific device still depends on configuration and call state.

## 3. Shader and Drawing-Chain Boundaries

In SystemUI, `BlurDrawable → ContinuousBlurDrawable → BlendDrawable → BaseDrawable`, and its shader type is `com.oplus.posteffect.agsl.DrawableShader`. The `BlurDrawableShader` class name analyzed earlier for Launcher does not exist in this APK; another APK's implementation must not be used directly as this package's implementation.

- [BaseDrawable.java:31](evidence/systemui.md#source-046) imports DrawableShader; line 209 instantiates it; lines 445–447 draw the rounded path with the shader paint.
- [BlendDrawable.java:111](evidence/systemui.md#source-047) passes the array to `setMultiBlendParams` when enableShader; lines 50–62 have missing-image placeholder, shader, and ordinary bitmap drawing branches.
- [ContinuousBlurDrawable.java:127](evidence/systemui.md#source-048) registers SurfaceControl, drawable ID, and blur parameters with BlurDrawableManager; lines 195–214 update background/foreground blending according to shader state.
- [PlatformBlurDrawable.java:124](evidence/systemui.md#source-028) calls the helper for MultiWithShader and passes the array, synchronizing blur parameters.

This establishes the code wiring; whether a real device uses this configuration, the base image generated by BlurService, the GPU kernel, and final color management were not observed at runtime. This report makes no promise about "final pixels on the phone" and does not directly interpret blending parameters as source-over CSS base colors.

## 4. FluidGlass Has a Separate Static Resource Skin

[FluidGlassResPool.java:93](evidence/systemui.md#source-050)'s `tileConfig` directly selects the following drawables for active, inactive, and unavailable states:

- `status_bar_qs_tile_active_fluid_glass_bg.webp`
- `status_bar_qs_tile_active_colorful_fluid_glass_bg.webp`
- `status_bar_qs_tile_inactive_fluid_glass_bg.webp`
- `status_bar_qs_tile_unavailable_fluid_glass_bg.webp`

They are indeed WebP files decoded from the APK, located in `analysis/decoded/SystemUI/resources/res/drawable/`. This round directly inspected the original inactive resource: a gray circular fill with white highlight around the perimeter. This is resource observation, not a runtime screenshot or image test. No single resource is asserted as the final background selected for the current model.

[status_bar_qs_highlighttile_active_icon_fluid_glass_bg.xml:8](evidence/systemui.md#source-012) is a circular vector with `#3282F9` and alpha 0.8, actually referenced at FluidGlassResPool line 122. This material set also includes state colors, not uniform gray glass.

The flashlight control has a clearly verifiable edge design: [bg_flashlight_brightness_levelbase_fluid_glass_bg.xml:10](evidence/systemui.md#source-011) defines black fill with alpha 0.22 and a width-1 stroke; the referenced [gradient stroke resource:8](evidence/systemui.md#source-010) goes from white to `#0CFFFFFF` and back to white. This is a local control's edge effect and must not be used as evidence that all folders necessarily have a prominent white frame.

Switch conditions were traced one layer further:

- Bit 0 of `qs_settings_fluid_glass_switch` controls classic, bit 1 controls separated; when supported, the default value is `sLowMemoryGlassModeOn ? 3 : 0`. Sources: [QSFluidGlassRepository.java:39](evidence/systemui.md#source-058), lines 96, 204–213; separated branch independently [map lambda:60](evidence/systemui.md#source-051) directly verifies the right shift by 1.
- Support determination requires `FlavorOneFeatureOption.isFlavorOneDevice()`; if memory is 4GB, it also requires `sLowMemoryGlassModeOn`. Source: [FluidGlassResPool lambda:21](evidence/systemui.md#source-049). No real-device switch value or final device capability was read.

## 5. Why Ordinary COUI Cards Appear Darker

Settings' explicit `Theme.COUI.Dark` differs from transparent blurred surfaces:

| Purpose | Ordinary light | Explicit Dark | Resource/theme binding evidence |
| --- | --- | --- | --- |
| Card page base color | `#FFF0F1F2` | `#FF000000` | Settings values/colors.xml:888–890; styles.xml:11956 |
| Card fill | `#FFFFFFFF` | `#1AFFFFFF` | colors.xml:902–904; styles.xml:11961 |
| Raised surface | `#FFFFFFFF` | `#FF1E1E1E` | colors.xml:1222–1224; styles.xml:12026 |
| Higher surface | `#FFFFFFFF` | `#FF333333` | colors.xml:1225–1227; styles.xml:12027 |

Evidence: [Settings colors.xml](evidence/systemui.md#source-008), [Theme.COUI.Dark](evidence/systemui.md#source-009). `#1AFFFFFF` is 10.2% white; on a black base, ordinary source-over compositing gives about `#1A1A1A`; this explains why such settings cards have a very dark neutral appearance, but it must not be used to assert the desktop folder's final color.

`values-night/coui_color_background_with_card` still has a white value, while explicit Dark binds dedicated `_dark` colors. Theme binding must be traced; do not generalize the runtime dark background merely by searching `values-night`. Material location: [values-night/colors.xml:287](evidence/systemui.md#source-007).

Traditional QS resources also differ from platform blur: inactive tiles are light `#FFFFFFFF`, and night references `coui_color_card_pressed_dark = #33FFFFFF` (20% white); sources SystemUI [values/colors.xml:2043](evidence/systemui.md#source-014), [values-night/colors.xml:596](evidence/systemui.md#source-013), [values/colors.xml:562](evidence/systemui.md#source-014). These are resource branches and must not override the actual shader recipe above.

## 6. Coverage and Limitations

Answered: QS day/night blending parameters, the four-item panel and tile combination relationship, mode numbers, alpha varying with expansion amount, FluidGlass static resource binding and setting bits, and COUI dark card binding. Partly answered: this package's specific shader internal execution (appended file in the next section), platform blur service input, and final compositing. Unknown: which branch the user's phone is currently enabling, specific background pixels, GPU/display color management, all overlays, and dynamic theme overrides.

Targeted JADX used the existing FocusedJadx and existing engine, with output saved separately in DesktopGo's `build-script/coloros-qs-*-analysis-20261111`. Different rounds showed unknown Android references and Kotlin Flow structure warnings; these warning-bearing coroutine structures were not used to infer actual timing. Two attempted class names did not exist; existing generated files were retained, and after that the work continued along the real inheritance chain; failed calls were not claimed as successful. No tools were installed or global configuration modified.

## 7. Supplement: The Actual Shader Execution Order in This SystemUI Package Was Found

Appended targeted decompilation output is in `D:/Project/SelfProject/DesktopGo/build-script/coloros-qs-renderer-analysis-20261111/com/oplus/posteffect/agsl/`. This located this package's `DrawableShader`, no longer relying on a same-named class in another APK.

- [DrawableShader.java:319](evidence/systemui.md#source-057) clears the summary, appends compatible steps from legacy background/foreground BlendParam modes; lines 361–363 then `addAll(multiBlendParam)`, preserving the passed four-item order; line 481 converts to a float array for upload.
- [BlurDrawableShaderBlendStringKt.java:50](evidence/systemui.md#source-056) actually generates `for(i=0; i<N*5; i+=5)`, and each step calls doBlend with outputCol as the next step's input.
- Lines 12–13 of the same file have complete LUMINOSITY and OVERLAY formulas; lines 70–87 confirm modes 2 and 5 interpolate between the original color and the blended result by that color's alpha. LUMINOSITY computes luminance by `.3R+.59G+.11B`, adjusts the input color's luminance, and performs out-of-range gamut correction; so a dark configuration is not a simple gray mask.
- [BlurDrawableShaderBaseStringKt.java:112](evidence/systemui.md#source-055) samples RGB from uBitmap, sets alpha=1, performs blending, then handles optional metaball, stroke, and clipping. Ordinary numerical recipe analysis should use "blurred RGB already entering the shader" as input, not assume it equals original wallpaper pixels.

Thus the panel → tile four-step order has both parameter-construction and this package's shader-loop evidence. Compatible background/foreground BlendParams may be appended before multi, and the final image is also affected by input base image, paint alpha, optional stroke, clipping, and the display chain; if formula calculation examples are provided, they must state only the selected four-step recipe is calculated and must not be called real-device measurement.

The last decompilation exited with code 0 and relevant output was generated; the tool reported one Kotlin standard-library zipWithNext RegionMaker overflow and four associated structure warnings, with the cited shader strings and ordering methods retained complete. All Java analysis commands this round have finished, with no resident service or listening port.
