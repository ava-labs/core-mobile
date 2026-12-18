import { CoreSeedlessApiInterface } from 'seedless/services/types'

export class CoreSeedlessAPIServiceNoop implements CoreSeedlessApiInterface {
  async addAccount(): Promise<void> {
    //noop
  }

  async deriveMissingKeys(): Promise<void> {
    //noop
  }
}
