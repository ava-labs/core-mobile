import type { Caip2ChainId, MarkrServiceInitializer } from '@avalabs/fusion-sdk'
import { queryClient } from 'contexts/ReactQueryProvider'
import { ReactQueryKeys } from 'consts/reactQueryKeys'
import { getV2Tokens } from 'utils/api/generated/tokenAggregator/aggregatorApi.client'
import { tokenAggregatorApi } from 'utils/api/clients/aggregatedTokensApiClient'
import { mapApiTokenToAsset } from '../utils/mapApiTokenToAsset'
import { SWAP_TOKENS_PAGE_LIMIT } from '../consts'

type GetTargetChainAssets = MarkrServiceInitializer['getTargetChainAssets']
type GetTargetChainAssetsParams = Parameters<GetTargetChainAssets>[0]
type GetTargetChainAssetsResult = Awaited<ReturnType<GetTargetChainAssets>>

const STALE_TIME = 5 * 60 * 1000 // 5 minutes

const requestTargetChainAssets = async ({
  targetChainId,
  page,
  limit,
  search
}: GetTargetChainAssetsParams): Promise<GetTargetChainAssetsResult> => {
  const response = await getV2Tokens({
    client: tokenAggregatorApi,
    query: {
      caip2Id: targetChainId,
      page,
      limit,
      ...(search?.type === 'address' ? { address: search.value } : {}),
      ...(search?.type === 'keyword' ? { keyword: search.value } : {})
    }
  })
  const apiTokens = response.data?.data?.tokens ?? []
  const meta = response.data?.metadata
  const assets = apiTokens
    .map(mapApiTokenToAsset)
    .filter((asset): asset is NonNullable<typeof asset> => asset !== undefined)
  const currentPage = meta?.currentPage ?? page
  const totalPages = meta?.totalPages ?? currentPage
  const hasMore = currentPage < totalPages
  return {
    assets,
    meta: {
      currentPage,
      hasMore,
      nextPage: hasMore ? currentPage + 1 : undefined
    }
  }
}

// The list depends only on the target chain, page and search, not on the
// source asset, so it is cached here rather than under the swap token query
// (which is keyed by source asset and would refetch it on every source change).
const targetChainAssetsQueryOptions = ({
  targetChainId,
  page,
  limit,
  search
}: GetTargetChainAssetsParams): {
  queryKey: readonly unknown[]
  queryFn: () => Promise<GetTargetChainAssetsResult>
  staleTime: number
  gcTime: number
} => ({
  queryKey: [
    ReactQueryKeys.FUSION_MARKR_TARGET_CHAIN_ASSETS,
    targetChainId,
    page,
    limit,
    search
  ],
  queryFn: () =>
    requestTargetChainAssets({ targetChainId, page, limit, search }),
  staleTime: STALE_TIME,
  // The app default gcTime is Infinity; drop old searches once they are stale.
  gcTime: STALE_TIME
})

/**
 * Fetches the target-chain token list from the v2 token aggregator API,
 * mapped to the Fusion SDK's `AssetWithExtras` shape. Passed to the MARKR
 * service initializer as its `getTargetChainAssets` callback — MARKR uses
 * this list to compute swappable destinations from a given source asset.
 */
export const fetchMarkrTargetChainAssets: GetTargetChainAssets = params =>
  queryClient.fetchQuery(targetChainAssetsQueryOptions(params))

/**
 * Warms the cache with the first page of the target chain's token list so
 * the swap "to" token screen can render without waiting on the network.
 */
export const prefetchMarkrTargetChainAssets = (
  targetChainId: Caip2ChainId
): Promise<void> =>
  queryClient.prefetchQuery(
    targetChainAssetsQueryOptions({
      targetChainId,
      page: 1,
      limit: SWAP_TOKENS_PAGE_LIMIT
    })
  )
