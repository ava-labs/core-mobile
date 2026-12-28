import warmup, { restartAndUnlock } from '../../../helpers/warmup'
import earnPage from '../../../pages/earn.page'
import commonPage from '../../../pages/commonEls.page'

describe('Earn', () => {
  before(async function () {
    await warmup()
    const isFull = await earnPage.isPoolFull('aave')
    await restartAndUnlock()
    if (isFull) {
      console.log('Skipping: the aave AVAX pool is full')
      this.skip()
    }
  })

  it('should borrow AVAX', async () => {
    await earnPage.deposit('aave', 'AVAX', '0.0001')
    await earnPage.borrow()
  })

  it('should verify borrow detail', async () => {
    await earnPage.tapBorrowCard()
    await earnPage.verifyBorrowDetail()
    await commonPage.goBack()
  })

  it('should repay max amount', async () => {
    await earnPage.repay()
  })
})
