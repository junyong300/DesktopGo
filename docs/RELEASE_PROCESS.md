# DesktopGo Release Process

`master` is DesktopGo's only long-term main trunk. Regular versions are released from `master`, and official versions are recorded with `vX.Y.Z` tags. When parallel acceptance or patching a released version is needed, see [Branch Management](../CONTRIBUTING.md).

## Preparation

### 1. Update Version Number

The version number needs to be synchronously updated in the following 3 files (for example, upgrading from `1.0.7` to `1.0.8`):

- `package.json` → `"version": "1.0.8"`
- `src-tauri/tauri.conf.json` → `"version": "1.0.8"`
- `src-tauri/Cargo.toml` → `version = "1.0.8"`

### 2. Create Release Notes

Create a release notes file for the corresponding version in the `docs/RELEASE_NOTES/` directory, for example `v1.0.8.md`.

**File format reference**:

```markdown
# DesktopGo v1.0.8 🎉

Briefly describe the main update direction for this version.

## New Features 🚀

- **Feature Name**: Feature description

## Fixes and Improvements 🛠️

- **Fixed Item**: Fix description
- **Improved Item**: Improvement description

This release has synchronously updated the application version number (package.json / tauri.conf.json / Cargo.toml) and the release notes file, meeting the requirements of the existing GitHub Actions release process.
```

### 3. Commit Version Changes and Confirm the Release Commit

Use `1.0.8` as an example. First commit the version information and release notes on the task branch, verify the project version in `Cargo.lock`, then merge the changes into `master`.

```bash
git add -- package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock docs/RELEASE_NOTES/v1.0.8.md
git diff --cached --stat
git commit -m "chore(release): Prepare release v1.0.8"
```

If merged via PR, after merging run `git switch master` and `git pull --ff-only`. If merged locally, on `master` run `git push origin master`. Before running the release workflow, verify the commit SHA on GitHub to ensure the tag and installer correspond to the same code.

## Release Steps

### Step 1: Create a Test Build

1. Visit: [Release Workflow](https://github.com/Aixbox/DesktopGo/actions/workflows/release.yml)

2. Click the **"Run workflow"** button

3. For regular releases, select **master**; for parallel acceptance or hotfixes for old versions, select the corresponding pushed `release/*` or `hotfix/*` branch.

4. Click **"Run workflow"** to run

**The workflow will automatically**:
- Check version number consistency (package.json / tauri.conf.json / Cargo.toml)
- Check whether the release notes file exists (`docs/RELEASE_NOTES/v<version>.md`)
- Build the Windows installer (NSIS format)
- Create a draft Release, tag format: `v<version>-test.<run_number>.<run_attempt>`
  - For example: `v1.0.8-test.123.1`
- Upload the installer and `latest.json` (in-app update manifest)

### Step 2: Check and Publish the Release

1. Visit: [Releases Page](https://github.com/Aixbox/DesktopGo/releases)

2. Find the draft Release just created (title similar to: `DesktopGo Test Build v1.0.8 (Build 123.1)`)

3. **Check the contents**:
   - ✅ Whether the release notes are correct
   - ✅ Whether the installer file exists (`.exe` file)
   - ✅ Whether the `latest.json` file exists
   - ✅ Whether the signature file (`.sig`) exists

4. **Edit the Release**:
   - **Change the title**: `DesktopGo Test Build v1.0.8 (Build 123.1)` → `DesktopGo v1.0.8`
   - **Change the tag**: `v1.0.8-test.123.1` → `v1.0.8`
   - **Delete the warning message**: Delete the `> [!WARNING]` warning block at the top
   - **Keep the release notes**: Keep the content read from `docs/RELEASE_NOTES/v1.0.8.md`

5. Click **"Publish release"** to publish officially

### Step 3: Fix the In-App Update URL (⚠️ Important)

**Why is this step needed?**

Although you manually changed the tag from `v1.0.8-test.123.1` to `v1.0.8` in Step 2, the download URLs in the `latest.json` file still point to the test tag, causing 404 errors when updating in the app.

**Steps**:

1. Visit: [Finalize Release Workflow](https://github.com/Aixbox/DesktopGo/actions/workflows/finalize-release.yml)

2. Click the **"Run workflow"** button

3. Select branch: **master**

4. Enter version number: **1.0.8** (may include the `v` prefix: `v1.0.8`)

5. Click **"Run workflow"** to run

**The workflow will automatically**:
- Download `latest.json` from the Release
- Rewrite the download URL from `v1.0.8-test.123.1` to `v1.0.8`
- Verify whether the new URL is accessible
- Re-upload the fixed `latest.json` to the Release

### Step 4: Verify the Release

1. **Verify the Release page**:
   - Visit: https://github.com/Aixbox/DesktopGo/releases/latest
   - Confirm the tag is `v1.0.8` (not a test tag)
   - Confirm the installer can be downloaded

2. **Verify in-app update**:
   - Download `latest.json`:
     ```
     https://github.com/Aixbox/DesktopGo/releases/download/v1.0.8/latest.json
     ```
   - Check the JSON content to ensure all URLs point to the official tag `v1.0.8` (not a test tag)

3. **Test the installer**:
   - Download and install the new version
   - Verify whether functions work normally
   - Test the in-app update function

## Frequently Asked Questions

### Q1: Release workflow fails, indicating version number inconsistency

**Cause**: The version numbers in package.json, tauri.conf.json, and Cargo.toml are inconsistent.

**Solution**: Ensure the version numbers in these three files are exactly the same.

### Q2: Release workflow fails, indicating release notes file not found

**Cause**: The `docs/RELEASE_NOTES/v<version>.md` file does not exist.

**Solution**: Create the release notes file for the corresponding version.

### Q3: In-app update shows a 404 error

**Cause**: Forgot to run the finalize-release workflow, and the URLs in `latest.json` still point to the test tag.

**Solution**: Run the finalize-release workflow (Step 3).

### Q4: How to skip the test build and directly publish the official version?
**Answer**: The current workflow design is to first create a test build, then manually finalize it. This allows:
- Check the build artifacts before release
- Avoid accidental release
- Keep a record of test builds

If you need to modify the workflow to directly publish a formal release, you can edit `.github/workflows/release.yml`.

## Workflow File Description

### release.yml

- **Trigger**: Manual trigger (workflow_dispatch)
- **Purpose**: Create a test build
- **Output**: Draft Release + test tag + installer + latest.json

### finalize-release.yml

- **Trigger**: Manual trigger, requires entering a version number
- **Purpose**: Fix the download URL in `latest.json`
- **Input**: Formal version number (e.g. `1.0.8` or `v1.0.8`)
- **Output**: Fixed `latest.json`

## Version Number Specification

DesktopGo uses [Semantic Versioning](https://semver.org/lang/zh-CN/): `MAJOR.MINOR.PATCH`

- **MAJOR** (major version): Incompatible API changes
- **MINOR** (minor version): Backwards-compatible functionality additions
- **PATCH** (patch version): Backwards-compatible problem fixes

For example:
- `1.0.8` → Fixes and minor optimizations
- `1.1.0` → New features
- `2.0.0` → Major updates, may be incompatible with old versions

## Related Links

- [GitHub Actions - Release Workflow](https://github.com/Aixbox/DesktopGo/actions/workflows/release.yml)
- [GitHub Actions - Finalize Release Workflow](https://github.com/Aixbox/DesktopGo/actions/workflows/finalize-release.yml)
- [GitHub Releases](https://github.com/Aixbox/DesktopGo/releases)
- [Tauri Updater Documentation](https://v2.tauri.app/plugin/updater/)
