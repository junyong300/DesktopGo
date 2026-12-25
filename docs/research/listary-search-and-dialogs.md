# Listary Search Window and File Dialog Boundaries

This page preserves publicly documented behavior and DesktopGo prototype judgments; the specific reverse-engineering evidence chain is consolidated in the [Listary File Dialog Bottom Search Box Reverse-Engineering Analysis](listary-quick-switch-implementation.md). This round did not perform Listary runtime UI operations and does not claim a complete window observation.

## Confirmed Behavior and Structure

Public help describes Quick Switch as usable in the Windows File Dialog, providing search, favorites, and history entries in open, save-as, and folder-selection scenarios. The help page also lists integration options for Explorer, File Dialog, Folder Dialog, and some third-party file managers. User behavior can be confirmed at the product level, but the specific window creation and navigation APIs still require binary or runtime evidence. [Quick Switch](https://help.listary.com/quick-switch) · [Integration](https://help.listary.com/options-integration) · [Search Files](https://help.listary.com/search-file)

A local read-only process and module enumeration observed Listary.exe, listary-core.exe, Listary.Service.exe, ListaryHookHost32.exe, and ListaryHookHost64.exe running, with Explorer loading Listary Hooks DLLs. This fact only shows that processes and modules exist; it does not prove the injection method, call order, search-box creation process, or navigation call chain.

REA static evidence shows Listary.exe is a .NET Framework 4.8, WPF, AnyCPU, IL-only assembly, referencing Listary.FileAppPlugin, Listary.FileAppPlugin.Host, Listary.Interop, Microsoft.WindowsAPICodePack.Shell, and System.Windows.Forms. Listary.FileAppPlugin.dll exposes IFileAppPlugin, IFileWindow, IFileTab, IGetFolder, IGetFileTabs, IOpenFolder, IOpenFolderAndSelectFile, IOpenFile, as well as BindFileWindow, GetCurrentFolder, GetTabs, and window-navigation members. The Host assembly includes ListaryPluginManifest.json reading, plugin assembly loading, interface discovery, and IFileAppPluginHost's SendMessage, SendCopyData, and PostMessage. Listary.exe also contains the FileManagerSearchWindow, DialogSearchWindow, and SearchBarViewModel window and state members. Listary.Interop.dll and Listary.exe contain Shell/Win32, COPYDATASTRUCT, SendMessage, PostMessage, SHCreateItemFromParsingName, and OpenFolderAndSelect declarations. See the main document for complete Evidence IDs and limitations.

## DesktopGo Prototype Boundaries

DesktopGo can first build its own companion window. A window-discovery thread tracks a bounded set of standard file windows, recording HWND, PID, position, and session lifecycle. Search results map directories to directories and files to their parent directories, while preserving the original file name and final confirmation action in save-as scenarios.

When a test host of its own holds an IFileDialog object, it can call SetFolder and verify the current directory through GetFolder. Obtaining only an HWND across processes does not directly yield the host's IFileDialog object. For external windows, navigation can only be attempted through verified UI Automation controls, window messages, or host-published protocols, and the directory must be independently read back after refresh. When a UIA pattern is missing, message semantics are unverified, UIPI/integrity levels block access, or the target session changes, automatic navigation should stop and a copy-path fallback should be provided. [IFileDialog::SetFolder](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ifiledialog-setfolder) · [UI Automation](https://learn.microsoft.com/en-us/dotnet/framework/ui-automation/ui-automation-overview) · [Window Messages and UIPI](https://learn.microsoft.com/en-us/windows/win32/winmsg/window-features#window-messages-and-uipi)

32-bit and 64-bit Hook adapters must match the target process and injected component bitness separately. The first version is limited to the same user, the same integrity level, and a verified window set; elevated windows, third-party custom-drawn dialogs, and unknown plugin protocols are deferred to later adapters.

## Evidence Levels

- **Observed facts**: REA static metadata, assembly interfaces/members, P/Invoke declarations, local process and module enumeration, and public help pages.
- **Inference based on static evidence**: Resident processes and 32/64-bit HookHosts access or observe file windows, plugins bind HWNDs and read the current directory, the WPF search window carries input, and results execute navigation through plugins, Host/window messages, or Shell APIs.
- **Not yet verified**: Specific DLL injection methods, per-host adaptation rules, search-window owner/parent/child relationships, runtime UIA/COM, IPC formats, message numbers, third-party compatibility scope, and elevated behavior.

Do not present the above inferences as a runtime call chain observed for Listary. The Evidence links and limitations in the main document are the basis for this research.
