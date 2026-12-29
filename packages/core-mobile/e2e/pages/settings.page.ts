/* eslint-disable max-params */
import { actions } from '../helpers/actions'
import { getAndroidAppId } from '../helpers/warmup'
import settings from '../locators/settings.loc'
import { selectors } from '../helpers/selectors'
import commonElsLoc from '../locators/commonEls.loc'
import { Network, networks } from '../helpers/networks'
import common from './commonEls.page'
import onboardingPage from './onboarding.page'
import portfolioPage from './portfolio.page'
class Settings {
  get addWalletBtn() {
    return selectors.getById(settings.addWalletBtn)
  }

  get createNewAccountBtn() {
    return selectors.getById(settings.createNewAccountBtn)
  }

  get manageAccountsTitle() {
    return selectors.getByText(settings.manageAccountsTitle)
  }

  get importWalletBtn() {
    return selectors.getById(settings.importWalletBtn)
  }

  get importRecoveryPhraseBtn() {
    return selectors.getById(settings.importRecoveryPhraseBtn)
  }

  get importPrivateKeyBtn() {
    return selectors.getById(settings.importPrivateKeyBtn)
  }

  get manageAccountsBtn() {
    return selectors.getById(settings.manageAccountsBtn)
  }

  get settingsBtn() {
    return selectors.getById(settings.settingsBtn)
  }

  get bottomSheet() {
    return selectors.getById(settings.bottomSheet)
  }

  get accountList() {
    return selectors.getById(settings.accountList)
  }

  get settingsFooter() {
    return selectors.getById(settings.settingsFooter)
  }

  get networks() {
    return selectors.getBySomeText(settings.networks)
  }

  get addNetworkBtn() {
    return selectors.getById(settings.addNetworkBtn)
  }

  get nameContactBtn() {
    return selectors.getById(settings.nameContactBtn)
  }

  get nameThisNetworkBtn() {
    return selectors.getByText(settings.nameThisNetworkBtn)
  }

  get networkRpcUrl() {
    return selectors.getById(settings.networkRpcUrl)
  }

  get saveNetworkBtn() {
    return selectors.getById(settings.saveNetworkBtn)
  }

  get chainId() {
    return selectors.getById(settings.chainId)
  }

  get tokenSymbol() {
    return selectors.getById(settings.tokenSymbol)
  }

  get tokenName() {
    return selectors.getById(settings.tokenName)
  }

  get explorerUrl() {
    return selectors.getById(settings.explorerUrl)
  }

  get renameAccount() {
    return selectors.getByText(settings.renameAccount)
  }

  get removeAccount() {
    return selectors.getById(settings.removeAccount)
  }

  get removeAccountDisabled() {
    return selectors.getById(settings.removeAccountDisabled)
  }

  get rename() {
    return selectors.getByText(settings.rename)
  }

  get addAccountToThisWallet() {
    return selectors.getByText(settings.addAccountToThisWallet)
  }

  get removeAllAccounts() {
    return selectors.getByText(settings.removeAllAccounts)
  }

  get removeWallet() {
    return selectors.getByText(settings.removeWallet)
  }

  get theme() {
    return selectors.getBySomeText(settings.theme)
  }

  get themeTitle() {
    return selectors.getBySomeText(settings.themeTitle)
  }

  get enterYourNewPinTitle() {
    return selectors.getBySomeText(settings.enterYourNewPinTitle)
  }

  get confirmYourNewPinTitle() {
    return selectors.getBySomeText(settings.confirmYourNewPinTitle)
  }

  get securityAndPrivacy() {
    return common.listItem(settings.securityAndPrivacy)
  }

  get changePin() {
    return common.listItem(settings.changePin)
  }

  get enterYourCurrentPinTitle() {
    return selectors.getBySomeText(settings.enterYourCurrentPinTitle)
  }

  get testnetSwitchOff() {
    return selectors.getById(settings.testnetSwitchOff)
  }

  get testnetSwitchOn() {
    return selectors.getById(settings.testnetSwitchOn)
  }

  get testnetIsOn() {
    return selectors.getByText(settings.testnetModeOnToast)
  }

  get testnetAvatar() {
    return selectors.getById(settings.testnetAvatar)
  }

  get mainnetAvatar() {
    return selectors.getById(settings.mainnetAvatar)
  }

  get analyticsOn() {
    return selectors.getById(settings.analyticsOn)
  }

  get analyticsOff() {
    return selectors.getById(settings.analyticsOff)
  }

  get notificationsPreferences() {
    return common.listItem(settings.notificationsPreferences)
  }

  get notificationsPreferencesTitle() {
    return selectors.getBySomeText(settings.notificationsPreferencesTitle)
  }

  get currency() {
    return selectors.getByText(settings.currency)
  }

  get currencyId() {
    return selectors.getById(settings.currencyId)
  }

  get selectCurrencyTitle() {
    return selectors.getByText(settings.selectCurrencyTitle)
  }

  get showRecoveryPhrase() {
    return common.listItem(settings.showRecoveryPhrase)
  }

  get showRecoveryPhraseTitle() {
    return selectors.getBySomeText(settings.showRecoveryPhraseTitle)
  }

  get privateKeyWarning() {
    return selectors.getByText(settings.privateKeyWarning)
  }

  get privateKey() {
    return selectors.getById(settings.privateKey)
  }

  get copyKey() {
    return selectors.getByText(settings.copyKey)
  }

  get contacts() {
    return common.listItem(settings.contacts)
  }

  get addAddressButton() {
    return selectors.getById(settings.addAddressButton)
  }

  get deleteContactBtn() {
    return selectors.getById(settings.deleteContactBtn)
  }

  get typeInOrPasteAddress() {
    return selectors.getByText(settings.typeInOrPasteAddress)
  }

  get emptyContacts() {
    return selectors.getByText(settings.emptyContacts)
  }

  get customAvatar() {
    return selectors.getById(settings.customAvatar)
  }

  get myWallets() {
    return selectors.getByText(settings.myWallets)
  }

  networkList(name: string) {
    return selectors.getById(`network_list__${name}`)
  }

  networkEnabled(name: string) {
    return selectors.getById(`network_toggle_enabled__${name}`)
  }

  networkDisabled(name: string) {
    return selectors.getById(`network_toggle_disabled__${name}`)
  }

  networkDetails(name: string) {
    return selectors.getById(`advanced_subtitle__${name}`)
  }

  networkName(name: string) {
    return selectors.getById(`network_name__${name}`)
  }

  manageAccountsWalletName(name: string) {
    return selectors.getById(`manage_accounts_wallet_name__${name}`)
  }

  manageAccountsAccountName(walletName = 'Wallet 1', accountName: string) {
    return selectors.getById(
      `manage_accounts_list__${walletName}__${accountName}`
    )
  }

  privateKeyAccount(accountName: string) {
    return selectors.getById(`private_key_account__${accountName}`)
  }

  accountDetailIcon(walletName = 'Wallet 1', accountName: string) {
    return selectors.getById(
      `${settings.accountDetailIconIdPrefix}${walletName}__${accountName}`
    )
  }

  addAccountBtnByWallet(walletName = 'Wallet 1') {
    return selectors.getById(`${settings.addAccountBtn}__${walletName}`)
  }

  contact(contactName: string, address: string) {
    return selectors.getById(`contact__${contactName}__${address}`)
  }

  get advancedSettingsBtn() {
    return selectors.getById(settings.advancedSettings)
  }

  get quickSwapsEnabled() {
    return selectors.getById(settings.quickSwapsEnabled)
  }

  get quickSwapsDisabled() {
    return selectors.getById(settings.quickSwapsDisabled)
  }

  async verifyEmptyContacts() {
    await actions.waitFor(this.emptyContacts)
    await actions.isVisible(this.addAddressButton)
  }

  async editContactAddress(
    networkAndAddress: Record<string, string>,
    contactName: string
  ) {
    // add contact name
    await this.addContactName(contactName)
    // add contact addresses
    for (const [network, address] of Object.entries(networkAndAddress)) {
      await actions.click(selectors.getById(`contact_delete_btn__${network}`))
      await common.tapAndroidDeleteAlert()
      await actions.waitFor(selectors.getByText(`Add ${network} address`))
      await this.setAddress(network, address)
      // the edit form saves on submit; leaving before that drops the new address
      await actions.waitFor(selectors.getById(`contact_delete_btn__${network}`))
    }
    // exit the edit contact form
    await common.goBack()
  }

  async tapContact(contactName: string, address: string) {
    await actions.tap(this.contact(contactName, address))
  }

  async tapDeleteContact() {
    await actions.tap(this.deleteContactBtn)
    await common.tapDeleteAlert()
  }

  async setAddress(network: string, address: string) {
    await actions.click(selectors.getByText(`Add ${network} address`))
    await actions.tap(this.typeInOrPasteAddress)
    const input = selectors.getById(`advanced_input__${network.toLowerCase()}`)
    await actions.scrollTo(input, 'down')
    if (driver.isIOS) {
      // A trailing newline submits even when the software keyboard is hidden
      await actions.type(input, `${address}\n`)
    } else {
      await actions.type(input, address)
      await actions.tapEnterOnKeyboard()
    }
  }

  async verifyContact(address: string, contactName: string) {
    await actions.waitFor(this.contact(contactName, address))
  }

  async addContactAddress(
    networkAndAddress: Record<string, string>, // {evm: '0x6d...', solana: '1234'}
    contactName: string
  ) {
    // add contact name
    await this.addContactName(contactName)
    // add contact addresses
    for (const [network, address] of Object.entries(networkAndAddress)) {
      await this.setAddress(network, address)
    }
    // save contact
    await common.tapSave()
  }

  async tapAddAddressButton() {
    await actions.click(this.addAddressButton)
  }

  async tapContacts() {
    await actions.tap(this.contacts)
  }

  async enterCurrentPin(pin = '193746') {
    await actions.waitFor(this.enterYourCurrentPinTitle)
    await onboardingPage.tapZero(pin)
  }

  async verifyShowPrivateKeyScreen(privateKey?: string) {
    await actions.waitFor(this.privateKeyWarning)
    await actions.isVisible(this.privateKey)
    await actions.isVisible(this.copyKey)

    if (privateKey) {
      await actions.verifyText(privateKey, this.privateKey)
    }
    await common.goBack()
  }

  async tapRemoveAccount() {
    await actions.click(this.removeAccount)
    await common.tapRemoveAlert()
  }

  async selectAccount(name: string, walletName = 'Wallet 1') {
    await actions.tap(this.manageAccountsAccountName(walletName, name))
  }

  async tapAddWalletBtn() {
    await actions.click(this.addWalletBtn)
  }

  async addAccount(accountNum = 2, walletName = 'Wallet 1') {
    const accountName = `Account ${accountNum}`
    const ele = this.manageAccountsAccountName(walletName, accountName)
    while (!(await actions.getVisible(ele))) {
      await this.tapAddAccountBtn(walletName)
      await actions.delay(1000)
    }
  }

  async tapAddAccountBtn(walletName = 'Wallet 1') {
    await actions.click(this.addAccountBtnByWallet(walletName))
  }

  async tapMoreIconByWallet(walletName = 'Wallet 1') {
    await actions.click(selectors.getById(`more_icon__${walletName}`))
  }

  async tapImportWalletBtn() {
    await actions.waitFor(this.importWalletBtn)
    await actions.tap(this.importWalletBtn)
  }

  async verifyAddAccountDisabled(walletName = 'Imported') {
    await this.tapMoreIconByWallet(walletName)
    await actions.waitFor(this.removeAllAccounts)
    await actions.isNotVisible(this.addAccountToThisWallet)
    await actions.isNotVisible(this.addAccountBtnByWallet(walletName))
    if (driver.isAndroid) {
      await common.goAndroidBack()
    } else {
      await this.tapMyWalletsTitle()
    }
  }

  async tapMyWalletsTitle() {
    await actions.click(selectors.getByText(settings.myWallets))
  }

  async importWallet(mnemonic: string) {
    await this.tapAddWalletBtn()
    await this.tapImportRecoveryPhraseBtn()
    await onboardingPage.enterRecoveryPhrase(mnemonic)
    await this.tapImportWalletBtn()
    await onboardingPage.enterWalletName('Wallet 2')
    await onboardingPage.tapNextBtnOnNameWallet()
  }

  async importWalletViaPK(privateKey: string) {
    await this.tapAddWalletBtn()
    await this.tapImportPrivateKeyBtn()
    await actions.pasteText(common.inputTextField, privateKey)
    await this.tapImportWalletBtn()
  }

  async verifyPKWalletRemoved(accountName = 'Account 3') {
    await actions.delay(1000)
    await actions.isNotVisible(this.manageAccountsWalletName(settings.imported))
    await actions.isNotVisible(this.privateKeyAccount(accountName))
  }

  async tapWalletByName(
    walletName = 'Wallet 2',
    accountName = 'Account 1',
    accountWalletName = walletName
  ) {
    await actions.tap(this.manageAccountsWalletName(walletName))
    await this.verifyMyWalletsAccountName(accountName, accountWalletName)
  }

  async verifyAccountDetail(
    walletName = 'Wallet 2',
    accountName = 'Account 1',
    isPKWallet = false,
    canDelete = false
  ) {
    // verify the account name
    await this.goToAccountDetail(walletName, accountName)
    await common.verifyAccountName(accountName)
    await actions.isVisible(selectors.getByText(walletName))
    if (isPKWallet) {
      await actions.isVisible(selectors.getByText(settings.imported))
    } else {
      await actions.isVisible(selectors.getByText(settings.primary))
    }

    // verify the networks on the account detail screen
    for (const network of [
      commonElsLoc.evm,
      commonElsLoc.xpChain,
      commonElsLoc.solana,
      commonElsLoc.bitcoin
    ]) {
      await actions.isVisible(common.listItem(network))
    }

    // verify the rename and remove account buttons
    await actions.isVisible(this.renameAccount)
    if (canDelete) {
      await actions.isVisible(this.removeAccount)
    } else {
      await actions.isVisible(this.removeAccountDisabled)
    }
    await common.goBack()
  }

  async tapRename() {
    await actions.click(this.rename)
  }

  async tapAddAccountToThisWallet() {
    await actions.click(this.addAccountToThisWallet)
  }

  async tapRemoveWallet() {
    await actions.click(this.removeWallet)
    await common.tapRemoveAlert()
  }

  async addWalletViaPK(privateKey: string) {
    await this.tapAddWalletBtn()
    await this.tapImportPrivateKeyBtn()
    await common.enterTextInput(privateKey)
    await onboardingPage.tapImport()
  }

  async tapImportRecoveryPhraseBtn() {
    await actions.tap(this.importRecoveryPhraseBtn)
  }

  async tapImportPrivateKeyBtn() {
    await actions.tap(this.importPrivateKeyBtn)
  }

  async tapManageAccountsBtn() {
    while (!(await actions.getVisible(this.manageAccountsBtn))) {
      await actions.swipe('left', 0.5, this.accountList)
    }
    await actions.tap(this.manageAccountsBtn)
  }

  async goSettings() {
    await actions.delay(1500)
    await actions.click(this.settingsBtn)
    try {
      await actions.waitFor(this.bottomSheet, 5000)
    } catch (e) {
      await actions.click(this.settingsBtn)
    }
  }

  async tapCurrency() {
    await actions.tap(this.currencyId)
  }

  async verifyCurrencyScreen(curr = 'USD') {
    await actions.waitFor(this.selectCurrencyTitle)
    await actions.isVisible(selectors.getById(`selected_currency__${curr}`))
  }

  async tapNotifications() {
    await actions.scrollTo(this.notificationsPreferences, 'down')
    await actions.tap(this.notificationsPreferences)
  }

  async selectCurrency(curr: string) {
    await actions.tap(selectors.getById(`currency__${curr}`))
  }

  async tapShowRecoveryPhrase() {
    await actions.tap(this.showRecoveryPhrase)
    await common.tapContinueAlert()
  }

  async createNthAccount(account = 2, walletName = 'Wallet 1') {
    await common.goMyWallets()
    await this.addAccount(account, walletName)
  }

  async exitMyWallets() {
    let maxAttempts = 10
    while (maxAttempts > 0) {
      try {
        if (!(await actions.getVisible(this.myWallets))) break
      } catch {
        break
      }
      try {
        await actions.click(common.backButton)
      } catch {
        await actions.tap(common.backButton)
      }
      await actions.delay(1000)
      maxAttempts--
    }
  }

  async tapNetworks() {
    await actions.tap(common.listItem(settings.networks))
  }

  async tapAddNetworkBtn() {
    await actions.tap(this.addNetworkBtn)
  }

  async goNetworks() {
    await this.goSettings()
    await this.tapNetworks()
  }

  async verifyDefaultNetworks() {
    await actions.waitFor(this.addNetworkBtn)
    const networksToVerify = networks.filter(network => network.data)
    for (const network of networksToVerify) {
      await actions.isVisible(this.networkList(network.name))
      if (network.haveToggle) {
        await actions.isVisible(this.networkEnabled(network.name))
      } else {
        await actions.isNotVisible(this.networkEnabled(network.name))
        await actions.isNotVisible(this.networkDisabled(network.name))
      }
    }
  }

  async addContactName(name: string) {
    await actions.tap(this.nameContactBtn)
    await actions.type(common.dialogInput, name)
    await actions.tapEnterOnKeyboard()
    await common.tapSaveAlert()
  }

  async addNetworkName(name: string) {
    await actions.tap(this.nameThisNetworkBtn)
    await actions.type(common.dialogInput, name)
    await actions.tapEnterOnKeyboard()
    await common.tapSaveAlert()
  }

  async setNetworkData(type: string, value: string) {
    await actions.tap(selectors.getByText(`Add ${type}`))
    const input = selectors.getById(`advanced_input__${type.toLowerCase()}`)
    await actions.scrollTo(input, 'down')
    await actions.type(input, value)
    if (type === 'Chain ID') {
      await actions.dismissKeyboard(`advanced_input__${type.toLowerCase()}`)
    } else {
      await actions.tapEnterOnKeyboard()
    }
  }

  async addNetwork(network: Network) {
    const { name, data } = network
    await this.tapAddNetworkBtn()
    await this.setNetworkData('Network RPC URL', data?.rpcUrl ?? '')
    await this.setNetworkData('Chain ID', data?.chainId ?? '')
    await this.setNetworkData('token symbol', data?.tokenSymbol ?? '')
    await this.setNetworkData('token name', data?.tokenName ?? '')
    await this.addNetworkName(name)
    await this.tapSaveNetworkBtn()
  }

  async tapSaveNetworkBtn() {
    await actions.tap(this.saveNetworkBtn)
  }

  async editNetwork(networkName: string) {
    await this.addNetworkName(networkName)
    await this.tapSaveNetworkBtn()
  }

  async removeNetwork(networkName: string) {
    await this.tapNetworkByName(networkName)
    await common.tapDelete()
    await common.tapDeleteAlert()
  }

  async verifySettingsRow(row: string, rightVal: string | undefined) {
    const item = selectors.getById(`list_item__${row}`)
    await actions.scrollTo(item)
    await actions.waitFor(item)

    if (rightVal) {
      // The value can take a moment to update, so wait instead of scrolling past it
      await actions.waitFor(selectors.getById(`right_value__${rightVal}`))
    }
  }

  async verifyNetworkRow(
    networkName: string,
    hasToggle = false,
    isEnabled = false
  ) {
    if (
      !(await actions.getVisible(
        selectors.getById(`network_list__${networkName}`)
      ))
    ) {
      await actions.swipe('up', 0.2, this.networks)
    }
    await actions.waitFor(selectors.getById(`network_list__${networkName}`))
    if (hasToggle) {
      const toggle = isEnabled ? 'enabled' : 'disabled'
      await actions.isVisible(
        selectors.getById(`network_toggle_${toggle}__${networkName}`)
      )
    } else {
      await actions.isNotVisible(
        selectors.getById(`network_toggle_enabled__${networkName}`)
      )
      await actions.isNotVisible(
        selectors.getById(`network_toggle_disabled__${networkName}`)
      )
    }
  }

  async tapNetworkByName(networkName: string) {
    await common.typeSearchBar(networkName)
    await actions.tap(this.networkList(networkName))
  }

  async verifyNetworkDetails(network: Network) {
    await this.tapNetworkByName(network.name)
    if (network.secondName) {
      await actions.waitFor(this.networkName(network.secondName))
    } else {
      await actions.waitFor(this.networkName(network.name))
    }
    if (![commonElsLoc.bitcoin, commonElsLoc.solana].includes(network.name)) {
      await actions.isVisible(this.networkRpcUrl)
      await actions.isVisible(this.networkDetails(network.data?.rpcUrl ?? ''))
    }

    if (network.data?.explorerUrl) {
      await actions.isVisible(this.networkDetails(network.data?.explorerUrl))
    }

    await actions.isVisible(this.networkDetails(network.data?.chainId ?? ''))
    await actions.isVisible(
      this.networkDetails(network.data?.tokenSymbol ?? '')
    )
    await actions.isVisible(this.networkDetails(network.data?.tokenName ?? ''))
    await common.goBack()
  }

  async tapNetworkSwitch(networkName: string, isEnabled = true) {
    const toggle = isEnabled ? 'enabled' : 'disabled'
    const networkPrefix = `network_toggle_${toggle}__${networkName}`
    await actions.longPress(selectors.getById(networkPrefix))
  }

  async tapNetworkSwitches(isEnabled = true, items = networks) {
    for (const { name, haveToggle } of items) {
      if (haveToggle) {
        await common.typeSearchBar(name)
        await this.tapNetworkSwitch(name, isEnabled)
      }
    }
  }

  async goToAccountDetail(walletName = 'Wallet 1', accountName = 'Account 1') {
    await actions.tap(this.accountDetailIcon(walletName, accountName))
  }

  async tapShowPrivateKey() {
    await actions.tap(common.listItem(settings.showPrivateKey))
    await common.tapContinueAlert()
  }

  async tapRenameAccount() {
    await actions.tap(this.renameAccount)
  }

  async setNewAccountName(newAccountName: string) {
    await actions.type(common.dialogInput, newAccountName)
    try {
      await actions.click(common.save)
    } catch (e) {
      await actions.tap(common.saveUpperCase)
    }
  }

  async verifyMyWalletsAccountName(
    accountName = 'Account 1',
    walletName = 'Wallet 1'
  ) {
    await actions.waitFor(
      this.manageAccountsAccountName(walletName, accountName)
    )
  }

  async verifyMywalletsAccountNameNotVisible(
    accountName = 'Account 1',
    walletName = 'Wallet 1'
  ) {
    await actions.waitForNotVisible(
      this.manageAccountsAccountName(walletName, accountName)
    )
  }

  async tapAccount(accountName = 'Account 1', walletName = 'Wallet 1') {
    await actions.tap(this.manageAccountsAccountName(walletName, accountName))
  }

  async switchAccountByCarousel(accountName: string) {
    await actions.tap(
      selectors.getById(`${settings.accountCarouselItemIdPrefix}${accountName}`)
    )
  }

  async switchAccount(accountName = 'Account 1', walletName = 'Wallet 1') {
    await common.goMyWallets()
    await this.tapAccount(accountName, walletName)
  }

  async tapTheme() {
    await actions.scrollTo(this.theme)
    await actions.tap(this.theme)
  }

  async verifyTheme(
    selectedAppearance: string,
    [...unselectedAppearances]: string[]
  ) {
    await actions.waitFor(this.themeTitle)
    await this.verifySelectedAppearance(selectedAppearance)
    await this.verifyUnselectedAppearance(unselectedAppearances[0] ?? '')
    await this.verifyUnselectedAppearance(unselectedAppearances[1] ?? '')
  }

  async verifySelectedAppearance(selectedAppearance: string) {
    await actions.isVisible(selectors.getById(`${selectedAppearance}_selected`))
  }

  async verifyUnselectedAppearance(unselectedAppearance: string) {
    await actions.isVisible(
      selectors.getById(`${unselectedAppearance}_unselected`)
    )
  }

  async selectTheme(appearance: string) {
    await actions.tap(selectors.getById(`${appearance}_unselected`))
  }

  async tapAppIcon() {
    await actions.scrollTo(common.listItem(settings.appIcon))
    await actions.tap(common.listItem(settings.appIcon))
  }

  async verifyAppIconScreen(selectedIconId: string) {
    await actions.waitFor(selectors.getBySomeText(settings.appIconTitle))
    const appIcons = [
      'Core light',
      'Old school Core',
      'Bling',
      'So shiny',
      'Marker',
      'Minimalism',
      'Neon'
    ]
    if (selectedIconId !== settings.core) {
      const idx = appIcons.indexOf(selectedIconId)
      if (idx !== -1) {
        appIcons.splice(idx, 1)
      }
      appIcons.push(settings.core)
    }
    await actions.isVisible(
      selectors.getById(`app_icon_${selectedIconId}_selected`)
    )
    for (const icon of appIcons) {
      await actions.isVisible(selectors.getById(`app_icon_${icon}`))
    }
  }

  async selectAppIcon(iconId?: string) {
    if (!iconId) {
      iconId = [
        'Core light',
        'Old school Core',
        'Bling',
        'So shiny',
        'Marker',
        'Minimalism'
      ][Math.floor(Math.random() * 6)] as string
    }
    await actions.tap(selectors.getById(`app_icon_${iconId}`))
    if (driver.isAndroid) {
      // Emulators kill the app process when changing the icon; real devices don't.
      // activateApp fails after icon change because Android temporarily can't
      // resolve the launchable activity alias — use startActivity explicitly.
      await actions.delay(2000)
      if (driver.isAndroid) {
        const appId = getAndroidAppId()
        await driver.terminateApp(appId)
        await driver.activateApp(appId)
        await onboardingPage.exitMetroAfterLogin()
        await onboardingPage.unlockEnterPin()
        await this.goSettings()
      }
    }
    return iconId
  }

  async tapSecurityAndPrivacy(needSwipe = true) {
    if (needSwipe) {
      await actions.scrollTo(this.securityAndPrivacy, 'down')
    }
    await actions.tap(this.securityAndPrivacy)
  }

  async tapChangePin() {
    await actions.tap(this.changePin)
  }

  async setNewPin(newPin = '284615') {
    await actions.waitFor(this.enterYourNewPinTitle)
    await onboardingPage.tapZero(newPin)
    await actions.waitFor(this.confirmYourNewPinTitle)
    await onboardingPage.tapZero(newPin)
  }

  async changePinTo(currentPin: string, newPin: string) {
    await this.goSettings()
    await this.tapSecurityAndPrivacy()
    await this.tapChangePin()
    await this.enterCurrentPin(currentPin)
    await this.setNewPin(newPin)
    await common.dismissBottomSheet()
  }

  async switchToTestnet() {
    try {
      await actions.isNotVisible(portfolioPage.testnetModeIsOn)
      await this.goSettings()
      await actions.longPress(this.testnetSwitchOff)
      return true
    } catch (e) {
      console.log('You are on testnet')
      return false
    }
  }

  async switchToMainnet() {
    try {
      await actions.waitFor(portfolioPage.testnetModeIsOn)
      await this.goSettings()
      await actions.longPress(this.testnetSwitchOn)
      return true
    } catch (e) {
      console.log('You are on mainnet')
      return false
    }
  }

  async verifyTestnetMode() {
    await actions.waitFor(this.testnetSwitchOn)
    await actions.isVisible(this.testnetAvatar)
    await actions.waitForNotVisible(this.testnetIsOn)
    await common.dismissBottomSheet()
    await common.pullToRefresh()
    await actions.waitFor(portfolioPage.testnetModeIsOn, 40000)
  }

  async verifyMainnetMode() {
    await actions.waitFor(this.testnetSwitchOff)
    await actions.isVisible(this.mainnetAvatar)
    await common.dismissBottomSheet()
    await actions.isNotVisible(portfolioPage.testnetModeIsOn)
  }

  async verifyAnalyticsSwitch(isOn = true) {
    if (isOn) {
      await actions.waitFor(this.analyticsOn)
    } else {
      await actions.waitFor(this.analyticsOff)
    }
  }

  async tapAnalyticsSwitch(isOn = true) {
    if (isOn) {
      await actions.longPress(this.analyticsOn)
    } else {
      await actions.longPress(this.analyticsOff)
    }
  }

  async verifyNotificationsScreen(data: Record<string, string>) {
    await actions.waitFor(this.notificationsPreferencesTitle)
    for (const [title] of Object.entries(data)) {
      await actions.isVisible(selectors.getById(`${title}_enabled_switch`))
    }
  }

  async tapNotificationSwitch(isSwitchOn = 'enabled', notiType = 'Stake') {
    const switchTestID = `${notiType}_${isSwitchOn}_switch`
    await actions.longPress(selectors.getById(switchTestID))
  }

  async toggleAndVerify(isSwitchOn = 'enabled', notiType: string) {
    const toggled = isSwitchOn === 'enabled' ? 'disabled' : 'enabled'
    await this.tapNotificationSwitch(isSwitchOn, notiType)
    await actions.isVisible(selectors.getById(`${notiType}_${toggled}_switch`))
  }

  async quickSwapOn(enable = true) {
    await this.goSettings()
    await actions.scrollTo(this.advancedSettingsBtn, 'down')
    await actions.tap(this.advancedSettingsBtn)
    const isCurrentlyEnabled = await actions.isElementVisible(
      this.quickSwapsEnabled,
      3000
    )
    if (isCurrentlyEnabled !== enable) {
      const toggleToTap = enable
        ? this.quickSwapsDisabled
        : this.quickSwapsEnabled
      await actions.longPress(toggleToTap)
    }
    await common.goBack()
    await common.dismissBottomSheet()
  }

  async ensureMainnet() {
    if (!(await actions.isElementVisible(portfolioPage.testnetModeIsOn, 3000)))
      return
    await this.switchToMainnet()
    await this.verifyMainnetMode()
  }

  async ensureCurrency(curr = commonElsLoc.usd) {
    await this.goSettings()
    const isSelected = await actions.isElementVisible(
      selectors.getById(`right_value__${curr}`),
      3000
    )
    if (!isSelected) {
      await this.tapCurrency()
      await this.selectCurrency(curr)
      await this.verifySettingsRow(settings.currency, curr)
    }
    await common.dismissBottomSheet()
  }

  async removeAllContacts() {
    await this.goSettings()
    await this.tapContacts()
    const anyContact = selectors.getBySomeId('contact__')
    for (
      let attempts = 0;
      attempts < 5 && (await actions.isElementVisible(anyContact, 3000));
      attempts++
    ) {
      await actions.tap(anyContact)
      await this.tapDeleteContact()
    }
    await this.verifyEmptyContacts()
    await common.dismissBottomSheet()
  }

  async resetNetworks(customNetworkNames: string[] = []) {
    await this.goNetworks()
    for (const name of customNetworkNames) {
      await common.typeSearchBar(name)
      if (await actions.isElementVisible(this.networkList(name), 3000)) {
        await this.removeNetwork(name)
      }
    }
    for (const { name, haveToggle } of networks) {
      if (!haveToggle) continue
      await common.typeSearchBar(name)
      if (await actions.isElementVisible(this.networkDisabled(name), 3000)) {
        await this.tapNetworkSwitch(name, false)
      }
    }
    // Beam L1 is off by default; networks.spec turns it on
    await common.typeSearchBar(settings.beamL1)
    if (
      await actions.isElementVisible(this.networkEnabled(settings.beamL1), 3000)
    ) {
      await this.tapNetworkSwitch(settings.beamL1)
    }
    await common.dismissBottomSheet()
  }

  async resetAccounts() {
    await common.goMyWallets()
    if (
      await actions.isElementVisible(
        this.manageAccountsAccountName('Wallet 1', settings.newAccountName),
        3000
      )
    ) {
      await this.goToAccountDetail('Wallet 1', settings.newAccountName)
      await this.tapRenameAccount()
      await this.setNewAccountName(settings.account)
      await common.goBack()
    }
    if (
      await actions.isElementVisible(
        this.manageAccountsAccountName('Wallet 1', settings.account3),
        3000
      )
    ) {
      await this.goToAccountDetail('Wallet 1', settings.account3)
      if (await actions.isElementVisible(this.removeAccount, 3000)) {
        await this.tapRemoveAccount()
      } else {
        await common.goBack()
      }
    }
    await this.tapAccount(settings.account)
  }

  async removeImportedWallets(walletNames: string[]) {
    await common.goMyWallets()
    for (const walletName of walletNames) {
      if (
        !(await actions.isElementVisible(
          this.manageAccountsWalletName(walletName),
          3000
        ))
      )
        continue
      await this.tapMoreIconByWallet(walletName)
      if (walletName === settings.imported) {
        // Private key wallets expose "Remove all accounts" (no confirm alert) instead of "Remove wallet"
        await actions.click(this.removeAllAccounts)
      } else {
        await this.tapRemoveWallet()
      }
      await actions.waitForNotVisible(this.manageAccountsWalletName(walletName))
    }
    await this.exitMyWallets()
  }
}

export default new Settings()
