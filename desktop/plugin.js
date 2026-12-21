// desktop/src/index.js
import { Codicon, STATUSBAR_AREAS, Tip, gatewayActivationEpoch, host as host2, useGatewayActivationEpoch, useValue as useValue2 } from "@hermes/plugin-sdk";
import { createElement as h } from "react";

// .build/node_modules/hermes-plugin-ui-kit/src/live.js
import { atom, host, queryClient, useQuery, useValue } from "@hermes/plugin-sdk";
var POLL_FLOOR_MS = 15e3;
var LIVE_SAFETY_MS = 6e4;
function useLiveQuery({ live = false, pollMs = POLL_FLOOR_MS, liveMs = LIVE_SAFETY_MS, ...query }) {
  return useQuery({ ...query, refetchInterval: live ? liveMs : pollMs });
}

// .build/node_modules/hermes-plugin-ui-kit/src/theme.js
var ui = (name) => `var(--ui-${name})`;
var TONE = {
  text: ui("text-primary"),
  muted: ui("text-tertiary"),
  secondary: ui("text-secondary"),
  faint: ui("text-quaternary"),
  accent: ui("accent"),
  green: ui("green"),
  red: ui("red"),
  yellow: ui("yellow"),
  blue: ui("blue"),
  purple: ui("purple")
};
var muted = { color: TONE.muted };

// desktop/src/route.mjs
function sameRoute(a, b) {
  return Boolean(a && b && a.connectionId === b.connectionId && a.profile === b.profile);
}
function sameActivation(owner, epoch, currentOwner, currentEpoch) {
  return epoch === currentEpoch && sameRoute(owner, currentOwner);
}
async function routeMode(owner, listRoutes) {
  try {
    const matches = (await listRoutes()).filter((route) => sameRoute(owner, route));
    return matches.length === 1 ? matches[0].mode : void 0;
  } catch {
    return void 0;
  }
}
function boardUrl(value, mode) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }
  if (!["http:", "https:"].includes(url.protocol)) return "";
  const hostname = url.hostname.replace(/\.$/, "");
  const loopback = hostname === "localhost" || hostname.endsWith(".localhost") || /^127(?:\.\d+){3}$/.test(hostname) || hostname === "0.0.0.0" || hostname === "[::1]" || hostname === "[::]" || /^\[::ffff:7f[\da-f]{2}:/.test(hostname);
  if (mode !== "local" && loopback) return "";
  return url.href;
}

// desktop/src/index.js
var ID = "lavish-status";
var POLL_MS = 1e4;
var TONES = { block: TONE.red, decide: ui("orange") };
var ICONS = { block: "error", decide: "question" };
var api = null;
var isCurrent = (owner, epoch) => sameActivation(owner, epoch, host2.state.focusedSessionOwner.get(), gatewayActivationEpoch());
function useSummary(owner, epoch) {
  return useLiveQuery({
    queryKey: [ID, "summary", owner?.connectionId, owner?.profile, epoch],
    enabled: Boolean(owner),
    queryFn: async () => {
      const ctx = api;
      if (!ctx || !isCurrent(owner, epoch)) throw new Error("Lavish backend changed");
      const summary = await ctx.rest("/summary");
      const mode = summary?.board_url ? await routeMode(owner, () => host2.profileRoutes(owner.connectionId || void 0)) : void 0;
      if (ctx !== api || !isCurrent(owner, epoch)) throw new Error("Lavish backend changed");
      return { ...summary, board_url: boardUrl(summary?.board_url, mode) };
    },
    pollMs: POLL_MS,
    staleTime: POLL_MS
  });
}
function Badge() {
  const owner = useValue2(host2.state.focusedSessionOwner);
  const epoch = useGatewayActivationEpoch();
  const { data, isError } = useSummary(owner, epoch);
  if (!owner || isError || !data?.fresh) return null;
  const url = data.board_url;
  const counts = data.counts || {};
  const shown = ["block", "decide"].filter((k) => counts[k] > 0);
  if (!shown.length) return null;
  const pages = data.pages || [];
  const label = h(
    "div",
    { style: { display: "grid", gap: 2 } },
    ...pages.map((p) => h("div", { key: p.key }, `${p.attn}: ${p.title || p.key}`))
  );
  return h(
    Tip,
    { label },
    h(
      "button",
      {
        type: "button",
        "aria-label": `Lavish reviews waiting: ${shown.map((k) => `${counts[k]} ${k}`).join(", ")}`,
        className: "inline-flex h-full items-center gap-1.5 rounded-none px-1.5 text-[0.6875rem] tabular-nums transition-colors hover:bg-(--chrome-action-hover)",
        disabled: !url,
        onClick: () => {
          if (url && isCurrent(owner, epoch)) void api?.os.openExternal(url);
        }
      },
      ...shown.map((k) => h(
        "span",
        { key: k, className: "inline-flex items-center gap-0.5", style: { color: TONES[k] } },
        h(Codicon, { name: ICONS[k], size: "0.7rem" }),
        `${counts[k]} ${k}`
      ))
    )
  );
}
var index_default = {
  id: ID,
  name: "Lavish Status",
  description: "Status bar badge for the Lavish review pages that wait on you: red block count, orange decide count; click opens the sessions board.",
  register(ctx) {
    api = ctx;
    ctx.onDispose(() => {
      api = null;
    });
    ctx.registerMany([{ id: "status", area: STATUSBAR_AREAS.right, order: 82, render: () => h(Badge) }]);
  }
};
export {
  index_default as default
};
