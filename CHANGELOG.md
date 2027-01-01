# Changelog

All notable changes to this project are documented here.

## [Unreleased]

### Fixed

- **Signing out during a token renewal no longer opens the session again:** a renewal that answers after a sign-out or after another login is thrown away.
- **A login without a refresh token drops the previous one**, so the next renewal cannot change account.
- **The token no longer reaches another server** through paths such as `//host` or `/\host` with an empty base address.
- **A renewal that fails for lack of network is an `HttpError` of kind `network`**, not "HTTP 0".
- **An unreadable connection history is no longer shown as empty:** the result is `unreadable`; `401` is `unauthorized`, apart from `403` `forbidden`. A client that lists every failure value must handle the two new ones.
- **`allRefreshTokens()` lists everything `clear()` removes**, the saved login included in a view started from a launch address, so it can be revoked.
- **A browser that refuses to store keeps the session in memory** instead of falling back to the login saved on the device.
- **`build.bat` fails when installing or compiling fails.**

## [0.0.8] - Limits of the preferences and a development tool advisory

### Security

- The lock file takes `minimatch` 11.0.31 (development tools only) in place of 11.0.10, which has a medium severity denial of service advisory (GHSA-p9q2-3w37-w9wr).

- READMEs: the safety note says which real machines motion commands have moved (a 3D printer and a pick and place machine, not a CNC or a laser).

### Changed

- The README files in the eight languages state the current number of automated tests, 183.
- The lock of the shared tools records the current text of `tools/status_lights.py` and `tools/universal_readme_check.py`.
- The name and e-mail of the author are now in the file headers.

### Fixed

- `events(NaN)` asked the server for `limit=NaN`; it now asks for the default 50. A recent list built with `max: NaN` kept every entry without limit; it now keeps the default 10.

### Tests

- New tests pin the exact limits of every preference validator (`finite`, `fraction`, `integerBetween`, `bool`, `shortText`, `oneOf`), odd stored values (null, numbers, texts, arrays), the length and value limits of the connection parsers, the unit changes of `ago` (59 s, 60 s, 59 min, 48 h, a date in the future), the limits of the client header, the limit of the events read and the size limits of the recent list.

## [0.0.7] - A coverage workflow with a floor that only goes up and no scheduled workflows

- **The shared project tool is refreshed:** `doctor` counts a CHANGELOG note written right under the version heading, and the ecosystem release check reports a clear problem when `repositories` is not a list.
- **The README is regenerated from its source:** the iOS app is listed as SwiftUI in the related repositories, in the eight languages.

- **A coverage workflow with a floor:** the new workflow `Coverage` runs the unit tests with the coverage provider of the test runner over `src/` and fails when the line coverage falls under a floor that only goes up (98.51 before the new tests, 99.75 after them; floor 99.7). New tests cover the `put` and `delete` calls, a token that is not sent to an address that cannot be read, and a `Retry-After` given as a date or as something that is neither a number nor a date.

- **The shared tool lock no longer names the removed workflow:** `tools/shared_tools.lock.json` drops `dashboard-dispatch.yml`, which is not part of the repository any more.

- **No workflow runs on a timer any more:** the scheduled triggers (and the notice sent to the central dashboard, where there was one) are removed, so GitHub Actions only works on the software of this repository when it changes or when a person starts it.

## [0.0.6] - A sign-out can revoke every refresh token

- **A sign-out can revoke every refresh token:** `Session.allRefreshTokens()` lists the refresh token of each storage once, so the client can revoke them all before `clear()` removes them. A view started from a launch address does not list the saved login of the browser.

## [0.0.5]

- **A launch token no longer falls back to the refresh token of an earlier login:** a view started from an address that carries a token keeps its own session; its refresh token is only one issued for that view, so a saved administrator login can not take over the tab when the launch token expires. Typing a login or signing out ends the launch state.
- **The manual production-files build no longer refuses a four-component version:** `package.json` and `package-lock.json` must equal the first three components of the manifest version (npm has no fourth component) and agree with each other, and the archive keeps the name of the manifest version. The rule lives in `tools/extra_checks.py` (`dist-version`), the workflow runs it, and the validator tries it on made-up folders (three components equal, four components with a three-component `package.json`, and a different `package.json` or lock failing).

- **Four more scenarios in the simulation bench, and its description:** ten parallel calls with an expired token and a shared refresh cause one refresh, a server that is off in the middle of a refresh leaves the sign-in for the next call, an outage longer than the retries leaves the sign-in untouched and ends when the server is back, and a restart that forgets every token signs the person out and a new sign-in works. `docs/SIMULATION.md` lists every scenario and the physical test that is still pending, and the evidence of the manifest is now `simulator`.
- **The SDK pin and the shared tools are up to date:** the SDK dependency names the newest release tag, and the shared tools are the canonical copies again.
- **More tests of the kit and a simulation bench with a coverage report:** `tests/messages.test.ts` checks the eight languages of the catalog (a text for every key, the same placeholders in every language, European Portuguese, language picking and filling), `tests/storage.test.ts` the storage helpers (a storage that refuses, JSON that cannot be written, a seeded round trip, the browser storage that is missing or throws) and the observable store (no notification for the same value, listeners that stop or start during a change), and `tests/simulated-server.test.ts` runs the real client, session and connection history against a simulated HYDRA-UMC server: sign-in, a token that expires and is refreshed once, bursts of 503, a rate limit, a cut answer, a server that never answers, a dropped connection, a cancelled call and a seeded storm of faults. The new workflow "Simulation bench" runs the scenarios and prints the coverage of the kit.

- Build version synchronized with `hydra-umc.project.json` and the repository-native version source.

## [0.0.4] - **README: the platform statement:** a note says that where the README speaks of the CM5 it means the pilot bench that runs today, and that the target platform of HYDRA-UMC, an NVIDIA Jetson Orin NX 16 GB, is a design that has not been built or tested.
- Added the manual workflow dist-build.yml that builds the installable package (package.json, LICENSE and the compiled dist/) as hydra-umc-studio-kit-<version>.tgz twice, compares the bytes, and uploads it with SHA256SUMS, a... (and 1 more changes)

- Added the manual workflow `dist-build.yml` that builds the installable package (`package.json`, `LICENSE` and the compiled `dist/`) as `hydra-umc-studio-kit-<version>.tgz` twice, compares the bytes, and uploads it with `SHA256SUMS`, a build manifest and a build attestation, so a client can install it from a release by https URL and hash instead of a git address.
- Added the build watchdog workflow that opens an issue when a manual build stays stuck.

## [0.0.3] - The build test of the repository compiles only on CI or when allowed: for the stacks that compile (rust, go, android, flutter, firmware-c), tools/buildtest.py prints BUILDTEST=SKIPPED with exit status 2 on a plain PC, never a... (and 1 more changes)

- **The build test of the repository compiles only on CI or when allowed:** for the stacks that compile (`rust`, `go`, `android`, `flutter`, `firmware-c`), `tools/build_test.py` prints `BUILD_TEST=SKIPPED` with exit status 2 on a plain PC, never a pass; `ALLOW_LOCAL_BUILD=1` allows it and a CI runner always may. The `python` and `node` stacks are not locked.

- **The configured API address loses its trailing slashes in one pass:** a very long run of slashes could take quadratic time with the regular expression used before; a test with a hostile address covers it.

## [0.0.2] - The package builds itself when a client installs it from a release tag, so the compiled dist is available without a separate build step

- **The package builds itself when a client installs it from a release tag** (`prepare` runs the TypeScript build), so `npm install github:JuanenRac/HYDRA-UMC-STUDIO-KIT#<tag>` gives the compiled `dist/`.

## [0.0.1] - First version of the shared kit for the web clients, with no runtime dependencies and no framework

- **`createSession`:** the access and refresh tokens in the session storage by default and in the local storage only when the person asks to stay signed in; a token that arrives in the address is read from the fragment (the query form is a switch, off by default), kept for that view only and removed from the address.
- **`createHttpClient`:** a timeout on every attempt, bounded retries with a doubling wait for the calls that are safe to repeat (never a POST on its own), `Retry-After`, one token refresh on a 401, the token sent only to the configured origin (a switch, off by default), and `HttpError` with a kind (network, timeout, aborted, http, parse), the status and the message of the server, never the token or the query.
- **`resolveApiBase`, `apiUrl` and `wsUrl`:** the address of the server in development behind a proxy and in a static build.
- **`createConnectionsApi`** with the parsers of the client list and of the sign-in history, `ago`, `isFailure` and `clientHeader`; **`createRecentList`** for the recent choices of a person.
- **`createPrefs`** with validators for the local preferences, **`createTourController`** for guided tours (never starts by itself unless asked, offers a tour again when its version is raised) and a small observable store that React binds with `useSyncExternalStore` in one line.
- **The texts the kit returns to a person** (server errors, tour buttons, sign-in events) in English, Spanish, German, French, Italian, Japanese, Chinese and European Portuguese.
- **`docs/API.md`** documents the API and **`docs/MIGRATION.md`** the steps for HYDRA-UMC-STUDIO to consume the kit and how each step is checked. 86 tests with fakes for `fetch` and for the storage.
