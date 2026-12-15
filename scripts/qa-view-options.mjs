/**
 * Scene QA for the selected-structure view.
 * Phone 430×932 and desktop 1440×900. Does not write into qa/.
 *
 *   npm run dev
 *   node scripts/qa-view-options.mjs
 */
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome-stable'
const PORT = 9334
const OUT = process.env.QA_OUT ?? '/opt/cursor/artifacts'
const BASE = process.env.QA_URL ?? 'http://127.0.0.1:5173'

const failures = []

function fail(name, detail) {
  failures.push(`${name}: ${detail}`)
  console.error('FAIL', name, detail)
}

function launchChrome() {
  return spawn(
    CHROME,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      `--remote-debugging-port=${PORT}`,
      '--user-data-dir=/tmp/chrome-qa-view-options',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
}

async function waitForChrome() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (res.ok) return
    } catch {
      /* retry */
    }
    await delay(200)
  }
  throw new Error('Chrome did not open a debugging port')
}

class Cdp {
  constructor(ws) {
    this.ws = ws
    this.next = 1
    this.pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(JSON.stringify(msg.error)))
        else resolve(msg.result)
      }
    })
  }

  send(method, params = {}) {
    const id = this.next++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluate(expression, awaitPromise = false) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      timeout: 180000,
    })
    if (result.exceptionDetails) {
      const desc = result.exceptionDetails.exception?.description ?? JSON.stringify(result.exceptionDetails)
      throw new Error(desc)
    }
    return result.result?.value
  }
}

async function connectPage() {
  let created = null
  for (const method of ['PUT', 'GET']) {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (res.ok) {
      created = await res.json()
      break
    }
  }
  if (!created?.webSocketDebuggerUrl) {
    const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json())
    created = list.find((t) => t.type === 'page') ?? list[0]
  }
  const ws = new WebSocket(created.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve)
    ws.addEventListener('error', () => reject(new Error('debugger socket failed')))
  })
  const cdp = new Cdp(ws)
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  return { cdp, ws }
}

async function setViewport(cdp, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  })
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 })
}

async function openApp(cdp, touch) {
  const url = `${BASE}/?qa=shot${touch ? '&touch=1' : ''}`
  await cdp.send('Page.navigate', { url })
  const deadline = Date.now() + 180000
  while (Date.now() < deadline) {
    const ready = await cdp.evaluate(`Boolean(window.__anatomyQA)`)
    if (ready) return
    await delay(400)
  }
  throw new Error('app did not become ready')
}

async function shot(cdp, name) {
  await mkdir(OUT, { recursive: true })
  const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
  const file = `${OUT}/${name}.png`
  await writeFile(file, Buffer.from(png.data, 'base64'))
  console.log('shot', file)
  return file
}

function tally(samples) {
  const counts = { violet: 0, teal: 0, red: 0, other: 0, n: samples?.length ?? 0 }
  let r = 0
  let g = 0
  let b = 0
  for (const p of samples ?? []) {
    r += p.r
    g += p.g
    b += p.b
    if (p.b > p.r + 8 && p.b >= p.g - 8 && p.b > 40) counts.violet += 1
    else if (p.g > p.r + 8 && p.b > p.r - 8 && p.g > 40) counts.teal += 1
    else if (p.r > p.g + 12 && p.r > p.b + 12 && p.r > 40) counts.red += 1
    else counts.other += 1
  }
  const n = Math.max(counts.n, 1)
  counts.avg = { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) }
  return counts
}

async function showMuscle(cdp) {
  await cdp.evaluate(`window.__anatomyQA.showView('muscles', 'supraspinatus', 'l')`, true)
  await cdp.evaluate(`window.__anatomyQA.awaitPose()`, true)
  await delay(250)
}

async function checkLabels(cdp, label) {
  const boxes = await cdp.evaluate(`window.__anatomyQA.labelBoxes()`)
  console.log(label, 'labels', JSON.stringify(boxes))
  if (!boxes.pins?.length) fail(label, 'no origin or insertion labels')
  const kinds = new Set(boxes.pins?.map((pin) => pin.kind))
  if (!kinds.has('origin') || !kinds.has('insertion')) fail(label, `missing a label kind ${JSON.stringify(kinds)}`)
  if (boxes.clipped?.length) fail(label, `clipped ${boxes.clipped.join(', ')}`)
  if (boxes.overlaps?.length) fail(label, `overlap ${boxes.overlaps.join(', ')}`)
  if (boxes.covered?.length) fail(label, `under the sheet ${boxes.covered.join(', ')}`)
  const films = await cdp.evaluate(`window.__anatomyQA.filmRects()`)
  for (const pin of boxes.pins ?? []) {
    for (const film of films ?? []) {
      if (film.kind !== pin.kind) continue
      const overlapX = Math.min(pin.right, film.right) - Math.max(pin.left, film.left)
      const overlapY = Math.min(pin.bottom, film.bottom) - Math.max(pin.top, film.top)
      if (overlapX > 2 && overlapY > 2) {
        fail(label, `${pin.kind} label covers its patch (${overlapX}×${overlapY})`)
      }
    }
  }
  const origin = boxes.pins?.find((pin) => pin.kind === 'origin')
  const insertion = boxes.pins?.find((pin) => pin.kind === 'insertion')
  if (origin && !origin.bg.includes('126, 123, 255')) fail(label, `origin pill ${origin.bg}`)
  if (insertion && !insertion.bg.includes('110, 208, 198')) fail(label, `insertion pill ${insertion.bg}`)
  return boxes
}

async function checkSolidMuscle(cdp, label, { onTop }) {
  const paint = await cdp.evaluate(`window.__anatomyQA.selectionReport()`)
  console.log(label, 'paint', JSON.stringify(paint))
  if (paint.look !== 'solid') fail(label, `look ${paint.look}`)
  const muscle = paint.muscles?.find((row) => row.name === 'supra_l')
  if (!muscle) fail(label, 'supra_l missing')
  else if (paint.hide?.pressed) {
    if (muscle.visible) fail(label, 'hidden muscle is still visible')
  } else {
    if (!muscle.visible) fail(label, 'muscle hidden')
    if (muscle.opacity !== 1 || muscle.transparent) fail(label, `muscle not solid ${JSON.stringify(muscle)}`)
    if (muscle.color !== 'c45a5e') fail(label, `muscle color ${muscle.color}`)
  }
  const origin = paint.origins?.find((row) => row.name === 'origin_supraspinatus_l')
  const insertion = paint.origins?.find((row) => row.name === 'insertion_supraspinatus_l')
  for (const film of [origin, insertion]) {
    if (!film?.visible) fail(label, `film missing ${film?.name ?? 'unknown'}`)
  }
  if (origin && origin.color !== '7e7bff') fail(label, `origin color ${origin.color}`)
  if (insertion && insertion.color !== '6ed0c6') fail(label, `insertion color ${insertion.color}`)
  if (onTop) {
    if (origin?.depthTest !== false || insertion?.depthTest !== false) fail(label, 'films are not drawn over the muscle')
    if ((origin?.renderOrder ?? 0) < 40) fail(label, `origin render order ${origin?.renderOrder}`)
  }
  const others = (paint.origins ?? []).filter((row) => row.visible && !/supraspinatus/.test(row.name))
  if (others.length) fail(label, `other films visible ${others.map((row) => row.name).join(', ')}`)
  return paint
}

async function main() {
  const chrome = launchChrome()
  let ws = null
  try {
    await waitForChrome()
    const page = await connectPage()
    const cdp = page.cdp
    ws = page.ws

    await setViewport(cdp, 430, 932, true)
    await openApp(cdp, true)
    await showMuscle(cdp)
    await checkSolidMuscle(cdp, 'phone focus', { onTop: true })
    await checkLabels(cdp, 'phone focus')
    const options = await cdp.evaluate(`(() => {
      const row = document.querySelector('#view-options')
      const panel = document.querySelector('#view-panel')
      const buttons = [...row.querySelectorAll('button')].map((btn) => {
        const box = btn.getBoundingClientRect()
        return { text: btn.textContent.trim(), h: Math.round(box.height), hidden: btn.hidden, pressed: btn.getAttribute('aria-pressed') }
      })
      const rowBox = row.getBoundingClientRect()
      const panelBox = panel.getBoundingClientRect()
      return {
        buttons,
        rowTop: Math.round(rowBox.top),
        panelTop: Math.round(panelBox.top),
        focus: buttons.find((btn) => btn.text === 'Focus'),
      }
    })()`)
    console.log('phone options', JSON.stringify(options))
    if (options.rowTop < options.panelTop - 2) fail('phone options', 'options sit on the model, outside the sheet')
    for (const btn of options.buttons) {
      if (!btn.hidden && btn.h < 44) fail('phone options', `${btn.text} is ${btn.h}px`)
    }
    if (options.focus?.pressed !== 'true') fail('phone options', 'Focus starts off')
    const pixels = await cdp.evaluate(
      `window.__anatomyQA.sampleMeshes(['supra_l', 'origin_supraspinatus_l', 'insertion_supraspinatus_l'])`,
    )
    const musclePx = tally(pixels.supra_l)
    const originPx = tally(pixels.origin_supraspinatus_l)
    const insertionPx = tally(pixels.insertion_supraspinatus_l)
    console.log('phone pixels', JSON.stringify({ musclePx, originPx, insertionPx }))
    if (musclePx.red < 1) fail('phone pixels', `muscle is not red ${JSON.stringify(musclePx)}`)
    if (originPx.violet < 1) fail('phone pixels', `origin is not violet on top ${JSON.stringify(originPx)}`)
    if (insertionPx.teal < 2) {
      fail('phone pixels', `insertion is not teal on top ${JSON.stringify(insertionPx)}`)
    }
    await shot(cdp, 'view-phone-supraspinatus')

    await cdp.evaluate(`window.__anatomyQA.collapseViewSheet()`)
    await cdp.evaluate(`window.__anatomyQA.awaitPose()`, true)
    await delay(300)
    await checkLabels(cdp, 'phone collapsed')
    await shot(cdp, 'view-phone-supraspinatus-model')

    await cdp.evaluate(`window.__anatomyQA.expandViewSheet()`)
    await cdp.evaluate(`window.__anatomyQA.awaitPose()`, true)
    await delay(200)
    const focusFrame = await cdp.evaluate(`window.__anatomyQA.report()`)
    await cdp.evaluate(`window.__anatomyQA.setViewOptions({ mode: 'isolate' })`, true)
    await delay(200)
    const isolated = await cdp.evaluate(`(() => ({
      muscles: window.__anatomyQA.visibleKinds('muscle'),
      bones: window.__anatomyQA.visibleKinds('bone'),
      origins: window.__anatomyQA.visibleOrigins(),
    }))()`)
    console.log('isolate', JSON.stringify({
      muscles: isolated.muscles,
      origins: isolated.origins,
      bones: isolated.bones.filter((name) => /scapula|humerus|femur|rib_l5/.test(name)),
    }))
    if (!isolated.muscles.includes('supra_l')) fail('isolate', 'supraspinatus hidden')
    if (isolated.muscles.some((name) => name !== 'supra_l')) fail('isolate', `extra muscles ${isolated.muscles.join(', ')}`)
    if (!isolated.bones.includes('scapula_l') || !isolated.bones.includes('humerus_l')) fail('isolate', 'attachment bones missing')
    if (isolated.bones.includes('femur_l') || isolated.bones.includes('rib_l5')) fail('isolate', 'unrelated bones still shown')
    if (!isolated.origins.includes('origin_supraspinatus_l') || !isolated.origins.includes('insertion_supraspinatus_l')) {
      fail('isolate', `films ${isolated.origins.join(', ')}`)
    }
    const isoFrame = await cdp.evaluate(`window.__anatomyQA.report()`)
    console.log('frame distance', focusFrame.distance, '->', isoFrame.distance)
    if (isoFrame.distance > focusFrame.distance * 1.45) {
      fail('isolate', `zoomed out to the whole bone (${focusFrame.distance} -> ${isoFrame.distance})`)
    }
    await checkLabels(cdp, 'phone isolate')
    await shot(cdp, 'view-phone-isolate')

    await cdp.evaluate(`window.__anatomyQA.setViewOptions({ hide: true })`, true)
    await delay(200)
    const hidden = await checkSolidMuscle(cdp, 'phone hide', { onTop: false })
    const hiddenOrigin = hidden.origins?.find((row) => row.name === 'origin_supraspinatus_l')
    if (hiddenOrigin && hiddenOrigin.depthTest !== true) fail('phone hide', 'film still ignores depth')
    if (hidden.hide?.text !== 'Show') fail('phone hide', `button says ${hidden.hide?.text}`)
    await shot(cdp, 'view-phone-hide')

    await cdp.evaluate(`window.__anatomyQA.setViewOptions({ hide: false, attachments: false, mode: 'focus' })`, true)
    await delay(200)
    const off = await cdp.evaluate(`window.__anatomyQA.selectionReport()`)
    const offLabels = await cdp.evaluate(`window.__anatomyQA.labelBoxes()`)
    if (off.origins?.some((row) => row.visible)) fail('attachments off', 'a film is still visible')
    if (offLabels.pins?.length) fail('attachments off', 'labels still showing')
    const offMuscle = off.muscles?.find((row) => row.name === 'supra_l')
    if (!offMuscle?.visible || offMuscle.opacity !== 1) fail('attachments off', 'muscle did not come back solid')
    await shot(cdp, 'view-phone-attachments-off')

    const back = await cdp.evaluate(`window.__anatomyQA.setViewOptions({ attachments: true })`, true)
    await cdp.evaluate(`window.__anatomyQA.awaitPose()`, true)
    await delay(200)
    console.log('attachments on paint', JSON.stringify({
      show: back.showAttachments,
      origins: (back.origins ?? []).map((row) => `${row.name}:${row.visible}`),
    }))
    await checkLabels(cdp, 'phone attachments on')

    await cdp.evaluate(`window.__anatomyQA.showView('attachments', 'gluteus_maximus', 'l')`, true)
    await delay(250)
    const one = await cdp.evaluate(`(() => ({
      name: document.querySelector('#view-name').textContent.trim(),
      kind: document.querySelector('#view-kind').textContent.trim(),
      origins: window.__anatomyQA.visibleOrigins(),
    }))()`)
    console.log('one attachment', one.kind, one.name, 'films', one.origins.length)
    if (one.kind !== 'Origin') fail('one attachment', `kind ${one.kind}`)
    if (!/gluteus maximus/i.test(one.name)) fail('one attachment', one.name)
    if (!one.origins.includes('origin_glut_max_l')) fail('one attachment', 'selected hip film missing')
    if (!one.origins.includes('origin_glut_med_l')) fail('hip browse', 'other hip films hidden')
    await shot(cdp, 'view-phone-hip-attachment')

    await setViewport(cdp, 1440, 900, false)
    await delay(400)
    await openApp(cdp, false)
    await showMuscle(cdp)
    await checkSolidMuscle(cdp, 'desktop focus', { onTop: true })
    await checkLabels(cdp, 'desktop focus')
    const dimmed = await cdp.evaluate(`(() => {
      const names = ['trap_desc_l', 'lat_l', 'infra_l'].filter((name) => window.__anatomyQA.visibleKinds('muscle').includes(name))
      const samples = window.__anatomyQA.sampleMeshes(['supra_l', ...names])
      const bright = (rows) => {
        if (!rows?.length) return null
        const sum = rows.reduce((acc, px) => acc + px.r + px.g + px.b, 0)
        return Math.round(sum / rows.length)
      }
      return { names, selected: bright(samples.supra_l), context: names.map((name) => ({ name, bright: bright(samples[name]) })) }
    })()`)
    console.log('desktop dim', JSON.stringify(dimmed))
    if (dimmed.selected == null) fail('desktop focus', 'selected muscle has no pixels')
    for (const row of dimmed.context) {
      if (row.bright == null) continue
      if (row.bright > dimmed.selected * 0.72) {
        fail('desktop focus', `${row.name} is as bright as the selection (${row.bright} vs ${dimmed.selected})`)
      }
    }
    const desk = await cdp.evaluate(`(() => {
      const row = document.querySelector('#view-options').getBoundingClientRect()
      const panel = document.querySelector('#view-panel').getBoundingClientRect()
      const canvas = document.querySelector('#main-canvas').getBoundingClientRect()
      return {
        rowLeft: Math.round(row.left),
        panelLeft: Math.round(panel.left),
        canvasRight: Math.round(canvas.right),
      }
    })()`)
    if (desk.rowLeft < desk.panelLeft - 2) fail('desktop options', 'options cover the model')
    await shot(cdp, 'view-desktop-supraspinatus')
    await cdp.evaluate(`window.__anatomyQA.setViewOptions({ mode: 'full' })`, true)
    await delay(200)
    const full = await cdp.evaluate(`(() => {
      const names = window.__anatomyQA.visibleKinds('muscle')
      const trap = names.find((name) => name.startsWith('trap_'))
      return { count: names.length, trap }
    })()`)
    console.log('full context muscles', full.count)
    if (full.count < 10) fail('full context', `only ${full.count} muscles`)
    await shot(cdp, 'view-desktop-full')

    const filters = await cdp.evaluate(`window.__anatomyQA.setViewDisplay({
      subjectFilter: 'bones',
      muscleLayer: 'deep',
      cartilageVisible: false,
      tissueVisible: false,
    })`)
    if (filters.subjectFilter !== 'bones' || filters.muscleLayer !== 'deep') fail('filters', JSON.stringify(filters))
    if (filters.cartilageVisible !== false || filters.tissueVisible !== false) fail('filters', JSON.stringify(filters))
    const bonesOnly = await cdp.evaluate(`window.__anatomyQA.visibleKinds('muscle').length`)
    if (bonesOnly !== 0) fail('bones filter', `${bonesOnly} muscles still visible`)
    await cdp.evaluate(`window.__anatomyQA.setViewDisplay({
      subjectFilter: 'attachments',
      muscleLayer: 'all',
      cartilageVisible: true,
      tissueVisible: true,
    })`)
    await cdp.evaluate(`window.__anatomyQA.showView('attachments', 'browse-lateral')`, true)
    await delay(300)
    const browse = await cdp.evaluate(`window.__anatomyQA.visibleOrigins()`)
    if (!browse.includes('origin_glut_max_l') || !browse.includes('origin_iliacus_l')) {
      fail('hip browse', browse.filter((name) => name.includes('glut') || name.includes('iliacus')).join(', '))
    }
    await shot(cdp, 'view-desktop-hip-browse')

    if (failures.length) {
      console.error(`\n${failures.length} failed`)
      for (const line of failures) console.error(line)
      process.exit(1)
    }
    console.log('view options scene QA passed')
  } finally {
    try {
      ws?.close()
    } catch {
      /* already closed */
    }
    chrome.kill()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
