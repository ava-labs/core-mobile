import { NativeModules } from 'react-native'

/**
 * Seconds since the device was turned on, including time asleep. Changing the
 * device's date or time doesn't affect it.
 */
export const getDeviceUptime = (): number =>
  NativeModules.DeviceUptime.getSeconds()
