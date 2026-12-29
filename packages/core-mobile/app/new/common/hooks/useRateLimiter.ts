import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  getRemainingCountdown,
  resetLoginAttempt,
  selectLoginAttempt,
  setLoginAttempt,
  updateCountdown
} from 'store/security'
import { getDeviceUptime } from 'utils/getDeviceUptime'

/**
 * Number of failed PIN attempts allowed before the lockout kicks in.
 * WSR-PHYS-002: rate limiting must apply after the 5th failed attempt.
 */
export const MAX_ATTEMPTS_BEFORE_LOCKOUT = 5

/**
 * Lockout (in seconds) applied after the given failed attempt number.
 * 1-4 → no lockout, 5 → 1 min, 6 → 5 min, 7 → 15 min, 8+ → 60 min.
 */
export function getTimeoutForAttempt(
  attempt: number
): 0 | 60 | 300 | 900 | 3600 {
  if (attempt === MAX_ATTEMPTS_BEFORE_LOCKOUT) {
    return 60 // 1 minute
  } else if (attempt === MAX_ATTEMPTS_BEFORE_LOCKOUT + 1) {
    return 300 // 5 minutes
  } else if (attempt === MAX_ATTEMPTS_BEFORE_LOCKOUT + 2) {
    return 900 // 15 min
  } else if (attempt >= MAX_ATTEMPTS_BEFORE_LOCKOUT + 3) {
    return 3600 // 60 minutes
  } else {
    return 0
  }
}

export type RateLimiter = {
  attemptAllowed: boolean
  remainingSeconds: number
  increaseAttempt: () => void
  reset: () => void
}

export function useRateLimiter(): RateLimiter {
  const loginAttempt = useSelector(selectLoginAttempt)
  const { count } = loginAttempt
  const isCountingDown = loginAttempt.countdown > 0
  // The stored countdown is outdated when the app comes back, so don't wait
  // for the next update to know if the lockout is over
  const countdown = isCountingDown
    ? getRemainingCountdown(loginAttempt, getDeviceUptime())
    : 0
  const attemptAllowed = countdown === 0
  const dispatch = useDispatch()

  useEffect(() => {
    if (!isCountingDown) return

    const update = (): void => {
      dispatch(updateCountdown(getDeviceUptime()))
    }
    update()
    const intervalId = setInterval(update, 1000)

    return () => clearInterval(intervalId)
  }, [isCountingDown, dispatch])

  const increaseAttempt = useCallback(() => {
    const currentAttempt = count + 1
    dispatch(
      setLoginAttempt({
        count: currentAttempt,
        countdown: getTimeoutForAttempt(currentAttempt),
        uptime: getDeviceUptime()
      })
    )
  }, [count, dispatch])

  const reset = useCallback(() => {
    dispatch(resetLoginAttempt())
  }, [dispatch])

  return {
    attemptAllowed,
    increaseAttempt,
    reset,
    remainingSeconds: Math.ceil(countdown)
  }
}
