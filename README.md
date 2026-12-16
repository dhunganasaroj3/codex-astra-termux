# Codex Astra for Termux

Run `codex-astra` in Termux on ARM64 Android to open the native Codex CLI
with `gpt-6.3-astra` selected. This independent launcher uses a separate
command, so you can keep your existing `codex` installation. It needs no
root access.

The package bundles Codex 0.178.0, its code-mode helper and the two OpenSSL
4 libraries required by the Termux build. The launcher adds those libraries
to the search path for Codex and its child processes. It leaves the system
libraries, APT repositories and shell startup files alone.

## Requirements

- ARM64 Android with Termux installed under `/data/data/com.termux/files/usr`.
- Node.js and npm, Git, coreutils, libc++ and Termux's normal execution support.
- About 500 MB for the archive and extracted files, plus space for npm's cache.
- An account with [access to GPT-6.3 Astra](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt).
  Model requests require an internet connection.

## Build the package

This repository contains the source. Build the Android tarball on Linux
with Node.js 20+, npm, curl, dpkg-deb and sha256sum.

```sh
git clone https://github.com/dhunganasaroj3/codex-astra-termux.git
cd codex-astra-termux
npm test
npm run build
mkdir -p dist
npm pack --pack-destination dist
(cd dist && sha256sum codex-astra-termux-0.178.0.tgz > codex-astra-termux-0.178.0.tgz.sha256)
```

The builder downloads ARM64 archives from Termux and checks the SHA-256
digests in [sources.json](sources.json) before extracting them. It verifies
the executables and libraries again before packaging. Termux mirrors can retire
older revisions. To build from a local cache containing the pinned `codex.deb`
and `openssl.deb` archives, use `npm run build -- /path/to/cache`.

## Install in Termux

Copy the tarball and its checksum from `dist/` to the phone. Run these
commands in the directory containing both files.

```sh
sha256sum -c codex-astra-termux-0.178.0.tgz.sha256
npm install --global --offline --ignore-scripts --no-audit --no-fund ./codex-astra-termux-0.178.0.tgz
codex-astra --version
codex-astra
```

Once the package is available on npm, you can also install it directly
with `npm install --global codex-astra-termux`.

## Use the launcher

Open `/model` in Codex to check the current selection. The launcher uses your
normal Codex sign-in, settings and conversation storage. Keep only one
client active in a given conversation.

```sh
# Start a session with an explicit model
codex-astra -m gpt-6.1-terra

# Run a non-interactive task
codex-astra exec "Summarize this project"

# Remove the launcher
npm uninstall --global codex-astra-termux
```

The launcher is licensed under Apache-2.0. See [NOTICE](NOTICE) for
attribution and the licenses included with the native files.
