import warmup, { restartAndUnlock } from '../../../helpers/warmup'
import earnPage from '../../../pages/earn.page'
import commonPage from '../../../pages/commonEls.page'

const pools = ['aave', 'benqi'] as const

pools.forEach(pool => {
  describe(`Earn deposit (${pool})`, () => {
    before(async function () {
      await warmup()
      const isFull = await earnPage.isPoolFull(pool)
      await restartAndUnlock()
      if (isFull) {
        console.log(`Skipping: the ${pool} AVAX pool is full`)
        this.skip()
      }
    })

    it(`should deposit AVAX to ${pool}`, async () => {
      await earnPage.deposit(pool, 'AVAX', '0.0001')
    })

    it(`should verify ${pool} deposit detail`, async () => {
      await earnPage.tapDepositCard(pool, 'AVAX')
      await earnPage.verifyDepositDetail('AVAX', pool)
      await commonPage.goBack()
    })

    it(`should withdraw max amount from ${pool}`, async () => {
      await earnPage.withdraw(pool, 'AVAX', 'max')
    })
  })
})
