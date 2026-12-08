import React, { useCallback } from 'react'
import { Pressable } from 'react-native'
import { Icons, Text, View, useTheme } from '@avalabs/k2-alpine'
import { useDispatch, useSelector } from 'react-redux'
import {
  ViewOnceKey,
  selectHasBeenViewedOnce,
  setViewOnce
} from 'store/viewOnce'

export type BorrowSunsetBannerKey =
  | ViewOnceKey.BORROW_SUNSET_BANNER_BORROW_TAB
  | ViewOnceKey.BORROW_SUNSET_BANNER_SETTINGS

export const useIsBorrowSunsetBannerVisible = (
  viewOnceKey: BorrowSunsetBannerKey
): boolean => !useSelector(selectHasBeenViewedOnce(viewOnceKey))

export const BorrowSunsetBanner = ({
  viewOnceKey,
  sx
}: {
  viewOnceKey: BorrowSunsetBannerKey
  sx?: React.ComponentProps<typeof View>['sx']
}): JSX.Element | null => {
  const { theme } = useTheme()
  const dispatch = useDispatch()
  const isVisible = useIsBorrowSunsetBannerVisible(viewOnceKey)

  const handleClose = useCallback(() => {
    dispatch(setViewOnce(viewOnceKey))
  }, [dispatch, viewOnceKey])

  if (!isVisible) {
    return null
  }

  return (
    <View
      testID="borrowSunsetBanner"
      sx={{
        backgroundColor: '$surfaceSecondary',
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        ...sx
      }}>
      <View sx={{ flex: 1, gap: 16 }}>
        <Text variant="body2" sx={{ lineHeight: 18 }}>
          Starting January 6, 2027, Core will sunset Borrow (Aave and Benqi) as
          we focus on delivering a simpler, more seamless Avalanche wallet
          experience.
        </Text>
        <Text variant="body2" sx={{ lineHeight: 18 }}>
          Your funds remain yours. Please review any active positions before
          January 6 to ensure a smooth transition.
        </Text>
      </View>
      <Pressable
        testID="borrowSunsetBanner_close"
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={10}
        onPress={handleClose}>
        <Icons.Content.Close
          width={24}
          height={24}
          color={theme.colors.$textPrimary}
        />
      </Pressable>
    </View>
  )
}
