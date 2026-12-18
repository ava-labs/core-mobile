import { IdentityProof } from '@cubist-labs/cubesigner-sdk'

export interface CoreSeedlessApiInterface {
  addAccount({
    accountIndex,
    identityProof,
    mnemonicId
  }: {
    accountIndex: number
    identityProof: IdentityProof
    mnemonicId: string
  }): Promise<void>

  deriveMissingKeys({
    identityProof,
    mnemonicId
  }: {
    identityProof: IdentityProof
    mnemonicId: string
  }): Promise<void>
}
