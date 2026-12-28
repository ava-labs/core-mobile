internal import Expo
import Firebase
import React
import ReactAppDependencyProvider
import RNBranch
import AppTrackingTransparency

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
  var window: UIWindow?
 
  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  // Expo's scene delegate defaults to "main"
  var reactNativeFactoryModuleName: String { "AvaxWallet" }

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Firebase App Check and configuration
    RNFBAppCheckModule.sharedInstance()
    FirebaseApp.configure()
        
    if let bundleId = Bundle.main.object(forInfoDictionaryKey: "CFBundleIdentifier") as? String, bundleId.lowercased().contains("internal")  {
      RNBranch.useTestInstance()
    }
        
    RNBranch.initSession(launchOptions: launchOptions, isReferrable: true)
    // iOS drops the ATT request without showing it unless the app is active, and under
    // the scene lifecycle that happens after didFinishLaunching, so wait for activation.
    NotificationCenter.default.addObserver(
      forName: UIApplication.didBecomeActiveNotification,
      object: nil,
      queue: .main
    ) { _ in
      guard ATTrackingManager.trackingAuthorizationStatus == .notDetermined else { return }
      ATTrackingManager.requestTrackingAuthorization { status in
        if status == .authorized {
          RNBranch.branch.handleATTAuthorizationStatus(status.rawValue)
        }
      }
    }

    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    loadRocketSimConnect()

    if let mnemonic = RNCConfig.env(for: "E2E_MNEMONIC"), !mnemonic.isEmpty {
      UIView.exposeDeepViewsForE2E()
    }

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  // Linking API
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    RNBranch.application(app, open:url, options:options)
    return super.application(app, open: url, options: options) || RCTLinkingManager.application(app, open: url, options: options)
  }

  // Universal Links
  public override func application(
    _ application: UIApplication,
    continue userActivity: NSUserActivity,
    restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
  ) -> Bool {
    RNBranch.continue(userActivity)
    let result = RCTLinkingManager.application(application, continue: userActivity, restorationHandler: restorationHandler)
    return super.application(application, continue: userActivity, restorationHandler: restorationHandler) || result
  }

  public override func applicationDidBecomeActive(_ application: UIApplication) {
    // Reset badge count in app group userDefaults
    // The actual badge count is reset in handleNotificationCleanup inside react native project
    if let userDefaults = UserDefaults(suiteName: "group.org.avalabs.corewallet") {
      userDefaults.set(0, forKey: "badgeCount")
    }
    
    super.applicationDidBecomeActive(application)
  }

  private func loadRocketSimConnect() {
    #if DEBUG
    let frameworkPath = "/Applications/RocketSim.app/Contents/Frameworks/RocketSimConnectLinker.nocache.framework"
    guard let frameworkBundle = Bundle(path: frameworkPath) else {
      print("RocketSim framework not found")
      return
    }
    
    do {
      try frameworkBundle.loadAndReturnError()
      print("RocketSim Connect successfully linked")
    } catch {
      print("Failed to load linker framework: \(error)")
    }
    #endif
  }
}

// XCUITest stops reading the accessibility tree at depth 62, and screens inside the
// navigation stacks, tab bar and pager nest deeper than that. In E2E builds the React
// Native root view also lists the views at depth 50 as its accessibility children, which
// brings their subtrees back within reach. Sheets are presented outside this root, so
// they keep their usual behavior. Not for production: accessibilityElements also drives VoiceOver.
extension UIView {
  private static let e2eShortcutDepth = 50

  static func exposeDeepViewsForE2E() {
    guard let rootClass = NSClassFromString("RCTRootComponentView") else { return }
    let accessibilityElements: @convention(block) (UIView) -> [Any]? = { root in
      root.e2eShortcutViews() + root.subviews
    }
    class_replaceMethod(
      rootClass,
      NSSelectorFromString("accessibilityElements"),
      imp_implementationWithBlock(accessibilityElements),
      "@@:"
    )
  }

  private func e2eShortcutViews() -> [UIView] {
    var depth = 0
    var ancestor = superview
    while let current = ancestor {
      depth += 1
      ancestor = current.superview
    }

    var level = [self]
    while depth < Self.e2eShortcutDepth && !level.isEmpty {
      level = level
        .filter { !$0.isHidden && $0.alpha > 0 && !$0.accessibilityElementsHidden && !$0.isAccessibilityElement }
        .flatMap { $0.subviews }
      depth += 1
    }
    return level.filter { !$0.isHidden && $0.alpha > 0 }
  }
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    // needed to return the correct URL for expo-dev-client.
    return bridge.bundleURL ?? bundleURL()
  }
  
  override func customize(_ rootView: RCTRootView) {
    super.customize(rootView)
    RNBootSplash.initWithStoryboard("BootSplash", rootView: rootView) // ⬅️ initialize the splash screen
  }

  override func bundleURL() -> URL? {
    #if DEBUG
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: ".expo/.virtual-metro-entry")
    #else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
} 
