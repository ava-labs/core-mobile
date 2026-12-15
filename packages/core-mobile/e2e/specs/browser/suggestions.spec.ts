import warmup from '../../helpers/warmup'
import bottomTabsPage from '../../pages/bottomTabs.page'
import browserPage from '../../pages/browser.page'
import { actions } from '../../helpers/actions'

describe('Browser - Suggested dApps', () => {
  before(async () => {
    await warmup()
    await bottomTabsPage.tapBrowserTab()
  })

  it('Should open a suggested dApp from an empty tab', async () => {
    await browserPage.removeAllTabs()
    await browserPage.verifyBrowserEmptyTab()
    await actions.tap(browserPage.searchBar)
    await browserPage.tapFirstSuggestedItem()
    await browserPage.verifyUrlLoaded()
  })
})
