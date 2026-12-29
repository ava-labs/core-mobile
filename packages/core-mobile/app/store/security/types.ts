export type LoginAttempt = {
  count: number
  countdown: number
  // device uptime, in seconds, when countdown was last updated
  uptime?: number
}

export type SecurityState = {
  loginAttempt: LoginAttempt
}
