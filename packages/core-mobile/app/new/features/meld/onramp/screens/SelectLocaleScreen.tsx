import React, { useLayoutEffect, useMemo } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { showAlert } from '@avalabs/k2-alpine'
import { useMeldCountryCode } from 'features/meld/store'
import { useBuy } from 'features/meld/hooks/useBuy'
import { useLocale } from 'features/meld/hooks/useLocale'
import { SelectLocale } from 'features/meld/components/SelectLocale'
import { useSearchCountries } from 'features/meld/hooks/useSearchCountries'
import { useSearchFiatCurrencies } from 'features/meld/hooks/useSearchFiatCurrencies'
import { ServiceProviderCategories } from 'features/meld/consts'

export const SelectLocaleScreen = (): React.JSX.Element => {
  const { navigate } = useRouter()
  const { tokenPreselected } = useLocalSearchParams<{
    tokenPreselected?: string
  }>()
  const {
    isAvaxCBuyable,
    isLoadingCryptoCurrencies,
    isErrorCryptoCurrencies,
    refetchCryptoCurrencies,
    navigateToBuyAmountWithAvax
  } = useBuy()
  const { currencyCode, countryCode } = useLocale()
  const [selectedCountryCode, setSelectedCountryCode] = useMeldCountryCode()
  const { data: countries, isLoading: isLoadingCountries } = useSearchCountries(
    {
      categories: [ServiceProviderCategories.CRYPTO_ONRAMP]
    }
  )
  const { data: meldCurrencies, isLoading: isLoadingCurrencies } =
    useSearchFiatCurrencies({
      categories: [ServiceProviderCategories.CRYPTO_ONRAMP]
    })

  useLayoutEffect(() => {
    selectedCountryCode === undefined && setSelectedCountryCode(countryCode)
  }, [selectedCountryCode, countryCode, setSelectedCountryCode])

  const handleOnNext = (): void => {
    if (tokenPreselected !== 'true') {
      navigate('/meld/onramp/selectToken')
      return
    }
    if (isLoadingCryptoCurrencies) return
    if (isErrorCryptoCurrencies) {
      showAlert({
        title: "Couldn't check AVAX availability",
        description: 'Please try again.',
        buttons: [
          { text: 'Cancel' },
          { text: 'Retry', onPress: refetchCryptoCurrencies }
        ]
      })
      return
    }
    if (!isAvaxCBuyable()) {
      showAlert({
        title: "AVAX isn't available to buy in this country",
        description: 'Choose a different country to continue.',
        buttons: [{ text: 'OK' }]
      })
      return
    }
    navigateToBuyAmountWithAvax()
  }

  const handleOnSelectCountry = (): void => {
    navigate('/meldOnrampCountry')
  }

  const handleOnSelectCurrency = (): void => {
    navigate('/meldOnrampCurrency')
  }

  const selectedCountry = useMemo(() => {
    return countries?.find(c => c.countryCode === selectedCountryCode)
  }, [countries, selectedCountryCode])

  const selectedCurrency = useMemo(() => {
    return meldCurrencies?.find(c => c.currencyCode === currencyCode)
  }, [meldCurrencies, currencyCode])

  return (
    <SelectLocale
      isLoadingCountry={isLoadingCountries}
      isLoadingCurrency={isLoadingCurrencies}
      selectedCountry={selectedCountry}
      selectedCurrency={selectedCurrency}
      onNext={handleOnNext}
      onSelectCountry={handleOnSelectCountry}
      onSelectCurrency={handleOnSelectCurrency}
    />
  )
}
