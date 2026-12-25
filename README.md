<p align="center">
  <img src="./public/logo.svg" width="92" alt="DesktopGo logo" />
</p>

<h1 align="center">DesktopGo</h1>

<p align="center">
  A desktop launchpad for Windows that brings app launching, icon organization, AI-powered grouping, and Everything file search into a single entry point.
</p>

<p align="center">
  <a href="https://github.com/Aixbox/DesktopGo/releases/latest">Download the latest version</a>
  ·
  <a href="https://github.com/Aixbox/DesktopGo/releases">View Releases</a>
  ·
  <a href="https://github.com/Aixbox/DesktopGo/issues">Report an issue</a>
</p>

<p align="center">
  <img alt="Platform" src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D6?logo=windows&logoColor=white" />
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-111111" />
</p>

DesktopGo is a Windows desktop launchpad built with Tauri 2, React 19, and Rust. It draws on macOS Launchpad's interaction model, but its capabilities are designed around real Windows desktop workflows, addressing four core problems:

- Quickly summon a unified entry point with a global shortcut
- Organize apps, files, and custom entries into a draggable, groupable, paged icon library
- Use AI to automatically analyze icons and generate grouping plans, organizing the launchpad in one click
- Provide fast file search, preview, and launch powered by Everything

## 🚀 Download

To use DesktopGo, you do not need Node.js or Rust installed locally — just download it from Releases:

- Latest version: <https://github.com/Aixbox/DesktopGo/releases/latest>
- All releases: <https://github.com/Aixbox/DesktopGo/releases>
- Latest release notes: [`docs/RELEASE_NOTES/v1.1.0.md`](docs/RELEASE_NOTES/v1.1.0.md)
- User Guide (Chinese): [`docs/USER_GUIDE.zh-CN.md`](docs/USER_GUIDE.zh-CN.md)
- User Guide (English): [`docs/USER_GUIDE.en.md`](docs/USER_GUIDE.en.md)

Installation:

1. Download the latest installer and run it. A single installer includes both Simplified Chinese and English installer resources.
2. Each time you run the installer, a language selection dialog appears first. After choosing “Simplified Chinese” or “English”, subsequent installer steps, prompts, and the first-launch interface language all follow that choice.
3. If Everything is not installed on the system yet, keep the “Install Everything” option checked in the installer.
4. The finish page offers a “Start with Windows” checkbox.
5. After installation, use the default shortcut `Ctrl+Space` to summon the launchpad.

## 🖼 Screenshots

<table>
  <tr>
    <td colspan="2" align="center">
      <img src="./website/assets/images/icon-grid.png" width="960" alt="DesktopGo launchpad main screen preview" />
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./website/assets/images/search-panel.png" width="470" alt="DesktopGo search panel preview" />
    </td>
    <td align="center">
      <img src="./website/assets/images/settings.png" width="470" alt="DesktopGo settings page preview" />
    </td>
  </tr>
</table>

## ✨ Core features

### ⌨️ Launchpad entry

- Summon the launchpad by default with `Ctrl+Space`; the shortcut can be changed in Settings
- Resident in the system tray, with quick reopening from the tray
- The main window hides automatically when it loses focus by default; a “Keep window” mode keeps the launchpad pinned to the desktop
- Three window modes: Fullscreen, Large, and Medium, plus “Always on top”
- A Dock bar pins frequently used entries, with linear previews

### 🧩 Icon library and organization

- A unified icon library manages apps, shortcuts, files, and folders, with drag-and-drop straight from File Explorer
- Drag to reorder, paged organization, cross-page moves, folder creation and management
- Two views: “Paged layout” and “Scroll grouped layout”; the latter offers infinite scrolling, a group sidebar, and smooth FLIP reordering animations
- Bulk selection, hiding, and removal from the icon library; custom display names (without modifying the original files)
- When adding an icon, you can configure launch arguments, working directory, and custom icons
- Supports a `customapp` custom-entry directory to supplement frequently used apps

### 🖥 App discovery and bulk import

- “Quick import” scans installed apps from locations such as the desktop and Start Menu in one click, then bulk-imports the ones you select
- Directory scanning supplements “Registered apps” (registry App Paths), covering exes that were installed without shortcuts
- Supports Windows Store apps (UWP / MSIX)

### 🤖 AI smart organization

- AI organization runs in a separate window; clicking again activates the existing window without changing the launchpad size
- Uses Pi Agent Core and Pi AI, supporting OpenAI (Responses / Chat Completions), Anthropic Claude, DeepSeek, and compatible gateways that support tool calls
- In **Settings → AI Assistant**, choose **DeepSeek**, enter your own API key, and save to organize icons with `deepseek-flash`. You can also click “Fetch models” or enter a model ID manually
- Streaming replies; you can inspect tool calls and stop generation. Grouping plans and web shortcuts are first drafted in the conversation and only written to the current paged or scroll layout after you confirm “Apply layout”
- Built-in “Icon category knowledge base”: category entries are editable, and built-in entries can be deleted and restored
- The built-in assistant requires no CLI installation. Ordinary chat does not read the launchpad layout; you can search icons by name, move them to a specific page or Dock, or modify folders, and keep adjusting after manual drags
- Type `/usage` for context, token, and cache statistics, `/compact` to compact history, `/memory` to manage preferences, `/retry` to continue from the last valid draft, `/clear` for a new session

### DesktopGo CLI

Install from **Settings → AI Assistant → Install CLI** into `%LOCALAPPDATA%\DesktopGo\bin`, added only to the current user's PATH. Keep DesktopGo running and use it from a new terminal. External agents need no built-in model configuration, Node.js, or other services. The CLI asks the launchpad to handle layout work over a local named pipe instead of touching the database directly.

```powershell
desktopgo-cli --help
desktopgo-cli capabilities list --cursor 0 --limit 100
desktopgo-cli icons list --cursor 0 --limit 100
desktopgo-cli layout get
# Call the exposed capabilities from within the same PowerShell process; public queries do not prompt for write confirmation.
$call = '{"apiVersion":1,"action":"query","id":"settings.query","version":1,"args":{"query":"iconSize"}}'
$call | desktopgo-cli capabilities call --file -
# Example: generate a settings draft and submit it only when you want to apply it. If it is already "small", use "medium".
$draft = '{"apiVersion":1,"action":"preview","id":"settings.plan","version":1,"args":{"changes":[{"op":"set","key":"iconSize","value":"small"}]}}' | desktopgo-cli capabilities call --file - | ConvertFrom-Json
if ($draft.planId) {
  $request = @{apiVersion=1; action='submit'; planId=$draft.planId; revision=$draft.revision}
  $request | ConvertTo-Json -Compress | desktopgo-cli capabilities call --file -
  # The same plan can use action "result", "undo", or "cancel" (only while pending).
}
# Invalidate stale plan handles for this process (including undo):
# '{"apiVersion":1,"action":"revoke"}' | desktopgo-cli capabilities call --file -
```

When `nextCursor` in a list response is non-empty, continue paging. Create a UTF-8 `plan.json` using real `key` values from the same `version`; each icon may appear only once, and each folder needs at least two icons. `folder_size` is optional or one of `1x1`, `1x2`, `2x1`, `2x2`.

```json
{
  "version": "Replace with the version returned by the list",
  "groups": [{ "folder_name": "Development Tools", "icon_keys": ["first key", "second key"] }]
}
```

```powershell
desktopgo-cli layout validate --file plan.json
$preview = desktopgo-cli layout preview --file plan.json | ConvertFrom-Json
$preview.groups | Format-List
# "unchanged" being true means there is no planId, so there is nothing more to do. After applying, review and confirm locally in DesktopGo.
desktopgo-cli layout apply --plan-id $preview.planId
desktopgo-cli layout result --plan-id $preview.planId
# To undo, use the same planId.
desktopgo-cli layout restore --plan-id $preview.planId
```

`--file -` reads JSON from standard input. `capabilities call` uses `apiVersion: 1` with capability `id`/`version`/`args`; `list`/`query`/`validate`/`preview`/`result`/`cancel`/`revoke` only bind to local callers and time-limited, revocable sessions, and do not prompt for write confirmation, while `submit`/`undo` and formal `apply`/`restore` still require you to confirm each item in the DesktopGo interface. Success results go to standard output; failures go to standard error with a non-zero exit code. Preview only generates a W02 draft and does not write the layout. Applying moves the selected icons out of their original positions into new folders and re-lays them out. Pending plans are valid for 15 minutes. After switching views, modifying icons, or changing the layout, expired operations are rejected — read and preview again.

Successful responses include `apiVersion: 1`. The capability list returns the actually registered operations by page, with risk, parameter constraints, dependencies, and preview/restore support; when local host conditions are missing, it returns `unavailableReason` and `gap`. `layout result` only queries redacted status and results — it does not return the layout, approval details, or authorization credentials. Apply and restore each require local confirmation, and external callers cannot approve on their own. To cancel a plan that has not been applied, run `desktopgo-cli access revoke --plan-id $preview.planId`; even if the confirmation dialog is already open, clicking Allow after a successful revoke will not write the layout. For an applied plan, use `layout restore`.

### 🔎 Global search

- Integrates Everything search, mixing shortcut entries with local files
- “Best match” pins frequently used icons and file hits to the top, with configurable best-match directories
- Search history, filters (files/folders/programs/images/videos, and more), sorting, and keyboard navigation
- Path matching, case-sensitive matching, regular expressions, and whole-word matching
- A result preview pane to confirm content before opening
- Loads the full result snapshot at once plus virtual scrolling, keeping large result sets smooth

### 🎨 Wallpaper and appearance

- Built-in curated wallpaper library: six pre-bundled wallpapers, available offline, applied with one click
- Online wallpaper sources: Bing daily wallpapers, Wikimedia Commons, Wallhaven, and Pexels
- Custom local images as backgrounds, with adjustable mask opacity and blur strength; backgrounds support cropping and original-image management
- Light / dark / follow-system themes; accent colors can be extracted automatically from the wallpaper
- A global superellipse (continuous-curvature) corner system unifying window and icon corner radii
- Icon size, corner radius, opacity, and title line count are all adjustable; the interface supports switching between Simplified Chinese and English

### ⚙️ Settings and updates

- Settings pages cover: General, Appearance and wallpaper, Search behavior, Icon library management, AI settings, Updates, and About
- The icon manager page supports viewing, searching, bulk operations, and invalid-icon scan cleanup
- Connected to the GitHub Releases update channel: the app checks for and silently downloads signed update packages in-app (`latest.json` + signature)

## 📊 Feature comparison

| Capability | DesktopGo | Windows native desktop | Everything alone |
| --- | --- | --- | --- |
| Unified entry point | Launching, organization, and search integrated into one interface | Entry points are scattered across the desktop, Start Menu, File Explorer, and elsewhere | Focused mainly on file search |
| Global shortcut summoning | Supported, default `Ctrl+Space` | Not a core capability | Supports a search window, but not desktop organization |
| Icon library organization | Paged / scroll-grouped, drag-and-drop, folders, Dock | Basic arrangement only | Not supported |
| AI smart grouping | Supported (requires configuring a model API yourself) | None | None |
| File search | Supported, depends on an installed Everything | Limited | Strength |
| Search result preview | Supported | Limited | Not a core capability |
| Wallpaper and appearance customization | Built-in / online wallpaper library, accent colors, corner system | Basic wallpapers | None |
| Local layout and settings persistence | Supported | Scattered | Search-side configuration only |

## 🗺 Roadmap

### ✅ Completed

- [x] Launchpad global shortcut, tray residence, hide-on-blur, and keep-window modes
- [x] Unified icon library: drag sorting, paged and scroll-grouped layouts, folders and Dock
- [x] App discovery: Start Menu scanning, registered apps, UWP/MSIX Store apps, bulk import
- [x] Everything mixed search, best match, history, filters, sorting, and result preview
- [x] AI smart organization: multi-protocol model access, grouping-plan preview and application, category knowledge base
- [x] Built-in / online wallpaper library, themes, and continuous-curvature appearance system
- [x] Settings page, icon manager page, and GitHub Releases signed update pipeline

## ⚠️ Current limitations

- Windows only
- File search currently only supports “installed Everything”
- AI organization requires configuring a model API yourself (OpenAI / Anthropic / DeepSeek or a compatible endpoint)
- The `customapp` directory is currently scanned one level deep only; subdirectories are not recursed

## 🛠 Quick start

`master` is the only long-lived trunk. Before developing, read the [branch and contribution guide](CONTRIBUTING.md) and the [release process](docs/RELEASE_PROCESS.md).

### Development environment

- Node.js and `pnpm`
- Rust stable toolchain
- Tauri's Windows build prerequisites, such as WebView2 and the MSVC build tools

### Running locally

```bash
pnpm install
pnpm tauri dev
```

Notes:

- `pnpm tauri dev` starts both the frontend and the Tauri desktop shell; it is the project's primary development command
- The dev build shows as `DesktopGo Dev` in the tray, so it can run alongside the installed and test builds. The dev build prefers the saved shortcut, and when there is a conflict it tries `Ctrl+Shift+Space` for this session. To drive the dev build via CLI, install `desktopgo-dev-cli` in the dev build's settings.
- `pnpm dev` starts only the Vite frontend dev server; it suits pure UI debugging but not validating full desktop capabilities

## 📦 Common commands

- `pnpm tauri dev`: start the desktop development environment
- `pnpm build`: build the frontend artifacts into `dist/`
- `pnpm tauri build`: build the desktop installer
- `pnpm build:installer`: build only the NSIS installer (including Simplified Chinese and English resources); local builds do not produce update-signing artifacts, so no `TAURI_SIGNING_PRIVATE_KEY` is needed
- `pnpm build:installer:test` builds a DesktopGo Test build that can coexist with the release build, with index 1 by default. Then run `pnpm build:installer:test 2` and run the `-test.1` and `-test.2` installers in `src-tauri/target/installer-test/release/bundle/nsis/` in sequence to verify upgrade coverage. Rebuilding the same index replaces the corresponding test package.
- Test builds install by default to `%LOCALAPPDATA%\DesktopGo Test` and disable the release update source. They summon with `Ctrl+Alt+Space` by default, and after installing the CLI in settings you can run `desktopgo-test-cli --help` for commands. The release build uses `Ctrl+Space` and `desktopgo-cli`.
- `pnpm test`: run the repository's frontend script tests
- `pnpm lint` / `pnpm lint:fix`: run ESLint (`:fix` auto-fixes)
- `pnpm format` / `pnpm format:check`: Prettier formatting / check
- `pnpm rust:quality`: full Rust quality gate (fmt + strict clippy + check + test + file budget)

## 🧱 Tech stack

- Frontend: React 19, TypeScript, Vite 7, Tailwind CSS 4
- Desktop container: Tauri 2 (official plugins: updater, global-shortcut, store, dialog, and more)
- Local capabilities: Rust, Windows API, rusqlite
- State and interaction: Zustand, dnd-kit, Framer Motion, Radix UI
- Search: Everything SDK + IPC
- AI: direct OpenAI / Anthropic / DeepSeek access (compatible gateways supported)
- Persistence: Tauri Store + SQLite

## 📁 Project structure

```text
DesktopGo/
├─ src/                     # React frontend
├─ src-tauri/               # Tauri / Rust / NSIS packaging configuration
│  ├─ src/                  # Tauri commands, Everything, icon catalog, AI, and layout logic
│  ├─ nsis/                 # Windows installer hooks and language files
│  └─ resources/            # Everything SDK and install resources
├─ public/wallpapers/       # Built-in curated wallpapers
├─ website/                 # Static website and README screenshot assets
├─ scripts/                 # Quality-gate and build helper scripts
├─ docs/
│  ├─ RELEASE_NOTES/        # Release notes
│  └─ USER_GUIDE.*.md       # User guides (Chinese and English)
├─ .github/workflows/       # CI / release / website deployment workflows
├─ LICENSE.txt              # Project license
└─ README.md                # English documentation
```

## 🧩 Data and directory notes

### `customapp` directory

- When `customAppDir` is not explicitly configured, DesktopGo defaults to the `customapp/` directory next to the executable
- If the directory does not exist, the app creates it automatically
- Only the first level of the directory is scanned; subdirectories are not recursed

### Local persistence

- General settings are written to `settings.json` via Tauri Store
- Launchpad layouts, search settings, and other state are written to `app_state.db` in the local app data directory via SQLite
- AI model access configuration is stored separately in `aiConfig.json` (API keys stay local only)
- Wallpaper originals, icon caches, and other resources are all stored in the local app data directory
- Apart from AI model calls and online wallpaper sources, all features run locally and depend on no account system

## 🔧 Troubleshooting

### Search unavailable

Check the following first:

- Is Everything installed?
- Is Everything already running?
- Are DesktopGo and Everything running at the same privilege level?
- Was the Everything install option checked when installing DesktopGo?

### `customapp` items not showing

- Confirm that `customAppDir` in Settings points at the expected directory
- Remember that `customapp` only scans one level deep; files in subdirectories are not included

### AI organization unavailable

- Check the model access configuration under “Settings → AI” (Base URL, API key, model name)
- When using a compatible gateway, confirm the protocol selection is correct (OpenAI-compatible: Responses or Chat Completions)
- Confirm the current network can reach the selected service address

## 🤝 Friendly links

- [linux.do](https://linux.do/)

## 📄 License

This project is released under the MIT License; see [`LICENSE.txt`](LICENSE.txt) for details.
