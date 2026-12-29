import { retryOnConnectionError } from './retryOnConnectionError'

describe('retryOnConnectionError', () => {
  it('does not repeat a request that gets a response, even an error one', async () => {
    const request = jest.fn().mockResolvedValue({ status: 500 })

    await expect(retryOnConnectionError(request)).resolves.toEqual({
      status: 500
    })
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('repeats the request once when the connection fails', async () => {
    const request = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce('ok')

    await expect(retryOnConnectionError(request)).resolves.toBe('ok')
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('gives up with the second error when it fails twice', async () => {
    const secondError = new TypeError('second')
    const request = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('first'))
      .mockRejectedValueOnce(secondError)

    await expect(retryOnConnectionError(request)).rejects.toBe(secondError)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('does not repeat a request that timed out', async () => {
    const request = jest
      .fn()
      .mockRejectedValue(new TypeError('Network request timed out'))

    await expect(retryOnConnectionError(request)).rejects.toThrow('timed out')
    expect(request).toHaveBeenCalledTimes(1)
  })
})
