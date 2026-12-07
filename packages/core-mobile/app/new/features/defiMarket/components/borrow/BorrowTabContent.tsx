import {
  AddCard,
  GRID_GAP,
  SCREEN_WIDTH,
  SPRING_LINEAR_TRANSITION,
  Text,
  useTheme,
  View
} from '@avalabs/k2-alpine'
import { FlashList, ListRenderItemInfo } from '@shopify/flash-list'
import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleProp,
  ViewStyle
} from 'react-native'
import Animated, { AnimatedStyle } from 'react-native-reanimated'
import { useRouter } from 'expo-router'
import { LoadingState } from 'common/components/LoadingState'
import { DropdownSelections } from 'common/components/DropdownSelections'
import AnalyticsService from 'services/analytics/AnalyticsService'
import { BorrowSunsetBanner } from 'common/components/BorrowSunsetBanner'
import { ViewOnceKey } from 'store/viewOnce'
import { BorrowProtocolSelector } from '../BorrowProtocolSelector'
import { BorrowCard } from '../BorrowCard'
import { BorrowSummaryBanner } from '../BorrowSummaryBanner'
import { useBorrowsSort } from '../../hooks/useBorrowsSort'
import { BorrowPosition, BorrowSummary, MarketName } from '../../types'

export interface BorrowTabScreenProps {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent> | number) => void
  onHeaderLayout: (event: LayoutChangeEvent) => void
  animatedHeaderStyle: AnimatedStyle<ViewStyle>
  containerStyle?: StyleProp<ViewStyle>
  isActive: boolean
}

export type BorrowContentState = {
  positions: BorrowPosition[]
  summary: BorrowSummary | undefined
  isLoading: boolean
  isFetching: boolean
  isRefreshing: boolean
  refresh: () => void
}

type BorrowTabContentProps = BorrowTabScreenProps & {
  selectedProtocol: MarketName
  contentState: BorrowContentState
}

export const BorrowTabContent = ({
  selectedProtocol,
  contentState,
  onScroll,
  onHeaderLayout,
  animatedHeaderStyle,
  containerStyle,
  isActive
}: BorrowTabContentProps): JSX.Element => {
  const { positions, summary, isLoading, isFetching, isRefreshing, refresh } =
    contentState
  const { navigate } = useRouter()
  const { theme } = useTheme()
  const scrollOffsetRef = useRef({ x: 0, y: 0 })

  const { data: sortedBorrows, sort } = useBorrowsSort({
    borrows: positions
  })

  const data: BorrowCardType[] = useMemo(() => {
    return isLoading ? [] : [StaticCard.Add, ...sortedBorrows]
  }, [sortedBorrows, isLoading])

  const handleAddBorrow = useCallback(() => {
    AnalyticsService.capture('EarnBorrowStart')
    navigate({ pathname: '/borrow/onboarding' })
  }, [navigate])

  const handleRepayBorrow = useCallback(
    (marketId: string) => {
      AnalyticsService.capture('EarnRepayStart')
      navigate({
        pathname: '/borrowRepay',
        params: { marketId, protocol: selectedProtocol }
      })
    },
    [navigate, selectedProtocol]
  )

  const handlePressBorrow = useCallback(
    (marketId: string) => {
      navigate({
        pathname: '/borrowDetail',
        params: { marketId, protocol: selectedProtocol }
      })
    },
    [navigate, selectedProtocol]
  )

  const handlePressHealthScore = useCallback(() => {
    if (summary?.healthScore === undefined) {
      return
    }

    navigate({
      pathname: '/borrow/healthScoreExplained',
      params: {
        healthScore: summary.healthScore.toString()
      }
    })
  }, [navigate, summary?.healthScore])

  const renderItem = useCallback(
    ({
      item,
      index
    }: ListRenderItemInfo<BorrowCardType>): JSX.Element | null => {
      let content = null
      if (item === StaticCard.Add) {
        content = <AddCard width={CARD_WIDTH} onPress={handleAddBorrow} />
      } else {
        content = (
          <BorrowCard
            market={item.market}
            borrowedAmountUsd={item.borrowedAmountUsd}
            width={CARD_WIDTH}
            onPress={() => handlePressBorrow(item.market.uniqueMarketId)}
            onRepayPress={() => handleRepayBorrow(item.market.uniqueMarketId)}
          />
        )
      }

      if (content) {
        return (
          <Animated.View
            style={{
              marginBottom: 14,
              marginRight: index % 2 === 0 ? 6 : 16,
              marginLeft: index % 2 !== 0 ? 6 : 16
            }}
            layout={SPRING_LINEAR_TRANSITION}>
            {content}
          </Animated.View>
        )
      }

      return null
    },
    [handleAddBorrow, handlePressBorrow, handleRepayBorrow]
  )

  const overrideProps = {
    contentContainerStyle: containerStyle
  }

  const renderHeader = useCallback((): JSX.Element => {
    return (
      <View
        sx={{
          backgroundColor: theme.colors.$surfacePrimary,
          paddingBottom: 16
        }}>
        <View onLayout={onHeaderLayout}>
          <BorrowSunsetBanner
            viewOnceKey={ViewOnceKey.BORROW_SUNSET_BANNER_BORROW_TAB}
            sx={{ marginHorizontal: 16, marginTop: 6, marginBottom: 10 }}
          />
          <Animated.View
            style={[
              {
                paddingHorizontal: 14,
                marginTop: 6,
                marginBottom: 10,
                backgroundColor: theme.colors.$surfacePrimary
              },
              animatedHeaderStyle
            ]}>
            <BorrowProtocolSelector />
            <Text
              variant="subtitle1"
              sx={{ color: '$textSecondary', marginTop: 4 }}>
              Take a loan against your deposits and repay anytime.
            </Text>
          </Animated.View>
        </View>
        {summary && (
          <BorrowSummaryBanner
            summary={summary}
            protocol={selectedProtocol}
            isUpdating={isFetching}
            onHealthScorePress={handlePressHealthScore}
          />
        )}
        {positions.length > 0 && (
          <DropdownSelections
            sort={sort}
            sx={{ paddingHorizontal: 16, marginTop: 4 }}
          />
        )}
      </View>
    )
  }, [
    animatedHeaderStyle,
    onHeaderLayout,
    sort,
    summary,
    selectedProtocol,
    isFetching,
    handlePressHealthScore,
    theme.colors.$surfacePrimary,
    positions.length
  ])

  useEffect(() => {
    if (scrollOffsetRef.current && isActive) {
      onScroll(scrollOffsetRef.current.y)
    }
  }, [isActive, onScroll])

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetRef.current = event.nativeEvent.contentOffset
      onScroll(event)
    },
    [onScroll]
  )

  return (
    <FlashList
      // Remount the grid when the sort selection or the selected protocol
      // changes. Switching protocol swaps `contentState` in place without
      // remounting this component, so on Fabric the grid reorders cells without
      // recomputing the `numColumns` layout (uneven gaps / misalignment).
      // Including the protocol (the borrow tab's "filter" analog) gives each
      // data set a fresh layout pass, consistent with the deposit tab keying on
      // its filter + sort.
      key={`borrow-tab-${selectedProtocol}-${sort.selected}`}
      onScroll={handleScroll}
      overrideProps={overrideProps}
      data={data}
      numColumns={2}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      keyExtractor={item =>
        item === StaticCard.Add ? 'add-borrow' : item.market.uniqueMarketId
      }
      removeClippedSubviews={true}
      extraData={{ isDark: theme.isDark }}
      onRefresh={refresh}
      refreshing={isRefreshing}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={<LoadingState sx={{ height: 500 }} />}
    />
  )
}

enum StaticCard {
  Add = 'Add'
}

type BorrowItem = BorrowPosition
type BorrowCardType = StaticCard | BorrowItem

const CARD_WIDTH = Math.floor((SCREEN_WIDTH - 16 * 2 - GRID_GAP) / 2)
