import { Capacitor } from '@capacitor/core'
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin'

/**
 * Where the sign-in lives. In the Android app it goes into the Android Keystore (encrypted by the system, not readable
 * from the WebView's plain localStorage). On the website it falls back to localStorage, which is the normal web trade-off.
 */
const native = () => Capacitor.isNativePlatform()

export async function secureGet(key: string): Promise<string | null> {
  try {
    if (native()) return (await SecureStoragePlugin.get({ key })).value
    return localStorage.getItem(key)
  } catch {
    return null // key not found, or storage blocked
  }
}

export async function secureSet(key: string, value: string): Promise<void> {
  try {
    if (native()) await SecureStoragePlugin.set({ key, value })
    else localStorage.setItem(key, value)
  } catch {
    /* storage blocked: the sign-in lasts until the app closes */
  }
}

export async function secureRemove(key: string): Promise<void> {
  try {
    if (native()) await SecureStoragePlugin.remove({ key })
    else localStorage.removeItem(key)
  } catch {
    /* nothing stored */
  }
}
