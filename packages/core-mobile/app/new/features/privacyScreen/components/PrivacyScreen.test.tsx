import React from 'react'
import { act, create, ReactTestRenderer } from 'react-test-renderer'
import { HostInstance, Keyboard, Platform, TextInput } from 'react-native'
import { useSelector } from 'react-redux'
import { WalletState } from 'store/app/types'
import { PrivacyScreen } from './PrivacyScreen'

let mockInBackground = false
let mockWalletState: WalletState

jest.mock('common/hooks/useBgDetect', () => ({
  useBgDetect: () => ({ inBackground: mockInBackground })
}))
jest.mock('react-redux', () => ({ useSelector: jest.fn() }))
jest.mock('store/app/slice', () => ({
  selectIsIdled: () => false,
  selectWalletState: () => mockWalletState
}))
jest.mock('react-native-screens', () => ({ FullWindowOverlay: 'Overlay' }))
jest.mock('@avalabs/k2-alpine', () => ({
  Logos: { AppIcons: { Core: 'Core' } },
  View: 'View',
  useTheme: () => ({ theme: { colors: {} } })
}))

describe('PrivacyScreen', () => {
  let focused: HostInstance | null
  let screen: ReactTestRenderer

  const createInput = (isConnected = true): HostInstance =>
    ({ isConnected, focus: jest.fn() } as unknown as HostInstance)

  const update = (inBackground: boolean, walletState: WalletState): void => {
    mockInBackground = inBackground
    mockWalletState = walletState
    act(() => screen.update(<PrivacyScreen />))
  }

  beforeEach(() => {
    focused = null
    mockInBackground = false
    mockWalletState = WalletState.ACTIVE
    ;(useSelector as unknown as jest.Mock).mockImplementation(selector =>
      selector()
    )
    jest
      .spyOn(TextInput.State, 'currentlyFocusedInput')
      .mockImplementation(() => focused as HostInstance)
    jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {
      focused = null
    })
    ;(Keyboard.dismiss as jest.Mock).mockClear()
    act(() => {
      screen = create(<PrivacyScreen />)
    })
  })

  it('closes the keyboard on leaving and gives the focus back on return', () => {
    const input = createInput()
    focused = input

    update(true, WalletState.ACTIVE)
    expect(Keyboard.dismiss).toHaveBeenCalledTimes(1)
    expect(input.focus).not.toHaveBeenCalled()

    update(false, WalletState.ACTIVE)
    expect(input.focus).toHaveBeenCalledTimes(1)

    // nothing was focused the second time
    update(true, WalletState.ACTIVE)
    update(false, WalletState.ACTIVE)
    expect(input.focus).toHaveBeenCalledTimes(1)
  })

  it('waits for the PIN before giving the focus back', () => {
    const input = createInput()
    focused = input

    update(true, WalletState.ACTIVE)
    update(true, WalletState.INACTIVE)
    update(false, WalletState.INACTIVE)
    expect(input.focus).not.toHaveBeenCalled()

    // Face ID makes the app inactive while it unlocks
    update(true, WalletState.INACTIVE)
    update(true, WalletState.ACTIVE)
    update(false, WalletState.ACTIVE)
    expect(input.focus).toHaveBeenCalledTimes(1)
  })

  it('leaves the keyboard of the PIN screen open', () => {
    update(false, WalletState.INACTIVE)
    update(true, WalletState.INACTIVE)
    expect(Keyboard.dismiss).not.toHaveBeenCalled()
  })

  it('does nothing on Android, which would blur the input on return', () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const input = createInput()
    focused = input

    update(true, WalletState.ACTIVE)
    update(false, WalletState.ACTIVE)

    expect(Keyboard.dismiss).not.toHaveBeenCalled()
    expect(input.focus).not.toHaveBeenCalled()
    platform.restore()
  })

  it('does not focus an input that is gone', () => {
    const input = createInput(false)
    focused = input
    update(true, WalletState.ACTIVE)
    update(false, WalletState.ACTIVE)
    expect(input.focus).not.toHaveBeenCalled()
  })

  it('does not take the focus from another input', () => {
    const input = createInput()
    focused = input
    update(true, WalletState.ACTIVE)
    focused = createInput()
    update(false, WalletState.ACTIVE)
    expect(input.focus).not.toHaveBeenCalled()
  })
})
