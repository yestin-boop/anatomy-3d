import type { AnatomicalView } from './anatomicalViews'
import { viewForTissueId } from './anatomicalViews'
import { attachmentAnswerMode, type AttachmentPrompt } from './hipAttachments'
import { TISSUE, type TissueItem, type TissueRegion } from './tissue'
import { getTissueView } from './viewInfo'

/**
 * Packed ligaments for the See it / Hint / Memory drill.
 * Tendons and fascia stay in View. Names and meanings come from the
 * tissue catalog and the existing View card. Nothing new is invented.
 * Official names longer than the bone-drill type-it band are tap choices.
 */

export type LigamentQuizItem = {
  id: string
  displayName: string
  hint: string
  meshNames: readonly string[]
  region: TissueRegion
  aliases: readonly string[]
  view: AnatomicalView
  prompt: AttachmentPrompt
}

const ATTRIBUTION = /mesh is from|CC BY|already seated|seated with|seated on|the mesh|this skeleton|this pack|not in this/i

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function nameWords(displayName: string): string[] {
  return displayName
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 5)
}

function namesLigament(line: string, words: string[]): boolean {
  if (words.length === 0) return false
  const text = line.toLowerCase()
  return words.every((word) => text.includes(word))
}

/**
 * First sentence of the View card that is not a source credit.
 * When that sentence contains the official name and a later sentence
 * already describes the ligament without naming it, use the later one
 * so a first-letter hint does not give the answer away.
 */
export function ligamentMeaning(id: string, displayName = ''): string {
  const info = getTissueView(id)
  const blocks = [info?.description, info?.attachments, info?.features].filter(
    (part): part is string => Boolean(part && part.trim()),
  )
  const all = blocks.flatMap(sentences)
  const usable = all.filter((line) => !ATTRIBUTION.test(line))
  const first = (usable[0] ?? all[0] ?? '').trim()
  const words = nameWords(displayName)
  if (!first || !namesLigament(first, words)) return first
  const descriptive = [info?.description, info?.features]
    .filter((part): part is string => Boolean(part && part.trim()))
    .flatMap(sentences)
    .filter((line) => !ATTRIBUTION.test(line))
  const unnamed =
    descriptive.find((line) => !namesLigament(line, words)) ??
    usable.find((line) => !namesLigament(line, words))
  return (unnamed ?? first).trim()
}

function hashId(id: string): number {
  let seed = 2166136261
  for (let i = 0; i < id.length; i++) {
    seed ^= id.charCodeAt(i)
    seed = Math.imul(seed, 16777619)
  }
  return seed >>> 0
}

function distractors(item: TissueItem, all: TissueItem[]): string[] {
  const same = all.filter((row) => row.id !== item.id && row.region === item.region).map((row) => row.displayName)
  const rest = all.filter((row) => row.id !== item.id && row.region !== item.region).map((row) => row.displayName)
  const pool = [...same, ...rest]
  if (pool.length === 0) return []
  const start = hashId(item.id) % pool.length
  const out: string[] = []
  for (let i = 0; i < pool.length && out.length < 2; i++) {
    const name = pool[(start + i) % pool.length]!
    if (name !== item.displayName && !out.includes(name)) out.push(name)
  }
  return out
}

function ligamentPrompt(item: TissueItem, all: TissueItem[], hint: string): AttachmentPrompt {
  const official = item.displayName
  if (attachmentAnswerMode(official) === 'type') {
    return { ask: 'ligament', official, aliases: item.aliases, hint }
  }
  const choices = [official, ...distractors(item, all)]
  if (!choices.includes(official) || choices.length < 2) {
    throw new Error(`tap-only prompt is missing choices: ${official}`)
  }
  return { ask: 'ligament', official, aliases: item.aliases, hint, choices }
}

export function packedLigaments(): TissueItem[] {
  return TISSUE.filter((row) => row.kind === 'ligament')
}

export function ligamentQuizItems(): LigamentQuizItem[] {
  const all = packedLigaments()
  return all.map((row) => {
    const hint = ligamentMeaning(row.id, row.displayName)
    return {
      id: row.id,
      displayName: row.displayName,
      hint,
      meshNames: row.meshNames,
      region: row.region,
      aliases: row.aliases,
      view: viewForTissueId(row.id),
      prompt: ligamentPrompt(row, all, hint),
    }
  })
}

export function ligamentQuizById(id: string): LigamentQuizItem | undefined {
  return ligamentQuizItems().find((row) => row.id === id)
}
