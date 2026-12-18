import { renderHook, act } from '@testing-library/react-hooks'
import { showAlert } from '@avalabs/k2-alpine'
import AnalyticsService from 'services/analytics/AnalyticsService'
import SeedlessService from 'seedless/services/SeedlessService'
import SecureStorageService from 'security/SecureStorageService'
import { OidcProviders } from 'seedless/consts'
import { useSeedlessRegister } from './useSeedlessRegister'

jest.mock('react-redux', () => ({
  useSelector: jest.fn(() => false)
}))

jest.mock('@avalabs/k2-alpine', () => ({ showAlert: jest.fn() }))

jest.mock('services/analytics/AnalyticsService', () => ({
  __esModule: true,
  default: { capture: jest.fn() }
}))

jest.mock('seedless/services/SeedlessService', () => ({
  __esModule: true,
  default: {
    session: {
      oidcProveIdentity: jest.fn(),
      requestOidcAuth: jest.fn()
    }
  }
}))

jest.mock('security/SecureStorageService', () => ({
  __esModule: true,
  default: { store: jest.fn() },
  KeySlot: { OidcUserId: 'OidcUserId', OidcProvider: 'OidcProvider' }
}))

jest.mock('services/passkey/PasskeyService', () => ({
  __esModule: true,
  default: { isSupported: false }
}))

jest.mock('utils/Logger', () => ({
  __esModule: true,
  default: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn()
  }
}))

jest.mock('new/common/utils/toast', () => ({
  showSnackbar: jest.fn()
}))

jest.mock('common/hooks/useLogoModal', () => ({
  useLogoModal: () => ({
    showLogoModal: jest.fn(),
    hideLogoModal: jest.fn()
  })
}))

const mockSetIsNewSeedlessUser = jest.fn()
jest.mock('../contexts/RecoveryMethodProvider', () => ({
  useRecoveryMethodContext: () => ({
    setIsNewSeedlessUser: mockSetIsNewSeedlessUser
  })
}))

const captureMock = AnalyticsService.capture as jest.Mock
const oidcProveIdentityMock = SeedlessService.session
  .oidcProveIdentity as jest.Mock
const requestOidcAuthMock = SeedlessService.session.requestOidcAuth as jest.Mock
const showAlertMock = showAlert as jest.Mock
const secureStoreMock = SecureStorageService.store as jest.Mock

const callbacks = {
  onRegisterMfaMethods: jest.fn(),
  onVerifyMfaMethod: jest.fn(),
  onAccountVerified: jest.fn()
}

const validIdentity = {
  email: 'user@example.test',
  user_info: { configured_mfa: [] }
}

const mockGetOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

const runRegister = async (): Promise<
  ReturnType<typeof useSeedlessRegister>
> => {
  const { result } = renderHook(() => useSeedlessRegister())
  await act(async () => {
    await result.current.register({
      getOidcToken: mockGetOidcToken,
      oidcProvider: OidcProviders.GOOGLE,
      ...callbacks
    })
  })
  return result.current
}

describe('useSeedlessRegister.register', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    oidcProveIdentityMock.mockResolvedValue(validIdentity)
    requestOidcAuthMock.mockResolvedValue({
      requiresMfa: () => false,
      mfaId: () => undefined
    })
    secureStoreMock.mockResolvedValue(undefined)
  })

  describe('per-stage failure capture', () => {
    it('captures stage="oidc-token" when getOidcToken throws', async () => {
      const getOidcToken = jest
        .fn()
        .mockRejectedValueOnce(new Error('Google sign in error: empty token'))

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'oidc-token',
          oidcProvider: OidcProviders.GOOGLE,
          reason: 'Google sign in error: empty token'
        })
      )
    })

    it('captures stage="identity-proof" when oidcProveIdentity throws', async () => {
      oidcProveIdentityMock.mockRejectedValueOnce(
        new Error('cubist_unreachable')
      )
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.APPLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'identity-proof',
          oidcProvider: OidcProviders.APPLE,
          reason: 'cubist_unreachable'
        })
      )
    })

    it('captures stage="auth" when requestOidcAuth throws', async () => {
      requestOidcAuthMock.mockRejectedValueOnce(new Error('INTERNAL_ERROR'))
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.APPLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'auth',
          reason: 'INTERNAL_ERROR'
        })
      )
    })

    it('captures stage="secure-store" when SecureStorageService.store throws', async () => {
      secureStoreMock.mockRejectedValueOnce(new Error('keychain_locked'))
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'secure-store',
          reason: 'keychain_locked'
        })
      )
    })

    it('captures errorCode when the underlying error has an errorCode property', async () => {
      const sdkError = Object.assign(new Error('boom'), {
        errorCode: 'NETWORK_ERROR'
      })
      requestOidcAuthMock.mockRejectedValueOnce(sdkError)
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'auth',
          errorCode: 'NETWORK_ERROR'
        })
      )
    })

    it('captures errorCode when the underlying error has a code property', async () => {
      const sdkError = Object.assign(new Error('cancelled by os'), {
        code: 'GMS_FAILED'
      })
      requestOidcAuthMock.mockRejectedValueOnce(sdkError)
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.APPLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({
          stage: 'auth',
          errorCode: 'GMS_FAILED'
        })
      )
    })

    it('still captures analytics when underlying error has hostile getter on .message/.code', async () => {
      class Hostile extends Error {
        get code(): string {
          throw new Error('getter blew up')
        }
      }
      requestOidcAuthMock.mockRejectedValueOnce(new Hostile('readable'))
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({ stage: 'auth' })
      )
    })
  })

  describe('preserved behavior', () => {
    it('does not capture analytics when user cancels (USER_CANCELED)', async () => {
      const getOidcToken = jest
        .fn()
        .mockRejectedValueOnce(new Error('USER_CANCELED'))

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(captureMock).not.toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.anything()
      )
    })

    it('does not capture SeedlessLoginFailed on the success path', async () => {
      const getOidcToken = jest.fn().mockResolvedValue({ oidcToken: 'tok' })

      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await result.current.register({
          getOidcToken,
          oidcProvider: OidcProviders.GOOGLE,
          ...callbacks
        })
      })

      expect(captureMock).not.toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.anything()
      )
    })
  })

  describe('signups closed', () => {
    it('shows the signups-closed alert and stops when the identity has no user_info', async () => {
      oidcProveIdentityMock.mockResolvedValueOnce({
        email: 'new@example.test'
      })

      const hook = await runRegister()

      expect(showAlertMock).toHaveBeenCalledTimes(1)
      expect(showAlertMock).toHaveBeenCalledWith({
        title: 'Social login unavailable',
        description:
          'Creating a wallet using social logins is currently unavailable. You can still create a wallet using a recovery phrase.',
        buttons: [{ text: 'Continue' }]
      })
      expect(requestOidcAuthMock).not.toHaveBeenCalled()
      expect(secureStoreMock).not.toHaveBeenCalled()
      expect(callbacks.onRegisterMfaMethods).not.toHaveBeenCalled()
      expect(callbacks.onVerifyMfaMethod).not.toHaveBeenCalled()
      expect(callbacks.onAccountVerified).not.toHaveBeenCalled()
      expect(mockSetIsNewSeedlessUser).not.toHaveBeenCalled()
      expect(captureMock).toHaveBeenCalledTimes(1)
      expect(captureMock).toHaveBeenCalledWith('SeedlessLoginFailed', {
        reason: 'SIGNUPS_CLOSED',
        stage: 'identity-proof',
        oidcProvider: OidcProviders.GOOGLE
      })
      expect(hook.isRegistering).toBe(false)
    })
  })

  describe('existing users and sign-in failures', () => {
    it('verifies MFA for an existing user with configured MFA', async () => {
      const mfa = [{ type: 'totp' }]
      oidcProveIdentityMock.mockResolvedValueOnce({
        email: 'user@example.test',
        user_info: { configured_mfa: mfa }
      })
      requestOidcAuthMock.mockResolvedValueOnce({
        requiresMfa: () => true,
        mfaId: () => 'mfa-1'
      })

      await runRegister()

      expect(callbacks.onVerifyMfaMethod).toHaveBeenCalledWith(
        { oidcToken: 'tok', mfaId: 'mfa-1' },
        mfa
      )
      expect(callbacks.onRegisterMfaMethods).not.toHaveBeenCalled()
      expect(callbacks.onAccountVerified).not.toHaveBeenCalled()
      expect(secureStoreMock).toHaveBeenCalledWith(
        'OidcUserId',
        'user@example.test'
      )
      expect(secureStoreMock).toHaveBeenCalledWith(
        'OidcProvider',
        OidcProviders.GOOGLE
      )
      expect(captureMock).toHaveBeenCalledWith('SeedlessSignIn', {
        oidcProvider: OidcProviders.GOOGLE
      })
      expect(showAlertMock).not.toHaveBeenCalled()
    })

    it('registers MFA for an existing user when MFA is required but none is configured', async () => {
      requestOidcAuthMock.mockResolvedValueOnce({
        requiresMfa: () => true,
        mfaId: () => 'mfa-1'
      })

      await runRegister()

      expect(mockSetIsNewSeedlessUser).toHaveBeenCalledWith(false)
      expect(callbacks.onRegisterMfaMethods).toHaveBeenCalledWith({
        oidcToken: 'tok',
        mfaId: 'mfa-1'
      })
      expect(callbacks.onVerifyMfaMethod).not.toHaveBeenCalled()
      expect(callbacks.onAccountVerified).not.toHaveBeenCalled()
      expect(captureMock).toHaveBeenCalledWith('SeedlessSignUp', {
        oidcProvider: OidcProviders.GOOGLE
      })
      expect(showAlertMock).not.toHaveBeenCalled()
    })

    it('verifies the account for an existing user when MFA is not required', async () => {
      await runRegister()

      expect(callbacks.onAccountVerified).toHaveBeenCalledTimes(1)
      expect(callbacks.onRegisterMfaMethods).not.toHaveBeenCalled()
      expect(callbacks.onVerifyMfaMethod).not.toHaveBeenCalled()
      expect(captureMock).toHaveBeenCalledWith('SeedlessSignIn', {
        oidcProvider: OidcProviders.GOOGLE
      })
      expect(showAlertMock).not.toHaveBeenCalled()
    })

    it('rejects without the alert when the user cancels sign-in', async () => {
      const cancelled = jest
        .fn()
        .mockRejectedValueOnce(new Error('USER_CANCELED'))
      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken: cancelled,
            oidcProvider: OidcProviders.APPLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(showAlertMock).not.toHaveBeenCalled()
      expect(captureMock).not.toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({ reason: 'SIGNUPS_CLOSED' })
      )
      expect(result.current.isRegistering).toBe(false)
    })

    it('rejects without the alert when proving identity fails', async () => {
      oidcProveIdentityMock.mockRejectedValueOnce(
        new Error('Network request failed')
      )
      const { result } = renderHook(() => useSeedlessRegister())

      await act(async () => {
        await expect(
          result.current.register({
            getOidcToken: mockGetOidcToken,
            oidcProvider: OidcProviders.GOOGLE,
            ...callbacks
          })
        ).rejects.toThrow()
      })

      expect(showAlertMock).not.toHaveBeenCalled()
      expect(captureMock).not.toHaveBeenCalledWith(
        'SeedlessLoginFailed',
        expect.objectContaining({ reason: 'SIGNUPS_CLOSED' })
      )
      expect(requestOidcAuthMock).not.toHaveBeenCalled()
      expect(result.current.isRegistering).toBe(false)
    })
  })
})
