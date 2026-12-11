import LombardWordmarkDark from 'assets/icons/lombard-wordmark-dark.svg'
import LombardWordmarkLight from 'assets/icons/lombard-wordmark-light.svg'
import { bigintToBig, TokenUnit } from '@avalabs/core-utils-sdk'
import {
  ActivityIndicator,
  Button,
  CircularButton,
  getButtonBackgroundColor,
  GroupList,
  GroupListItem,
  Icons,
  Separator,
  Text,
  Toggle,
  Tooltip,
  useTheme,
  View
} from '@avalabs/k2-alpine'
import { TokenType, TokenWithBalance } from '@avalabs/vm-module-types'
import { Keyboard, LayoutChangeEvent, Platform } from 'react-native'
import type { ScrollView } from 'react-native-gesture-handler'
import { useNavigation } from 'expo-router'
import { ErrorState } from 'common/components/ErrorState'
import { ScrollScreen } from 'common/components/ScrollScreen'
import { useEffectiveHeaderHeight } from 'common/hooks/useEffectiveHeaderHeight'
import {
  TokenInputWidget,
  TokenInputWidgetRef
} from 'common/components/TokenInputWidget'
import { useFormatCurrency } from 'common/hooks/useFormatCurrency'
import {
  FORM_SHEET_FOCUS_BUFFER_MS,
  useAfterScreenEnterTransition
} from 'common/hooks/useAfterScreenEnterTransition'
import { usePreventScreenRemoval } from 'common/hooks/usePreventScreenRemoval'
import { dismissKeyboardIfNeeded } from 'common/utils/dismissKeyboardIfNeeded'
import { showSnackbar } from 'common/utils/toast'
import { UNKNOWN_AMOUNT } from 'consts/amount'
import { useLocalSearchParams, useRouter } from 'expo-router'
import useCChainNetwork from 'hooks/earn/useCChainNetwork'
import useSolanaNetwork from 'hooks/earn/useSolanaNetwork'
import { useDebounce } from 'hooks/useDebounce'
import { useNetworks } from 'hooks/networks/useNetworks'
import { toChain } from 'features/swap/utils/fusionTypeConverters'
import { isInvalidParamsError } from '@avalabs/fusion-sdk'
import { useWatchlist } from 'hooks/watchlist/useWatchlist'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  ZoomIn,
  ZoomOut
} from 'react-native-reanimated'
import { useSelector } from 'react-redux'
import AnalyticsService from 'services/analytics/AnalyticsService'
import { LocalTokenWithBalance } from 'store/balance'
import { basisPointsToPercentage } from 'utils/basisPointsToPercentage'
import { formatTokenAmount } from 'utils/Utils'
import { useTokensWithZeroBalanceByNetworksForAccount } from 'features/portfolio/hooks/useTokensWithZeroBalanceByNetworksForAccount'
import { selectActiveAccount } from 'store/account'
import Logger from 'utils/Logger'
import { tokenIds } from 'consts/tokenIds'
import { selectIsDeveloperMode } from 'store/settings/advanced'
import { selectIsBatchSigningSupported } from 'store/settings/advanced/quickSwapsActive'
import { useTokensWithBalanceForAccount } from 'features/portfolio/hooks/useTokensWithBalanceForAccount'
import { caip2ChainIds } from 'consts/caip2ChainIds'
import { selectActiveAccountHasSolanaAddress } from 'store/account'
import {
  selectIsRecurringSwapsBlocked,
  selectIsSolanaSwapBlocked,
  selectMarkrSwapMaxRetries,
  selectIsFusionAvalancheCctEnabled
} from 'store/posthog'
import { useRecurringSwapContext } from 'features/recurringSwap/contexts/RecurringSwapContext'
import { useRecurringEligibility } from 'features/recurringSwap/hooks/useRecurringEligibility'
import { useRecurringQuote } from 'features/recurringSwap/hooks/useRecurringQuote'
import { RecurringDetailsRows } from 'features/recurringSwap/components/RecurringDetailsRows'
import { RecurringSchedulesBanner } from 'features/recurringSwap/components/RecurringSchedulesBanner'
import { submitRecurringSwap } from 'features/recurringSwap/utils/submitRecurringSwap'
import type { NumberOfOrders } from 'features/recurringSwap/types'
import { AdditiveFeesNotice } from '../components/AdditiveFeesNotice'
import { RecoveredFundsNotice } from '../components/RecoveredFundsNotice'
import { FeeDebugTable } from '../components/FeeDebugTable'
import { useFusionTokenLookup } from '../hooks/useFusionTokenLookup'
import { SwapStatus, useSwapContext } from '../contexts/SwapContext'
import {
  fusionTransfersStore,
  useFusionServiceInitError
} from '../hooks/useZustandStore'
import {
  FusionQuoteError,
  fusionErrors,
  isUserRejectionError
} from '../utils/fusionErrors'
import { clampToNAvax } from '../utils/clampToNAvax'
import { StuckFundsBanner } from '../components/StuckFundsBanner'
import {
  isAvalancheCctRoute,
  isAvalancheCctZeroAmountRoute,
  isCctOnlySource
} from '../utils/isAvalancheCctRoute'
import { shouldShowAvalancheCctTwoTxNotice } from '../utils/shouldShowAvalancheCctTwoTxNotice'
import { shouldShowRecoveredFundsNotice } from '../utils/shouldShowRecoveredFundsNotice'
import { useSwapRate } from '../hooks/useSwapRate'
import { useSupportedChains } from '../hooks/useSupportedChains'
import { usePrefetchSwapTargetTokens } from '../hooks/usePrefetchSwapTargetTokens'
import { getDisplaySlippageValue } from '../utils/getDisplaySlippageValue'
import { computeCanSubmit } from '../utils/recurringSubmitGate'
import { computeRecurringBalanceError } from '../utils/recurringBalanceGate'
import { ServiceType } from '../types'
import { usePriceImpact } from '../hooks/usePriceImpact'
import {
  PriceImpactAvailability,
  PriceImpactSeverity,
  PRICE_IMPACT_ROW_TITLE,
  PRICE_IMPACT_TOOLTIP_BODY,
  PRICE_IMPACT_UNKNOWN_RISK_TITLE,
  PRICE_IMPACT_UNKNOWN_RISK_DESCRIPTION,
  PRICE_IMPACT_SWAP_DISABLED_TITLE,
  PRICE_IMPACT_SWAP_DISABLED_DESCRIPTION,
  PRICE_IMPACT_HIGH_TITLE
} from '../consts'
import { useMaxSwapAmount } from '../hooks/useMaxSwapAmount'
import { useMinimumTransferAmount } from '../hooks/useMinimumTransferAmount'
import { useFeeValidation } from '../hooks/useFeeValidation'
import { useAutoAdvanceOnFeeValidationError } from '../hooks/useAutoAdvanceOnFeeValidationError'
import { getTokenKey } from '../utils/tokenKey'
import { resolveReceiveAmount } from '../utils/resolveReceiveAmount'
import { getSwappableBalance } from '../utils/getSwappableBalance'

// Disable KeyboardAwareScrollView's built-in scroll-into-view. The swap card is
// short, so KAS clamps its scroll to the maximum and yanks the card up past the
// header. A large negative offset makes its "input near keyboard" check never
// fire, so we drive the scroll ourselves when the keyboard appears (see below).
// Mirrors PerpetualsWithdrawScreen's use of a negative offset.
const DISABLE_KAS_AUTOSCROLL_OFFSET = -1000

// Gap left above the swap card when we scroll "You pay" into view, so it sits a
// touch below the header rather than flush against it.
const YOU_PAY_SCROLL_TOP_MARGIN = 8

// Debounce before we scroll "You pay" into view. On open the swap card slides
// (Animated.View layout={LinearTransition}) as the banner above it settles, so
// its position changes for several frames. Scrolling on every keyboard / layout
// event chased that moving target, which moved the focused input and made the
// keyboard oscillate + the header flicker. Debouncing means we scroll ONCE,
// after the card has stopped moving.
const YOU_PAY_SCROLL_DEBOUNCE_MS = 120

// Only re-scroll on a card-position change that happens within this window after
// the keyboard opens (the slide-in). A later change from a user action, such as
// expanding the stuck-funds banner, falls outside it, so it does NOT scroll.
const YOU_PAY_SCROLL_SETTLE_MS = 700

// ─── Helpers ──────────────────────────────────────────────────────────────────

type SwapDetailItemsParams = {
  activeQuote: { slippageBps?: number } | null
  allQuotes: unknown[]
  fromToken: LocalTokenWithBalance | undefined
  toToken: LocalTokenWithBalance | undefined
  rate: number
  isMarkrRoute: boolean
  autoSlippage: boolean
  slippage: number
  isSwapping: boolean
  priceImpactItem: GroupListItem
  handleSelectPricingDetails: () => void
  handleSelectSlippageDetails: () => void
  // Markr's per-pair recurring recommendation (bps). When set, the recurring
  // toggle is on and this overrides the one-time quote's slippage in the row.
  recurringRecommendedSlippageBps?: number
}

/**
 * Builds the GroupList data items for the swap details section.
 * Extracted from SwapScreen to keep the component's cognitive complexity within limit.
 */
function buildSwapDetailItems({
  activeQuote,
  allQuotes,
  fromToken,
  toToken,
  rate,
  isMarkrRoute,
  autoSlippage,
  slippage,
  isSwapping,
  priceImpactItem,
  handleSelectPricingDetails,
  handleSelectSlippageDetails,
  recurringRecommendedSlippageBps
}: SwapDetailItemsParams): GroupListItem[] {
  const items: GroupListItem[] = []

  if (!activeQuote || allQuotes.length === 0) return items

  if (fromToken && toToken && rate) {
    const haveMultipleQuotes = allQuotes.length > 1
    items.push({
      title: haveMultipleQuotes ? 'Pricing' : 'Rate',
      value: `1 ${fromToken.symbol} = ${rate.toFixed(4)} ${toToken.symbol}`,
      onPress: handleSelectPricingDetails
    })
  }

  if (isMarkrRoute) {
    const displayValue = getDisplaySlippageValue({
      autoSlippage,
      quoteSlippageBps:
        recurringRecommendedSlippageBps ?? activeQuote?.slippageBps,
      manualSlippage: slippage
    })
    items.push({
      title: 'Slippage',
      value: displayValue,
      onPress: isSwapping ? undefined : handleSelectSlippageDetails
    })
    items.push(priceImpactItem)
  }

  return items
}

/**
 * Computes the current swap validation error (or null if inputs are valid).
 * Extracted from SwapScreen to keep the component's cognitive complexity within limit.
 *
 * `allowZeroAmount` relaxes the "enter an amount" gate for AVALANCHE_CCT routes,
 * where 0 is a valid input that triggers the SDK's import-only recovery quote.
 */
function computeValidationError({
  fromTokenValue,
  debouncedFromTokenValue,
  minimumTransferAmount,
  fromToken,
  feeValidationError,
  isRecurring,
  numberOfOrders,
  recurringTotalAmountIn,
  recurringAdditiveNativeFee,
  nativeFromToken,
  allowZeroAmount = false
}: {
  fromTokenValue: bigint | undefined
  debouncedFromTokenValue: bigint | undefined
  minimumTransferAmount: bigint | null | undefined
  fromToken: LocalTokenWithBalance | undefined
  feeValidationError: FusionQuoteError | null | undefined
  isRecurring: boolean
  numberOfOrders: NumberOfOrders | undefined
  recurringTotalAmountIn: bigint | undefined
  recurringAdditiveNativeFee: bigint
  nativeFromToken: LocalTokenWithBalance | undefined
  allowZeroAmount?: boolean
}): FusionQuoteError | null {
  if (fromTokenValue === undefined) return null
  if (debouncedFromTokenValue !== undefined && debouncedFromTokenValue === 0n) {
    if (allowZeroAmount) return null
    return fusionErrors.enterAmount()
  }
  // Recurring: validate the full schedule commitment (principal + additive
  // native fees) up front so an under-funded schedule is caught here with a
  // clear message instead of reverting on-chain at estimateGas (which surfaces
  // as a generic "Recurring swap failed" toast). Stricter than the per-order
  // balance guard below, so it runs first.
  if (isRecurring && fromToken !== undefined) {
    const recurringError = computeRecurringBalanceError({
      numberOfOrders,
      totalAmountIn: recurringTotalAmountIn,
      additiveNativeFee: recurringAdditiveNativeFee,
      fromToken,
      nativeFromToken
    })
    if (recurringError) return recurringError
  }
  if (
    minimumTransferAmount != null &&
    debouncedFromTokenValue !== undefined &&
    debouncedFromTokenValue > 0n &&
    debouncedFromTokenValue < minimumTransferAmount &&
    fromToken &&
    'decimals' in fromToken
  ) {
    const formattedMin = `${formatTokenAmount(
      bigintToBig(minimumTransferAmount, fromToken.decimals),
      fromToken.decimals
    )} ${fromToken.symbol}`
    return fusionErrors.belowMinimumAmount(formattedMin)
  }
  if (
    debouncedFromTokenValue !== undefined &&
    fromToken !== undefined &&
    debouncedFromTokenValue > getSwappableBalance(fromToken)
  ) {
    return fusionErrors.exceedsBalance()
  }
  return feeValidationError ?? null
}

/**
 * Builds the GroupListItem for the price-impact row.
 * Extracted from SwapScreen to keep the component's cognitive complexity within limit.
 */
function buildPriceImpactItem({
  priceImpact,
  priceImpactSeverity,
  priceImpactAvailability,
  dangerColor,
  secondaryColor
}: {
  priceImpact: number | undefined
  priceImpactSeverity: PriceImpactSeverity | undefined
  priceImpactAvailability: PriceImpactAvailability | 'unavailable'
  dangerColor: string
  secondaryColor: string
}): GroupListItem {
  if (priceImpactAvailability === PriceImpactAvailability.Calculating) {
    return {
      title: PRICE_IMPACT_ROW_TITLE,
      value: <ActivityIndicator size="small" />
    }
  }

  let color: string
  let displayText: string
  let tooltipTitle: string
  let tooltipDescription: string

  if (priceImpactAvailability === 'unavailable') {
    color = dangerColor
    displayText = PRICE_IMPACT_UNKNOWN_RISK_TITLE
    tooltipTitle = PRICE_IMPACT_UNKNOWN_RISK_TITLE
    tooltipDescription = PRICE_IMPACT_UNKNOWN_RISK_DESCRIPTION
  } else if (priceImpactSeverity === PriceImpactSeverity.Critical) {
    color = dangerColor
    displayText = `${priceImpact?.toFixed(2)}% (High)`
    tooltipTitle = PRICE_IMPACT_SWAP_DISABLED_TITLE
    tooltipDescription = PRICE_IMPACT_SWAP_DISABLED_DESCRIPTION
  } else if (priceImpactSeverity === PriceImpactSeverity.High) {
    color = dangerColor
    displayText = `${priceImpact?.toFixed(2)}% (High)`
    tooltipTitle = PRICE_IMPACT_HIGH_TITLE
    tooltipDescription = PRICE_IMPACT_TOOLTIP_BODY
  } else {
    color = secondaryColor
    displayText = priceImpact !== undefined ? `${priceImpact.toFixed(2)}%` : '—'
    tooltipTitle = PRICE_IMPACT_ROW_TITLE
    tooltipDescription = PRICE_IMPACT_TOOLTIP_BODY
  }

  return {
    title: PRICE_IMPACT_ROW_TITLE,
    // `flexShrink: 0` anchors this value row's intrinsic cross-size so it can't
    // measure to ~0 on the first Android (Fabric) commit when it streams in
    // after the quote (Calculating → Ready), which would otherwise hide the
    // tooltip + impact text. (CP-14600)
    value: (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0
        }}>
        <Tooltip
          title={tooltipTitle}
          description={tooltipDescription}
          button={{ text: 'Dismiss' }}
          size={18}
        />
        <Text variant="body1" style={{ color }}>
          {displayText}
        </Text>
      </View>
    )
  }
}

// eslint-disable-next-line sonarjs/cognitive-complexity -- complexity arises from React idioms (nested useEffect callbacks with inner fns); logic is decomposed into buildSwapDetailItems, buildPriceImpactItem, computeValidationError
export const SwapScreen = (): JSX.Element => {
  const { theme } = useTheme()
  const isDeveloperMode = useSelector(selectIsDeveloperMode)
  const isBatchSigningSupported = useSelector(selectIsBatchSigningSupported)
  const { navigate, dismissAll, push } = useRouter()
  const navigation = useNavigation()
  const [fusionInitError] = useFusionServiceInitError()

  const {
    initialTokenIdFrom: rawTokenIdFrom,
    initialTokenIdTo: rawTokenIdTo,
    initialFromCaip2Id: rawFromCaip2Id,
    initialToCaip2Id: rawToCaip2Id
  } = useLocalSearchParams<{
    initialTokenIdFrom?: string // internalId
    initialTokenIdTo?: string // internalId
    initialFromCaip2Id?: string
    initialToCaip2Id?: string
  }>()

  const initialTokenInfo = useMemo(() => {
    const tokenIdFrom = rawTokenIdFrom || undefined
    const tokenIdTo = rawTokenIdTo || undefined
    const fromCaip2Id = rawFromCaip2Id || undefined
    const toCaip2Id = rawToCaip2Id || undefined
    const defaultCaip2Id = isDeveloperMode
      ? caip2ChainIds.FUJI
      : caip2ChainIds.C_CHAIN

    const isDefaultSwapPair =
      tokenIdFrom === undefined && tokenIdTo === undefined
    if (isDefaultSwapPair) {
      return {
        initialTokenIdFrom: tokenIds.AVAX,
        // In testnet, USDC is a mainnet-only token with no supported services,
        // so we skip preselecting it to avoid a broken no-quotes state.
        initialTokenIdTo: isDeveloperMode ? undefined : tokenIds.USDC,
        initialFromCaip2Id: defaultCaip2Id,
        initialToCaip2Id: isDeveloperMode ? undefined : defaultCaip2Id
      }
    }
    return {
      initialTokenIdFrom: tokenIdFrom,
      initialTokenIdTo: tokenIdTo,
      initialFromCaip2Id: fromCaip2Id ?? defaultCaip2Id,
      initialToCaip2Id: toCaip2Id ?? defaultCaip2Id
    }
  }, [
    rawTokenIdFrom,
    rawTokenIdTo,
    rawFromCaip2Id,
    rawToCaip2Id,
    isDeveloperMode
  ])

  const { formatCurrency } = useFormatCurrency()
  const { getMarketTokenById } = useWatchlist()
  const cChainNetwork = useCChainNetwork()

  const {
    swap,
    fromToken,
    setFromToken,
    toToken,
    setToToken,
    userQuote,
    activeQuote,
    allQuotes,
    isQuoteLoading,
    slippage,
    autoSlippage,
    setAmount,
    quoteError,
    swapStatus,
    successTransferId,
    advanceBestQuote,
    setUserClickedMax,
    recurringGasSettings
  } = useSwapContext()
  const [fromTokenValue, setFromTokenValue] = useState<bigint>()
  const [toTokenValue, setToTokenValue] = useState<bigint>()
  const [validationError, setValidationError] =
    useState<FusionQuoteError | null>(null)
  const minimumTransferAmount = useMinimumTransferAmount({ fromToken, toToken })
  usePrefetchSwapTargetTokens(fromToken?.networkChainId)

  const {
    debounced: debouncedFromTokenValue,
    setValueImmediately: resetDebouncedFromTokenValue
  } = useDebounce(fromTokenValue)
  const solanaNetwork = useSolanaNetwork()
  const activeAccount = useSelector(selectActiveAccount)
  const accountTokens = useTokensWithBalanceForAccount({
    account: activeAccount
  })

  const { isTokensLoading, btcBLocalToken } = useFusionTokenLookup({
    tokenInfo: initialTokenInfo,
    accountTokens,
    isDeveloperMode,
    setFromToken,
    setToToken
  })

  const hasSolanaAddress = useSelector(selectActiveAccountHasSolanaAddress)
  const isSolanaSwapBlocked = useSelector(selectIsSolanaSwapBlocked)
  const showSolanaSwap = hasSolanaAddress && !isSolanaSwapBlocked

  const isRecurringBlocked = useSelector(selectIsRecurringSwapsBlocked)
  const isAvalancheCctEnabled = useSelector(selectIsFusionAvalancheCctEnabled)
  const recurring = useRecurringSwapContext()

  // Recurring is Markr-only, so its per-order floor is Markr's minimum
  // specifically — not the blended "lowest across services" value, which could
  // pin a lower non-Markr floor and let a sub-fillable per-order amount through.
  // Only pin the Markr floor when recurring is on. When it's off, leave
  // serviceType undefined so this collapses onto the blended query key
  // (`minimumTransferAmount`) and React Query dedupes them, instead of firing a
  // second, unread getMinimumTransferAmount round trip on every one-shot swap.
  // The recurring minimum-ready gate tolerates the brief loading window on
  // toggle-on (Next stays disabled until this settles).
  const markrMinimumTransferAmount = useMinimumTransferAmount({
    fromToken,
    toToken,
    serviceType: recurring.isRecurring ? ServiceType.MARKR : undefined
  })

  const evmAddress = activeAccount?.addressC
  const eligibility = useRecurringEligibility(
    isRecurringBlocked ? undefined : fromToken,
    isRecurringBlocked ? undefined : toToken,
    isRecurringBlocked ? undefined : evmAddress
  )

  // Recurring on → validate the per-order amount against Markr's floor.
  // Recurring off → validate against the blended one-shot minimum.
  const effectiveMinimumTransferAmount = recurring.isRecurring
    ? markrMinimumTransferAmount
    : minimumTransferAmount

  // Toggle stays hidden until the user enters a non-zero amount (matches Figma
  // "Recurring OFF" frame — the toggle row only appears beneath a populated
  // swap card). The recurring flag itself is preserved when the amount is
  // cleared so re-entering an amount restores the previous on/off choice.
  const hasFromAmount = fromTokenValue !== undefined && fromTokenValue > 0n
  const showRecurringToggle =
    !isRecurringBlocked && eligibility.eligible && hasFromAmount
  const [recurringSubmitting, setRecurringSubmitting] = useState(false)

  // Keyboard-avoidance for "You pay". KAS's own scroll-into-view is disabled (see
  // the negative bottomOffset), so we scroll the swap card just below the header
  // ourselves. `fromSectionYRef` tracks where the card sits in the scroll content,
  // and a keyboard-height bottom spacer gives the room to scroll it (iOS doesn't
  // resize for the keyboard, and Android's resize room alone isn't enough once the
  // banners push the card down). See the effects below for the sequence.
  const scrollRef = useRef<ScrollView>(null)
  const headerHeight = useEffectiveHeaderHeight()
  const isYouPayFocusedRef = useRef(false)
  const fromSectionYRef = useRef(0)
  const keyboardHeightRef = useRef(0)
  const keyboardShownAtRef = useRef(0)
  const scrollDebounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  )
  const snapRafRef = useRef<number | undefined>(undefined)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  // Mirrors `isYouPayFocusedRef` as state so the UI can react: the toggle-tokens
  // button hides while "You pay" is being edited (matching the pre-Fusion design).
  const [isInputFocused, setIsInputFocused] = useState(false)
  const scrollYouPayIntoView = useCallback(
    (animated: boolean) => {
      // On the Android form sheet, ScrollScreen offsets the scroll view below
      // the header via `marginTop: headerHeight` (CP-14679), so the scroll
      // content already starts under the header — don't subtract headerHeight
      // again or the card lands a full header-height too low (CP-14744). iOS
      // insets the content under the transparent header (paddingTop), so the
      // subtraction still applies there. This screen is always `isModal`, so
      // the Android condition matches ScrollScreen's `scrollBelowHeader`.
      const headerOffset = Platform.OS === 'android' ? 0 : headerHeight
      scrollRef.current?.scrollTo({
        y: Math.max(
          0,
          fromSectionYRef.current - headerOffset - YOU_PAY_SCROLL_TOP_MARGIN
        ),
        animated
      })
    },
    [headerHeight]
  )
  // Debounced final scroll: reset on each keyboard/layout event and scroll once
  // things settle, so we don't chase the card while it slides in (which moved the
  // focused input repeatedly and oscillated the keyboard / flickered the header).
  const scheduleScroll = useCallback(() => {
    if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current)
    scrollDebounceRef.current = setTimeout(() => {
      if (!isYouPayFocusedRef.current || keyboardHeightRef.current === 0) return
      scrollYouPayIntoView(true)
    }, YOU_PAY_SCROLL_DEBOUNCE_MS)
  }, [scrollYouPayIntoView])
  const handleFromSectionLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const y = event.nativeEvent.layout.y
      const changed = y !== fromSectionYRef.current
      fromSectionYRef.current = y
      // Re-scroll only while the card is still settling right after the keyboard
      // opened (the slide-in). The time gate means a later user action that moves
      // the card, such as expanding the stuck-funds banner, does NOT scroll.
      if (
        changed &&
        isYouPayFocusedRef.current &&
        keyboardHeightRef.current > 0 &&
        Date.now() - keyboardShownAtRef.current < YOU_PAY_SCROLL_SETTLE_MS
      ) {
        scheduleScroll()
      }
    },
    [scheduleScroll]
  )
  const handleYouPayFocus = useCallback(() => {
    isYouPayFocusedRef.current = true
    setIsInputFocused(true)
  }, [])
  const handleYouPayBlur = useCallback(() => {
    isYouPayFocusedRef.current = false
    setIsInputFocused(false)
    keyboardHeightRef.current = 0
    setKeyboardHeight(0)
    if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current)
    if (snapRafRef.current !== undefined) {
      cancelAnimationFrame(snapRafRef.current)
    }
  }, [])
  // On keyboard show for "You pay": render the scroll-room spacer, snap the
  // header to its scrolled state immediately (so the big title doesn't flash
  // while the card slides in), then schedule the debounced scroll that lands the
  // final position. The snap is deferred a frame so it runs after the spacer has
  // laid out (and therefore has room to scroll); its id is tracked so a pending
  // snap is cancelled on blur / unmount (and before scheduling a new one) rather
  // than firing after the effect is gone. The spacer is cleared on blur, not
  // keyboardDidHide, so a transient hide doesn't flap it. Focus-gated so other
  // inputs (e.g. RecurringDetailsRows' number-pad alert) are ignored.
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', event => {
      if (!isYouPayFocusedRef.current) return
      keyboardShownAtRef.current = Date.now()
      keyboardHeightRef.current = event.endCoordinates.height
      setKeyboardHeight(event.endCoordinates.height)
      if (snapRafRef.current !== undefined) {
        cancelAnimationFrame(snapRafRef.current)
      }
      snapRafRef.current = requestAnimationFrame(() =>
        scrollYouPayIntoView(false)
      )
      scheduleScroll()
    })
    return () => {
      if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current)
      if (snapRafRef.current !== undefined) {
        cancelAnimationFrame(snapRafRef.current)
      }
      showSub.remove()
    }
  }, [scheduleScroll, scrollYouPayIntoView])

  // Subscribe to the recurring quote when the toggle is on so we have fresh
  // calldata ready by the time the user presses Next. `slippage` in SwapContext
  // is in percent (e.g. 2 = 2%); the hook expects basis points. With auto on we
  // pass undefined to let the server pick recommendedSlippage.
  const recurringSlippageBps =
    autoSlippage || slippage === undefined
      ? undefined
      : Math.round(slippage * 100)
  // Don't fetch a recurring quote until the user has picked BOTH a frequency
  // and a number of orders — the `/recurring/quote` request requires them and
  // a partially-configured fetch is wasted work (and noisy errors) while the
  // user is still mid-configuration.
  const isRecurringQuoteReady =
    recurring.isRecurring &&
    recurring.frequency !== undefined &&
    recurring.numberOfOrders !== undefined
  const recurringQuote = useRecurringQuote({
    fromToken: isRecurringQuoteReady && fromToken ? fromToken : undefined,
    toToken: isRecurringQuoteReady && toToken ? toToken : undefined,
    amountPerOrder: isRecurringQuoteReady ? fromTokenValue : undefined,
    numberOfOrders: isRecurringQuoteReady
      ? recurring.numberOfOrders
      : undefined,
    frequency: isRecurringQuoteReady ? recurring.frequency : undefined,
    slippageBps: recurringSlippageBps
  })

  const tokensWithZeroBalance = useTokensWithZeroBalanceByNetworksForAccount(
    activeAccount,
    [
      cChainNetwork?.chainId,
      showSolanaSwap ? solanaNetwork?.chainId : undefined
    ].filter(chainId => chainId !== undefined) as number[]
  )

  const { getNetwork } = useNetworks()

  Logger.info('activeQuote', activeQuote)

  const {
    max: fromMaxSwapAmount,
    isMaxLoading: isFromMaxLoading,
    rawAdditiveFee: maxRawAdditiveFee,
    bufferedAdditiveFee: maxBufferedAdditiveFee,
    routeAdditiveBps: maxRouteAdditiveBps,
    rawGasFee: maxRawGasFee,
    bufferedGasFee: maxBufferedGasFee,
    gasSafetyBps: maxGasSafetyBps,
    rawNativeAdditiveFee: maxRawNativeAdditiveFee,
    bufferedNativeAdditiveFee: maxBufferedNativeAdditiveFee
  } = useMaxSwapAmount({
    fromToken,
    toToken,
    minimumTransferAmount
  })

  const nativeFromToken = useMemo(
    () =>
      fromToken
        ? accountTokens.find(
            t =>
              t.type === TokenType.NATIVE &&
              t.networkChainId === fromToken.networkChainId
          )
        : undefined,
    [fromToken, accountTokens]
  )

  const {
    error: feeValidationError,
    isValidating: isFeeValidating,
    rawAdditiveFee: liveRawAdditiveFee,
    bufferedAdditiveFee: liveBufferedAdditiveFee,
    rawNativeAdditiveFee: liveRawNativeAdditiveFee,
    bufferedNativeAdditiveFee: liveBufferedNativeAdditiveFee,
    rawGasFee: liveRawGasFee,
    bufferedGasFee: liveBufferedGasFee,
    gasSafetyBps: liveGasSafetyBps,
    routeAdditiveBps: liveRouteAdditiveBps
  } = useFeeValidation({
    fromToken,
    nativeTokenBalance: nativeFromToken?.balance,
    amount: debouncedFromTokenValue,
    quote: activeQuote
  })

  const maxQuoteAdvances = useSelector(selectMarkrSwapMaxRetries)

  const isSwapping = swapStatus === SwapStatus.Swapping

  useAutoAdvanceOnFeeValidationError({
    feeValidationError,
    isValidating: isFeeValidating,
    isSwapping,
    activeQuote,
    allQuotes,
    userQuote,
    advanceBestQuote,
    maxAdvances: maxQuoteAdvances
  })

  const activeError = validationError ?? quoteError

  const {
    priceImpact,
    priceImpactSeverity,
    priceImpactAvailability,
    isPriceImpactTooHigh,
    isPriceImpactCalculating
  } = usePriceImpact(activeQuote, fromToken, toToken)

  const canSwap: boolean =
    (activeError === null ||
      (activeError instanceof FusionQuoteError &&
        activeError.isWarning === true)) &&
    !isFeeValidating &&
    !!fromToken &&
    !!toToken &&
    !!activeQuote &&
    !isPriceImpactCalculating &&
    !isPriceImpactTooHigh

  const corePhrase = useMemo(() => {
    if (!activeQuote) return

    // Fusion SDK Quote has partnerFeeBps directly
    const feeBps = activeQuote.partnerFeeBps

    const partnerName = activeQuote.fees?.find(
      fee => fee.type === 'partner'
    )?.name

    if (!feeBps || !partnerName) return

    return `a ${basisPointsToPercentage(feeBps)} ${partnerName}`
  }, [activeQuote])

  const updateMissingTokenPrice = useCallback(
    async (token: LocalTokenWithBalance | undefined) => {
      if (token?.priceInCurrency !== 0) return

      const marketToken = getMarketTokenById(token.internalId ?? '')

      if (marketToken?.currentPrice) {
        setToToken({
          ...token,
          priceInCurrency: marketToken?.currentPrice
        })
      }
    },
    [getMarketTokenById, setToToken]
  )

  useEffect(() => {
    updateMissingTokenPrice(toToken)
  }, [toToken, updateMissingTokenPrice])

  // Sum the recurring quote's *additive* fees (SDK marks the one-time native
  // schedule fee with `fee.extra` truthy and documents it as
  // "balance-check separately"). These are native-denominated and must be
  // reserved on top of the principal. Estimated gas (type 'gas', not `extra`)
  // is intentionally excluded — the quote reports it in gas units, not a wei
  // cost — and is left to the SDK's own estimateGas guard.
  const recurringAdditiveNativeFee = useMemo(
    () =>
      (recurringQuote.data?.fees ?? []).reduce<bigint>(
        (sum, fee) => (fee.extra ? sum + fee.amount : sum),
        0n
      ),
    [recurringQuote.data?.fees]
  )

  // CCT routes accept 0 (the SDK emits an import-only recovery quote), so the
  // "enter an amount" gate is relaxed and the submit button reads "Recover".
  const allowZeroAmount = isAvalancheCctZeroAmountRoute({
    isAvalancheCctEnabled,
    fromToken,
    toToken
  })

  // Recovery flow = an enabled CCT route with a 0 amount. Note the amount input
  // emits 0n for a cleared/empty field as well, so clearing the amount also
  // enters recovery (button reads "Recover"). Distinguishing an empty field from
  // an explicit typed 0 is tracked as a follow-up.
  const isCctRecovery = allowZeroAmount && debouncedFromTokenValue === 0n

  const validateInputs = useCallback(() => {
    // fromTokenValue drives the reset — if it's undefined (token just changed),
    // clear any error immediately without waiting for the debounce to settle.
    setValidationError(
      computeValidationError({
        fromTokenValue,
        debouncedFromTokenValue,
        minimumTransferAmount: effectiveMinimumTransferAmount,
        fromToken,
        feeValidationError,
        isRecurring: recurring.isRecurring,
        numberOfOrders: recurring.numberOfOrders,
        recurringTotalAmountIn: recurringQuote.data?.totalAmountIn,
        recurringAdditiveNativeFee,
        nativeFromToken,
        allowZeroAmount
      })
    )
  }, [
    fromTokenValue,
    debouncedFromTokenValue,
    effectiveMinimumTransferAmount,
    fromToken,
    feeValidationError,
    recurring.isRecurring,
    recurring.numberOfOrders,
    recurringQuote.data?.totalAmountIn,
    recurringAdditiveNativeFee,
    nativeFromToken,
    allowZeroAmount
  ])

  const applyQuote = useCallback(() => {
    // The "You receive" amount comes from the recurring quote's first-fill
    // estimate when recurring is on (the one-time `activeQuote` is frozen in
    // that mode — see `syncDebouncedAmount`), and from `activeQuote` otherwise.
    // Fees are already baked into `amountOut` by the SDK/backend.
    const action = resolveReceiveAmount({
      isRecurring: recurring.isRecurring,
      fromTokenValue,
      recurringAmountOut: recurringQuote.data?.amountOut,
      hasActiveQuote: !!activeQuote,
      activeQuoteAmountOut: activeQuote?.amountOut,
      debouncedFromTokenValue,
      isCctRecovery
    })
    if (action.type === 'set') {
      setToTokenValue(action.value)
    } else if (action.type === 'clear') {
      setToTokenValue(undefined)
    }
    // 'keep' → leave the current value untouched (avoids flashing empty mid-refetch)
  }, [
    recurring.isRecurring,
    fromTokenValue,
    recurringQuote.data?.amountOut,
    activeQuote,
    debouncedFromTokenValue,
    isCctRecovery
  ])

  const isMarkrRoute = activeQuote?.serviceType === ServiceType.MARKR

  const isLombard =
    activeQuote?.serviceType === ServiceType.LOMBARD_BTC_TO_BTCB ||
    activeQuote?.serviceType === ServiceType.LOMBARD_BTCB_TO_BTC

  const handleSwap = useCallback(() => {
    if (!activeQuote) return
    AnalyticsService.capture('SwapReviewOrder', {
      provider: activeQuote.aggregator.name,
      slippage,
      serviceType: activeQuote.serviceType,
      caip2SourceChainId: activeQuote.sourceChain.chainId,
      caip2TargetChainId: activeQuote.targetChain.chainId
    })

    dismissKeyboardIfNeeded()

    swap(activeQuote)
  }, [swap, activeQuote, slippage])

  const handleFromAmountChange = useCallback(
    (amount: bigint, valueString: string): void => {
      // An empty/cleared field emits valueString '' (a typed 0 emits '0'); both
      // carry amount 0n. Map empty to undefined so the rest of the screen can
      // tell them apart: undefined = no amount (never a recovery, no quote),
      // 0n = an explicit typed 0 (the CCT recovery input).
      if (valueString === '') {
        setFromTokenValue(undefined)
        setUserClickedMax(false)
        return
      }
      // CCT atomic txs operate in nAVAX (1e9). For 18-decimal C-Chain AVAX,
      // floor the trailing wei so what the user sees is what gets sent.
      // Mirrors the staking flow's `toFixed(9)` clamp.
      const decimals =
        fromToken &&
        'decimals' in fromToken &&
        typeof fromToken.decimals === 'number'
          ? fromToken.decimals
          : undefined
      const next =
        isAvalancheCctRoute({ fromToken, toToken }) && decimals !== undefined
          ? clampToNAvax(amount, decimals)
          : amount
      setFromTokenValue(next)
      setUserClickedMax(false)
    },
    [fromToken, toToken, setUserClickedMax]
  )

  const handlePressMax = useCallback((): void => {
    setUserClickedMax(true)
  }, [setUserClickedMax])

  const swapButtonBackgroundColor = useMemo(
    () => getButtonBackgroundColor('secondary', theme),
    [theme]
  )

  // Reverses the swap direction (You pay ⇄ You receive). Amounts are cleared —
  // the reversed pair gets a fresh quote rather than carrying the old
  // receive-amount over, since rates aren't symmetric across services.
  const handleToggleTokens = useCallback(() => {
    // Can't pay with a token the user holds none of. Surfaced as a transient
    // snackbar, NOT via `validationError` — a blocking validation error would
    // wedge the current (unchanged, still-valid) direction: it feeds
    // `activeError` → `canSwap`, disabling Next until an unrelated edit
    // reruns `validateInputs`.
    // Prefer the live account token over the `toToken` snapshot, both for the
    // balance check and as the next pay token: destination tokens picked from
    // zero-balance/target-chain lists can carry a stale 0 balance even when
    // the account holds some.
    const liveToToken = toToken
      ? accountTokens.find(t => getTokenKey(t) === getTokenKey(toToken)) ??
        toToken
      : undefined
    if (liveToToken && getSwappableBalance(liveToToken) === 0n) {
      showSnackbar(fusionErrors.noDestinationToken(liveToToken.symbol).message)
      return
    }

    const nextFromToken = liveToToken
    const nextToToken = fromToken
    setFromToken(nextFromToken)
    setToToken(nextToToken)
    setFromTokenValue(undefined)
    setToTokenValue(undefined)
    setAmount(undefined)
    setUserClickedMax(false)
  }, [
    fromToken,
    toToken,
    accountTokens,
    setFromToken,
    setToToken,
    setAmount,
    setUserClickedMax
  ])

  const handleSelectFromToken = useCallback(async (): Promise<void> => {
    await dismissKeyboardIfNeeded()

    const tokenParams = fromToken?.networkChainId
      ? { networkChainId: fromToken.networkChainId.toString() }
      : {}

    navigate({
      pathname: '/selectSwapFromToken',
      params: tokenParams
    })
  }, [navigate, fromToken])

  const handleSelectToToken = useCallback(async (): Promise<void> => {
    await dismissKeyboardIfNeeded()

    const tokenParams = fromToken?.networkChainId
      ? { networkChainId: fromToken.networkChainId.toString() }
      : {}

    navigate({
      pathname: '/selectSwapToToken',
      params: tokenParams
    })
  }, [navigate, fromToken])

  const handleSelectPricingDetails = useCallback((): void => {
    navigate('/swap/pricingDetails')
  }, [navigate])

  const handleSelectSlippageDetails = useCallback((): void => {
    navigate('/swap/slippageDetails')
  }, [navigate])

  const formatInCurrency = useCallback(
    (
      token: TokenWithBalance | undefined,
      value: bigint | undefined
    ): string => {
      if (!token?.priceInCurrency || !('decimals' in token)) {
        return UNKNOWN_AMOUNT
      }

      return formatCurrency({
        amount: new TokenUnit(value ?? 0n, token.decimals, token.symbol)
          .mul(token.priceInCurrency)
          .toDisplay({ asNumber: true })
      })
    },
    [formatCurrency]
  )

  // Defer auto-focus until the modal's enter transition has completed.
  // Focusing during the transition races the keyboard spring-up and the
  // KeyboardAwareScrollView's input-into-view scroll, which on Android can
  // collapse the fading header into a half-broken state where the "Swap"
  // title disappears and "You pay" is clipped by the navigation bar (CP-13946).
  const fromTokenInputRef = useRef<TokenInputWidgetRef>(null)
  const hasAutoFocusedRef = useRef(false)
  useAfterScreenEnterTransition(
    () => {
      if (hasAutoFocusedRef.current) return
      hasAutoFocusedRef.current = true
      fromTokenInputRef.current?.focus()
    },
    {
      layoutBufferMs: FORM_SHEET_FOCUS_BUFFER_MS
    }
  )

  const renderFromSection = useCallback(() => {
    return (
      <View
        style={{
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
          overflow: 'hidden',
          backgroundColor: theme.colors.$surfaceSecondary,
          paddingBottom: 4
        }}>
        <TokenInputWidget
          ref={fromTokenInputRef}
          amountInputTestID="token_amount_input_field__you_pay"
          disabled={isSwapping}
          editable={!isSwapping}
          amount={fromTokenValue}
          balance={fromToken ? getSwappableBalance(fromToken) : undefined}
          shouldShowBalance={true}
          title="You pay"
          token={
            fromToken && 'decimals' in fromToken
              ? {
                  symbol: fromToken.symbol,
                  logoUri: fromToken.logoUri,
                  decimals: fromToken.decimals
                }
              : undefined
          }
          network={getNetwork(fromToken?.networkChainId)}
          formatInCurrency={amount => formatInCurrency(fromToken, amount)}
          onAmountChange={handleFromAmountChange}
          onPressMax={handlePressMax}
          onSelectToken={handleSelectFromToken}
          onFocus={handleYouPayFocus}
          onBlur={handleYouPayBlur}
          maximum={fromMaxSwapAmount}
          isMaximumLoading={isFromMaxLoading}
          valid={!validationError}
        />
      </View>
    )
  }, [
    theme,
    formatInCurrency,
    handleFromAmountChange,
    handlePressMax,
    handleSelectFromToken,
    getNetwork,
    fromToken,
    fromMaxSwapAmount,
    isFromMaxLoading,
    validationError,
    fromTokenValue,
    isSwapping,
    handleYouPayFocus,
    handleYouPayBlur
  ])

  const renderToSection = useCallback((): JSX.Element => {
    return (
      <View
        style={{
          paddingTop: 4,
          borderBottomLeftRadius: 12,
          borderBottomRightRadius: 12,
          overflow: 'hidden',
          backgroundColor: theme.colors.$surfaceSecondary
        }}>
        <TokenInputWidget
          amountInputTestID="token_amount_input_field__you_receive"
          disabled={isSwapping}
          editable={false}
          amount={toTokenValue}
          balance={toToken ? getSwappableBalance(toToken) : undefined}
          shouldShowBalance={true}
          title="You receive"
          token={
            toToken && 'decimals' in toToken
              ? {
                  symbol: toToken.symbol,
                  logoUri: toToken.logoUri,
                  decimals: toToken.decimals
                }
              : undefined
          }
          network={getNetwork(toToken?.networkChainId)}
          formatInCurrency={amount => formatInCurrency(toToken, amount)}
          onSelectToken={handleSelectToToken}
          isLoadingAmount={
            recurring.isRecurring ? recurringQuote.isFetching : isQuoteLoading
          }
        />
      </View>
    )
  }, [
    theme,
    formatInCurrency,
    toToken,
    getNetwork,
    toTokenValue,
    isQuoteLoading,
    recurring.isRecurring,
    recurringQuote.isFetching,
    handleSelectToToken,
    isSwapping
  ])

  const rate = useSwapRate({
    quote: activeQuote,
    fromToken,
    toToken
  })

  const priceImpactItem = useMemo(
    (): GroupListItem =>
      buildPriceImpactItem({
        priceImpact,
        priceImpactSeverity,
        priceImpactAvailability,
        dangerColor: theme.colors.$textDanger,
        secondaryColor: theme.colors.$textSecondary
      }),
    [
      priceImpact,
      priceImpactSeverity,
      priceImpactAvailability,
      theme.colors.$textDanger,
      theme.colors.$textSecondary
    ]
  )

  const recurringRecommendedSlippageBps = recurring.isRecurring
    ? recurringQuote.data?.recommendedSlippage
    : undefined

  const data = useMemo(
    () =>
      buildSwapDetailItems({
        activeQuote,
        allQuotes,
        fromToken,
        toToken,
        rate,
        isMarkrRoute,
        autoSlippage,
        slippage,
        isSwapping,
        priceImpactItem,
        handleSelectPricingDetails,
        handleSelectSlippageDetails,
        recurringRecommendedSlippageBps
      }),
    [
      fromToken,
      toToken,
      rate,
      activeQuote,
      allQuotes,
      isMarkrRoute,
      slippage,
      autoSlippage,
      isSwapping,
      priceImpactItem,
      handleSelectPricingDetails,
      handleSelectSlippageDetails,
      recurringRecommendedSlippageBps
    ]
  )

  // Prefer popping the parent stack; fall back to dismissing the whole modal
  // when this screen is the root of a modal stack (no back history).
  const dismissOrGoBack = useCallback((): void => {
    if (navigation.getParent()?.canGoBack()) {
      navigation.getParent()?.goBack()
    } else {
      dismissAll()
    }
  }, [navigation, dismissAll])

  useEffect(() => {
    if (swapStatus === SwapStatus.Success) {
      if (successTransferId) {
        const transfer =
          fusionTransfersStore.getState().transfers[successTransferId]?.transfer
        const isCrossChain =
          transfer !== undefined &&
          transfer.sourceChain.chainId !== transfer.targetChain.chainId
        if (isCrossChain) {
          dismissAll()
          push({
            pathname: '/notifications/swapDetail',
            params: { id: successTransferId }
          })
          return
        }
      }
      dismissOrGoBack()
    }
  }, [dismissAll, push, swapStatus, successTransferId, dismissOrGoBack])

  // Trigger quote fetch when debounced amount settles, skip if below minimum
  const syncDebouncedAmount = useCallback(() => {
    if (recurring.isRecurring) return // paused; recurring uses its own quote hook
    if (debouncedFromTokenValue === undefined) return
    if (
      minimumTransferAmount != null &&
      debouncedFromTokenValue > 0n &&
      debouncedFromTokenValue < minimumTransferAmount
    )
      return
    setAmount(debouncedFromTokenValue)
  }, [
    recurring.isRecurring,
    debouncedFromTokenValue,
    minimumTransferAmount,
    setAmount
  ])

  useEffect(validateInputs, [validateInputs])
  useEffect(applyQuote, [applyQuote])
  useEffect(syncDebouncedAmount, [syncDebouncedAmount])

  // Reset recurring toggle only when the pair becomes ineligible (e.g. user
  // picks a cross-chain or unsupported destination) or the feature flag flips
  // off. Clearing the amount intentionally does NOT reset the flag — the user's
  // on/off choice persists until they manually toggle off or the token is no
  // longer supported.
  useEffect(() => {
    const recurringDisallowed = isRecurringBlocked || !eligibility.eligible
    if (recurringDisallowed && recurring.isRecurring) {
      recurring.setIsRecurring(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isRecurringBlocked,
    eligibility.eligible,
    recurring.isRecurring,
    recurring.setIsRecurring
  ])

  // Reset from amount only when the pay token changes, so we don't show a stale
  // Max value or a spurious error while the new max is loading.
  // Changing the receive token keeps the entered amount — the receive amount
  // resets automatically when a new quote is fetched.
  const prevFromTokenKeyRef = useRef(
    fromToken ? getTokenKey(fromToken) : undefined
  )
  useEffect(() => {
    const fromKey = fromToken ? getTokenKey(fromToken) : undefined
    const prevFromKey = prevFromTokenKeyRef.current
    prevFromTokenKeyRef.current = fromKey

    if (prevFromKey === undefined || prevFromKey === fromKey) return

    setFromTokenValue(undefined)
    resetDebouncedFromTokenValue(undefined)
    setAmount(undefined)
    setUserClickedMax(false)
  }, [
    fromToken,
    setFromTokenValue,
    setAmount,
    resetDebouncedFromTokenValue,
    setUserClickedMax
  ])

  const prevFromRef = useRef(fromToken)
  const prevToRef = useRef(toToken)

  useEffect(() => {
    function clearSameToken(): void {
      if (
        !(
          fromToken &&
          toToken &&
          fromToken.internalId === toToken.internalId &&
          fromToken.networkChainId === toToken.networkChainId
        )
      ) {
        return
      }

      if (prevFromRef.current !== fromToken) {
        setToToken(undefined)
      } else if (prevToRef.current !== toToken) {
        setFromToken(undefined)
      }

      setAmount(undefined)
      setToTokenValue(undefined)
      setFromTokenValue(undefined)

      prevFromRef.current = fromToken
      prevToRef.current = toToken
    }

    function autoSelectBtcb(): void {
      const fromIsBtc = fromToken?.internalId === tokenIds.BTC

      if (!fromIsBtc) return

      // Skip if TO is already BTC.b — avoids overriding a valid selection
      // or causing unnecessary state writes on re-renders.
      const btcBTokenId = isDeveloperMode ? tokenIds.BTC_B_FUJI : tokenIds.BTC_B
      const toIsBtcB = toToken?.internalId === btcBTokenId
      if (toIsBtcB) return

      const btcb = [btcBLocalToken, ...tokensWithZeroBalance].find(
        tk => tk?.internalId === btcBTokenId
      )
      if (btcb) setToToken(btcb)
    }

    clearSameToken()
    // auto select BTC.b needs to run after clearSameToken so the auto-select can
    // override any same-token clear (e.g. BTC.b→BTC then switching FROM to BTC).
    autoSelectBtcb()
  }, [
    fromToken,
    toToken,
    setToToken,
    setFromToken,
    setAmount,
    tokensWithZeroBalance,
    btcBLocalToken,
    isDeveloperMode
  ])

  // Validate token pair compatibility - clear TO token if incompatible with FROM chain
  const { isValidDestination } = useSupportedChains()

  useEffect(() => {
    // Skip if either token missing
    if (!fromToken || !toToken) return

    // Check if TO token's network is valid for FROM chain
    const isValid = isValidDestination(
      fromToken.networkChainId,
      toToken.networkChainId
    )

    if (!isValid) {
      // Clear incompatible TO token
      setToToken(undefined)
      setValidationError(
        fusionErrors.incompatibleNetworks(fromToken.symbol, toToken.symbol)
      )
      return
    }

    // CP-14514: X/P-chain native AVAX is a CCT-only source — it can swap only to
    // native AVAX on a different primary-network chain. The chain check above
    // passes for X/P→C (C is a reachable CCT destination), so it can't catch a
    // non-AVAX to-token like USDC left selected from a prior C-chain source.
    // Clear it silently so the (already source-aware) token list and the user's
    // next pick are the source of truth — no error, the networks aren't the issue.
    if (
      isCctOnlySource(fromToken) &&
      !isAvalancheCctRoute({ fromToken, toToken })
    ) {
      setToToken(undefined)
      setValidationError(null)
      return
    }

    // Clear error if tokens are compatible
    setValidationError(null)
  }, [fromToken, toToken, isValidDestination, setToToken])

  useEffect(() => {
    // `!debouncedFromTokenValue` is also true for 0n, but a CCT recovery (an
    // explicit 0) has a real amountOut to show, so don't clear it here — let
    // applyQuote govern the To for that case (matches applyQuote's own guard).
    if (!debouncedFromTokenValue && !isCctRecovery) {
      setToTokenValue(undefined)
    }
  }, [debouncedFromTokenValue, isCctRecovery])

  usePreventScreenRemoval(isSwapping)

  const renderError = useCallback(() => {
    if (!activeError) return null

    return (
      <Animated.View
        entering={FadeIn}
        exiting={FadeOut}
        style={{
          alignItems: 'center',
          marginVertical: 8,
          width: '85%',
          alignSelf: 'center'
        }}>
        <Text
          testID="error_msg"
          variant="caption"
          sx={{ color: '$textDanger', textAlign: 'center' }}>
          {activeError.message}
        </Text>
      </Animated.View>
    )
  }, [activeError])

  const renderAdditiveFeesNotice = useCallback(() => {
    if (
      !fromToken ||
      !activeQuote ||
      activeError ||
      (liveBufferedAdditiveFee === 0n && liveBufferedNativeAdditiveFee === 0n)
    ) {
      return null
    }
    return (
      <AdditiveFeesNotice
        fee={liveBufferedAdditiveFee}
        fromToken={fromToken}
        nativeFee={liveBufferedNativeAdditiveFee}
        nativeFromToken={nativeFromToken}
      />
    )
  }, [
    fromToken,
    activeQuote,
    activeError,
    liveBufferedAdditiveFee,
    liveBufferedNativeAdditiveFee,
    nativeFromToken
  ])

  const renderPartnerFee = useCallback(() => {
    if (corePhrase === undefined) return null
    return (
      <Text
        variant="caption"
        sx={{
          marginTop: 12,
          alignSelf: 'center',
          textAlign: 'center',
          paddingHorizontal: 16
        }}>
        {`Quote includes ${corePhrase}`}
      </Text>
    )
  }, [corePhrase])

  const renderLombardLogo = useCallback(() => {
    return (
      <View
        sx={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 4,
          marginBottom: 8,
          opacity: 0.4
        }}>
        <Text variant="caption" sx={{ marginRight: -14 }}>
          {'Powered by'}
        </Text>
        {theme.isDark ? (
          <LombardWordmarkDark width={120} height={40} />
        ) : (
          <LombardWordmarkLight width={120} height={40} />
        )}
      </View>
    )
  }, [theme.isDark])

  const showCctTwoTxNotice = shouldShowAvalancheCctTwoTxNotice({
    quote: activeQuote
  })

  const showRecoveredFundsNotice = shouldShowRecoveredFundsNotice({
    quote: activeQuote
  })

  // Submit-gate logic lives in `recurringSubmitGate` so it is unit testable
  // without the whole screen. It mirrors the one-shot `canSwap` gate: a
  // blocking (non-warning) validation error must disable Next. Recurring
  // validates the per-order amount against Markr's floor
  // (`effectiveMinimumTransferAmount`), so a per-order amount below that floor
  // surfaces a blocking validation error here and disables Next. Warnings (e.g.
  // gas-estimation) are tolerated, matching `canSwap`'s `isWarning` allowance.
  const canSubmit = computeCanSubmit({
    isRecurring: recurring.isRecurring,
    hasFrequency: !!recurring.frequency,
    hasNumberOfOrders: recurring.numberOfOrders !== undefined,
    hasFromToken: !!fromToken,
    hasToToken: !!toToken,
    hasFromTokenValue: !!fromTokenValue,
    hasRecurringQuote: !!recurringQuote.data,
    recurringSubmitting,
    validationError,
    // `undefined` = the Markr per-order minimum query is still loading; gate
    // Next until it settles (a value or null) so a sub-minimum per-order amount
    // can't slip through the window where the recurring quote has resolved but
    // the floor hasn't (the below-minimum check is skipped while it's unknown).
    isRecurringMinimumReady: markrMinimumTransferAmount !== undefined,
    // Gate Next until `recurringGasSettings` carries an explicit maxFeePerGas.
    // `buildFusionGasSettings` only fills the EIP-1559 tier override once live
    // `networkFees` load, and the software-wallet batch path submits with the
    // per-tx fallback disabled — so submitting fee-less during the cold-start
    // window trips signBatch's guard and hard-fails the whole swap. (CP-14641)
    hasRecurringFees: recurringGasSettings.maxFeePerGas !== undefined,
    canSwap
  })

  // Extracted so `handleNext` stays under the cognitive-complexity bar.
  // Returns false when any guard fails — caller does not advance.
  // eslint-disable-next-line sonarjs/cognitive-complexity -- chain of presence guards (recurringQuote/fromToken/toToken/etc.) drives the count over 15. Each guard is a flat boolean check; flattening into a single AND chain would be less readable.
  const submitRecurring = useCallback(async (): Promise<boolean> => {
    if (!recurringQuote.data || !activeAccount || !activeAccount.addressC)
      return false
    if (!fromToken || !toToken) return false
    if (!('decimals' in fromToken) || !('decimals' in toToken)) return false
    if (!recurring.frequency || recurring.numberOfOrders === undefined)
      return false
    if (fromTokenValue === undefined) return false
    // The SDK's `executeFirstFill` needs a full `Chain` for the source
    // network — `toChain` reads CAIP-2 chainId, rpcUrl, networkToken, and
    // multicall off the active Avalanche EVM network from Redux.
    const fromNetwork = getNetwork(fromToken.networkChainId)
    if (!fromNetwork) return false
    let sourceChain
    try {
      sourceChain = toChain(fromNetwork)
    } catch (err) {
      Logger.error('[RecurringSwap] toChain failed', err)
      return false
    }

    setRecurringSubmitting(true)
    try {
      await submitRecurringSwap({
        quote: recurringQuote.data,
        fromAddress: activeAccount.addressC,
        sourceChain,
        fromTokenSymbol: fromToken.symbol,
        fromTokenDecimals: fromToken.decimals,
        toTokenSymbol: toToken.symbol,
        frequency: recurring.frequency,
        numberOfOrders: recurring.numberOfOrders,
        amountPerOrder: fromTokenValue,
        // Threaded through so submitRecurringSwap can target its
        // quote-expiry / SDK-rejection invalidations at the exact cached
        // quote, not every recurring quote in the app.
        fromTokenLocalId: fromToken.localId,
        toTokenLocalId: toToken.localId,
        fromTokenNetworkChainId: fromToken.networkChainId,
        toTokenNetworkChainId: toToken.networkChainId,
        slippageBps: recurringSlippageBps,
        gasSettings: recurringGasSettings,
        isBatchSigningSupported
      })
      // submitRecurringSwap fires the success snackbar + analytics +
      // staggered query invalidations on its own (the SDK call's resolution
      // is the success signal; no Redux listener in between). Dismiss the
      // modal stack so the user lands back where they came from.
      dismissAll()
      return true
    } catch (err) {
      // User-rejection errors from the signer bubble up untouched. They're
      // not a bug — they're the user explicitly tapping Reject. Suppress
      // both the failure toast AND the Logger.error (which pipes to
      // Sentry) so rejections don't pollute the error telemetry.
      //
      // Detect via `isUserRejectionError`, which checks the EIP-1193 code
      // (4001) and the message across Error instances AND plain JSON-RPC
      // error objects. The signer rejection crosses the VM-module boundary as
      // a serialized `{ code, message }` object — not an `Error` — so the old
      // inline `err.message` regex missed it and showed the generic "failed"
      // toast on a deliberate reject.
      if (isUserRejectionError(err)) {
        Logger.info('[RecurringSwap] submitRecurringSwap user-rejected')
      } else if (isInvalidParamsError(err)) {
        // Quote expired / sourceChain mismatch — surface a recoverable
        // hint instead of the generic "try again" copy.
        Logger.error('[RecurringSwap] submitRecurringSwap threw', err)
        showSnackbar('Quote expired — please re-confirm and try again')
      } else {
        Logger.error('[RecurringSwap] submitRecurringSwap threw', err)
        showSnackbar('Recurring swap failed — please try again')
      }
    } finally {
      setRecurringSubmitting(false)
    }
    return false
  }, [
    recurringQuote.data,
    activeAccount,
    fromToken,
    toToken,
    recurring.frequency,
    recurring.numberOfOrders,
    fromTokenValue,
    getNetwork,
    recurringSlippageBps,
    recurringGasSettings,
    isBatchSigningSupported,
    dismissAll
  ])

  const handleNext = useCallback(async () => {
    if (recurring.isRecurring) {
      await submitRecurring()
      return
    }
    handleSwap()
  }, [recurring.isRecurring, submitRecurring, handleSwap])

  const renderFooter = useCallback(() => {
    const isBusy = isSwapping || recurringSubmitting
    return (
      <>
        {isLombard && renderLombardLogo()}
        <Button
          testID={!canSubmit || isBusy ? 'next_btn_disabled' : 'next_btn'}
          type="primary"
          size="large"
          onPress={handleNext}
          disabled={!canSubmit || isBusy}>
          {isBusy ? (
            <ActivityIndicator size="small" />
          ) : isCctRecovery ? (
            'Recover'
          ) : (
            'Next'
          )}
        </Button>
      </>
    )
  }, [
    canSubmit,
    handleNext,
    isSwapping,
    recurringSubmitting,
    isLombard,
    renderLombardLogo,
    isCctRecovery
  ])

  const renderCctTwoTxNotice = useCallback(() => {
    if (!showCctTwoTxNotice) return null
    return (
      <View
        sx={{
          flexDirection: 'row',
          gap: 12,
          alignItems: 'center',
          marginTop: 16
        }}>
        <Icons.Alert.ErrorOutline
          color={theme.colors.$textDanger}
          width={24}
          height={24}
        />
        <Text
          sx={{
            flexShrink: 1,
            fontFamily: 'Inter-Medium',
            fontSize: 15,
            lineHeight: 20,
            letterSpacing: 0,
            color: '$textDanger'
          }}>
          This swap will require signing two transactions. One export and one
          import.
        </Text>
      </View>
    )
  }, [showCctTwoTxNotice, theme.colors.$textDanger])

  const renderFromAndToSections = useCallback(() => {
    if (isTokensLoading && !fromToken && !toToken) {
      return (
        <ActivityIndicator
          sx={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        />
      )
    }
    return (
      <Animated.View layout={LinearTransition}>
        {renderFromSection()}
        <Animated.View
          style={{
            backgroundColor: theme.colors.$surfaceSecondary,
            zIndex: 100
          }}>
          <View sx={{ flexDirection: 'row', alignItems: 'center' }}>
            <Separator
              sx={{
                marginLeft: 16,
                marginRight: isInputFocused ? 0 : 20,
                flex: 1
              }}
            />
            <Separator
              sx={{
                marginLeft: isInputFocused ? 0 : 20,
                marginRight: 16,
                flex: 1
              }}
            />
          </View>
          {/* Toggle-tokens button, centered over the separator between the two
              cards. Hidden while "You pay" is being edited so it doesn't sit
              under the user's thumb mid-typing (pre-Fusion design, CP-13847).
              Quick zoom in/out (scale) per design feedback — a plain fade felt
              too sluggish next to the keyboard transition. */}
          {isInputFocused === false && (
            <Animated.View
              entering={ZoomIn.duration(150)}
              exiting={ZoomOut.duration(150)}
              style={{
                position: 'absolute',
                top: -20,
                left: 0,
                right: 0
              }}>
              <CircularButton
                testID="swap_vertical_icon"
                backgroundColor={swapButtonBackgroundColor}
                style={{
                  width: 40,
                  height: 40,
                  alignSelf: 'center'
                }}
                disabled={isSwapping}
                onPress={handleToggleTokens}>
                <Icons.Custom.SwapVertical />
              </CircularButton>
            </Animated.View>
          )}
        </Animated.View>
        {renderToSection()}
      </Animated.View>
    )
  }, [
    fromToken,
    handleToggleTokens,
    isInputFocused,
    isSwapping,
    isTokensLoading,
    renderFromSection,
    renderToSection,
    swapButtonBackgroundColor,
    theme.colors.$surfaceSecondary,
    toToken
  ])

  const decimals =
    fromToken && 'decimals' in fromToken ? fromToken.decimals : 18

  if (fusionInitError) {
    return (
      <ScrollScreen
        title="Swap"
        isModal
        contentContainerStyle={{ flexGrow: 1, padding: 16 }}>
        <ErrorState
          sx={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
          title="Swap Unavailable"
          description={
            'Swap services failed to initialize.\nPlease try again later.'
          }
          button={{
            title: 'Go back',
            onPress: dismissOrGoBack
          }}
        />
      </ScrollScreen>
    )
  }

  return (
    <ScrollScreen
      ref={scrollRef}
      title="Swap"
      renderFooter={renderFooter}
      isModal
      shouldAvoidKeyboard
      // Android uses adjustResize (window shrinks for the keyboard) + our own
      // spacer/scroll, so we disable KeyboardAwareScrollView there: with it
      // enabled, typing runs its maybeScroll, whose "input above the viewport"
      // branch scrolls to the top under our negative bottomOffset. iOS has no
      // adjustResize, so it keeps KAS for scroll room.
      enabled={Platform.OS !== 'android'}
      bottomOffset={DISABLE_KAS_AUTOSCROLL_OFFSET}
      // Android: let this ScrollView participate in the parent form sheet's
      // nested scrolling so our programmatic scroll (and vertical swipes) move
      // the content instead of being captured by the sheet's drag-to-dismiss.
      // Passed through to the underlying ScrollView via ScrollScreen's props.
      nestedScrollEnabled={Platform.OS === 'android'}
      contentContainerStyle={{ flexGrow: 1, padding: 16 }}>
      {/* Stuck-funds banner — surfaces AVAX stranded in atomic memory from an
          incomplete cross-chain transfer. Self-hides (and reserves no space)
          when there are none, so the margins live on the banner itself. */}
      <StuckFundsBanner sx={{ marginTop: 10, marginBottom: 20 }} />
      {/* Schedule-management entry point: surfaces above the new-swap flow so
          users with existing schedules see + manage them before entering a
          new pair. Self-hides via `count === 0` when there are none. */}
      {!isRecurringBlocked && (
        <RecurringSchedulesBanner sx={{ marginBottom: 20 }} />
      )}
      {/* onLayout captures where the swap card sits in the scroll content so
          focusing "You pay" can scroll it to just below the header. */}
      <View onLayout={handleFromSectionLayout}>
        {renderFromAndToSections()}
      </View>
      {renderAdditiveFeesNotice()}
      {renderError()}
      {/* Recurring section: disclaimer (ON only) + toggle + details (ON only).
          Wrapped in a container whose `key` flips with `isRecurring`, so
          toggling REMOUNTS the subtree. Under Fabric on Android, mounting the
          disclaimer / details between already-laid-out siblings doesn't
          reliably reflow the column — the disclaimer overlapped the swap card
          above and the toggle below (same class as the CP-14600 issue handled
          below). Remounting forces a clean layout pass. The toggle sits inside
          the keyed wrapper because it's the persistent element whose remount
          drives the reflow. Per Figma the disclaimer sits between the swap card
          and the toggle. */}
      {showRecurringToggle && (
        <View key={recurring.isRecurring ? 'recurring-on' : 'recurring-off'}>
          {recurring.isRecurring && (
            <View
              sx={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginTop: 8
              }}>
              <Icons.Action.Info
                color={theme.colors.$textPrimary}
                width={20}
                height={20}
              />
              {/* `flex: 1` (not `flexShrink: 1`) gives the Text a bounded width
                  so it wraps to two lines instead of overflowing the row. */}
              <Text variant="body2" sx={{ color: '$textPrimary', flex: 1 }}>
                Swap rate is for the first swap, subsequent swaps will change
                depending on the market
              </Text>
            </View>
          )}
          <View sx={{ marginTop: 12 }}>
            <GroupList
              data={[
                {
                  title: 'Make this a recurring swap',
                  value: (
                    <Toggle
                      value={recurring.isRecurring}
                      onValueChange={recurring.setIsRecurring}
                    />
                  )
                }
              ]}
              separatorMarginRight={16}
            />
          </View>
          {recurring.isRecurring && (
            <RecurringDetailsRows
              amountPerOrder={fromTokenValue}
              fromTokenSymbol={fromToken?.symbol}
              fromTokenDecimals={
                fromToken && 'decimals' in fromToken
                  ? fromToken.decimals
                  : undefined
              }
            />
          )}
        </View>
      )}
      {/* CP-14600: the Pricing/Slippage/Price-impact rows are empty until the
          quote resolves, then this GroupList card grows from zero height. Under
          Fabric the already-laid-out neighbours don't reliably reflow around the
          grown card, so the rows fail to appear, overlap, or sit under the
          footer. Remounting this section when the rows first appear (data goes
          empty → populated) forces a clean layout pass. The key is a stable
          boolean (presence, not row count) so it flips once per quote cycle and
          not on every price-impact/slippage update. */}
      <View
        key={data.length > 0 ? 'swap-details' : 'swap-details-empty'}
        style={{ marginTop: 12 }}>
        <GroupList data={data} separatorMarginRight={16} />
        {renderPartnerFee()}
      </View>
      <FeeDebugTable
        decimals={decimals}
        maxRawGasFee={maxRawGasFee}
        maxBufferedGasFee={maxBufferedGasFee}
        maxGasSafetyBps={maxGasSafetyBps}
        liveRawGasFee={liveRawGasFee}
        liveBufferedGasFee={liveBufferedGasFee}
        maxRawAdditiveFee={maxRawAdditiveFee}
        maxBufferedAdditiveFee={maxBufferedAdditiveFee}
        maxRouteAdditiveBps={maxRouteAdditiveBps}
        liveRawAdditiveFee={liveRawAdditiveFee}
        liveBufferedAdditiveFee={liveBufferedAdditiveFee}
        liveGasSafetyBps={liveGasSafetyBps}
        liveRouteAdditiveBps={liveRouteAdditiveBps}
        maxRawNativeAdditiveFee={maxRawNativeAdditiveFee}
        maxBufferedNativeAdditiveFee={maxBufferedNativeAdditiveFee}
        liveRawNativeAdditiveFee={liveRawNativeAdditiveFee}
        liveBufferedNativeAdditiveFee={liveBufferedNativeAdditiveFee}
        nativeDecimals={
          nativeFromToken && 'decimals' in nativeFromToken
            ? nativeFromToken.decimals
            : 18
        }
      />
      {renderCctTwoTxNotice()}
      {showRecoveredFundsNotice && (
        <RecoveredFundsNotice sx={{ marginTop: 16 }} />
      )}
      {/* CP-14600: guarantee the last detail rows clear the sticky footer, where
          the footer-height-driven bottom padding can be applied a frame late
          while the quote rows are still streaming in. */}
      <View style={{ height: 24 }} />
      {/* Scroll room so the focused "You pay" card can clear the banners above
          it. Present only while the keyboard is up for "You pay". */}
      {keyboardHeight > 0 && <View style={{ height: keyboardHeight }} />}
    </ScrollScreen>
  )
}
