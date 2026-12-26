# Lavish Status for Hermes

![Lavish Status: blindfolded Justice weighs a red cross against a green check](docs/assets/cover.jpg)

[![Release](https://img.shields.io/github/v/release/Senci/hermes-lavish-status?labelColor=1e1033&color=8b5cf6&style=flat-square)](https://github.com/Senci/hermes-lavish-status/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Senci/hermes-lavish-status/check.yml?branch=main&label=CI&labelColor=1e1033&style=flat-square)](https://github.com/Senci/hermes-lavish-status/actions/workflows/check.yml)
[![Hermes 1.0.8 or newer](https://img.shields.io/badge/Hermes-%3E=_1.0.8-8b5cf6?labelColor=1e1033&style=flat-square)](https://github.com/NousResearch/hermes-agent)
[![Hermes Marketplace](https://img.shields.io/badge/Marketplace-listed-8b5cf6?labelColor=1e1033&style=flat-square)](https://hermes-agent.nousresearch.com/marketplace/lavish-status)
[![MIT license](https://img.shields.io/badge/license-MIT-8b5cf6?labelColor=1e1033&style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Senci/hermes-lavish-status?labelColor=1e1033&color=8b5cf6&style=flat-square)](#star-history)

**A status bar badge in Hermes Desktop for the Lavish review pages that wait on you.**

> Justice is blind. Your status bar doesn't have to be.

[Install](#install) | [Use](#use) | [Settings](#settings) | [How it works](#how-it-works) | [Safety](#safety-and-privacy) | [Troubleshooting](#limits-and-troubleshooting) | [Docs](#documentation) | [Development](#development)

## What it does

[Lavish](https://github.com/kunchenguid/lavish-axi) turns an agent's plans and drafts into HTML pages that you review.
This plugin counts the pages that are stuck on you:

```text
 ... | (x) 2 block  (?) 1 decide | ...
```

- **Red, `block`:** an agent cannot continue without you.
- **Orange, `decide`:** a decision is open.
- **Gone** when both are zero. No news is good news.

Hover over the badge for the page titles, or click it to open the board.

## Install

Needs Hermes Agent and Hermes Desktop 1.0.8 or newer.

> [!IMPORTANT]
> The badge only displays a summary file. The program that writes it, `hx-status.py` from the author's lavish-kit, is not
> part of this repository. Without it, bring your own writer: the [format](#how-it-works) is small.

```sh
hermes plugins install lavish-status --enable
```

The desktop half of a plugin starts switched off. In Hermes Desktop open **Capabilities > Plugins** and switch on
**Lavish Status**. If Hermes was already running, restart the backend or the app once so the plugin's routes load.

Later: `hermes plugins update lavish-status` updates it, `hermes plugins remove lavish-status` removes it.

## Use

There is nothing to open. The badge appears on the right of the status bar as soon as a page waits on you, and follows
the agent you are looking at.

To try it without Lavish, write a summary by hand. The badge shows up within 10 seconds and disappears again after 30:

```sh
mkdir -p ~/.hermes/lavish-kit
python3 - <<'EOF'
import json, pathlib, time
pathlib.Path("~/.hermes/lavish-kit/summary.json").expanduser().write_text(json.dumps({
    "at": time.time(),
    "counts": {"block": 1, "decide": 0},
    "board_url": "https://example.com/",
    "pages": [{"key": "demo", "title": "Demo page", "url": "https://example.com/", "attn": "block"}],
}))
EOF
```

This overwrites an existing summary. A running writer replaces it again.

## Settings

None. The address behind the click comes from `board_url` in the summary.

## How it works

```mermaid
flowchart LR
  W["Status writer"] -- "every few seconds" --> F["~/.hermes/lavish-kit/<br/>summary.json"]
  F --> B["Backend<br/>GET /summary"]
  B -- "every 10 s" --> D["Badge"]
  D -- "click" --> S["Board in your browser"]
```

| Field in `summary.json` | Meaning |
|---|---|
| `at` | Unix time of writing. Older than 30 seconds, or in the future, and the badge hides |
| `counts` | `block` and `decide`, the two numbers |
| `board_url` | `http` or `https` address that a click opens |
| `pages` | list of `key`, `title`, `url` and `attn` (`block` or `decide`), used for the tooltip |

The backend serves the result at `/api/plugins/lavish-status/summary`, with `fresh` telling whether it is current.

## Safety and privacy

- The plugin only reads that one file. It makes no network requests of its own and stores nothing.
- All agents under the same user account on a machine see the same summary.

## Limits and troubleshooting

| What you see | Why | What to do |
|---|---|---|
| No badge | nothing waits on you, the summary is older than 30 seconds, or the desktop half is off | check the file's age, then **Capabilities > Plugins** |
| No badge for a remote agent | the plugin reads the file on the machine that runs the backend | install the plugin there and run the writer there |
| The badge cannot be clicked | `board_url` is missing, or points to `localhost` on a remote machine | set an address that your desktop can reach |

## Documentation

This page is all of it. The code is short, too: [backend](dashboard/plugin_api.py) and [badge](desktop/src/index.js).
Changes are listed under [releases](https://github.com/Senci/hermes-lavish-status/releases).

## Development

Tests need Python 3.11+ and Node.js 22+. The rebuild also needs npm.

```sh
python3 -m unittest discover -s tests -v
node --test tests/route.test.mjs
sh scripts/rebuild.sh        # desktop/src -> desktop/plugin.js
```

Commit the source and the rebuilt bundle together: CI fails if they differ. The build uses pinned versions of esbuild
and [hermes-plugin-ui-kit](https://www.npmjs.com/package/hermes-plugin-ui-kit).

## The family

Seven projects for [Hermes Agent](https://github.com/NousResearch/hermes-agent), one purple aesthetic.

| Project | What it does |
|---|---|
| [Kanban Graph](https://github.com/Senci/hermes-kanban-graph) | Live dependency graph of your kanban boards |
| [Logbuch](https://github.com/Senci/hermes-logbuch) | Your sessions, ranked by value, with a weekly digest |
| [Mergeable](https://github.com/Senci/hermes-mergeable) | GitLab merge requests and Renovate audits |
| **Lavish Status** (you are here) | Status bar badge for reviews that wait on you |
| [Epeios](https://github.com/Senci/hermes-epeios) | Turns ideas into tested Svelte apps |
| [Pyrakmon](https://github.com/Senci/pyrakmon) | SVG drawing and laser preparation |
| [Hygieia](https://github.com/Senci/hygieia) | Audits and trims a Hermes setup |

## Star history

One chart for the whole family. A star moves the line.

<a href="https://star-history.com/#Senci/hermes-kanban-graph&Senci/hermes-logbuch&Senci/hermes-mergeable&Senci/hermes-lavish-status&Senci/hermes-epeios&Senci/pyrakmon&Senci/hygieia&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Senci/hermes-kanban-graph,Senci/hermes-logbuch,Senci/hermes-mergeable,Senci/hermes-lavish-status,Senci/hermes-epeios,Senci/pyrakmon,Senci/hygieia&type=Date&theme=dark">
    <img alt="Star history of the seven projects" src="https://api.star-history.com/svg?repos=Senci/hermes-kanban-graph,Senci/hermes-logbuch,Senci/hermes-mergeable,Senci/hermes-lavish-status,Senci/hermes-epeios,Senci/pyrakmon,Senci/hygieia&type=Date">
  </picture>
</a>

## License

[MIT](LICENSE).
