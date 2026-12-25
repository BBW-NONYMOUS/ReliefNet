# Branches, tags and releases (mobile)

The full branch model is in the backend repository, `disasterRelief/docs/branching-and-releases.md`. In short: `main` = what residents can install, `develop` = the next release, `feature/*` → pull request into `develop`, `release/x.y.z` and `hotfix/x.y.z` merge into `main` and back into `develop`. No force-pushes to `main` or `develop`.

## App-specific rules

- **A `v*` tag is a public release.** Pushing a tag such as `v1.1.0` runs `.github/workflows/android-apk.yml`, which builds a signed APK and publishes it as a GitHub Release. Create tags only on `main`, only for builds you want residents to install.
- **Version name** is `version` in `app.json` (`MAJOR.MINOR.PATCH`). Bump it in the release branch so it matches the tag.
- **Version code** (`android.versionCode`) comes from `ANDROID_VERSION_CODE`, which CI sets to the workflow run number, so it always increases. Do not set it by hand.
- **Old versions stay in use.** Phones update late. A release must keep working against the live backend, and a backend release must keep working with the oldest app version still installed. Write the supported backend version in the release notes.
- **Offline queue.** Before releasing, test that records already waiting in the queue from the previous version still send after the update.

## Local checks

- `npm run check` (typecheck, lint, tests) must pass before a pull request.
- The pre-commit hook in `.githooks/pre-commit` runs Prettier and ESLint on the files you staged. `npm install` enables it automatically (the `prepare` script sets `core.hooksPath`). To enable it by hand: `git config core.hooksPath .githooks`.
