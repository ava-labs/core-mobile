import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { RootState } from 'store/types'
import { LoginAttempt, SecurityState } from './types'

const reducerName = 'security'

const initialState: SecurityState = {
  loginAttempt: {
    count: 0,
    countdown: 0
  }
}

export const getRemainingCountdown = (
  { countdown, uptime: lastUptime }: LoginAttempt,
  uptime: number
): number => {
  // Missing when the lockout started before the app was updated
  if (lastUptime === undefined) return countdown

  // Uptime restarts from 0 when the device reboots
  const elapsed = uptime >= lastUptime ? uptime - lastUptime : uptime
  return Math.max(0, countdown - elapsed)
}

export const securitySlice = createSlice({
  name: reducerName,
  initialState,
  reducers: {
    setLoginAttempt: (state, action: PayloadAction<LoginAttempt>) => {
      state.loginAttempt = action.payload
    },
    resetLoginAttempt: state => {
      state.loginAttempt = {
        count: 0,
        countdown: 0
      }
    },
    updateCountdown: (state, action: PayloadAction<number>) => {
      state.loginAttempt = {
        count: state.loginAttempt.count,
        countdown: getRemainingCountdown(state.loginAttempt, action.payload),
        uptime: action.payload
      }
    }
  }
})

// selectors
export const selectLoginAttempt = (state: RootState): LoginAttempt =>
  state.security.loginAttempt

// actions
export const { setLoginAttempt, resetLoginAttempt, updateCountdown } =
  securitySlice.actions

export const securityReducer = securitySlice.reducer
