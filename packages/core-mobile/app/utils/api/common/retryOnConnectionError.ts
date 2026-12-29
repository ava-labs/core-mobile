import Logger from 'utils/Logger'

// A dead connection fails right away. A request that already waited for its
// whole timeout is not repeated, so the user never waits twice.
const isTimeout = (error: unknown): boolean =>
  error instanceof Error && /timed out/i.test(error.message)

/**
 * Sends a request again, once and right away, when it fails without getting a
 * response.
 *
 * iOS can reuse a connection that died while the app was suspended, so the
 * first request after coming back fails (NSURLErrorNetworkConnectionLost,
 * -1005). Apple's advice is to retry requests that are safe to repeat:
 * https://developer.apple.com/library/archive/qa/qa1941/_index.html
 *
 * Only use it for reads: a request that failed this way may still have reached
 * the server. HTTP error responses resolve, so they are not retried.
 */
export const retryOnConnectionError = async <T>(
  request: () => Promise<T>
): Promise<T> => {
  try {
    return await request()
  } catch (error) {
    if (isTimeout(error)) throw error

    Logger.warn('request failed without a response, retrying once', error)
    return request()
  }
}
