// Lavish status: a status-bar badge for the Lavish review pages that wait on the operator, red for
// block and orange for decide, hidden when both are 0. Data comes from this package's backend
// (dashboard/plugin_api.py) through ctx.rest. Click opens the sessions board in the browser.
//
// Source of desktop/plugin.js. Build: `sh scripts/rebuild.sh`.

import { atom, Codicon, STATUSBAR_AREAS, Tip, gatewayActivationEpoch, host, useGatewayActivationEpoch, useValue } from '@hermes/plugin-sdk'
import { createElement as h } from 'react'

import { useLiveQuery } from 'hermes-plugin-ui-kit/live.js'
import { TONE, ui } from 'hermes-plugin-ui-kit/theme.js'
import { boardUrl, revisedOwner, routeMode, sameActivation, summaryPath } from './route.mjs'

const ID = 'lavish-status'
const POLL_MS = 10_000
const TONES = { block: TONE.red, decide: ui('orange') }
const ICONS = { block: 'error', decide: 'question' }

let api = null
const $scope = atom({ owner: null, revision: 0 })

const isCurrent = ({ owner, revision }, epoch) => revision === $scope.get().revision &&
  sameActivation(owner, epoch, host.state.focusedSessionOwner.get(), gatewayActivationEpoch())

function useSummary(scope, epoch) {
  const { owner, revision } = scope
  return useLiveQuery({
    queryKey: [ID, 'summary', owner?.connectionId, owner?.profile, epoch, revision],
    enabled: Boolean(owner),
    queryFn: async () => {
      const ctx = api
      if (!ctx || !isCurrent(scope, epoch)) throw new Error('Lavish backend changed')
      const summary = await ctx.rest(summaryPath(epoch, revision))
      const mode = summary?.board_url ? await routeMode(owner, () => host.profileRoutes(owner.connectionId || undefined)) : undefined
      if (ctx !== api || !isCurrent(scope, epoch)) throw new Error('Lavish backend changed')
      return { ...summary, board_url: boardUrl(summary?.board_url, mode) }
    },
    pollMs: POLL_MS,
    staleTime: POLL_MS
  })
}

function Badge() {
  const scope = useValue($scope)
  const epoch = useGatewayActivationEpoch()
  const { data, isError } = useSummary(scope, epoch)
  if (!scope.owner || isError || !data?.fresh) return null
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
        if (url && isCurrent(scope, epoch)) void api?.os.openExternal(url)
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
    const ownerAtom = host.state.focusedSessionOwner
    $scope.set({ owner: ownerAtom.get(), revision: $scope.get().revision + 1 })
    const stop = ownerAtom.listen(() => $scope.set(revisedOwner($scope.get(), ownerAtom.get())))
    ctx.onDispose(() => { stop(); api = null })
    ctx.registerMany([{ id: 'status', area: STATUSBAR_AREAS.right, order: 82, render: () => h(Badge) }])
  }
}
