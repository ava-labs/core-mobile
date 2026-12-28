import { Logos, View, useTheme } from '@avalabs/k2-alpine'
import React, { useEffect } from 'react'
import { selectIsIdled, selectIsLocked } from 'store/app/slice'
import { useSelector } from 'react-redux'
import { useBgDetect } from 'common/hooks/useBgDetect'
import { FullWindowOverlay } from 'react-native-screens'
import { Keyboard } from 'react-native'

export const PrivacyScreen = (): JSX.Element | null => {
  const isIdled = useSelector(selectIsIdled)
  const isLocked = useSelector(selectIsLocked)
  const { inBackground } = useBgDetect()
  const isVisible = isIdled || inBackground
  const {
    theme: { colors }
  } = useTheme()

  useEffect(() => {
    // iOS draws the keyboard above this screen. When the app is locked, the
    // keyboard belongs to the PIN screen
    if (isVisible && !isLocked) {
      Keyboard.dismiss()
    }
  }, [isVisible, isLocked])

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
