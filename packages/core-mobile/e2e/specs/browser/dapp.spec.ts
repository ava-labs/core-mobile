import warmup from '../../helpers/warmup'
import bottomTabsPage from '../../pages/bottomTabs.page'
import browserPage from '../../pages/browser.page'
import browserLoc from '../../locators/browser.loc'
import txLoc from '../../locators/transactions.loc'

describe('Browser - dApp', () => {
  const address = txLoc.accountOneAddress

  before(async () => {
    await warmup()
  })

  it('Should connect to a dapp through the injected provider', async () => {
    await bottomTabsPage.tapBrowserTab()
    await browserPage.goToUrl(browserLoc.testDapp)
    await browserPage.verifyInjectedProvider()
    await browserPage.connectTestDapp()
    await browserPage.verifyConnectedAddress(address)
  })

  it('Should connect to Core Web', async () => {
    await bottomTabsPage.tapBrowserTab()
    await browserPage.goToUrl(browserLoc.coreConnect)
    await browserPage.connectCoreWeb()
    await browserPage.verifyCoreWebConnected()
  })

  it('Should swap on dapp', async () => {
    await bottomTabsPage.tapBrowserTab()
    await browserPage.goToUrl(browserLoc.blackholeSwap)
    await browserPage.connectBlackhole()
    // Blackhole shortens the address, e.g. 0xaFb...6Fa
    await browserPage.verifyConnectedAddress(
      `${address.slice(0, 5)}...${address.slice(-3)}`
    )
    await browserPage.swapBlackhole()
  })
})
