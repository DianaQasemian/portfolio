import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateResumePdf } from './resume-pdf.ts'
import { projects, resumeProfile } from '../src/data/resume-content.ts'

test('generates a deterministic PDF with the current resume content and valid offsets', () => {
  const buffer = generateResumePdf()
  assert.deepEqual(buffer, generateResumePdf())
  const pdf = buffer.toString()
  assert.ok(pdf.startsWith('%PDF-1.4'))
  for (const value of [resumeProfile.name, ...projects.map(project => project.title.replace('·', '|'))]) {
    assert.ok(pdf.includes(value), `Missing resume content: ${value}`)
  }
  const xref = Number(/startxref\n(\d+)/.exec(pdf)?.[1])
  assert.equal(buffer.subarray(xref, xref + 4).toString(), 'xref')
  for (const match of pdf.matchAll(/^(\d{10}) 00000 n /gm)) {
    assert.match(buffer.subarray(Number(match[1])).toString(), /^\d+ 0 obj\n/)
  }
})

test('new website data appears in the next PDF and changes its content hash', () => {
  const before = generateResumePdf()
  projects.push({ title: 'Resume update verification', description: 'Latest shared resume data.', tags: ['React'] })
  try {
    const updated = generateResumePdf()
    assert.notDeepEqual(updated, before)
    assert.ok(updated.toString().includes('Resume update verification'))
    assert.ok(updated.toString().includes('Latest shared resume data.'))
  } finally {
    projects.pop()
  }
})
