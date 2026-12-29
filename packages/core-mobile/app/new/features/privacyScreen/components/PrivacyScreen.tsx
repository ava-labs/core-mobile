import { Logos, View, useTheme } from '@avalabs/k2-alpine'
import React, { useEffect, useRef } from 'react'
import { WalletState } from 'store/app/types'
import { selectIsIdled, selectWalletState } from 'store/app/slice'
import { useSelector } from 'react-redux'
import { useBgDetect } from 'common/hooks/useBgDetect'
import { FullWindowOverlay } from 'react-native-screens'
import { HostInstance, Keyboard, Platform, TextInput } from 'react-native'

export const PrivacyScreen = (): JSX.Element | null => {
  const isIdled = useSelector(selectIsIdled)
  const isPinScreenShown =
    useSelector(selectWalletState) === WalletState.INACTIVE
  const { inBackground } = useBgDetect()
  const isVisible = isIdled || inBackground
  const inputToRefocus = useRef<HostInstance | null>(null)
  const {
    theme: { colors }
  } = useTheme()

  useEffect(() => {
    // iOS draws the keyboard above this screen. The PIN screen needs its
    // keyboard, so leave it open there
    if (Platform.OS !== 'ios' || isPinScreenShown) return

    if (isVisible) {
      inputToRefocus.current ??= TextInput.State.currentlyFocusedInput()
      Keyboard.dismiss()
      return
    }

    // Give the focus back, unless that input is gone or another one took it
    const input = inputToRefocus.current
    inputToRefocus.current = null
    if (input?.isConnected && !TextInput.State.currentlyFocusedInput()) {
      input.focus()
    }
  }, [isVisible, isPinScreenShown])

  if (isVisible) {
    return (
      <FullWindowOverlay
        // @ts-ignore: FullWindowOverlayProps is not typed with style, but we can still apply style to Android React Native View component
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          backgroundColor: colors.$surfacePrimary
        }}>
        <View
          testID="privacy_screen"
          style={{
            flex: 1,
            backgroundColor: colors.$surfacePrimary,
            alignItems: 'center',
            justifyContent: 'center'
          }}>
          <Logos.AppIcons.Core color={colors.$textPrimary} />
        </View>
      </FullWindowOverlay>
    )
  }

  return null
}
