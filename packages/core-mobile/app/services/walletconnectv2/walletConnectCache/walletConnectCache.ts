import { createCache, createKeyedCache } from 'utils/createCache'
import {
  ApprovalParams,
  BatchApprovalScreenParams,
  SetDeveloperModeParams,
  SessionProposalParams,
  EditContactParams,
  AddEthereumChainParams,
  SwitchEthereumChainParams,
  WatchAssetParams
} from './types'

// a simple in-memory cache (no reactivity or persistence support)
// for wallet connect related data
export const walletConnectCache = {
  sessionProposalParams: createCache<SessionProposalParams>('session proposal'),
  // Keyed by requestId to avoid concurrent-request clobbering.
  approvalParams: createKeyedCache<ApprovalParams>('approval'),
  batchApprovalParams: createCache<BatchApprovalScreenParams>('batch approval'),
  setDeveloperModeParams:
    createCache<SetDeveloperModeParams>('set developer mode'),
  editContactParams: createCache<EditContactParams>('edit contact'),
  addEthereumChainParams:
    createCache<AddEthereumChainParams>('add ethereum chain'),
  // Keyed by requestId: a page can have a switch and an add-for-a-known-chain
  // in flight at once, and both open this screen.
  switchEthereumChainParams: createKeyedCache<SwitchEthereumChainParams>(
    'switch ethereum chain'
  ),
  watchAssetParams: createCache<WatchAssetParams>('watch asset')
}
