import fs from 'node:fs'
import path from 'node:path'

import {
  addCaseToRun,
  getSection,
  getTestCase,
  getTestRun,
  sendResult,
  uploadScreenshotToResult
} from './testrail/testrail.service'
import {
  inferRunPlatforms,
  resolveDeviceCaps,
  unusedPlatformCaps
} from './helpers/resolve-local-device'

const ARTIFACTS_DIR = path.join(__dirname, 'artifacts')

// Opt-in: screenshots and page source can show the recovery phrase or private keys
const saveFailureArtifacts = async (name: string): Promise<void> => {
  if (process.env.E2E_SAVE_ARTIFACTS !== 'true') return
  try {
    const base = path.join(
      ARTIFACTS_DIR,
      `${name.replace(/[^a-z0-9]+/gi, '_').slice(0, 120)}_${Date.now()}`
    )
    fs.mkdirSync(ARTIFACTS_DIR, { recursive: true })
    await driver.saveScreenshot(`${base}.png`)
    fs.writeFileSync(`${base}.xml`, await driver.getPageSource())
  } catch (e) {
    console.log('Could not save failure artifacts:', e)
  }
}

const loadE2EEnvFile = (): void => {
  // Bitrise sets CI=true and provides E2E vars itself, so only local runs get the default file
  if (process.env.CI) {
    return
  }

  const explicitFile = process.env.E2E_ENV_FILE
  const file = explicitFile ?? '.env.development.e2e'
  if (fs.existsSync(file)) {
    process.loadEnvFile(file)
  }
}
loadE2EEnvFile()

let runId: number | undefined
const isTestRailEnabled =
  process.env.TESTRAIL_DISABLED !== 'true' && !!process.env.TESTRAIL_API_KEY
const sectionCache: Record<string, number> = {}

const platformToRun =
  process.env.PLATFORM || process.env.DEVICEFARM_DEVICE_PLATFORM_NAME

// AWS Device Farm provides these environment variables
const isDeviceFarm = !!process.env.AWS_DEVICE_FARM_APPIUM_SERVER_URL
/** Start Appium via WDIO unless Device Farm (host runs Appium) or APPIUM_MANUAL=true (you started Appium yourself). */
const useWdioAppiumService =
  !isDeviceFarm && process.env.APPIUM_MANUAL !== 'true'
const appiumServerUrl =
  process.env.AWS_DEVICE_FARM_APPIUM_SERVER_URL || 'http://localhost:4723'
const rawAppPath =
  process.env.AWS_DEVICE_FARM_APP_PATH || process.env.APP_PATH || ''
if (!rawAppPath && isDeviceFarm) {
  throw new Error(
    'Mobile app path not configured. Set the AWS_DEVICE_FARM_APP_PATH environment variable on AWS Device Farm.'
  )
}

// E2E_LOCAL_PATH points at a downloaded e2e build (.app/.apk); page objects also
// treat its presence as "release build" and skip the Metro dev-menu dismissal
const localBuildPath = process.env.E2E_LOCAL_PATH || ''
const iosLocalPath =
  localBuildPath || './ios/build/Debug-iphonesimulator/AvaxWalletInternal.app'
const androidLocalPath =
  localBuildPath ||
  './android/app/build/outputs/apk/internal/debug/app-internal-debug.apk'

const iosAppPath = rawAppPath || path.resolve(iosLocalPath)
const androidAppPath = rawAppPath || path.resolve(androidLocalPath)

const chromedriverExecutableDir =
  process.env.DEVICEFARM_CHROMEDRIVER_EXECUTABLE_DIR || ''

const { runAndroid, runIos } = inferRunPlatforms(platformToRun, isDeviceFarm)
const androidResolved = runAndroid
  ? resolveDeviceCaps('Android', isDeviceFarm)
  : unusedPlatformCaps()
const iosResolved = runIos
  ? resolveDeviceCaps('iOS', isDeviceFarm)
  : unusedPlatformCaps()

const allCaps = [
  {
    platformName: 'Android',
    'appium:deviceName': androidResolved.deviceName,
    'appium:platformVersion': androidResolved.platformVersion,
    'appium:automationName': 'UiAutomator2',
    'appium:appActivity': 'com.avaxwallet.MainActivityDefault',
    'appium:appWaitActivity': '*',
    'appium:app': androidAppPath,
    ...(androidResolved.deviceUdid
      ? { 'appium:udid': androidResolved.deviceUdid }
      : {}),
    ...(chromedriverExecutableDir
      ? { 'appium:chromedriverExecutableDir': chromedriverExecutableDir }
      : {}),
    'appium:appWaitDuration': 20000,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
    'appium:adbExecTimeout': 20000,
    'appium:uiautomator2ServerLaunchTimeout': 20000,
    'appium:uiautomator2ServerInstallTimeout': 20000,
    'appium:noSign': true,
    'appium:disableWindowAnimation': true,
    'appium:fullReset': true,
    'appium:enforceAppInstall': true,
    'appium:uiautomator2ServerReadTimeout': 20000,
    'appium:skipDeviceInitialization': false,
    'appium:skipLogcatCapture': false
  },
  {
    platformName: 'iOS',
    'appium:deviceName': iosResolved.deviceName,
    'appium:waitForIdleTimeout': 0,
    'appium:maxTypingFrequency': 30,
    'appium:platformVersion': iosResolved.platformVersion,
    'appium:automationName': 'xcuitest',
    'appium:app': iosAppPath,
    ...(iosResolved.deviceUdid
      ? { 'appium:udid': iosResolved.deviceUdid }
      : {}),
    'appium:autoAcceptAlerts': true,
    'appium:autoDismissAlerts': true,
    'appium:wdaStartupRetries': 5,
    'appium:wdaStartupRetryInterval': 30000,
    'appium:wdaLaunchTimeout': 360000,
    'appium:wdaConnectionTimeout': 360000,
    'appium:usePrebuiltWDA': false,
    ...(process.env.XCODE_ORG_ID
      ? {
          'appium:xcodeOrgId': process.env.XCODE_ORG_ID,
          'appium:xcodeSigningId': 'iPhone Developer',
          'appium:allowProvisioningUpdates': true
        }
      : {}),
    'appium:shouldUseSingletonTestManager': false,
    'appium:showXcodeLog': true,
    'appium:settings[snapshotMaxDepth]': 60,
    'appium:isHeadless': false
  }
]

const caps = platformToRun
  ? allCaps.filter(
      cap => cap.platformName.toLowerCase() === platformToRun.toLowerCase()
    )
  : allCaps.filter(
      cap =>
        (runAndroid && cap.platformName === 'Android') ||
        (runIos && cap.platformName === 'iOS')
    )

function getSpecs(): string[] {
  if (process.env.IS_SEEDLESS_TRANSACTIONS === 'true') {
    return ['./specs/transactions/**/*.ts']
  }
  if (
    process.env.TEST_TYPE === 'performance' ||
    process.env.IS_PERFORMANCE === 'true'
  ) {
    return ['./specs/performance/**/*.ts']
  }
  return ['./specs/**/*.ts']
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  tsConfigPath: './tsconfig.json',
  specs: getSpecs(),
  exclude: [
    // 'path/to/excluded/files'
    './specs/login.e2e.ts'
  ],
  maxInstances: 1,
  // AWS Device Farm manages Appium, so we connect to their server
  // For Device Farm, we use the full URL directly
  ...(isDeviceFarm
    ? {
        hostname: new URL(appiumServerUrl).hostname,
        port: parseInt(new URL(appiumServerUrl).port) || 4723,
        path: new URL(appiumServerUrl).pathname || '/',
        protocol:
          (new URL(appiumServerUrl).protocol.slice(0, -1) as
            | 'http'
            | 'https') || 'http'
      }
    : {
        hostname: 'localhost',
        port: 4723,
        path: '/',
        protocol: 'http' as const
      }),
  // Do not set `command: 'appium'`: that spawns the shell binary and can miss PATH on CI.
  // Omitting `command` makes @wdio/appium-service run `node` + the resolved local `appium` entry.
  services: useWdioAppiumService
    ? [
        [
          'appium',
          {
            args: { relaxedSecurity: true },
            appiumStartTimeout: 120000
          }
        ]
      ]
    : [],
  logLevel: 'error',
  bail: 0,
  waitforTimeout: 20000,
  specFileRetries: 0,
  connectionRetryTimeout: 360000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: ['spec'],
  capabilities: caps,
  mochaOpts: {
    ui: 'bdd',
    timeout: 400000
  },

  // hook before: make or get testRun before test
  before: async () => {
    const platform = driver.isAndroid ? 'Android' : 'iOS'
    const testType = process.env.TEST_TYPE
    const isSmoke = testType === 'smoke' || process.env.IS_SMOKE === 'true'
    const isPerformance =
      testType === 'performance' || process.env.IS_PERFORMANCE === 'true'
    const isSeedlessTransactions =
      process.env.IS_SEEDLESS_TRANSACTIONS === 'true'
    if (isTestRailEnabled) {
      runId = await getTestRun(
        platform,
        isSmoke,
        isPerformance,
        isDeviceFarm,
        isSeedlessTransactions
      )
    }
    console.log(
      `------------Starting test run${
        isDeviceFarm ? ' on AWS Device Farm' : ''
      }------------`
    )
    console.log(`Platform: ${platform}`)
    const sessionCaps = driver.capabilities as Record<string, unknown>
    console.log(
      `Device: ${String(
        sessionCaps['appium:deviceName'] ?? sessionCaps.deviceName ?? ''
      )}`
    )
    console.log(
      `OS Version: ${String(
        sessionCaps['appium:platformVersion'] ??
          sessionCaps.platformVersion ??
          ''
      )}`
    )
    const udid = sessionCaps['appium:udid'] ?? sessionCaps.udid
    if (udid) {
      console.log(`Device UDID: ${String(udid)}`)
    }
    if (chromedriverExecutableDir) {
      console.log(`ChromeDriver Dir: ${chromedriverExecutableDir}`)
    }
  },

  // hook beforeTest: make or get testSection before test
  beforeTest: async test => {
    if (isTestRailEnabled) {
      const sectionTitle = test.parent
      sectionCache[sectionTitle] = await getSection(sectionTitle)
    }
    console.log('TEST: ', test.title)
  },

  after: async function () {
    console.log('------------Cleaning up session------------')
    await new Promise(res => setTimeout(res, 500))
  },

  afterHook: async (test, _, { passed }) => {
    if (!passed) await saveFailureArtifacts(`${test.parent} ${test.title}`)
  },

  // hook afterTest: make or get testCase and send result after test
  afterTest: async (test, _, { passed, error }) => {
    if (!passed) await saveFailureArtifacts(`${test.parent} ${test.title}`)
    if (!isTestRailEnabled) return
    const sectionTitle = test.parent
    const sectionId = sectionCache[sectionTitle]
    const caseId = await getTestCase(test.title, sectionId)
    const statusId = passed ? 1 : 5

    if (runId) {
      await addCaseToRun(runId, caseId)
      const resultId = await sendResult(runId, caseId, statusId, error)

      if (!passed && resultId) {
        const screenshotBase64 = await driver.takeScreenshot()
        await uploadScreenshotToResult(resultId, screenshotBase64)
      }
    } else {
      console.error('testRun not found')
    }
  }
}
