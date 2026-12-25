# DesktopGo AI Assistant: Integration Acceptance and Actions Not Yet Opened

Baseline `dcb1b2e`. **Does not yet have full-release acceptance evidence**. Unless otherwise noted, code paths are relative to `src/components/ai/`. Run `pnpm test` (synthetic input, controlled IPC, temporary database), or `pnpm test src/components/ai/integration/acceptance.test.js` to view the ledger assertions. Per-action records are in [ledger.js](../src/components/ai/integration/ledger.js); from the repository root you can run `node --input-type=module -e "import {actions} from './src/components/ai/integration/ledger.js';console.table(actions)"` to view entry point, priority, risk, AI, CLI, reason, and test case. This table grants no permissions.

## Three Independent Metrics

- **Registration**: Cross-checked against settings types, search navigation, Assistant/Cards controller calls, grouping and resource schemas, product exports, and CLI routes, deduplicated 170/170 source actions have records. An additional 18 queue, undo, web, usage, categorization, and scenario actions, etc., were manually registered, for a total of 188 entries (P0 87, P1 69, P2 32). The 13 positioning keys for search preferences are grouped into the same save action; additional unsupported items are listed separately. Static checks do not equal enumerating all window controls: new components must be integrated into source checks, and this cannot be used to claim the full-application registration rate has reached 100%.
- **AI implementation rate by action target**: P0 44/46, P1 39/44, P2 13/13, for a total of 96/103 (93.2%). Counted by code path rather than real-device results, the numerator includes 20 targets that are read immediately, 5 targets that are previewed immediately, and 71 modifications that can be sent for the user's own confirmation. The first two categories are not writes. The denominator retains six gaps and one web operation that has not passed the release gate. The remaining 85 user actions (gestures, private records, authorization, local management, etc.) are not counted in autonomous capability; this does not mean the model can act on the user's behalf. On an all-actions basis, it is 96/188.
- **Acceptance**: P0 19/23 (82.6%) satisfy scenarios within the controlled scope in the table below; 01, 08, 13, and 19 only completed partial verification and are not counted as passed. No Windows real-device, installation, or external-delivery sign-off has been obtained. The 14 extension and Pi entries each indicate their verification boundaries; do not use the automated suite's pass rate as a substitute for the release pass rate.

### Settings That Can Be Located but Cannot Be Modified by the Assistant

The `six real settings controls` check in `integration/acceptance.test.js` checks that the following six `settingId` values exist simultaneously in settings search and real controls, and that the CLI does not expose them; also see `../settings/AppearancePresetPicker.test.js` and `../settings/settingsSearchCatalog.test.js`. Parameter ranges are in `settings/catalog.ts` and `product/search/options.ts`. The risks below are review recommendations, not new authorizations.

| Setting entry / Control | ID | Reason and Risk |
| --- | --- | --- |
| Settings → Appearance Presets / AppearanceSettingsCards | appearance-presets | L2 individually adjustable items; cannot be applied as a complete set by preset identity |
| Search → Use Launch History to Optimize Ranking / ShortcutUsageSettings | shortcut-ranking | L3 collecting usage habits requires separate permission |
| Search → Best Match Folders / BestMatchFolderSettings | best-match-folders | L3 directories are selected by the user personally, not specified by the model |
| Search → Registered Applications / BestMatchFolderSettings | registered-apps | L3 included sources do not belong to query preferences |
| Search → Included File Types / BestMatchFolderSettings | catalog-file-types | L2 index scope is not a temporary result type |
| Search → Auto-connect Runtime / SearchSettingsPanel | auto-start-runtime | L3 can be diagnosed and located; it does not mean enabling the service |

### Assembly and CLI Limitations

Retain the single `mountAssistantConsumers` in `useOpenAiWindow`, per-task registration in `conversation/controller`, the history-import barrier in `useAiSessionStartup`, and the single metering in `conversation/run`. No need to add listeners again, introduce a development-machine Pi, or modify the lock file. `src-tauri/src/lib.rs` has registered the three web commands status/search/cancel; optional components depend on the [dual-digest gate](../scripts/ai-web/README.md) and are not enabled with normal builds. There are 38 settings catalog entries in total, 31 of which have planned paths; the remainder are internal onboarding, hidden-entry appearance, file policies, and user-selected directories, and do not provide generic writes.

The only external entry point is the DesktopGo CLI. `cli/registry.ts` has 14 read/validation and 12 draft IDs; mapped to the ledger, these are 12 reads and 14 preview-and-request actions (settings calculated by field). Only `iconSize`, `titleLineCount`, and `themeMode` enter the settings whitelist in `cli/protocol.ts`. `call` requires apiVersion 1; only when the caller, plan ID, and revision match can it submit, check results, cancel, or undo. A single lease is 80 seconds; submitting approval is also subject to the plan update time plus 15 minutes limit, and undo requires that it has been applied, is recoverable, has been reconfirmed, and has no conflicts. Revoking authorization does not reverse completed operations. The original layout `list/get/validate/preview/apply/restore/result/revoke` still goes through an independent compatibility branch and cannot substitute chat approval. Legacy Pi: full set 21, streamlined 13, existing card authorizations 10; the tool list does not equal user capability.

## P0 Evidence and Primary Owner

All files below are `.test.js` (suffix omitted). F2 uses `contracts/tests/contracts` to verify expiry, rejection, and baseline changes; compensation additionally uses the real plan coordinator and injected failures. Test assertions are based on state, events, and read-back, not screenshots.

| Test Case / Primary Owner | Actual Entry, Evidence, and Observation |
| --- | --- |
| P0-01 W11 partial | `conversation/host` F1: Feed back the Git drag to the preview channel, change Entertainment, revoke the theme; only VS Code and Steam change groups, Dock, pagination, and member set remain unchanged, preserving small icons. Rebuild the session to check history, undo, and read back; this is not an OS restart. |
| P0-02 W08 | `conversation/host`, `groups/groups`: The current group is limited by ID, a same name does not expand authorization, and pinned folders and other groups remain untouched. |
| P0-03 W03 | `conversation/host`: Edit empty group, reorder to first position, move entire folder, original IDs and sub-items preserved. |
| P0-04 W03 | `groups/groups`: First group, middle group, specified destination, and merge order correct; reject deleting the last group. |
| P0-05 W03 | `groups/groups`, `conversation/host`: Within-group ordering, sidebar planning, and paginated folder creation are separate. |
| P0-06 W10 | `preview/preview`, `plans/plans`: Measure by target size, cascade removal by mode, retain independent items, exiting does not write the formal layout. |
| P0-07 W04 | `settings/settings`, `effects/consumers`: Read-only query, lower bounds and category defaults, consumer status assertions. |
| P0-08 W05 Partial | `effects/desktop`, `effects/effects`: Simulated occupancy, old keys not registered, compensation failure; distinguish saving from taking effect. Not actually registered. |
| P0-09 W02 | `plans/plans`: SQLite CAS rejects old versions, duplicate windows do not duplicate database writes. |
| P0-10 W02 | `plans/plans`, `plans/recovery`: Partial failure item-by-item compensation, unrecovered items require verification, reverse operations retain independent modifications. |
| P0-11 W01 | `runtime/runtime`, `conversation/host`: Hidden items, paths, and instruction-style names do not grant permissions; protection changes intercept writes. |
| P0-12 W01 | `runtime/runtime`: Rejected suggestion drafts, simplified discovery available, revocation aborts and discards late results. |
| P0-13 W11 Partial | `aiSessionStartup`, `aiPreview`: Old session read-back, reject incompatible library/mode. `cli/protocol`, `plans/confirmation` go through the compatibility flow and verify revocation status; installed CLI not started. |
| P0-14 W11 | `integration/acceptance`: Settings, simplified tools, controls, and CLI three-field verification; missing UI, missing schema, no reason, and no use case each trigger failure. |
| P0-15 W06 | `web/web` F3: Closing, rejecting, and layout-only make zero requests; partial approval only dispatches selected public products. |
| P0-16 W06 | `web/web`, `web/view`: Fixed official website sources visible; ambiguity, ads, and no results are not adopted; do not execute external instructions. |
| P0-17 W06 | `web/web`: Same-product deduplication, cache reuse and invalidation, explicit corrections take priority, retain deletion records. |
| P0-18 W06 | `web/web`, `conversation/host`: Missing component, budget, timeout, and revocation do not retry; late results after stopping are invalid; local paths are independent. |
| P0-19 W06 Partial | `web/web` and Rust web tests only check synthetic samples and dispatch boundaries. Not installed on a machine without Pi, real recipients not verified. |
| P0-20 W09 | `../settings/aiUsage/settings`, `../../lib/aiUsage/usage`: Search location, cross-day filtering and session total comparison, no new requests added. |
| P0-21 W07 | `../../lib/aiUsage/usage` F4: 1 task, 2 requests, 1000 input including cache, 200 output, 1200 total, retrieval and hit each 1, replay does not increase. |
| P0-22 W07 | `runtime/sseUsage`, `../../lib/aiUsage/usage`: Failure/cancellation retains the reported portion, missing price is not treated as free. |
| P0-23 W07 | `../../lib/aiUsage/usage`: Temporary database reopening, history import, segmented clearing with secondary confirmation, old sessions not backfilled, no body text. |

## Extension Entry Points and Review Limitations

`B1` refers to `conversation/host` calling `resourceFlow.js`, and `B2` refers to `product/integration.test.js`. The following are all controlled tests and do not represent that the corresponding native system, outbound sending, or personal operation has been completed.

| ID | Entry, evidence, and still to confirm |
| --- | --- |
| RES-01 | IconAuditResults, B1 and `resources/audit/audit`, limited visible IDs read-only; actual file availability pending verification. |
| RES-02 | ResourceControls, B1 and `resources/entries/entries`, batch handles, editing, rejection, and revocation; real file selection and source file consequences not tested. |
| RES-03 | CategoryDraftForm, B1, `resources/categories/visibility`, categories and layout separated; hidden restoration verified only on this machine, real PIN not used. |
| RES-04 | Launcher component, B1 and `resources/widgets/widgets`, draft created after measurement and then revoked; actual DPI pending verification. |
| LIB-01 | LibraryDrawer, B1 and `resources/library/library`, version lock, comparison, preview, and revocation; cross-screen adaptation pending verification. |
| APP-01 | SearchResultCard, B2 temporary results, preference CAS, and rejection; five search gaps see above, real program not started. |
| HELP-01 | HelpCard, B2 and `help/help`, locating local facts and sources by version; personal logs not read. |
| OPS-01 | BackupGuide, B2 blocks on backup failure first; real ZIP, restore, and restart must be done by the individual. |
| OPS-02 | ModelUpdateCard, B2 public models read-only, switching and updating approved separately; no real update or switch key obtained. |
| PRO-01 | ScenarioManager, B2 and scenario tests, save, compare, and switch verification; real multi-window combined effect pending verification. |
| MEM-01 | PreferenceEditor, B2 and protection regression, suggestions are not authorization; actual verification by the individual pending. |
| AUTO-01 | AutomationManager, `automation/automation`, off by default, trial run, expiry, deduplication, and revocation; no real scheduled task run. |
| VIS-01 | WallpaperThemeCard, B2, `visual/visual`, synthetic color schemes and independent licensing; no personal images or visual sending. |
| EXT-01 | DesktopGo CLI, `cli/protocol`, version, reading, requesting, rejecting, revoking, and permission revocation; installed version process identity pending verification. |

## Pi Ecosystem and Core

Six items are product integrations and do not indicate installation of same-named extensions. Apart from networked components, all are verified against the existing React/core implementation; no paid services used.

| Project | Entry and evidence |
| --- | --- |
| pi-web-access | WebEvidence / `web/web`, only simulates restricted verification, publication pending verification. |
| pi-ask-user | Cards / `conversation/host`, clarification answers do not include approval. |
| pi-tool-search | discover_tools / `runtime/runtime`, paginated discovery after authorization. |
| pi-tracker | Usage statistics / `../../lib/aiUsage/usage`, metered per task with budget reminders; unpriced items are unknown. |
| Pi Skills | Skill management / `skills/skills`, B2, steps executed according to the selection and do not carry a license. |
| pi-knowledge-search | HelpCard / `help/help`, bundled local search; does not scan user directories. |

All core paths are driven by `runtime/runtime.test.js`, using synthetic transport; real service streaming behavior is pending verification.

| API | Wiring and Observations |
| --- | --- |
| beforeToolCall | `piAgent` → `runtime/catalog`, rejects exceeding authority and exceeding budget. |
| afterToolCall | Same catalog, blocks repeated invalid calls after failure. |
| agent.state.tools | `piAgent`, `runtime/controls`, streamlined dynamic loading and clearing on revocation. |
| agent.steer() | `runtime/controls`, `conversation/host`, narrows the scope; old drafts become invalid. |
| agent.followUp() | `runtime/controls`, queued deduplication; unstarted items can be cancelled. |
| transformContext | `piAgent`, continues within the same scope; revoked history is not injected. |
| agent.subscribe() | `piAgent` and `runtime/controls`, progress and F4 events are deduplicated. |

## Subsequent Verification and Rollback

After authorization, rerun F1's real drag, restart, and undo in an isolated Windows test user; compare Settings and Launchpad in two windows; artificially occupy a hotkey to verify system registration and compensation; the installed CLI executes the old flow with the same caller, and changing the caller should be rejected. Online access also requires approval of offline components and a clean NSIS environment; first verify zero requests when closed, then separately approve the fixed DBeaver sample, and verify `api.exa.ai`, fields, request count, and the queue after stopping; do not judge by search result ranking. Rust by default ignores `component_probe` and the icon cache benchmark, which cannot count as passing. No personal data was touched, and no installation or real outbound transmission was performed.

This change aligns the bilingual entry points, adds integration tests and a checklist; there are no new migrations, listeners, or permissions. On rollback, the entry text and its tests can be restored individually; acceptance files do not participate in the runtime. The risks of old modules do not disappear just because they are removed from the checklist.
