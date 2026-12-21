import SecureStorageService, { KeySlot } from 'security/SecureStorageService'
import GoogleSigninService from 'services/socialSignIn/google/GoogleSigninService'
import SeedlessSession from 'seedless/services/SeedlessSession'
import CoreSeedlessAPIService, {
  SeedlessUserRegistrationResult
} from 'seedless/services/CoreSeedlessAPIService'
import { OidcProviders } from 'seedless/consts'
import { startRefreshSeedlessTokenFlow } from './startRefreshSeedlessTokenFlow'

jest.mock('security/SecureStorageService', () => ({
  __esModule: true,
  default: { load: jest.fn() },
  KeySlot: { OidcUserId: 'OidcUserId', OidcProvider: 'OidcProvider' }
}))

jest.mock('seedless/services/CoreSeedlessAPIService', () => ({
  __esModule: true,
  default: { register: jest.fn() },
  SeedlessUserRegistrationResult: {
    ALREADY_REGISTERED: 'ALREADY_REGISTERED',
    APPROVED: 'APPROVED',
    SIGNUPS_CLOSED: 'SIGNUPS_CLOSED',
    ERROR: 'ERROR'
  }
}))

jest.mock('services/socialSignIn/google/GoogleSigninService', () => ({
  __esModule: true,
  default: { signin: jest.fn() }
}))

jest.mock('services/socialSignIn/apple/AppleSignInService', () => ({
  __esModule: true,
  default: { signIn: jest.fn() }
}))

jest.mock('utils/Logger', () => ({
  __esModule: true,
  default: { error: jest.fn() }
}))

const loadMock = SecureStorageService.load as jest.Mock
const googleSigninMock = GoogleSigninService.signin as jest.Mock
const apiRegisterMock = CoreSeedlessAPIService.register as jest.Mock

const oidcProveIdentity = jest.fn()
const requestOidcAuth = jest.fn()
const session = {
  oidcProveIdentity,
  requestOidcAuth
} as unknown as SeedlessSession

const storedEmail = 'user@example.test'

describe('startRefreshSeedlessTokenFlow', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    apiRegisterMock.mockResolvedValue(
      SeedlessUserRegistrationResult.ALREADY_REGISTERED
    )
    loadMock.mockImplementation(async (slot: KeySlot) =>
      slot === KeySlot.OidcProvider ? OidcProviders.GOOGLE : storedEmail
    )
    googleSigninMock.mockResolvedValue({ oidcToken: 'tok' })
    oidcProveIdentity.mockResolvedValue({
      email: storedEmail,
      user_info: { configured_mfa: [] }
    })
    requestOidcAuth.mockResolvedValue({
      requiresMfa: () => false,
      mfaId: () => undefined
    })
  })

  it('returns NOT_REGISTERED without requesting auth when the backend has closed signups', async () => {
    oidcProveIdentity.mockResolvedValueOnce({ email: storedEmail })
    apiRegisterMock.mockResolvedValueOnce(
      SeedlessUserRegistrationResult.SIGNUPS_CLOSED
    )

    const result = await startRefreshSeedlessTokenFlow(session)

    expect(result.success).toBe(false)
    expect(!result.success && result.error.name).toBe('NOT_REGISTERED')
    expect(requestOidcAuth).not.toHaveBeenCalled()
  })

  it('returns an MFA-required success for an existing user with MFA', async () => {
    requestOidcAuth.mockResolvedValueOnce({
      requiresMfa: () => true,
      mfaId: () => 'mfa-1'
    })

    const result = await startRefreshSeedlessTokenFlow(session)

    expect(result).toEqual({
      success: true,
      value: { isMfaRequired: true, mfaId: 'mfa-1', oidcToken: 'tok' }
    })
  })

  it('returns a no-MFA success for an existing user without MFA', async () => {
    const result = await startRefreshSeedlessTokenFlow(session)

    expect(result).toEqual({
      success: true,
      value: { isMfaRequired: false, mfaId: '', oidcToken: 'tok' }
    })
  })

  it('returns USER_ID_MISMATCH when the proven email differs from the stored one', async () => {
    oidcProveIdentity.mockResolvedValueOnce({
      email: 'someone-else@example.test',
      user_info: { configured_mfa: [] }
    })

    const result = await startRefreshSeedlessTokenFlow(session)

    expect(result.success).toBe(false)
    expect(!result.success && result.error.name).toBe('USER_ID_MISMATCH')
    expect(requestOidcAuth).not.toHaveBeenCalled()
    expect(apiRegisterMock).not.toHaveBeenCalled()
  })
})
