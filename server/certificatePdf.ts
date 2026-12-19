import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from 'pdf-lib'

/**
 * The 3DeCode completion certificate: landscape A4, vector artwork only (no images), standard PDF fonts.
 * Everything printed on it comes from the stored certificate record, never from the browser.
 */
export interface CertificateData {
  certificateId: string
  displayName: string
  courseTitle: string
  issuedAt: Date
  completedLessons: number
  totalLessons: number
}

const W = 841.89 // A4 landscape, points
const H = 595.28
const NAVY = rgb(11 / 255, 35 / 255, 72 / 255) // the logo ink in light mode, #0B2348
const BLUE = rgb(8 / 255, 120 / 255, 232 / 255) // brand blue, #0878E8
const SLATE = rgb(0.28, 0.33, 0.41)
const MUTED = rgb(0.45, 0.5, 0.58)
const WHITE = rgb(1, 1, 1)

/** The exact paths of the 3DeCode mark (src/components/layout/Logo.tsx), drawn as vector strokes. viewBox 64 x 56. */
const MARK = {
  book: 'M6 14 5 44q-.2 2 2 2.500Q22 44 32 52q10-8 25-5.500 2.200-.5 2-2.500L58 14',
  pages: 'M11 8q13-2 21 6 8-8 21-6l2 33q-14-3-23 5-9-8-23-5Z',
  base: 'M5 46q13-4 27 6 14-10 27-6',
  code: 'm24 21-6 6 6 6M40 21l6 6-6 6',
  slash: 'm34.500 19-5 16',
}

function drawMark(page: PDFPage, x: number, top: number, scale: number, ink: ReturnType<typeof rgb>, blue: ReturnType<typeof rgb>) {
  const o = { x, y: top, scale, borderLineCap: 1 as const, borderLineJoin: 1 as const }
  page.drawSvgPath(MARK.book, { ...o, borderColor: ink, borderWidth: 3 * scale })
  page.drawSvgPath(MARK.pages, { ...o, borderColor: ink, borderWidth: 3 * scale })
  page.drawSvgPath(MARK.base, { ...o, borderColor: blue, borderWidth: 3 * scale })
  page.drawSvgPath(MARK.code, { ...o, borderColor: ink, borderWidth: 3 * scale })
  page.drawSvgPath(MARK.slash, { ...o, borderColor: blue, borderWidth: 3.5 * scale })
}

/** Width of text with extra spacing between letters. */
const spacedWidth = (t: string, f: PDFFont, size: number, sp: number) => f.widthOfTextAtSize(t, size) + sp * Math.max(0, t.length - 1)

function drawSpaced(page: PDFPage, t: string, f: PDFFont, size: number, sp: number, cx: number, y: number, color: ReturnType<typeof rgb>) {
  let x = cx - spacedWidth(t, f, size, sp) / 2
  for (const ch of t) {
    page.drawText(ch, { x, y, size, font: f, color })
    x += f.widthOfTextAtSize(ch, size) + sp
  }
}

const centered = (page: PDFPage, t: string, f: PDFFont, size: number, cx: number, y: number, color: ReturnType<typeof rgb>) =>
  page.drawText(t, { x: cx - f.widthOfTextAtSize(t, size) / 2, y, size, font: f, color })

/** Largest size, down to a floor, at which the text fits the width. */
function fit(t: string, f: PDFFont, max: number, min: number, width: number, sp = 0) {
  let s = max
  while (s > min && spacedWidth(t, f, s, sp) > width) s -= 0.5
  return s
}

const formatDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export async function renderCertificate(c: CertificateData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Certificate of Completion - ${c.displayName}`)
  pdf.setAuthor('3DeCode Learning Platform')
  pdf.setSubject(`${c.courseTitle} - Certificate ${c.certificateId}`)
  pdf.setKeywords(['3DeCode', 'certificate', c.certificateId])
  pdf.setCreator('3DeCode')
  pdf.setProducer('3DeCode certificate service')
  pdf.setCreationDate(c.issuedAt)
  pdf.setModificationDate(c.issuedAt)
  const page = pdf.addPage([W, H])

  const sansB = await pdf.embedFont(StandardFonts.HelveticaBold)
  const sans = await pdf.embedFont(StandardFonts.Helvetica)
  const serif = await pdf.embedFont(StandardFonts.TimesRoman)
  const serifI = await pdf.embedFont(StandardFonts.TimesRomanItalic)
  const serifB = await pdf.embedFont(StandardFonts.TimesRomanBold)
  const cx = W / 2

  // frame: a heavy navy line, a fine blue line inside it, and blue corner accents
  page.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: NAVY, borderWidth: 2.4 })
  page.drawRectangle({ x: 29, y: 29, width: W - 58, height: H - 58, borderColor: BLUE, borderWidth: 0.7 })
  for (const [x, y, dx, dy] of [[29, 29, 1, 1], [W - 29, 29, -1, 1], [29, H - 29, 1, -1], [W - 29, H - 29, -1, -1]] as const) {
    page.drawLine({ start: { x, y }, end: { x: x + dx * 34, y }, thickness: 3, color: BLUE })
    page.drawLine({ start: { x, y }, end: { x, y: y + dy * 34 }, thickness: 3, color: BLUE })
  }

  // brand: the mark and the wordmark, "e" in brand blue
  const s = 0.78
  drawMark(page, cx - (64 * s) / 2, H - 52, s, NAVY, BLUE)
  const wm = 22
  const parts: [string, ReturnType<typeof rgb>][] = [['3D', NAVY], ['e', BLUE], ['Code', NAVY]]
  const wmW = parts.reduce((a, [t]) => a + sansB.widthOfTextAtSize(t, wm), 0)
  let wx = cx - wmW / 2
  for (const [t, col] of parts) {
    page.drawText(t, { x: wx, y: H - 118, size: wm, font: sansB, color: col })
    wx += sansB.widthOfTextAtSize(t, wm)
  }

  // title
  drawSpaced(page, 'CERTIFICATE OF COMPLETION', sansB, 27, 5.2, cx, H - 175, NAVY)
  page.drawLine({ start: { x: cx - 70, y: H - 190 }, end: { x: cx - 8, y: H - 190 }, thickness: 1.2, color: BLUE })
  page.drawLine({ start: { x: cx + 8, y: H - 190 }, end: { x: cx + 70, y: H - 190 }, thickness: 1.2, color: BLUE })
  page.drawSvgPath('M0 -4.500 L4.500 0 L0 4.500 L-4.500 0 Z', { x: cx, y: H - 190, color: BLUE })

  centered(page, 'This certificate is proudly presented to', serifI, 16, cx, H - 226, SLATE)

  // the student's name, shrunk to fit if it is long
  const nameSize = fit(c.displayName, serifB, 44, 20, W - 190)
  centered(page, c.displayName, serifB, nameSize, cx, H - 276, NAVY)
  const nameW = serifB.widthOfTextAtSize(c.displayName, nameSize)
  const lineHalf = Math.max(200, Math.min(W / 2 - 100, nameW / 2 + 30))
  page.drawLine({ start: { x: cx - lineHalf, y: H - 288 }, end: { x: cx + lineHalf, y: H - 288 }, thickness: 0.9, color: BLUE })

  centered(page, 'For successfully completing the', serifI, 15, cx, H - 322, SLATE)
  const ts = fit(c.courseTitle, sansB, 21, 12, W - 150, 1.6)
  drawSpaced(page, c.courseTitle, sansB, ts, 1.6, cx, H - 352, NAVY)
  centered(page, 'learning curriculum on the 3DeCode platform.', serifI, 15, cx, H - 378, SLATE)
  centered(page, `All ${c.totalLessons} lessons completed`, sans, 10, cx, H - 399, MUTED)

  // footer: issue date | seal | certificate id
  const baseY = 112
  const colX = [175, W - 175]
  page.drawLine({ start: { x: colX[0] - 100, y: baseY }, end: { x: colX[0] + 100, y: baseY }, thickness: 0.8, color: NAVY })
  page.drawLine({ start: { x: colX[1] - 100, y: baseY }, end: { x: colX[1] + 100, y: baseY }, thickness: 0.8, color: NAVY })
  centered(page, formatDate(c.issuedAt), serifB, 14, colX[0], baseY + 8, NAVY)
  centered(page, c.certificateId, sansB, 12.5, colX[1], baseY + 9, NAVY)
  drawSpaced(page, 'ISSUE DATE', sansB, 8, 2, colX[0], baseY - 14, MUTED)
  drawSpaced(page, 'CERTIFICATE ID', sansB, 8, 2, colX[1], baseY - 14, MUTED)

  // seal
  const sy = baseY + 18
  page.drawCircle({ x: cx, y: sy, size: 40, color: NAVY })
  page.drawCircle({ x: cx, y: sy, size: 35, borderColor: BLUE, borderWidth: 1.4 })
  drawMark(page, cx - (64 * 0.5) / 2, sy + 12, 0.5, WHITE, rgb(0.45, 0.72, 1))
  drawSpaced(page, 'ISSUED', sansB, 5.5, 1.6, cx, sy - 24, WHITE)

  // issuer
  drawSpaced(page, 'ISSUED BY 3DECODE LEARNING PLATFORM', sansB, 8.5, 2.2, cx, 72, NAVY)
  centered(page, 'A certificate of completion from the 3DeCode learning platform. It is not an accredited academic qualification.', sans, 7.5, cx, 56, MUTED)

  return pdf.save()
}
