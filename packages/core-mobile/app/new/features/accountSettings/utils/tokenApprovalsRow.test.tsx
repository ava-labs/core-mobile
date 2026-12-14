/**
 * WSR-PERM-005: Security & privacy exposes a "Token approvals" row that opens
 * Core's own revoke-access tool in Core's browser.
 */
import React from 'react'
import renderer, { act } from 'react-test-renderer'
import { WalletType } from 'services/wallet/types'

type Item = { title: string; subtitle?: string; onPress?: () => void }

const mockGroupLists: Item[][] = []
jest.mock('@avalabs/k2-alpine', () => ({
  showAlert: jest.fn(),
  GroupList: ({ data }: { data: Item[] }) => {
    mockGroupLists.push(data)
    return null
  },
  Text: () => null,
  Toggle: () => null,
  useTheme: () => ({ theme: { colors: {} } })
}))

jest.mock('common/components/ScrollScreen', () => ({
  ScrollScreen: ({ children }: { children: React.ReactNode }) => children
}))

const mockCalls: string[] = []
const mockOpenUrl = jest.fn(() => mockCalls.push('openUrl'))
jest.mock('common/hooks/useCoreBrowser', () => ({
  useCoreBrowser: () => ({ openUrl: mockOpenUrl })
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({
    navigate: jest.fn(),
    dismissAll: () => mockCalls.push('dismissAll'),
    back: () => mockCalls.push('back')
  })
}))
const mockWallet = { id: 'wallet-1', type: WalletType.MNEMONIC }
jest.mock('common/hooks/useActiveWallet', () => ({
  useActiveWallet: () => mockWallet
}))
jest.mock('features/accountSettings/hooks/useConnectedDapps', () => ({
  useConnectedDapps: () => ({ allApprovedDapps: [] })
}))
jest.mock('common/hooks/useStoredBiometrics', () => ({
  useStoredBiometrics: () => ({
    biometricType: 'Face ID',
    isBiometricAvailable: false,
    useBiometrics: false,
    setUseBiometrics: jest.fn()
  })
}))

jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: (selector: (s: unknown) => unknown) => selector({})
}))
jest.mock('store/settings/securityPrivacy', () => ({
  selectCoreAnalyticsConsent: () => false,
  selectLockWalletWithPIN: () => true,
  setCoreAnalytics: jest.fn(),
  setLockWalletWithPIN: jest.fn()
}))
jest.mock('services/analytics/AnalyticsService', () => ({ capture: jest.fn() }))
jest.mock('utils/BiometricsSDK', () => ({ disableBiometry: jest.fn() }))

import SecurityAndPrivacyScreen from 'new/routes/(signedIn)/(modals)/accountSettings/securityAndPrivacy'

const renderScreen = (): void => {
  mockGroupLists.length = 0
  act(() => {
    renderer.create(<SecurityAndPrivacyScreen />)
  })
}

const findRow = (title: string): Item | undefined =>
  mockGroupLists.flat().find(item => item.title === title)

beforeEach(() => {
  jest.clearAllMocks()
  mockCalls.length = 0
})

describe('Security & privacy → Token approvals', () => {
  it('renders the row with a first-party subtitle', () => {
    renderScreen()
    const row = findRow('Token approvals')
    expect(row).toBeDefined()
    expect(row?.subtitle).toBe('Review and revoke token approvals in Core Web')
    expect(findRow('Connected sites')).toBeDefined()
  })

  it("closes the settings modal, then opens the revoke-access tool in Core's browser", () => {
    renderScreen()
    act(() => findRow('Token approvals')?.onPress?.())
    expect(mockCalls).toEqual(['dismissAll', 'back', 'openUrl'])
    expect(mockOpenUrl).toHaveBeenCalledWith({
      url: 'https://core.app/tools/revoke-access',
      title: 'Revoke access'
    })
  })
})
