import React from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { act, renderHook } from '@testing-library/react-hooks'
import { securityReducer } from 'store/security/slice'
import { LoginAttempt } from 'store/security/types'
import {
  getTimeoutForAttempt,
  MAX_ATTEMPTS_BEFORE_LOCKOUT,
  RateLimiter,
  useRateLimiter
} from './useRateLimiter'

let mockUptime = 0
jest.mock('utils/getDeviceUptime', () => ({
  getDeviceUptime: () => mockUptime
}))

const createStore = (
  loginAttempt: LoginAttempt = { count: 0, countdown: 0 }
): ReturnType<typeof configureStore> =>
  configureStore({
    reducer: { security: securityReducer },
    preloadedState: { security: { loginAttempt } }
  })

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const renderRateLimiter = (store = createStore()) => {
  const wrapper = ({
    children
  }: {
    children: React.ReactNode
  }): React.JSX.Element => <Provider store={store}>{children}</Provider>
  return { store, ...renderHook(() => useRateLimiter(), { wrapper }) }
}

const waitWithAppOpen = (seconds: number): void => {
  for (let i = 0; i < seconds; i++) {
    mockUptime += 1
    act(() => {
      jest.advanceTimersByTime(1000)
    })
  }
}

describe('getTimeoutForAttempt', () => {
  it.each([
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 60],
    [6, 300],
    [7, 900],
    [8, 3600],
    [9, 3600],
    [20, 3600]
  ])('failed attempt %i → %i seconds lockout', (attempt, expected) => {
    expect(getTimeoutForAttempt(attempt)).toBe(expected)
  })

  it('starts the lockout after the 5th failed attempt (WSR-PHYS-002)', () => {
    expect(MAX_ATTEMPTS_BEFORE_LOCKOUT).toBe(5)
    expect(getTimeoutForAttempt(MAX_ATTEMPTS_BEFORE_LOCKOUT - 1)).toBe(0)
    expect(getTimeoutForAttempt(MAX_ATTEMPTS_BEFORE_LOCKOUT)).toBeGreaterThan(0)
  })
})

describe('useRateLimiter', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockUptime = 1000
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('allows the first 4 failed attempts and locks out on the 5th', () => {
    const { result, store } = renderRateLimiter()

    for (let i = 1; i <= 4; i++) {
      act(() => result.current.increaseAttempt())
      expect(result.current.attemptAllowed).toBe(true)
      expect(result.current.remainingSeconds).toBe(0)
    }

    act(() => result.current.increaseAttempt())
    expect(result.current.attemptAllowed).toBe(false)
    expect(result.current.remainingSeconds).toBe(60)
    expect(
      (store.getState() as { security: { loginAttempt: unknown } }).security
        .loginAttempt
    ).toEqual({ count: 5, countdown: 60, uptime: 1000 })
  })

  it('counts down and allows another attempt once the lockout expires', () => {
    const { result } = renderRateLimiter(
      createStore({ count: 4, countdown: 0 })
    )

    act(() => result.current.increaseAttempt())
    expect(result.current.remainingSeconds).toBe(60)

    waitWithAppOpen(1)
    expect(result.current.remainingSeconds).toBe(59)

    waitWithAppOpen(59)
    expect(result.current.remainingSeconds).toBe(0)
    expect(result.current.attemptAllowed).toBe(true)

    // 6th failure escalates to 5 minutes
    act(() => result.current.increaseAttempt())
    expect(result.current.remainingSeconds).toBe(300)
  })

  it('resumes a persisted lockout (count survives restarts)', () => {
    const { result } = renderRateLimiter(
      createStore({ count: 7, countdown: 120 })
    )
    expect(result.current.attemptAllowed).toBe(false)
    expect(result.current.remainingSeconds).toBe(120)

    waitWithAppOpen(120)
    expect(result.current.attemptAllowed).toBe(true)

    // next failure after a persisted 7 → 8th → 60 minutes
    act(() => result.current.increaseAttempt())
    expect(result.current.remainingSeconds).toBe(3600)
  })

  it('counts the time spent in the background', () => {
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300, uptime: 1000 })
    )

    // timers don't run in the background, only one fires on return
    mockUptime += 100
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    expect(result.current.remainingSeconds).toBe(200)

    mockUptime += 200
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    expect(result.current.attemptAllowed).toBe(true)
  })

  it('counts the time the app was closed as soon as it opens', () => {
    mockUptime = 1100
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300, uptime: 1000 })
    )
    expect(result.current.remainingSeconds).toBe(200)
  })

  it('never reports a lockout that ended while the app was closed', () => {
    mockUptime = 1300
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300, uptime: 1000 })
    )
    expect(
      result.all.map(value => (value as RateLimiter).attemptAllowed)
    ).not.toContain(false)
  })

  it('counts only the time since boot after a reboot', () => {
    mockUptime = 40
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300, uptime: 1000 })
    )
    expect(result.current.remainingSeconds).toBe(260)

    waitWithAppOpen(10)
    expect(result.current.remainingSeconds).toBe(250)
  })

  it('does not shorten the lockout when the device date changes', () => {
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300, uptime: 1000 })
    )

    jest.setSystemTime(Date.now() + 24 * 60 * 60 * 1000)
    waitWithAppOpen(1)
    expect(result.current.remainingSeconds).toBe(299)
  })

  it('reset clears the counter so the next failure is attempt 1 again', () => {
    const { result } = renderRateLimiter(
      createStore({ count: 6, countdown: 300 })
    )

    act(() => result.current.reset())
    expect(result.current.attemptAllowed).toBe(true)
    expect(result.current.remainingSeconds).toBe(0)

    act(() => result.current.increaseAttempt())
    expect(result.current.remainingSeconds).toBe(0)
  })
})
