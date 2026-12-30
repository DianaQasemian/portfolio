import type { Plugin } from 'vite'
import {
  resumeProfile as profile, experiences, projects, moreProjectsNote,
  skillGroups, education, languages,
} from '../src/data/resume-content.ts'

// Standard PDF fonts keep generation portable: no browser or font download in CI.
const widths = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584]
const ascii = (text: string) => text
  .replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019]/g, "'")
  .replace(/[\u201c\u201d]/g, '"').replace(/[\u00b7\u2022]/g, '|')
  .replace(/[^\x20-\x7e]/g, '?')
const escape = (text: string) => text.replace(/([\\()])/g, '\\$1')
const measure = (text: string, size: number) => [...text].reduce(
  (sum, char) => sum + (widths[char.charCodeAt(0) - 32] ?? 556) * size / 1000, 0,
)

export function generateResumePdf(): Buffer {
  const pages: string[][] = [[]]
  let y = 792
  const page = () => pages[pages.length - 1]!
  function space(height: number) {
    if (y - height < 48) { pages.push([]); y = 792 }
  }
  function text(value: string, size = 10, bold = false) {
    // Measure against the wider of regular/bold Helvetica with a safety margin.
    const words = ascii(value).split(/\s+/)
    const lines: string[] = []
    let line = ''
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (line && measure(next, size) > 445) { lines.push(line); line = word }
      else line = next
    }
    if (line) lines.push(line)
    for (const row of lines) {
      space(size * 1.45)
      page().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf 0.12 0.16 0.22 rg 1 0 0 1 48 ${y} Tm (${escape(row)}) Tj ET`)
      y -= size * 1.45
    }
  }
  function heading(value: string) {
    space(65)
    y -= 12
    text(value.toUpperCase(), 11, true)
    page().push(`0.75 0.79 0.83 RG 0.5 w 48 ${y + 3} m 547 ${y + 3} l S`)
    y -= 7
  }
  text(`${profile.name} (${profile.alternateName})`, 22, true)
  text(`${profile.title} | ${profile.coreStack.join(', ')}`, 11)
  text(`${profile.location} | ${profile.phone} | ${profile.email}`, 9)
  text(profile.githubUrl, 9)
  text(profile.linkedinUrl, 9)
  heading('Profile')
  text(profile.summary)
  heading('Experience')
  for (const item of experiences) {
    space(80)
    text(`${item.role} | ${item.organization}${item.organizationQualifier ? ` (${item.organizationQualifier})` : ''}`, 11, true)
    text(`${item.period}${item.location ? ` | ${item.location}` : ''}`, 9)
    if (item.organizationUrl) text(item.organizationUrl, 9)
    for (const bullet of item.bullets) text(`- ${bullet}`)
    y -= 7
  }
  heading('Projects')
  for (const item of projects) {
    space(90)
    text(item.title, 11, true)
    text(item.description)
    text(item.tags.join(' | '), 9)
    if (item.url) text(item.url, 9)
    y -= 7
  }
  text(`${moreProjectsNote.prefix}: ${moreProjectsNote.url}`, 9)
  heading('Skills')
  for (const group of skillGroups) text(`${group.category}: ${group.items.join(', ')}`)
  heading('Education')
  text(education.degree, 11, true)
  text(`${education.institution} | ${education.period}`)
  heading('Languages')
  text(languages.map(item => `${item.name}: ${item.level}`).join(' | '))

  const objects: string[] = []
  const add = (value: string) => { objects.push(value); return objects.length }
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add('')
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
  const pageIds = pages.map((commands, index) => {
    commands.push(`BT /F1 8 Tf 0.4 0.4 0.4 rg 1 0 0 1 48 28 Tm (${escape(profile.name)} | ${index + 1} / ${pages.length}) Tj ET`)
    const stream = commands.join('\n')
    const content = add(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`)
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${content} 0 R >>`)
  })
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] >>`
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf))
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf)
}

export function resumePdf(): Plugin {
  const moduleId = 'virtual:resume-pdf'
  let reference: string
  let base = '/'
  return {
    name: 'resume-pdf',
    configResolved(config) { base = config.base },
    resolveId(id) { if (id === moduleId) return `\0${moduleId}` },
    buildStart() {
      if (this.environment.config.command === 'build') {
        reference = this.emitFile({ type: 'asset', name: 'Diana-Qasemian-Resume.pdf', source: generateResumePdf() })
      }
    },
    load(id) {
      if (id !== `\0${moduleId}`) return
      return reference
        ? `export default import.meta.ROLLUP_FILE_URL_${reference}`
        : `export default ${JSON.stringify(`${base}__resume.pdf`)}`
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== '/__resume.pdf') return next()
        response.setHeader('Content-Type', 'application/pdf')
        response.setHeader('Content-Disposition', 'inline; filename="Diana-Qasemian-Resume.pdf"')
        response.setHeader('Cache-Control', 'no-store')
        response.end(generateResumePdf())
      })
    },
  }
}
