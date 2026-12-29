import { fetch as expoFetch } from 'expo/fetch'
import AppCheckService from 'services/fcm/AppCheckService'
import { GetBalancesRequestBody } from '../generated/balanceApi.client/types.gen'
import { streamingBalanceApiClient } from './balanceApiClient'

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }))
jest.mock('services/fcm/AppCheckService', () => ({
  __esModule: true,
  default: { getToken: jest.fn().mockResolvedValue({ token: 'token' }) }
}))

const mockFetch = expoFetch as jest.Mock
const body = { data: [], currency: 'usd' } as unknown as GetBalancesRequestBody

const emptyStream = {
  ok: true,
  body: {
    getReader: () => ({
      read: async () => ({ value: undefined, done: true }),
      releaseLock: jest.fn(),
      cancel: jest.fn()
    })
  }
}

const readAll = async (): Promise<unknown[]> => {
  const balances: unknown[] = []
  for await (const balance of streamingBalanceApiClient.getBalances(body)) {
    balances.push(balance)
  }
  return balances
}

describe('streamingBalanceApiClient.getBalances', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    ;(AppCheckService.getToken as jest.Mock).mockClear()
  })

  it('asks again when the connection was dead', async () => {
    mockFetch
      .mockRejectedValueOnce(new Error('fetch failed: connection was lost'))
      .mockResolvedValueOnce(emptyStream)

    await expect(readAll()).resolves.toEqual([])
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(mockFetch.mock.calls[1]).toEqual(mockFetch.mock.calls[0])
    expect(AppCheckService.getToken).toHaveBeenCalledTimes(1)
  })

  it('does not ask again when the server answers with an error', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500, statusText: 'Error' })

    await expect(readAll()).rejects.toThrow('HTTP 500')
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})
