# lavish-status

![lavish-status](docs/assets/cover.jpg)

Hermes Desktop status-bar badge for Lavish review pages that wait on you (a Hermes Desktop add-on for lavish-axi): a red
`N block` and an orange `N decide`, hidden when both are 0 or when the summary is stale.

- Requires Hermes Agent and Desktop v1.0.8 or later. Install and enable the native plugin on each agent that should serve its badge.
- Data: `~/.hermes/lavish-kit/summary.json` on the backend machine, written every 5 s by the lavish-kit status writer (`hx-status.py`). Bots on the same machine and OS account intentionally share this read-only summary. A file older than 30 s, or one with an invalid or future timestamp, shows nothing.
- Backend: `GET /api/plugins/lavish-status/summary` returns `fresh`, `counts` (block, decide),
  `board_url` and the block/decide pages.
- Desktop: polls the focused bot's backend every 10 s. The tooltip lists the waiting page titles. Click opens the sessions board in the desktop browser; a loopback URL from a remote backend is not clickable. Set a board URL reachable from the desktop to open it remotely.
- Tests: `python3 -m unittest discover -s tests` and `node --test tests/route.test.mjs` in this directory.
- Build: `sh scripts/rebuild.sh` in this directory installs the pinned esbuild and [hermes-plugin-ui-kit](https://www.npmjs.com/package/hermes-plugin-ui-kit) into `.build/` and rebuilds `desktop/plugin.js`.
