import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import type { Caip2ChainId } from '@avalabs/fusion-sdk'
import { selectIsFusionMarkrEnabled } from 'store/posthog'
import { selectIsDeveloperMode } from 'store/settings/advanced'
import { getCaip2ChainId } from 'utils/caip2ChainIds'
import Logger from 'utils/Logger'
import { prefetchMarkrTargetChainAssets } from '../services/fetchMarkrTargetChainAssets'

/**
 * Prefetches the first page of swappable tokens for the chain the "to" token
 * screen opens on (the source token's chain), so the list is already cached
 * when the user opens it. MARKR only runs in production, so it is skipped in
 * developer mode.
 */
export const usePrefetchSwapTargetTokens = (
  targetChainId: number | undefined
): void => {
  const isMarkrEnabled = useSelector(selectIsFusionMarkrEnabled)
  const isDeveloperMode = useSelector(selectIsDeveloperMode)

  useEffect(() => {
    if (!targetChainId || !isMarkrEnabled || isDeveloperMode) return

    prefetchMarkrTargetChainAssets(
      getCaip2ChainId(targetChainId) as Caip2ChainId
    ).catch(error =>
      Logger.error('[usePrefetchSwapTargetTokens] prefetch failed', error)
    )
  }, [targetChainId, isMarkrEnabled, isDeveloperMode])
}
