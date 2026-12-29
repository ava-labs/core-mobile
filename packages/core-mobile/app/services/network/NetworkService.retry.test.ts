import { ChainId } from '@avalabs/core-chains-sdk'
import NetworkService from './NetworkService'

const json = (body: unknown): Response =>
  ({ ok: true, json: async () => body } as Response)

describe('NetworkService.getNetworks on a dead connection', () => {
  const originalFetch = global.fetch
  afterEach(() => {
    global.fetch = originalFetch
  })

  it('keeps every network when the first try of each request fails', async () => {
    const tried = new Set<string>()
    global.fetch = jest.fn(async (input: unknown) => {
      const url = String(input)
      if (!tried.has(url)) {
        tried.add(url)
        throw new TypeError('Network request failed')
      }
      if (url.includes('/chain/list')) {
        return json([
          {
            id: 'arb',
            community_id: 42161,
            name: 'Arbitrum',
            native_token_id: 'arb'
          }
        ])
      }
      if (url.includes('/v1/token')) {
        return json({
          symbol: 'ETH',
          name: 'Ether',
          decimals: 18,
          logo_url: ''
        })
      }
      return json([{ chainId: ChainId.AVALANCHE_MAINNET_ID }])
    }) as unknown as typeof fetch

    const networks = await NetworkService.getNetworks({ includeSolana: false })

    expect(networks[ChainId.AVALANCHE_MAINNET_ID]).toBeDefined()
    expect(networks[42161]).toBeDefined()
  })
})
