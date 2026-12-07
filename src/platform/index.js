import { runtimePlatform } from '../lib/runtimePlatform'

function detectarCapacitorPlatform() {
  try {
    const cap = window?.Capacitor
    if (cap && typeof cap.getPlatform === 'function') {
      const p = cap.getPlatform()
      if (p === 'android' || p === 'ios') return p
    }
  } catch { /* ambiente sem window/Capacitor */ }
  return null
}

function detectarRuntime() {
  const nativeOs = detectarCapacitorPlatform()
  if (nativeOs) return nativeOs
  const forced = import.meta.env.VITE_RUNTIME_PLATFORM
  if (forced === 'android' || forced === 'ios') return forced
  if (runtimePlatform.isSteamDemo) return 'steam-demo'
  return 'web'
}

const runtime = detectarRuntime()
const target = import.meta.env.VITE_APP_TARGET || 'portal'
const distribution = target === 'portal' ? 'portal' : 'standalone'

const isAndroid = runtime === 'android'
const isIOS = runtime === 'ios'
const isNative = isAndroid || isIOS
const isSteamDemo = runtime === 'steam-demo'
const isWeb = runtime === 'web'
const isPortal = distribution === 'portal'
const isStandalone = distribution === 'standalone'

const showQaTools = Boolean(
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_QA === 'true'
)

const features = Object.freeze({
  showExitToPortal: isPortal,
  supportsHardwareBack: isAndroid,
  supportsAppExit: isAndroid && isStandalone,
  supportsLocalNotifications: isNative,
  supportsHaptics:
    isNative ||
    (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'),
  supportsExternalPurchases: isWeb,
  showPointerHints: !isNative,
  showQaTools,
  preferOfflineStorage: isStandalone,
  iosSafeGestures: isIOS,
})

// Adaptador padrão (Web / Steam). Apps nativos injetam a ponte Capacitor via
// registerPlatformBridge() no entrypoint mobile (Inversão de Dependência).
const backListeners = new Set()
const appStateListeners = new Set()
const notificationTapListeners = new Set()

const bridge = {
  haptics: {
    impact(style = 'light') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          const ms = style === 'heavy' ? 28 : style === 'medium' ? 16 : 8
          navigator.vibrate(ms)
        }
      } catch { /* sem vibração */ }
    },
    notification(type = 'success') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(type === 'error' ? [20, 40, 20] : [12, 30, 18])
        }
      } catch { /* sem vibração */ }
    },
  },

  notifications: {
    async checkPermission() {
      return 'denied'
    },
    async requestPermission() {
      return 'denied'
    },
    async schedule(_items) {
      return false
    },
    async cancelAll() {
      return false
    },
  },

  navigation: {
    exitApp() {
      // No-op na Web e no iOS (Apple proíbe saída programática).
    },
    openExternal(url) {
      if (typeof window !== 'undefined' && url) {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    },
  },

  display: {
    async lockPortrait() {},
    async configureStatusBar() {},
    async hideSplash() {},
  },
}

export function registerPlatformBridge(customBridge) {
  if (!customBridge) return
  if (customBridge.haptics) Object.assign(bridge.haptics, customBridge.haptics)
  if (customBridge.notifications) Object.assign(bridge.notifications, customBridge.notifications)
  if (customBridge.navigation) Object.assign(bridge.navigation, customBridge.navigation)
  if (customBridge.display) Object.assign(bridge.display, customBridge.display)
}

export function emitHardwareBack() {
  const ordered = Array.from(backListeners).reverse()
  for (const fn of ordered) {
    if (fn() === true) return true
  }
  return false
}

export function emitAppStateChange(isActive) {
  for (const fn of appStateListeners) {
    try { fn({ isActive }) } catch { /* listener falhou */ }
  }
}

export function emitNotificationTap(payload) {
  for (const fn of notificationTapListeners) {
    try { fn(payload) } catch { /* listener falhou */ }
  }
}

// Fallback web para visibilidade da aba (também dispara onAppStateChange).
if (typeof document !== 'undefined' && !isNative) {
  document.addEventListener('visibilitychange', () => {
    emitAppStateChange(document.visibilityState === 'visible')
  })
}

export const platform = Object.freeze({
  runtime,
  target,
  distribution,
  isWeb,
  isSteamDemo,
  isAndroid,
  isIOS,
  isNative,
  isPortal,
  isStandalone,
  features,

  haptics: {
    impact: (style) => bridge.haptics.impact(style),
    notification: (type) => bridge.haptics.notification(type),
  },

  notifications: {
    checkPermission: () => bridge.notifications.checkPermission(),
    requestPermission: () => bridge.notifications.requestPermission(),
    schedule: (items) => bridge.notifications.schedule(items),
    cancelAll: () => bridge.notifications.cancelAll(),
    onTap(listener) {
      notificationTapListeners.add(listener)
      return () => notificationTapListeners.delete(listener)
    },
  },

  navigation: {
    exitApp: () => bridge.navigation.exitApp(),
    openExternal: (url) => bridge.navigation.openExternal(url),
    onBackButton(listener) {
      backListeners.add(listener)
      return () => backListeners.delete(listener)
    },
  },

  lifecycle: {
    onAppStateChange(listener) {
      appStateListeners.add(listener)
      return () => appStateListeners.delete(listener)
    },
  },

  display: {
    lockPortrait: () => bridge.display.lockPortrait(),
    configureStatusBar: (opts) => bridge.display.configureStatusBar(opts),
    hideSplash: () => bridge.display.hideSplash(),
  },
})

export default platform
