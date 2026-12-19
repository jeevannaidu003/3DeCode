import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

/**
 * Gives the user a file. Browsers download it. In the Android app a blob download is not supported by the WebView,
 * so the file is written to the app cache and the system share sheet opens (Save to Drive, Files, WhatsApp, and so on).
 */
export async function saveFile(blob: Blob, filename: string): Promise<'downloaded' | 'shared' | 'cancelled'> {
  if (Capacitor.isNativePlatform()) {
    const w = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache })
    try {
      await Share.share({ title: filename, url: w.uri, dialogTitle: 'Save or share your certificate' })
      return 'shared'
    } catch (e) {
      if (/cancel/i.test(e instanceof Error ? e.message : String(e))) return 'cancelled'
      throw e
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
