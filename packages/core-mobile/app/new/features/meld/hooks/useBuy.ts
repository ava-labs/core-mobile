import { useRouter } from 'expo-router'
import { useCallback } from 'react'
import { useSelector } from 'react-redux'
import { selectIsMeldOnrampBlocked } from 'store/posthog'
import { useMemo } from 'react'
import { useMeldToken } from '../store'
import { MELD_CURRENCY_CODES, ServiceProviderCategories } from '../consts'
import { LocalTokenWithBalance } from '../../../../store/balance/types'
import { CryptoCurrencyWithBalance } from '../types'
import { useSearchCryptoCurrencies } from './useSearchCryptoCurrencies'
import { useGetTradableCryptoCurrency } from './useGetTradableCryptoCurrency'

type NavigateToBuyParams = {
  showAvaxWarning?: boolean
  token?: LocalTokenWithBalance
  address?: string
}

export const useBuy = (): {
  navigateToBuy: (props?: NavigateToBuyParams) => void
  navigateToBuyAmountWithToken: (token: CryptoCurrencyWithBalance) => void
  navigateToBuyAmountWithAvax: () => void
  navigateToBuyAvax: () => void
  navigateToBuyAmountWithUsdc: () => void
  isBuyable: (token?: LocalTokenWithBalance, address?: string) => boolean
  isLoadingCryptoCurrencies: boolean
  isErrorCryptoCurrencies: boolean
  refetchCryptoCurrencies: () => void
  isAvaxCBuyable: () => boolean
  isUsdcBuyable: () => boolean
} => {
  const { navigate } = useRouter()
  const [_onrampToken, setOnrampToken] = useMeldToken()
  const isMeldOnrampBlocked = useSelector(selectIsMeldOnrampBlocked)
  const {
    data: cryptoCurrencies,
    isLoading: isLoadingCryptoCurrencies,
    isError: isErrorCryptoCurrencies,
    refetch: refetchCryptoCurrencies
  } = useSearchCryptoCurrencies({
    categories: [ServiceProviderCategories.CRYPTO_ONRAMP]
  })
  const { getTradableCryptoCurrency } = useGetTradableCryptoCurrency({
    category: ServiceProviderCategories.CRYPTO_ONRAMP
  })

  const isBuyable = useCallback(
    (token?: LocalTokenWithBalance, address?: string) => {
      return getTradableCryptoCurrency(token, address) !== undefined
    },
    [getTradableCryptoCurrency]
  )

  const avax = useMemo(
    () =>
      cryptoCurrencies?.find(
        token => token.currencyCode === MELD_CURRENCY_CODES.AVAXC
      ),
    [cryptoCurrencies]
  )

  const usdc = useMemo(
    () =>
      cryptoCurrencies?.find(
        token => token.currencyCode === MELD_CURRENCY_CODES.USDC_AVAXC
      ),
    [cryptoCurrencies]
  )

  const handleBuy = useCallback((): void => {
    navigate({ pathname: '/buy' })
  }, [navigate])

  const navigateToBuy = useCallback(
    (props?: NavigateToBuyParams) => {
      const { token, address, showAvaxWarning } = props ?? {}
      if (isMeldOnrampBlocked) {
        navigate({
          pathname: '/buy',
          params: { showAvaxWarning: showAvaxWarning?.toString() }
        })
        return
      }

      if (token || address) {
        const cryptoCurrency = getTradableCryptoCurrency(token, address)
        setOnrampToken(cryptoCurrency)
        navigate(
          cryptoCurrency ? '/meld/onramp/selectBuyAmount' : '/meld/onramp'
        )
      } else {
        setOnrampToken(undefined)
        navigate('/meld/onramp')
      }
    },
    [getTradableCryptoCurrency, isMeldOnrampBlocked, navigate, setOnrampToken]
  )

  const navigateToBuyAmountWithToken = useCallback(
    (token: CryptoCurrencyWithBalance) => {
      if (isMeldOnrampBlocked) {
        handleBuy()
        return
      }

      setOnrampToken(token)
      navigate('/meld/onramp/selectBuyAmount')
    },
    [handleBuy, isMeldOnrampBlocked, navigate, setOnrampToken]
  )

  const navigateToBuyAmountWithAvax = useCallback(() => {
    if (isMeldOnrampBlocked) {
      handleBuy()
      return
    }

    if (avax === undefined) return

    setOnrampToken(avax)
    navigate('/meld/onramp/selectBuyAmount')
  }, [avax, handleBuy, isMeldOnrampBlocked, navigate, setOnrampToken])

  // Entry point from outside the buy flow: the user still confirms country
  // and currency first, then lands on the amount with AVAX selected.
  const navigateToBuyAvax = useCallback(() => {
    if (isMeldOnrampBlocked) {
      handleBuy()
      return
    }

    if (avax === undefined) return

    setOnrampToken(avax)
    navigate({
      pathname: '/meld/onramp',
      params: { tokenPreselected: 'true' }
    })
  }, [avax, handleBuy, isMeldOnrampBlocked, navigate, setOnrampToken])

  const navigateToBuyAmountWithUsdc = useCallback(() => {
    if (isMeldOnrampBlocked) {
      handleBuy()
      return
    }

    if (usdc === undefined) return
    setOnrampToken(usdc)
    navigate('/meld/onramp/selectBuyAmount')
  }, [isMeldOnrampBlocked, usdc, setOnrampToken, navigate, handleBuy])

  const isAvaxCBuyable = useCallback(() => {
    return avax !== undefined
  }, [avax])

  const isUsdcBuyable = useCallback(() => {
    return usdc !== undefined
  }, [usdc])

  return {
    navigateToBuy,
    navigateToBuyAmountWithToken,
    navigateToBuyAmountWithAvax,
    navigateToBuyAvax,
    navigateToBuyAmountWithUsdc,
    isBuyable,
    isLoadingCryptoCurrencies,
    isErrorCryptoCurrencies,
    refetchCryptoCurrencies,
    isAvaxCBuyable,
    isUsdcBuyable
  }
}
