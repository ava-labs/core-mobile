import { IdentityProof } from '@cubist-labs/cubesigner-sdk'
import CoreSeedlessAPIService from './CoreSeedlessAPIService'

const identityProof: IdentityProof = {
  exp_epoch: 0,
  id: 'test'
}
const mockFetch = jest.fn()

describe('CoreSeedlessAPIService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(global, 'fetch').mockImplementation(mockFetch)
  })
  describe('addAccount', () => {
    it('should not have thrown error when response is ok ', async () => {
      mockFetch.mockResolvedValue({
        json: () => Promise.resolve({ message: 'test' }),
        ok: true,
        status: 200
      })
      try {
        await CoreSeedlessAPIService.addAccount({
          identityProof,
          mnemonicId: 'test',
          accountIndex: 0
        })
      } catch (e) {
        expect(e).toBeUndefined()
      }
    })
    it('should have thrown error when response is not ok ', async () => {
      mockFetch.mockResolvedValue({
        json: () => Promise.resolve({ message: 'test' }),
        ok: false,
        status: 200
      })
      try {
        await CoreSeedlessAPIService.addAccount({
          identityProof,
          mnemonicId: 'test',
          accountIndex: 0
        })
      } catch (e) {
        expect((e as Error).message).toBe('HTTP request failed: 200')
      }
    })
  })
})
