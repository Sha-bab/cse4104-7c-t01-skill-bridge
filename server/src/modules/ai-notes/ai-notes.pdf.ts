import fs from 'fs'
import path from 'path'
import PDFDocument from 'pdfkit'
import { env } from '../../config/env'
import { AiLanguage } from '../../models'

const BANGLA_FONT_CANDIDATES = [
  env.BANGLA_FONT_PATH,
  path.resolve(process.cwd(), 'fonts', 'NotoSansBengali-Regular.ttf'),
  '/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf',
  '/usr/share/fonts/truetype/lohit-bengali/Lohit-Bengali.ttf',
  'C:\\Windows\\Fonts\\TonnyBanglaMJ-Regular.ttf',
].filter((p): p is string => Boolean(p))

export function findBanglaFontPath(): string | null {
  for (const candidate of BANGLA_FONT_CANDIDATES) {
    try {
      // PDFKit subsetting requires standalone .ttf/.otf files (not .ttc collections)
      if (candidate.toLowerCase().endsWith('.ttc')) continue
      if (fs.existsSync(candidate)) return candidate
    } catch {
      // Ignore unreadable font path
    }
  }
  return null
}

function hasBanglaScript(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text)
}

export interface BuildPdfParams {
  title: string
  content: string
  contentType: string
  language: AiLanguage
  detailLevel: string
}

/**
 * Renders generated study notes, summaries, explanations, or quizzes into a PDF buffer.
 * Uses a Bengali-capable font automatically when Bangla script or language='bn' is detected.
 */
export async function buildStudyPdf(params: BuildPdfParams): Promise<Buffer> {
  const needsBanglaFont =
    params.language === 'bn' ||
    hasBanglaScript(params.title) ||
    hasBanglaScript(params.content)
  const banglaFont = needsBanglaFont ? findBanglaFontPath() : null

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      info: {
        Title: params.title,
        Author: 'Skill Bridge AI Study Assistant',
        Subject: `Private AI ${params.contentType}`,
      },
    })

    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const bodyFont = banglaFont ? 'BanglaBody' : 'Helvetica'
    const boldFont = banglaFont ? 'BanglaBody' : 'Helvetica-Bold'

    if (banglaFont) {
      doc.registerFont('BanglaBody', banglaFont)
    }

    // Header
    doc.font(boldFont).fontSize(20).fillColor('#111827').text(params.title)
    doc.moveDown(0.3)
    doc
      .font(bodyFont)
      .fontSize(9)
      .fillColor('#6B7280')
      .text(
        `Skill Bridge — Private AI Study Material  |  Type: ${params.contentType}  |  Language: ${params.language.toUpperCase()}  |  Detail: ${params.detailLevel}  |  Generated: ${new Date().toISOString().slice(0, 10)}`,
      )
    doc.moveDown(0.5)
    doc
      .moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .strokeColor('#E5E7EB')
      .lineWidth(1)
      .stroke()
    doc.moveDown(0.8)

    if (needsBanglaFont && !banglaFont) {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#B45309')
        .text(
          'Note: No Bangla TTF font was found on the server. Set BANGLA_FONT_PATH in server/.env for full Bengali glyph rendering.',
        )
      doc.moveDown(0.5)
    }

    // Body lines with simple markdown heading/bullet styling
    doc.fillColor('#1F2937')
    const lines = params.content.split(/\r?\n/)
    for (const rawLine of lines) {
      const line = rawLine.trimEnd()
      if (!line.trim()) {
        doc.moveDown(0.35)
        continue
      }

      if (line.startsWith('### ')) {
        doc.moveDown(0.3)
        doc.font(boldFont).fontSize(12).fillColor('#1F2937').text(line.slice(4))
        doc.moveDown(0.15)
      } else if (line.startsWith('## ')) {
        doc.moveDown(0.45)
        doc.font(boldFont).fontSize(14).fillColor('#111827').text(line.slice(3))
        doc.moveDown(0.2)
      } else if (line.startsWith('# ')) {
        doc.moveDown(0.5)
        doc.font(boldFont).fontSize(16).fillColor('#111827').text(line.slice(2))
        doc.moveDown(0.25)
      } else if (/^[-*•]\s+/.test(line.trim())) {
        const text = line.trim().replace(/^[-*•]\s+/, '• ')
        doc.font(bodyFont).fontSize(11).fillColor('#1F2937').text(text, {
          indent: 14,
          lineGap: 3,
        })
      } else {
        doc
          .font(bodyFont)
          .fontSize(11)
          .fillColor('#1F2937')
          .text(line.replace(/\*\*/g, ''), { lineGap: 3 })
      }
    }

    doc.end()
  })
}
