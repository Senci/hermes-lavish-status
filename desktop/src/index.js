// Lavish status: a status-bar badge for the Lavish review pages that wait on the operator, red for
// block and orange for decide, hidden when both are 0. Data comes from this package's backend
// (dashboard/plugin_api.py) through ctx.rest. Click opens the sessions board in the browser.
//
// Source of desktop/plugin.js. Build: `sh scripts/rebuild.sh`.

import { Codicon, STATUSBAR_AREAS, Tip, gatewayActivationEpoch, host, useGatewayActivationEpoch, useValue } from '@hermes/plugin-sdk'
import { createElement as h } from 'react'

import { useLiveQuery } from 'hermes-plugin-ui-kit/live.js'
import { TONE, ui } from 'hermes-plugin-ui-kit/theme.js'
import { boardUrl, routeMode, sameActivation } from './route.mjs'

const ID = 'lavish-status'
const POLL_MS = 10_000
const TONES = { block: TONE.red, decide: ui('orange') }
const ICONS = { block: 'error', decide: 'question' }

let api = null

const isCurrent = (owner, epoch) => sameActivation(owner, epoch, host.state.focusedSessionOwner.get(), gatewayActivationEpoch())

function useSummary(owner, epoch) {
  return useLiveQuery({
    queryKey: [ID, 'summary', owner?.connectionId, owner?.profile, epoch],
    enabled: Boolean(owner),
    queryFn: async () => {
      const ctx = api
      if (!ctx || !isCurrent(owner, epoch)) throw new Error('Lavish backend changed')
      const summary = await ctx.rest('/summary')
      const mode = summary?.board_url ? await routeMode(owner, () => host.profileRoutes(owner.connectionId || undefined)) : undefined
      if (ctx !== api || !isCurrent(owner, epoch)) throw new Error('Lavish backend changed')
      return { ...summary, board_url: boardUrl(summary?.board_url, mode) }
    },
    pollMs: POLL_MS,
    staleTime: POLL_MS
  })
}

function Badge() {
  const owner = useValue(host.state.focusedSessionOwner)
  const epoch = useGatewayActivationEpoch()
  const { data, isError } = useSummary(owner, epoch)
  if (!owner || isError || !data?.fresh) return null
  const url = data.board_url
  const counts = data.counts || {}
  const shown = ['block', 'decide'].filter(k => counts[k] > 0)
  if (!shown.length) return null
  const pages = data.pages || []
  const label = h('div', { style: { display: 'grid', gap: 2 } },
    ...pages.map(p => h('div', { key: p.key }, `${p.attn}: ${p.title || p.key}`)))
  return h(Tip, { label },
    h('button', {
      type: 'button',
      'aria-label': `Lavish reviews waiting: ${shown.map(k => `${counts[k]} ${k}`).join(', ')}`,
      className: 'inline-flex h-full items-center gap-1.5 rounded-none px-1.5 text-[0.6875rem] tabular-nums transition-colors hover:bg-(--chrome-action-hover)',
      disabled: !url,
      onClick: () => {
        if (url && isCurrent(owner, epoch)) void api?.os.openExternal(url)
      }
    },
    ...shown.map(k => h('span', { key: k, className: 'inline-flex items-center gap-0.5', style: { color: TONES[k] } },
      h(Codicon, { name: ICONS[k], size: '0.7rem' }), `${counts[k]} ${k}`))))
}

export default {
  id: ID,
  name: 'Lavish Status',
  description: 'Status bar badge for the Lavish review pages that wait on you: red block count, orange decide count; click opens the sessions board.',
  register(ctx) {
    api = ctx
    ctx.onDispose(() => { api = null })
    ctx.registerMany([{ id: 'status', area: STATUSBAR_AREAS.right, order: 82, render: () => h(Badge) }])
  }
}
