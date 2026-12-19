import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { runBackHandlers } from './backStack'
import { atRoot, goBack, startHistory } from './history'
import { useExit } from './exit'

export const isNative = () => Capacitor.isNativePlatform()

let started = false

/** Called once at startup. On the website this does nothing, so the browser's own back button keeps working. */
export function initNative() {
  startHistory()
  if (!isNative() || started) return
  started = true

  void App.addListener('backButton', () => {
    if (runBackHandlers()) return // a dialog or inner tab took it
    if (atRoot()) {
      useExit.getState().set(true) // dashboard: confirm before leaving
      return
    }
    goBack()
  })

  // pause and resume: tell the rest of the app so it can sync and refresh the session
  void App.addListener('appStateChange', ({ isActive }) => {
    window.dispatchEvent(new CustomEvent(isActive ? 'app-resume' : 'app-pause'))
  })
}

export function exitApp() {
  void App.exitApp()
}
