import { PeerMeta } from 'store/rpc/types'

// peerMeta.url comes from the WebView's committed URL, not the page, so the
// page can't spoof the origin text on the prompt (the logo is page-supplied).
export const getSwitchChainOrigin = (peerMeta: PeerMeta): string => {
  try {
    return new URL(peerMeta.url).host || peerMeta.name
  } catch {
    return peerMeta.name
  }
}
