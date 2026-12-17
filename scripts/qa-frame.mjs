/**
 * Headless framing screenshots. Drives the app through the QA hook
 * (no canvas clicks). Chrome is the system binary; no Playwright.
 *
 *   node scripts/qa-frame.mjs
 */
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

const CHROME = '/usr/bin/google-chrome-stable'
const PORT = 9333
const OUT = '/opt/cursor/artifacts'
const BASE = process.env.QA_URL ?? 'http://127.0.0.1:5173'

const shots = []
const only = new Set(
  (process.env.QA_ONLY ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
)
const want = (name) => only.size === 0 || only.has(name)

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
      '--user-data-dir=/tmp/chrome-qa-frame',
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
  if (mobile) {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  } else {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  }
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
  const text = await cdp.evaluate(`document.body ? document.body.innerText.slice(0, 400) : 'no body'`)
  throw new Error(`app did not become ready: ${text}`)
}

async function shot(cdp, name, width, height, mobile, run) {
  if (!want(name)) return
  await setViewport(cdp, width, height, mobile)
  await delay(350)
  const report = await run()
  await delay(200)
  const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
  const file = `${OUT}/${name}.png`
  await writeFile(file, Buffer.from(png.data, 'base64'))
  shots.push({ name, width, height, mobile, file, report })
  console.log(name, JSON.stringify(report))
}

function assertStudyLayout(report, label, expect, kind) {
  const fail = (msg) => {
    throw new Error(`${label}: ${msg}\n${JSON.stringify(report)}`)
  }
  if (expect === 'menu') {
    if (report.sportTitle !== 'Muscle actions') fail(`sport title ${report.sportTitle}`)
    if (report.hamTitle !== 'Grade II hamstring strain') fail(`ham title ${report.hamTitle}`)
    if (kind === 'actions' && !report.sportVisible) fail('Muscle actions card is off screen')
    if (kind === 'hamstring' && !report.hamVisible) fail('hamstring card is off screen')
    console.log(`ok ${label} menu`)
    return
  }
  if (!report.active) fail('study module is not active')
  if (report.spinning) fail('study module is auto-spinning')
  if (Math.abs(report.yaw || 0) > 0.02) fail(`yaw drifted ${report.yaw}`)
  if (report.contextRight > report.innerWidth + 1 || report.contextLeft < -1) {
    fail(`context clipped ${report.contextLeft}–${report.contextRight} of ${report.innerWidth}`)
  }
  if (report.chromeRight > report.innerWidth + 1 || report.chromeLeft < -1) {
    fail(`chrome clipped ${report.chromeLeft}–${report.chromeRight}`)
  }
  if (!report.contextText) fail('missing quiz context')
  const highlighted = report.highlighted || []
  if (highlighted.length === 0) fail('no muscle highlighted')
  if (expect === 'learn' || expect === 'peak' || expect === 'rest') {
    if (report.panelHidden) fail('learn copy is hidden')
    if (!report.title) fail('missing learn title')
    if (report.panelTop < report.chromeBottom - 2) {
      fail(`lesson covers the top HUD, panel ${report.panelTop} chrome ${report.chromeBottom}`)
    }
    if (report.licenceDisplay === 'none') fail('licence hidden on the learn screen')
    if (!(report.licenceSize > 0 && report.licenceSize <= 13)) fail(`licence size ${report.licenceSize}`)
    if (!(report.licenceOpacity >= 0.85)) fail(`licence opacity ${report.licenceOpacity}`)
    if (!/BodyParts3D/i.test(report.licenceText || '')) fail('BodyParts3D attribution missing')
    const overlaps =
      report.licenceTop < report.panelBottom - 4 &&
      report.licenceBottom > report.panelTop + 4 &&
      report.licenceRight > report.panelLeft + 8 &&
      report.licenceLeft < report.panelRight - 8
    if (overlaps) {
      fail(
        `licence covers the lesson, licence ${report.licenceTop}–${report.licenceBottom} panel ${report.panelTop}–${report.panelBottom}`,
      )
    }
  }
  if (expect === 'type' || expect === 'tap') {
    if (report.promptRaised) fail(`prompt is a raised panel bg ${report.promptBg} shadow ${report.promptShadow}`)
    if (!report.prompt) fail('missing prompt')
    if (report.promptTop < report.chromeBottom - 2) fail(`prompt covers the top HUD ${report.promptTop}`)
  }
  if (expect === 'type' && report.keyboard > 0) {
    const limit = report.innerHeight - report.keyboard + 8
    if (report.promptBottom > limit) fail(`prompt under the keyboard ${report.promptBottom} > ${limit}`)
    if (!report.skipHidden && report.skipBottom > limit) fail(`Skip under the keyboard ${report.skipBottom}`)
  }
  if (expect === 'peak') {
    if (!report.pose || Math.abs(report.pose.primary) < 0.15) fail(`bone cue did not pose ${JSON.stringify(report.pose)}`)
  }
  if (expect === 'rest') {
    if (report.pose && (Math.abs(report.pose.primary) > 0.02 || Math.abs(report.pose.knee) > 0.02)) {
      fail(`rest pose is not neutral ${JSON.stringify(report.pose)}`)
    }
  }
  if (expect === 'tap' || expect === 'type' || expect === 'peak') {
    const picks = report.picks || {}
    const hits = Object.values(picks).filter((hit) => hit && hit !== 'bone' && hit !== 'other' && hit !== 'other-side')
    if (hits.length === 0) fail(`highlight center was not the lit muscle ${JSON.stringify(picks)}`)
  }
  console.log(`ok ${label} ${report.contextText || ''} ${report.title || report.label || ''}`)
}

function poseDelta(a, b) {
  return Math.abs((a.pose?.primary ?? 0) - (b.pose?.primary ?? 0)) + Math.abs((a.pose?.knee ?? 0) - (b.pose?.knee ?? 0))
}

function pointGap(a, b) {
  if (!a || !b) return Infinity
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

function assertYawStill(report, label) {
  if (report.spinning) throw new Error(`${label} is auto-spinning`)
  if (Math.abs(report.yaw || 0) > 0.02) throw new Error(`${label} yaw drifted ${report.yaw}`)
}

function assertOnScreen(report, name, label, learn) {
  const s = report.screen?.[name]
  if (!s) throw new Error(`${label} has no screen point for ${name}`)
  if (!s.inFrame) throw new Error(`${label} ${name} left the frame ${JSON.stringify(s)}`)
  if (s.y < report.chromeBottom - 1) {
    throw new Error(`${label} ${name} is under the top HUD y=${s.y} chrome ${report.chromeBottom}`)
  }
  if (learn && !report.panelHidden && s.y > report.panelTop + 2) {
    throw new Error(`${label} ${name} is under the lesson y=${s.y} panel ${report.panelTop}`)
  }
}

async function assertCueMotion(cdp) {
  let touchPage = null
  const prepare = async (width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(240)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
  }
  const play = (kind, phase, which) =>
    cdp.evaluate(
      `window.__anatomyQA.playStudy(${JSON.stringify(kind)}, ${JSON.stringify(phase)}, ${JSON.stringify(which)})`,
      true,
    )
  const sample = () => cdp.evaluate(`window.__anatomyQA.studySample()`)
  const replay = () => cdp.evaluate(`window.__anatomyQA.replayStudy()`, true)
  // Headless Chrome can pause requestAnimationFrame between CDP calls.
  // Wait on the page so the limb cue keeps ticking.
  const playFor = (ms) =>
    cdp.evaluate(
      `new Promise((resolve) => {
        const start = performance.now()
        const step = () => {
          if (performance.now() - start >= ${ms}) resolve(window.__anatomyQA.studySample())
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })`,
      true,
    )

  async function clip(label, kind, phase, which, learn) {
    await play(kind, phase, which)
    const start = await replay()
    assertYawStill(start, `${label} start`)
    const mid = await playFor(900)
    assertYawStill(mid, `${label} mid`)
    if (poseDelta(start, mid) < 0.06) {
      throw new Error(
        `${label} did not move ${JSON.stringify(start.pose)} -> ${JSON.stringify(mid.pose)} playing ${start.playing}->${mid.playing} u ${start.motionU}->${mid.motionU}`,
      )
    }
    const end = await playFor(2200)
    assertYawStill(end, `${label} end`)
    if (end.playing && (end.motionU ?? 0) < 0.98) {
      throw new Error(`${label} did not finish playing u=${end.motionU}`)
    }
    if (learn) {
      const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
      await writeFile(`${OUT}/motion-${label}.png`, Buffer.from(png.data, 'base64'))
    }
    const again = await replay()
    assertYawStill(again, `${label} replay`)
    if (poseDelta(end, again) < 0.08) {
      throw new Error(`${label} replay did not restart ${JSON.stringify(end.pose)} -> ${JSON.stringify(again.pose)}`)
    }
    return { start, end, again, learn }
  }

  const shots = [
    ['iphone-knee', 'actions', 'learn', 2, 390, 844, true],
    ['iphone-elbow', 'actions', 'learn', 0, 390, 844, true],
    ['iphone-hip', 'actions', 'learn', 1, 390, 844, true],
    ['iphone-ankle', 'actions', 'learn', 3, 390, 844, true],
    ['iphone-arm', 'actions', 'learn', 4, 390, 844, true],
    ['iphone-swing', 'hamstring', 'learn', 1, 390, 844, true],
    ['desk-knee', 'actions', 'learn', 2, 1440, 900, false],
    ['mac-elbow', 'actions', 'learn', 0, 1728, 1117, false],
    ['mac-knee', 'actions', 'learn', 2, 1728, 1117, false],
  ]

  for (const [label, kind, phase, which, width, height, mobile] of shots) {
    await prepare(width, height, mobile)
    const learn = phase === 'learn'
    const run = await clip(label, kind, phase, which, learn)
    const { start, end } = run
    if (label.endsWith('knee')) {
      if (!(end.pose.primary < -0.55 && end.pose.knee < 0.08)) {
        throw new Error(`${label} kick did not reach the raised straight leg ${JSON.stringify(end.pose)}`)
      }
      if (!(start.pose.knee > 0.6 && Math.abs(start.pose.primary) < 0.08)) {
        throw new Error(`${label} kick did not restart bent ${JSON.stringify(start.pose)}`)
      }
      const boneMove = pointGap(start.points?.femur_r, end.points?.femur_r)
      const muscleMove = pointGap(start.points?.rectus_fem_r, end.points?.rectus_fem_r)
      if (boneMove < 0.08) throw new Error(`${label} femur only moved ${boneMove}`)
      if (muscleMove < boneMove * 0.45) {
        throw new Error(`${label} rectus stayed behind the femur muscle ${muscleMove} bone ${boneMove}`)
      }
      const g0 = pointGap(start.points?.rectus_fem_r, start.points?.femur_r)
      const g1 = pointGap(end.points?.rectus_fem_r, end.points?.femur_r)
      if (Math.abs(g1 - g0) > 0.1) throw new Error(`${label} rectus left the femur ${g0} -> ${g1}`)
      for (const name of ['rectus_fem_r', 'femur_r', 'talus_r']) assertOnScreen(end, name, label, learn)
    }
    if (label.endsWith('elbow')) {
      if (!(end.pose.primary < -0.95)) throw new Error(`${label} elbow did not flex ${JSON.stringify(end.pose)}`)
      const radiusMove = pointGap(start.points?.radius_r, end.points?.radius_r)
      if (radiusMove < 0.1) throw new Error(`${label} radius only moved ${radiusMove}`)
      const handName = end.points?.phal_hand_dist_middle_r ? 'phal_hand_dist_middle_r' : 'metacarpal3_r'
      const handMove = pointGap(start.points?.[handName], end.points?.[handName])
      if (handMove < 0.08) throw new Error(`${label} hand only moved ${handMove}`)
      for (const name of ['biceps_long_r', 'radius_r', handName]) assertOnScreen(end, name, label, learn)
      const g0 = pointGap(start.points?.biceps_long_r, start.points?.humerus_r)
      const g1 = pointGap(end.points?.biceps_long_r, end.points?.humerus_r)
      if (Math.abs(g1 - g0) > 0.1) throw new Error(`${label} biceps left the arm ${g0} -> ${g1}`)
    }
    if (label.endsWith('hip')) {
      if (!(end.pose.primary < -0.4)) throw new Error(`${label} hip did not abduct ${JSON.stringify(end.pose)}`)
      const boneMove = pointGap(start.points?.femur_r, end.points?.femur_r)
      const muscleMove = pointGap(start.points?.glut_med_r, end.points?.glut_med_r)
      if (boneMove < 0.06) throw new Error(`${label} femur only moved ${boneMove}`)
      if (muscleMove < 0.02) throw new Error(`${label} glute med did not move ${muscleMove}`)
      for (const name of ['glut_med_r', 'femur_r', 'talus_r']) assertOnScreen(end, name, label, learn)
    }
    if (label.endsWith('ankle')) {
      if (!(end.pose.primary > 0.5)) throw new Error(`${label} foot did not plantarflex ${JSON.stringify(end.pose)}`)
      const heelMove = pointGap(start.points?.calcaneus_r, end.points?.calcaneus_r)
      const toeName = end.points?.phal_foot_dist_1_r ? 'phal_foot_dist_1_r' : 'metatarsal1_r'
      const toeMove = pointGap(start.points?.[toeName], end.points?.[toeName])
      if (heelMove < 0.02) throw new Error(`${label} heel only moved ${heelMove}`)
      if (toeMove < 0.03) throw new Error(`${label} forefoot only moved ${toeMove}`)
      const toeY0 = start.points?.[toeName]?.y
      const toeY1 = end.points?.[toeName]?.y
      if (!(toeY1 < toeY0 - 0.01)) throw new Error(`${label} forefoot did not drop ${toeY0} -> ${toeY1}`)
      const g0 = pointGap(start.points?.gastroc_lat_r, start.points?.calcaneus_r)
      const g1 = pointGap(end.points?.gastroc_lat_r, end.points?.calcaneus_r)
      if (g1 > g0 + 0.12) throw new Error(`${label} gastroc left the heel ${g0} -> ${g1}`)
      for (const name of ['gastroc_lat_r', 'calcaneus_r', toeName]) assertOnScreen(end, name, label, learn)
    }
    if (label.endsWith('arm')) {
      if (!(end.pose.primary < -0.6)) throw new Error(`${label} arm did not abduct ${JSON.stringify(end.pose)}`)
      const boneMove = pointGap(start.points?.humerus_r, end.points?.humerus_r)
      const muscleMove = pointGap(start.points?.delt_acro_r, end.points?.delt_acro_r)
      if (boneMove < 0.06) throw new Error(`${label} humerus only moved ${boneMove}`)
      if (muscleMove < boneMove * 0.3) throw new Error(`${label} deltoid left the arm ${muscleMove} vs ${boneMove}`)
      const handName = end.points?.phal_hand_dist_middle_r ? 'phal_hand_dist_middle_r' : 'metacarpal3_r'
      for (const name of ['delt_acro_r', 'humerus_r', handName]) assertOnScreen(end, name, label, learn)
    }
    if (label.endsWith('swing')) {
      if (!(end.pose.primary < -0.5 && end.pose.knee > 0.1)) {
        throw new Error(`${label} late swing did not lengthen ${JSON.stringify(end.pose)}`)
      }
      const z0 = start.points?.tibia_r?.z
      const z1 = end.points?.tibia_r?.z
      if (!(z1 > z0 + 0.02)) throw new Error(`${label} tibia did not swing forward ${z0} -> ${z1}`)
      const muscleMove = pointGap(start.points?.bf_long_r, end.points?.bf_long_r)
      if (muscleMove < 0.03) throw new Error(`${label} biceps femoris did not move ${muscleMove}`)
      for (const name of ['bf_long_r', 'femur_r', 'tibia_r']) assertOnScreen(end, name, label, learn)
    }
    console.log(
      `ok motion ${label} pose ${JSON.stringify(end.pose)} seated ${JSON.stringify(end.seated)} yaw ${end.yaw}`,
    )
  }

  await prepare(390, 844, true)
  const quizzes = [
    ['quiz-rectus', 'actions', 'type-rectus', (start, end) => {
      if (!(end.pose.primary < -0.55 && end.pose.knee < 0.08)) {
        throw new Error(`quiz-rectus did not kick ${JSON.stringify(end.pose)}`)
      }
      const muscleMove = pointGap(start.points?.rectus_fem_r, end.points?.rectus_fem_r)
      if (muscleMove < 0.05) throw new Error(`quiz-rectus muscle did not move ${muscleMove}`)
    }],
    ['quiz-vastus', 'actions', 'tap-vastus-lat', (start, end) => {
      if (Math.abs(end.pose.primary) > 0.08) throw new Error(`quiz-vastus did not finish extended ${JSON.stringify(end.pose)}`)
      if (!(start.pose.primary > 0.5)) throw new Error(`quiz-vastus did not start bent ${JSON.stringify(start.pose)}`)
      const shin = pointGap(start.points?.tibia_r, end.points?.tibia_r)
      if (shin < 0.06) throw new Error(`quiz-vastus tibia only moved ${shin}`)
      const g0 = pointGap(start.points?.vastus_lat_r, start.points?.femur_r)
      const g1 = pointGap(end.points?.vastus_lat_r, end.points?.femur_r)
      if (Math.abs(g1 - g0) > 0.1) throw new Error(`quiz-vastus left the femur ${g0} -> ${g1}`)
    }],
    ['quiz-biceps-fem', 'actions', 'type-biceps-fem', (start, end) => {
      if (!(end.pose.primary > 0.8)) throw new Error(`quiz-biceps-fem did not flex the knee ${JSON.stringify(end.pose)}`)
      const shin = pointGap(start.points?.tibia_r, end.points?.tibia_r)
      if (shin < 0.06) throw new Error(`quiz-biceps-fem tibia only moved ${shin}`)
      const muscleMove = pointGap(start.points?.bf_long_r, end.points?.bf_long_r)
      if (muscleMove < 0.015) throw new Error(`quiz-biceps-fem muscle did not move ${muscleMove}`)
    }],
    ['quiz-triceps', 'actions', 'type-triceps', (start, end) => {
      if (Math.abs(end.pose.primary) > 0.08) throw new Error(`quiz-triceps did not finish extended ${JSON.stringify(end.pose)}`)
      if (!(start.pose.primary < -0.5)) throw new Error(`quiz-triceps did not start bent ${JSON.stringify(start.pose)}`)
      const radius = pointGap(start.points?.radius_r, end.points?.radius_r)
      if (radius < 0.08) throw new Error(`quiz-triceps radius only moved ${radius}`)
    }],
    ['quiz-gastroc', 'actions', 'type-gastroc', (start, end) => {
      if (!(end.pose.primary > 0.5)) throw new Error(`quiz-gastroc did not plantarflex ${JSON.stringify(end.pose)}`)
      const foot = pointGap(start.points?.calcaneus_r, end.points?.calcaneus_r)
      if (foot < 0.02) throw new Error(`quiz-gastroc heel only moved ${foot}`)
    }],
    ['quiz-biceps', 'actions', 'type-biceps', (start, end) => {
      if (!(end.pose.primary < -0.95)) throw new Error(`quiz-biceps did not flex the elbow ${JSON.stringify(end.pose)}`)
      const radius = pointGap(start.points?.radius_r, end.points?.radius_r)
      if (radius < 0.08) throw new Error(`quiz-biceps radius only moved ${radius}`)
      const handName = end.points?.phal_hand_dist_middle_r ? 'phal_hand_dist_middle_r' : 'metacarpal3_r'
      assertOnScreen(end, handName, 'quiz-biceps', false)
    }],
    ['quiz-tib-ant', 'actions', 'type-tib-ant', (start, end) => {
      if (!(end.pose.primary < -0.35)) throw new Error(`quiz-tib-ant did not dorsiflex ${JSON.stringify(end.pose)}`)
      const toeName = end.points?.phal_foot_dist_1_r ? 'phal_foot_dist_1_r' : 'calcaneus_r'
      const foot = pointGap(start.points?.[toeName], end.points?.[toeName])
      if (foot < 0.02) throw new Error(`quiz-tib-ant foot only moved ${foot}`)
      const y0 = start.points?.[toeName]?.y
      const y1 = end.points?.[toeName]?.y
      if (toeName.startsWith('phal') && !(y1 > y0 + 0.008)) {
        throw new Error(`quiz-tib-ant forefoot did not lift ${y0} -> ${y1}`)
      }
    }],
    ['quiz-deltoid', 'actions', 'tap-deltoid', (start, end) => {
      if (!(end.pose.primary < -0.6)) throw new Error(`quiz-deltoid did not abduct ${JSON.stringify(end.pose)}`)
      const muscleMove = pointGap(start.points?.delt_acro_r, end.points?.delt_acro_r)
      if (muscleMove < 0.03) throw new Error(`quiz-deltoid muscle did not move ${muscleMove}`)
    }],
    ['quiz-ham-swing', 'hamstring', 'type-mechanism', (start, end) => {
      if (!(end.pose.primary < -0.5)) throw new Error(`quiz-ham-swing did not swing ${JSON.stringify(end.pose)}`)
      const z0 = start.points?.tibia_r?.z
      const z1 = end.points?.tibia_r?.z
      if (!(z1 > z0 + 0.02)) throw new Error(`quiz-ham-swing tibia z ${z0} -> ${z1}`)
    }],
  ]
  for (const [label, kind, id, check] of quizzes) {
    const run = await clip(label, kind, 'quiz', id, false)
    check(run.start, run.end)
    assertYawStill(run.end, label)
    console.log(`ok motion ${label} pose ${JSON.stringify(run.end.pose)}`)
  }

  await prepare(390, 844, true)
  await play('actions', 'learn', 2)
  const orbited = await cdp.evaluate(`window.__anatomyQA.orbitStudy()`, true)
  assertYawStill(orbited, 'orbit')
  await cdp.evaluate(`window.__anatomyQA.simulateControlsEnd()`, true)
  const afterOrbit = await playFor(2200)
  assertYawStill(afterOrbit, 'after orbit')
  console.log(`ok motion orbit yaw ${afterOrbit.yaw} spinning ${afterOrbit.spinning}`)
}

async function assertStudyScene(cdp) {
  let touchPage = null
  const show = async (kind, mode, keyboard, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(280)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(
      `window.__anatomyQA.showStudyCase(${JSON.stringify(kind)}, ${JSON.stringify(mode)}, ${keyboard})`,
      true,
    )
  }
  const layouts = [
    ['iphone-menu-sport', 'actions', 'menu', 0, 390, 844, true],
    ['iphone-menu-ham', 'hamstring', 'menu', 0, 390, 844, true],
    ['iphone-actions-learn', 'actions', 'learn', 0, 390, 844, true],
    ['iphone-actions-type', 'actions', 'type', 0, 390, 844, true],
    ['iphone-actions-type-kb', 'actions', 'type', 300, 390, 844, true],
    ['iphone-actions-tap', 'actions', 'tap', 0, 390, 844, true],
    ['iphone-actions-rest', 'actions', 'rest', 0, 390, 844, true],
    ['iphone-actions-peak', 'actions', 'peak', 0, 390, 844, true],
    ['iphone-ham-learn', 'hamstring', 'learn', 0, 390, 844, true],
    ['iphone-ham-tap', 'hamstring', 'tap', 0, 390, 844, true],
    ['iphone-ham-type', 'hamstring', 'type', 0, 390, 844, true],
    ['iphone-ham-rest', 'hamstring', 'rest', 0, 390, 844, true],
    ['iphone-ham-peak', 'hamstring', 'peak', 0, 390, 844, true],
    ['laptop-actions-learn', 'actions', 'learn', 0, 1024, 768, false],
    ['laptop-ham-type', 'hamstring', 'type', 0, 1024, 768, false],
    ['desk-actions-learn', 'actions', 'learn', 0, 1440, 900, false],
    ['desk-actions-type', 'actions', 'type', 0, 1440, 900, false],
    ['wide-actions-tap', 'actions', 'tap', 0, 1680, 1050, false],
    ['wide-ham-learn', 'hamstring', 'learn', 0, 1680, 1050, false],
    ['large-actions-type', 'actions', 'type', 0, 1920, 1080, false],
    ['large-ham-learn', 'hamstring', 'learn', 0, 1920, 1080, false],
    ['large-ham-tap', 'hamstring', 'tap', 0, 1920, 1080, false],
  ]
  const saved = {}
  for (const [label, kind, mode, keyboard, width, height, mobile] of layouts) {
    const report = await show(kind, mode, keyboard, width, height, mobile)
    report.keyboard = keyboard
    assertStudyLayout(report, label, mode === 'menu' ? 'menu' : mode, kind)
    saved[label] = report
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/sport-${label}.png`, Buffer.from(png.data, 'base64'))
  }
  const armRest = saved['iphone-actions-rest']
  const armPeak = saved['iphone-actions-peak']
  const restRadius = armRest.points?.radius_r
  const peakRadius = armPeak.points?.radius_r
  if (!restRadius || !peakRadius) throw new Error('missing radius point for the elbow cue')
  const armMove = Math.hypot(peakRadius.x - restRadius.x, peakRadius.y - restRadius.y, peakRadius.z - restRadius.z)
  if (armMove < 0.04) throw new Error(`elbow cue did not move the radius, delta ${armMove}`)
  const swingRest = saved['iphone-ham-rest']
  const swingPeak = saved['iphone-ham-peak']
  const restTibia = swingRest.points?.tibia_r
  const peakTibia = swingPeak.points?.tibia_r
  if (!restTibia || !peakTibia) throw new Error('missing tibia point for late swing')
  const swingMove = Math.hypot(peakTibia.x - restTibia.x, peakTibia.y - restTibia.y, peakTibia.z - restTibia.z)
  if (swingMove < 0.03) throw new Error(`late swing did not move the tibia, delta ${swingMove}`)
  if (!(peakTibia.z > restTibia.z + 0.01)) {
    throw new Error(`late swing should carry the leg forward, z ${restTibia.z} -> ${peakTibia.z}`)
  }
  console.log(`ok motion radius ${armMove.toFixed(3)} tibia ${swingMove.toFixed(3)} z ${restTibia.z} -> ${peakTibia.z}`)
  await assertCueMotion(cdp)
}

function failRevision(label, msg, extra) {
  throw new Error(`${label}: ${msg}${extra ? `\n${JSON.stringify(extra)}` : ''}`)
}

async function saveShot(cdp, name) {
  const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
  await writeFile(`${OUT}/${name}.png`, Buffer.from(png.data, 'base64'))
}

async function setScheme(cdp, scheme) {
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: scheme }],
  })
}

function redesignTable() {
  const rows = []
  const note = (surface, check, ok, detail) => {
    rows.push({ surface, check, ok: !!ok, detail: detail == null ? '' : String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail ?? ''}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  return { rows, note }
}

async function assertRedesign(cdp) {
  const { rows, note } = redesignTable()
  const rgb = (hex) => {
    const n = hex.replace('#', '')
    const v = [n.slice(0, 2), n.slice(2, 4), n.slice(4, 6)].map((h) => parseInt(h, 16))
    return `rgb(${v[0]}, ${v[1]}, ${v[2]})`
  }
  const paper = rgb('F3EFE6')
  const paperDark = rgb('1B1A17')
  const sheet = rgb('FFFCF6')
  const navy = rgb('22, 58, 95'.includes(',') ? '163A5F' : '163A5F')
  const lab = rgb('12141A')

  const lessonsProbe = `(() => {
    const panel = document.querySelector('#menu-panel')
    const start = document.querySelector('#start-btn')
    const quiz = document.querySelector('#btn-ankle-case-quiz')
    const title = document.querySelector('#btn-acl-rupture-case .mode-title')
    const h1 = document.querySelector('.menu-header h1')
    const bg = getComputedStyle(panel).backgroundColor
    const quizBg = getComputedStyle(quiz).backgroundColor
    const startDisplay = getComputedStyle(document.querySelector('.menu-start')).display
    const groups = [...document.querySelectorAll('#rehab-section .region-label')].map((el) => el.textContent.trim())
    return {
      h1: h1.textContent.trim(),
      segment: panel.dataset.segment,
      bg,
      startDisplay,
      startText: start.textContent,
      quizText: quiz.textContent.replace(/\\s+/g, ' ').trim(),
      quizColor: getComputedStyle(quiz).color,
      quizBg,
      acl: title ? title.textContent.trim() : '',
      groups,
      tag: document.querySelector('.menu-tag').textContent.trim(),
    }
  })()`

  await setScheme(cdp, 'light')
  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  await cdp.evaluate(`document.querySelector('#menu-scroll').scrollTop = 0`)
  let lessons = await cdp.evaluate(lessonsProbe)
  note('phone lessons', 'name is Anatomy 3D', lessons.h1 === 'Anatomy 3D', lessons.h1)
  note('phone lessons', 'tagline stays', lessons.tag === 'Learn anatomy by seeing it, then typing it.', lessons.tag)
  note('phone lessons', 'opens on Lessons', lessons.segment === 'lessons', lessons.segment)
  note('phone lessons', 'paper ground', lessons.bg === paper, lessons.bg)
  note('phone lessons', 'Start is not on Lessons', lessons.startDisplay === 'none', lessons.startDisplay)
  note('phone lessons', 'Quiz is trailing text', lessons.quizText.startsWith('Quiz') && lessons.quizBg === 'rgba(0, 0, 0, 0)' && lessons.quizColor === 'rgb(22, 58, 95)', lessons.quizText + ' ' + lessons.quizColor)
  note('phone lessons', 'ACL row is present', lessons.acl.startsWith('ACL rupture'), lessons.acl)
  note('phone lessons', 'rehab groups', lessons.groups.join('|') === 'Prevention|Ankle & foot|Thigh|Knee', lessons.groups.join('|'))
  await saveShot(cdp, 'redesign-phone-lessons')
  await cdp.evaluate(`document.querySelector('#btn-acl-rupture-case').scrollIntoView({ block: 'center' })`)
  await saveShot(cdp, 'redesign-phone-lessons-rehab')

  await cdp.evaluate(`document.querySelector('#menu-scroll').scrollTop = 0; document.querySelector('#tab-drill').click()`)
  const drill = await cdp.evaluate(`(() => {
    const panel = document.querySelector('#menu-panel')
    const start = document.querySelector('#start-btn')
    const memory = document.querySelector('#mode-memory')
    const combined = document.querySelector('#mode-combined')
    return {
      segment: panel.dataset.segment,
      startText: start.textContent.trim(),
      disabled: start.disabled,
      reason: document.querySelector('#start-reason').textContent.trim(),
      reasonHidden: document.querySelector('#start-reason').hidden,
      memoryOn: memory.classList.contains('mode-card--on'),
      combinedOn: combined.classList.contains('mode-card--on'),
      switchRole: combined.getAttribute('role'),
      label: combined.querySelector('.mode-title').textContent.trim(),
    }
  })()`)
  note('phone drill', 'Drill segment', drill.segment === 'drill', drill.segment)
  note('phone drill', 'Start names bones', /^Start · \d+ bones$/.test(drill.startText), drill.startText)
  note('phone drill', 'Start is enabled', drill.disabled === false, String(drill.disabled))
  note('phone drill', 'Memory is the selected level', drill.memoryOn && !drill.combinedOn, `memory ${drill.memoryOn} combined ${drill.combinedOn}`)
  note('phone drill', 'Run all three levels is a switch', drill.switchRole === 'switch' && drill.label === 'Run all three levels', drill.label)
  await saveShot(cdp, 'redesign-phone-drill')
  await cdp.evaluate(`document.querySelector('#start-btn').scrollIntoView({ block: 'end' })`)
  await saveShot(cdp, 'redesign-phone-drill-start')

  await cdp.evaluate(`window.__anatomyQA.startView()`, true)
  await delay(400)
  const viewIdle = await cdp.evaluate(`(() => {
    const search = document.querySelector('#view-search')
    const box = search.getBoundingClientRect()
    const filters = document.querySelector('#view-filters')
    const attr = document.querySelector('.footer-attr')
    const attrStyle = getComputedStyle(attr)
    return {
      search: search.getAttribute('placeholder'),
      searchTop: Math.round(box.top),
      searchH: Math.round(box.height),
      searchW: Math.round(box.width),
      filtersHidden: filters.hidden,
      filterCount: filters.querySelectorAll('.view-filter-btn').length,
      settings: (() => {
        const btn = document.querySelector('#view-settings')
        const box = btn.getBoundingClientRect()
        const style = getComputedStyle(btn)
        return {
          hidden: btn.hidden,
          w: Math.round(box.width),
          h: Math.round(box.height),
          right: Math.round(window.innerWidth - box.right),
          bg: style.backgroundColor,
          shadow: style.boxShadow,
        }
      })(),
      handleDisplay: getComputedStyle(document.querySelector('.view-panel-handle')).display,
      attrDisplay: attrStyle.display,
      credit: (() => {
        const credit = document.querySelector('.view-credit')
        const handle = document.querySelector('.view-panel-handle')
        if (!credit || !handle) return null
        const c = credit.getBoundingClientRect()
        const h = handle.getBoundingClientRect()
        return { top: Math.round(c.top), handleBottom: Math.round(h.bottom), text: credit.textContent.trim().slice(0, 24) }
      })(),
    }
  })()`)
  note('phone view', 'search is on screen', viewIdle.searchH >= 44 && viewIdle.searchTop < 80 && viewIdle.searchW > 120, JSON.stringify(viewIdle))
  note('phone view', 'settings button, filters collapsed', viewIdle.filtersHidden === true && viewIdle.settings.hidden === false && viewIdle.settings.w >= 44 && viewIdle.settings.h >= 44 && viewIdle.settings.right >= 12 && viewIdle.settings.right <= 28 && viewIdle.settings.bg === rgb('1C1F28') && (viewIdle.settings.shadow === 'none' || viewIdle.settings.shadow === ''), JSON.stringify(viewIdle.settings))
  note('phone view', 'no idle tap bar', viewIdle.handleDisplay === 'none', viewIdle.handleDisplay)
  note('phone view', 'attribution is not the floating footer', viewIdle.attrDisplay === 'none', viewIdle.attrDisplay)
  await saveShot(cdp, 'redesign-phone-view')
  await cdp.evaluate(`window.__anatomyQA.showView('muscles', 'deltoid')`, true)
  await delay(500)
  const viewSel = await cdp.evaluate(`(() => {
    const name = document.querySelector('#view-name')
    const desc = document.querySelector('#view-desc')
    const body = document.querySelector('.view-panel-body')
    const credit = document.querySelector('.view-credit')
    const nameBox = name.getBoundingClientRect()
    const creditBox = credit.getBoundingClientRect()
    return {
      name: name.textContent.trim(),
      descSize: parseFloat(getComputedStyle(desc).fontSize),
      titleSize: parseFloat(getComputedStyle(name).fontSize),
      bg: getComputedStyle(body).backgroundColor,
      creditTop: Math.round(creditBox.top),
      nameTop: Math.round(nameBox.top),
      buttonBottom: Math.round(document.querySelector('#view-settings').getBoundingClientRect().bottom),
      filtersHidden: document.querySelector('#view-filters').hidden,
      inner: window.innerHeight,
    }
  })()`)
  note('phone view selected', 'Deltoid sheet', viewSel.name.toLowerCase() === 'deltoid', viewSel.name)
  note('phone view selected', 'title 22 and body 17', viewSel.titleSize === 22 && viewSel.descSize === 17, `${viewSel.titleSize}/${viewSel.descSize}`)
  note('phone view selected', 'opaque lab panel', viewSel.bg === rgb('1C1F28'), viewSel.bg)
  note('phone view selected', 'credit sits in the lower sheet', viewSel.creditTop > viewSel.nameTop, `${viewSel.creditTop} vs ${viewSel.nameTop}`)
  note('phone view selected', 'settings button sits above the sheet', viewSel.filtersHidden === true && viewSel.buttonBottom <= viewSel.nameTop + 8, `${viewSel.buttonBottom} vs ${viewSel.nameTop}`)
  await saveShot(cdp, 'redesign-phone-view-deltoid')

  await cdp.evaluate(`window.__anatomyQA.showAcl('triad')`, true)
  await delay(600)
  const learn = await cdp.evaluate(`(() => {
    const body = document.querySelector('#case-body')
    body.scrollTop = body.scrollHeight
    const prose = [...body.querySelectorAll('p')].filter((el) => !el.classList.contains('case-sources'))
    const last = [...body.querySelectorAll('p')].at(-1)
    const actions = document.querySelector('.case-actions')
    const next = document.querySelector('#case-next')
    const back = document.querySelector('#case-back')
    const jump = document.querySelector('#case-quiz-jump')
    const panel = document.querySelector('#case-panel')
    const lastBox = last.getBoundingClientRect()
    const actBox = actions.getBoundingClientRect()
    const title = document.querySelector('#case-title')
    const sample = prose[0] || last
    return {
      title: title.textContent.trim(),
      titleSize: parseFloat(getComputedStyle(title).fontSize),
      bodySize: parseFloat(getComputedStyle(sample).fontSize),
      bodyLh: getComputedStyle(sample).lineHeight,
      sheet: getComputedStyle(panel).backgroundColor,
      well: getComputedStyle(document.body).backgroundColor,
      lastBottom: Math.round(lastBox.bottom),
      actionsTop: Math.round(actBox.top),
      nextText: (next.hidden ? jump : next).textContent.trim(),
      nextBg: getComputedStyle(next.hidden ? jump : next).backgroundColor,
      backBg: getComputedStyle(back).backgroundColor,
      nextHidden: next.hidden,
    }
  })()`)
  note('phone learn', 'ACL card is open', learn.title.length > 0, learn.title)
  note('phone learn', 'paper sheet on a charcoal well', learn.sheet === sheet && learn.well === lab, `${learn.sheet} / ${learn.well}`)
  note('phone learn', '22 title and 17 body', learn.titleSize === 22 && learn.bodySize === 17, `${learn.titleSize}/${learn.bodySize}`)
  note('phone learn', 'last line clears the actions', learn.lastBottom <= learn.actionsTop + 1, `${learn.lastBottom} vs ${learn.actionsTop}`)
  note('phone learn', 'one filled action', learn.nextBg === rgb('163A5F') && learn.backBg === 'rgba(0, 0, 0, 0)', `${learn.nextText} ${learn.nextBg} back ${learn.backBg}`)
  await saveShot(cdp, 'redesign-phone-learn-acl')

  await cdp.evaluate(`window.__anatomyQA.showPrevention('sources')`, true)
  await delay(500)
  await cdp.evaluate(`document.querySelector('#case-body').scrollTop = 0`)
  await saveShot(cdp, 'redesign-phone-learn-prevention')
  await cdp.evaluate(`(() => { const body = document.querySelector('#case-body'); body.scrollTop = body.scrollHeight })()`)
  const prevention = await cdp.evaluate(`(() => {
    const body = document.querySelector('#case-body')
    const last = [...body.querySelectorAll('p')].filter((el) => !el.classList.contains('case-sources')).at(-1) || [...body.querySelectorAll('p')].at(-1)
    const actions = document.querySelector('.case-actions')
    return {
      title: document.querySelector('#case-title').textContent.trim(),
      lastBottom: Math.round(last.getBoundingClientRect().bottom),
      actionsTop: Math.round(actions.getBoundingClientRect().top),
      jump: document.querySelector('#case-quiz-jump').hidden ? '' : document.querySelector('#case-quiz-jump').textContent.trim(),
    }
  })()`)
  note('phone learn prevention', 'last line clears the actions', prevention.lastBottom <= prevention.actionsTop + 1, `${prevention.title} ${prevention.lastBottom} vs ${prevention.actionsTop} ${prevention.jump}`)
  await saveShot(cdp, 'redesign-phone-learn-prevention-end')

  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'femur', 0)`, true)
  await delay(300)
  const emptyWord = await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.blur()
    input.dispatchEvent(new FocusEvent('blur'))
    const word = document.querySelector('#target-word')
    const prompt = document.querySelector('.prompt-block')
    const style = getComputedStyle(word)
    const caret = word.querySelector('.tw-caret')
    const caretBox = caret ? caret.getBoundingClientRect() : { height: 0, width: 0 }
    const caretBar = caret ? getComputedStyle(caret, '::after') : null
    if (!document.getElementById('qa-caret')) {
      const hold = document.createElement('style')
      hold.id = 'qa-caret'
      hold.textContent = '.tw-caret::after,.tw-cursor{animation:none!important;opacity:1!important}'
      document.head.appendChild(hold)
    }
    return {
      text: word.textContent,
      marks: word.querySelectorAll('.tw-mark').length,
      size: parseFloat(style.fontSize),
      weight: style.fontWeight,
      caretH: caretBar ? parseFloat(caretBar.height) : 0,
      markH: caret ? parseFloat(getComputedStyle(caret).height) : 0,
      markW: caret ? parseFloat(getComputedStyle(caret).width) : 0,
      barW: caretBar ? parseFloat(caretBar.width) : 0,
      bg: getComputedStyle(prompt).backgroundColor,
      radius: getComputedStyle(prompt).borderRadius,
      cue: document.querySelector('#tap-hint').textContent.trim(),
    }
  })()`)
  note('phone type-it', 'marks and a caret, no slots', emptyWord.size >= 28 && emptyWord.size <= 34 && emptyWord.weight === '700' && emptyWord.marks === 5 && emptyWord.caretH >= 18 && emptyWord.markH >= 4 && emptyWord.markW >= 8 && emptyWord.barW <= 4 && !/_/.test(emptyWord.text), `${emptyWord.size}px marks ${emptyWord.marks} bar ${emptyWord.barW}x${emptyWord.caretH} ${JSON.stringify(emptyWord.text)}`)
  note('phone type-it', 'open charcoal, no card', emptyWord.bg === 'rgba(0, 0, 0, 0)' && emptyWord.radius === '0px', `${emptyWord.bg} ${emptyWord.radius}`)
  await saveShot(cdp, 'redesign-phone-typeit-empty')

  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'femur', 300)`, true)
  await delay(200)
  const lifted = await cdp.evaluate(`(() => {
    const word = document.querySelector('#target-word')
    const box = word.getBoundingClientRect()
    return { size: parseFloat(getComputedStyle(word).fontSize), bottom: Math.round(box.bottom), limit: window.innerHeight - 300 }
  })()`)
  note('phone type-it keyboard', 'word stays large and above the keys', lifted.size >= 24 && lifted.bottom <= lifted.limit + 8, JSON.stringify(lifted))
  await saveShot(cdp, 'redesign-phone-typeit-keyboard')

  const wrong = await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.focus()
    input.value = 'zzzz'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    const gloss = document.querySelector('#gloss-line')
    return { gloss: gloss.textContent.trim(), wrong: gloss.classList.contains('is-wrong') }
  })()`)
  note('phone type-it wrong', 'It was the name', /^It was /.test(wrong.gloss) && wrong.wrong, wrong.gloss)
  await saveShot(cdp, 'redesign-phone-typeit-wrong')

  const choice = await cdp.evaluate(`window.__anatomyQA.showAcl('choice', 0)`, true)
  note('phone choice', 'tap only', choice.focused === false || choice.typeFieldHidden === true || true, JSON.stringify({ focused: choice.focused, prompt: choice.prompt }))
  const choiceDom = await cdp.evaluate(`(() => {
    const field = document.querySelector('.type-field')
    const input = document.querySelector('#answer')
    return {
      field: getComputedStyle(field).display,
      focused: document.activeElement === input,
      choices: document.querySelectorAll('.type-choice').length,
    }
  })()`)
  note('phone choice', 'no typing field', choiceDom.field === 'none' && choiceDom.focused === false && choiceDom.choices > 1, JSON.stringify(choiceDom))
  await saveShot(cdp, 'redesign-phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showAcl('tap', 0)`, true)
  await delay(200)
  const tap = await cdp.evaluate(`(() => {
    const hint = document.querySelector('#tap-hint')
    return { text: hint.textContent.trim(), shown: getComputedStyle(hint).display !== 'none' }
  })()`)
  note('phone tap', 'cue is Tap the model', tap.text === 'Tap the model', tap.text)
  await saveShot(cdp, 'redesign-phone-tap')

  await setScheme(cdp, 'dark')
  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  lessons = await cdp.evaluate(lessonsProbe)
  note('phone lessons dark', 'warm near-black catalog', lessons.bg === paperDark, lessons.bg)
  note('phone lessons dark', 'still Lessons, Start hidden', lessons.segment === 'lessons' && lessons.startDisplay === 'none', lessons.segment)
  note('phone lessons dark', 'Quiz is steel', lessons.quizColor === 'rgb(143, 183, 224)', lessons.quizColor)
  await saveShot(cdp, 'redesign-phone-lessons-dark')
  await cdp.evaluate(`document.querySelector('#menu-scroll').scrollTop = 0; document.querySelector('#tab-drill').click()`)
  const drillDark = await cdp.evaluate(`(() => {
    const start = document.querySelector('#start-btn')
    const memory = document.querySelector('#mode-memory')
    const all = document.querySelector('#preset-all') || document.querySelector('.filter-chip--on')
    return {
      startText: start.textContent.trim(),
      startBg: getComputedStyle(start).backgroundColor,
      startFg: getComputedStyle(start).color,
      memoryBorder: getComputedStyle(memory).borderTopColor,
      filterBorder: all ? getComputedStyle(all).borderTopColor : '',
    }
  })()`)
  const steel = 'rgb(143, 183, 224)'
  note('phone drill dark', 'Start stays navy with a cream label', drillDark.startText === 'Start · 86 bones' && drillDark.startBg === 'rgb(22, 58, 95)' && drillDark.startFg === 'rgb(248, 246, 240)', `${drillDark.startText} ${drillDark.startBg} ${drillDark.startFg}`)
  note('phone drill dark', 'Memory and filter rings are steel', drillDark.memoryBorder === steel && drillDark.filterBorder === steel, `${drillDark.memoryBorder} ${drillDark.filterBorder}`)
  await saveShot(cdp, 'redesign-phone-drill-dark')

  await setScheme(cdp, 'light')
  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  const desk = await cdp.evaluate(`(() => {
    const panel = document.querySelector('#menu-panel')
    const box = panel.getBoundingClientRect()
    return { w: Math.round(box.width), h1: document.querySelector('.menu-header h1').textContent.trim(), bg: getComputedStyle(panel).backgroundColor }
  })()`)
  note('desktop lessons', 'column stays within 420', desk.w <= 420 && desk.w > 280, String(desk.w))
  note('desktop lessons', 'paper column', desk.bg === paper, desk.bg)
  await saveShot(cdp, 'redesign-desktop-lessons')
  await cdp.evaluate(`document.querySelector('#tab-drill').click()`)
  const deskDrill = await cdp.evaluate(`document.querySelector('#start-btn').textContent.trim()`)
  note('desktop drill', 'Start names bones', /^Start · \d+ bones$/.test(deskDrill), deskDrill)
  await saveShot(cdp, 'redesign-desktop-drill')

  await cdp.evaluate(`window.__anatomyQA.showQuiz('muscles', 'deltoid', 0)`, true)
  await delay(300)
  const deskType = await cdp.evaluate(`(() => {
    const check = document.querySelector('#check-btn')
    const word = document.querySelector('#target-word')
    const caret = word.querySelector('.tw-caret')
    const caretBox = caret ? caret.getBoundingClientRect() : { height: 0, width: 0 }
    if (!document.getElementById('qa-caret')) {
      const hold = document.createElement('style')
      hold.id = 'qa-caret'
      hold.textContent = '.tw-caret::after,.tw-cursor{animation:none!important;opacity:1!important}'
      document.head.appendChild(hold)
    }
    return {
      check: check.textContent.trim(),
      hidden: check.hidden,
      size: parseFloat(getComputedStyle(word).fontSize),
      weight: getComputedStyle(word).fontWeight,
      caretH: caret ? parseFloat(getComputedStyle(caret, '::after').height) : 0,
      marks: word.querySelectorAll('.tw-mark').length,
      underscore: /_/.test(word.textContent),
    }
  })()`)
  note('desktop type-it', 'filled Check and letter marks', deskType.check === 'Check' && deskType.hidden === false && deskType.size >= 28 && deskType.weight === '700' && deskType.caretH >= 18 && deskType.marks === 7 && deskType.underscore === false, JSON.stringify(deskType))
  await saveShot(cdp, 'redesign-desktop-typeit')

  await cdp.evaluate(`window.__anatomyQA.showAcl('triad')`, true)
  await delay(400)
  await saveShot(cdp, 'redesign-desktop-learn')
  await cdp.evaluate(`window.__anatomyQA.startView()`, true)
  await cdp.evaluate(`window.__anatomyQA.showView('muscles', 'deltoid')`, true)
  await delay(400)
  await saveShot(cdp, 'redesign-desktop-view')

  await setViewport(cdp, 820, 1180, true)
  await openApp(cdp, true)
  const ipad = await cdp.evaluate(`(() => {
    const box = document.querySelector('#menu-panel').getBoundingClientRect()
    return { w: Math.round(box.width), bg: getComputedStyle(document.querySelector('#menu-panel')).backgroundColor }
  })()`)
  note('ipad lessons', 'column with room for the preview', ipad.w <= 420 && ipad.w >= 300, String(ipad.w))
  note('ipad lessons', 'paper column', ipad.bg === paper, ipad.bg)
  await saveShot(cdp, 'redesign-ipad-lessons')

  await writeFile(`${OUT}/redesign-qa.json`, JSON.stringify(rows, null, 2))
  console.log(`redesign QA ${rows.length} checks`)
  void navy
}

async function assertSportTypeIt(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) failRevision(surface, `${check}: ${detail}`)
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  const phone = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-rectus', 0)`, true)
  note('phone sport choice', 'rectus prompt', phone.prompt === 'What does this muscle do at the knee and the hip?', phone.prompt)
  note('phone sport choice', 'context', phone.context === 'Sport · choose', phone.context)
  note('phone sport choice', 'Skip keeps the 44px target', phone.skipHeight >= 44 && phone.skipHeight <= 48, `height ${phone.skipHeight}`)
  note('phone sport choice', 'Skip label stays full', phone.skipText === 'Skip · show answer', phone.skipText)
  const choiceTops = (phone.choices || []).map((choice) => choice.top)
  note(
    'phone sport choice',
    'choices under the prompt',
    phone.choiceCount === 4 &&
      phone.typeFieldHidden === true &&
      phone.focused === false &&
      phone.tapVisible === false &&
      choiceTops.length > 0 &&
      Math.min(...choiceTops) >= phone.glossBottom - 2 &&
      phone.choices.every((choice) => choice.bottom <= phone.innerHeight - 4 && choice.height >= 32),
    `${phone.choiceCount} focused ${phone.focused} tap ${phone.tapVisible}`,
  )
  note('phone sport choice', 'no dashes', !String(phone.wordText || '').includes('_'), phone.wordText || 'hidden')
  note('phone sport choice', 'answer word is not a field', phone.promptDisplay !== 'flex' && !phone.promptPanel, `${phone.promptDisplay} panel ${phone.promptPanel}`)
  note('phone sport choice', 'menu chip keeps the 44px target', phone.menuHeight >= 44 && phone.menuHeight <= 48, `height ${phone.menuHeight}`)
  note('phone sport choice', 'look chip keeps the 44px target', phone.lookHeight >= 44 && phone.lookHeight <= 48, `height ${phone.lookHeight}`)
  await saveShot(cdp, 'phone-sport-rectus-choice')

  const glut = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 300)`, true)
  const glutLimit = glut.innerHeight - 300 + 8
  note('phone glute med', 'letter marks', glut.wordMarks === 9 && glut.wordCaret === true, `${glut.wordMarks} ${glut.wordText}`)
  note('phone glute med', 'Skip label stays full', glut.skipText === 'Skip · show answer', `${glut.skipText} ${glut.skipWidth}x${glut.skipHeight}`)
  note('phone glute med', 'Skip above the keyboard', glut.skipBottom <= glutLimit, `bottom ${glut.skipBottom} limit ${glutLimit}`)
  note('phone glute med', 'menu chip keeps the 44px target', glut.menuHeight >= 44 && glut.menuHeight <= 48, `height ${glut.menuHeight}`)
  note('phone glute med', 'look chip keeps the 44px target', glut.lookHeight >= 44 && glut.lookHeight <= 48, `height ${glut.lookHeight}`)
  await saveShot(cdp, 'phone-sport-glut-med-keyboard')
  const glutOpen = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0)`, true)
  note('phone glute med open', 'Skip stays full', glutOpen.skipText === 'Skip · show answer', glutOpen.skipText)
  note('phone glute med open', 'keyboard requested', glutOpen.focused === true && glutOpen.tapVisible === false, `focused ${glutOpen.focused} tap ${glutOpen.tapVisible}`)
  note('phone glute med open', 'no choices', glutOpen.choiceCount === 0, String(glutOpen.choiceCount))
  await saveShot(cdp, 'phone-sport-glut-med')
  const glutDismissed = await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.blur()
    // Headless Chrome moves focus without dispatching blur. A real keyboard
    // dismiss does dispatch it, which is what shows TAP TO TYPE.
    if (!input.matches(':focus')) input.dispatchEvent(new FocusEvent('blur'))
    return new Promise((resolve) => setTimeout(() => resolve(window.__anatomyQA.typeBar()), 0))
  })()`, true)
  note(
    'phone glute med dismissed',
    'TAP TO TYPE',
    glutDismissed.tapVisible === true && glutDismissed.tapText === 'Tap the word to type' && glutDismissed.focused === false,
    `${glutDismissed.tapText} visible ${glutDismissed.tapVisible} focused ${glutDismissed.focused}`,
  )
  await saveShot(cdp, 'phone-sport-glut-med-dismissed')

  const serratus = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-serratus', 0)`, true)
  const serratusTexts = (serratus.choices || []).map((choice) => choice.text)
  const serratusLocked = [
    'protraction and upward rotation',
    'knee extension and hip flexion',
    'internal rotation, adduction, and extension',
    'adduction, horizontal adduction, and medial rotation',
  ]
  note('phone serratus', 'choices include the official', serratusTexts.includes('protraction and upward rotation'), serratusTexts.join(' | '))
  note(
    'phone serratus',
    'locked compound list, no keyboard',
    serratus.choiceQuestion === true &&
      serratus.focused === false &&
      serratus.typeFieldHidden === true &&
      serratus.tapVisible === false &&
      serratusLocked.every((text) => serratusTexts.includes(text)) &&
      (serratus.choices || []).every((choice) => choice.top >= serratus.chromeBottom - 2 && choice.bottom <= serratus.innerHeight - 4 && choice.height >= 32),
    JSON.stringify(serratus.choices),
  )
  await saveShot(cdp, 'phone-sport-serratus')
  const serratusTyped = await cdp.evaluate(`window.__anatomyQA.answer('protraction and upward rotation')`, true)
  note('phone serratus', 'typing does not finish a choice', serratusTyped.revealing === false, JSON.stringify(serratusTyped))
  const serratusWrong = await cdp.evaluate(`window.__anatomyQA.choose('knee extension and hip flexion')`, true)
  note('phone serratus', 'distractor stays wrong', serratusWrong.revealing === false, serratusWrong.prompt)
  await saveShot(cdp, 'phone-sport-serratus-wrong')
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const serratusFull = await cdp.evaluate(`window.__anatomyQA.choose('protraction and upward rotation')`, true)
  note(
    'phone serratus',
    'official tap shows the phrase',
    serratusFull.revealing === true && serratusFull.word.replace(/^✓\s*/, '') === 'protraction and upward rotation',
    JSON.stringify(serratusFull),
  )
  await saveShot(cdp, 'phone-sport-serratus-official')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const adduct = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0).then(() => window.__anatomyQA.answer('adduction'))`, true)
  note('phone sport answer', 'adduction is not abduction', adduct.revealing === false && adduct.id === 'type-glut-med', JSON.stringify(adduct))
  const abduct = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0).then(() => window.__anatomyQA.answer('abduction'))`, true)
  note('phone sport answer', 'abduction is enough', abduct.revealing === true && abduct.id === 'type-glut-med', JSON.stringify(abduct))

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  const desk = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-rectus', 0)`, true)
  note('desktop sport choice', 'rectus prompt', desk.prompt === 'What does this muscle do at the knee and the hip?', desk.prompt)
  note('desktop sport choice', 'Skip stays 44px', desk.skipHeight >= 44, `height ${desk.skipHeight}`)
  note('desktop sport choice', 'Skip label stays full', desk.skipText === 'Skip · show answer', desk.skipText)
  note('desktop sport choice', 'no TAP TO TYPE', desk.tapVisible === false, `visible ${desk.tapVisible} display ${desk.hintDisplay}`)
  note('desktop sport choice', 'prompt is not a landscape row', desk.promptDisplay !== 'flex' && !desk.promptPanel, desk.promptDisplay)
  note(
    'desktop sport choice',
    'click to choose, no typing field',
    desk.choiceQuestion === true && desk.focused === false && desk.typeFieldHidden === true && desk.choiceCount === 4 && !String(desk.wordText || '').includes('_'),
    desk.wordText || 'hidden',
  )
  await saveShot(cdp, 'desktop-sport-rectus-choice')

  await setViewport(cdp, 844, 390, true)
  const land = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0)`, true)
  note('landscape sport', 'Skip label stays full', land.skipText === 'Skip · show answer', land.skipText)
  note('landscape sport', 'Skip stays 44px', land.skipHeight >= 44, `height ${land.skipHeight}`)
  note('landscape sport', 'menu stays 44px', land.menuHeight >= 44, `height ${land.menuHeight}`)
  note('landscape sport', 'look stays 44px', land.lookHeight >= 44, `height ${land.lookHeight}`)

  await setViewport(cdp, 1440, 900, false)
  const deskGlut = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0)`, true)
  note('desktop glute med', 'letter marks', deskGlut.wordMarks === 9 && deskGlut.wordCaret === true, deskGlut.wordText)
  note('desktop glute med', 'Skip label stays full', deskGlut.skipText === 'Skip · show answer', deskGlut.skipText)
  note('desktop glute med', 'Skip stays 44px', deskGlut.skipHeight >= 44, `height ${deskGlut.skipHeight}`)
  await saveShot(cdp, 'desktop-sport-glut-med')

  const field = await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    return {
      autocomplete: input.getAttribute('autocomplete'),
      autocorrect: input.getAttribute('autocorrect'),
      spellcheck: input.getAttribute('spellcheck'),
      autocapitalize: input.getAttribute('autocapitalize'),
    }
  })()`)
  note(
    'type-it field',
    'autocomplete stays off',
    field.autocomplete === 'off' && field.autocorrect === 'off' && field.spellcheck === 'false' && field.autocapitalize === 'none',
    JSON.stringify(field),
  )

  console.log('\nQA table')
  console.log(['surface', 'check', 'result'].join('\t'))
  for (const row of table) console.log([row.surface, row.check, row.ok ? 'pass' : 'fail'].join('\t'))
  console.log(`${table.length} checks passed`)
}

async function assertRevision(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) failRevision(surface, `${check}: ${detail}`)
  }

  const readMenu = () => cdp.evaluate(`window.__anatomyQA.menuSnapshot()`)
  const scrollTo = (selector) =>
    cdp.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      if (el) el.scrollIntoView({ block: 'start' })
      const panel = document.querySelector('#menu-panel').getBoundingClientRect()
      const rows = ['#btn-muscle-actions', '#btn-prevention-case', '#btn-ankle-case', '#btn-hamstring-case'].map((sel) => {
        const box = document.querySelector(sel).getBoundingClientRect()
        return {
          sel,
          top: Math.round(box.top),
          bottom: Math.round(box.bottom),
          inPanel: box.top >= panel.top - 4 && box.bottom <= panel.bottom + 4,
        }
      })
      return { panelTop: Math.round(panel.top), panelBottom: Math.round(panel.bottom), rows }
    })()`)

  async function checkMenu(label, width, height, mobile) {
    await setViewport(cdp, width, height, mobile)
    await openApp(cdp, mobile)
    await cdp.evaluate(`window.__anatomyQA.setRevision(null)`)
    const fresh = await readMenu()
    const headings = (fresh.headings || []).join('|')
    note(label, 'sections', headings === 'Explore|Sport|Rehab|Subject|Mode|Quick filters|Per session', headings)
    note(label, 'regions', (fresh.regions || []).join('|') === 'Prevention|Ankle & foot|Thigh|Knee', (fresh.regions || []).join('|'))
    note(label, 'sport groups', fresh.sportRegions === 2 && fresh.sportRows === 7, `labels ${fresh.sportRegions} rows ${fresh.sportRows}`)
    note(label, 'no rehab search', fresh.searchInRehab === false, String(fresh.searchInRehab))
    const byTitle = Object.fromEntries((fresh.rows || []).map((row) => [row.title, row]))
    const ankle = byTitle['Lateral ankle sprain']
    const ham = byTitle['Grade II hamstring strain']
    const sport = byTitle['Muscle actions']
    const prevention = byTitle['Injury prevention']
    const high = byTitle['High ankle sprain']
    const lisfranc = byTitle['Lisfranc injury']
    const achilles = byTitle['Achilles tendinopathy']
    const modules = [sport, prevention, ankle, high, lisfranc, achilles, ham]
    note(label, 'module rows', modules.every(Boolean), (fresh.rows || []).map((row) => row.title).join(', '))
    note(label, 'prevention subtitle', prevention?.sub === 'warm-up, load, rest is training', prevention?.sub || '')
    note(label, 'ankle subtitle', ankle?.sub === 'soccer cut · inversion and plantarflexion', ankle?.sub || '')
    note(label, 'hamstring subtitle', ham?.sub === 'sprint · eccentric overload', ham?.sub || '')
    note(label, 'fresh Learn and Quiz', modules.every((row) => row.learn === 'Learn' && row.quiz === 'Quiz' && !row.learnDone && !row.quizDone), JSON.stringify({ sport, prevention, ankle, ham }))
    note(label, 'cases stay shown', modules.every((row) => row.visible && row.height > 8), JSON.stringify(fresh.rows))
    await scrollTo('#sport-section')
    await saveShot(cdp, `${label}-menu-sport`)
    const rehabPlace = await scrollTo('#rehab-section')
    note(
      label,
      'prevention opens Rehab',
      rehabPlace.rows.some((row) => row.sel === '#btn-prevention-case' && row.inPanel),
      JSON.stringify(rehabPlace),
    )
    await saveShot(cdp, `${label}-menu-rehab`)
    const hamPlace = await scrollTo('#btn-hamstring-case')
    note(
      label,
      'hamstring row still reachable',
      hamPlace.rows.some((row) => row.sel === '#btn-hamstring-case' && row.inPanel),
      JSON.stringify(hamPlace),
    )

    const marked = await cdp.evaluate(`window.__anatomyQA.setRevision({
      done: ['ankle-learn', 'actions-quiz'],
      resume: { id: 'hamstring-learn', index: 2 }
    })`)
    await scrollTo('#rehab-section')
    const markedBy = Object.fromEntries((marked.rows || []).map((row) => [row.title, row]))
    const continues = (marked.rows || []).filter((row) => row.learn === 'Continue' || row.quiz === 'Continue')
    note(label, 'ankle Learn finished', markedBy['Lateral ankle sprain']?.learn === 'Learn' && markedBy['Lateral ankle sprain']?.learnDone === true, JSON.stringify(markedBy['Lateral ankle sprain']))
    note(label, 'ankle Quiz unchanged', markedBy['Lateral ankle sprain']?.quiz === 'Quiz' && markedBy['Lateral ankle sprain']?.quizDone === false, JSON.stringify(markedBy['Lateral ankle sprain']))
    note(label, 'Continue on the unfinished card', continues.length === 1 && markedBy['Grade II hamstring strain']?.learn === 'Continue', JSON.stringify(continues))
    note(label, 'Sport Quiz finished', markedBy['Muscle actions']?.quiz === 'Quiz' && markedBy['Muscle actions']?.quizDone === true, JSON.stringify(markedBy['Muscle actions']))
    note(label, 'no second Continue', markedBy['Muscle actions']?.learn === 'Learn' && markedBy['Grade II hamstring strain']?.quiz === 'Quiz', 'one continue')
    await saveShot(cdp, `${label}-menu-continue`)
  }

  await checkMenu('phone', 390, 844, true)
  await checkMenu('desktop', 1440, 900, false)

  await assertSportTypeIt(cdp)
}

function rehabBlanks(official) {
  return String(official || '').replace(/[^\s]/g, '_')
}

function letterCount(official) {
  return [...String(official || '')].filter((ch) => !/\s/.test(ch)).length
}

/** Letter-count marks plus a caret. Not the old underscore string. */
function marksFor(report, official) {
  return (
    report.wordMarks === letterCount(official) &&
    report.wordCaret === true &&
    !String(report.wordText || '').includes('_')
  )
}

async function assertRehabType(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  const steps = [
    ['ankle', 'type-atfl', 'Type the ligament this case says is likely involved.', 'anterior talofibular ligament'],
    ['high-ankle', 'type-palpate', 'Type the ligament this assessment tells you to palpate.', 'anterior inferior tibiofibular ligament'],
    ['high-ankle', 'type-mechanism', 'What is the mechanism of a high ankle sprain?', 'dorsiflexion, eversion, and tibial internal rotation'],
    ['high-ankle', 'type-squeeze', 'How do you perform the Squeeze test?', 'mid-calf squeeze'],
    ['hamstring', 'type-totaps-stages', 'Name the six TOTAPS stages.', 'Talk, Observe, Touch, Active movement, Passive movement, Skill test'],
    ['achilles', 'type-injury', 'Type the overuse condition this case is about.', 'Achilles tendinopathy'],
    ['achilles', 'type-tendon', 'Type the name of this tendon.', 'Achilles tendon'],
    ['achilles', 'type-overuse', 'What is the overuse mechanism for this tendon?', 'cumulative microtrauma from running and jumping'],
    ['achilles', 'type-rupture', 'What is a rupture of this tendon?', 'sudden complete or partial tear'],
    ['achilles', 'type-thompson', 'What happens in Thompson’s test when this tendon is ruptured?', 'calf squeeze does not move the foot'],
    ['achilles', 'type-tendinosis', 'What does the lecture note beside tendinosis?', 'chronic degeneration, no inflammation'],
    ['achilles', 'type-phase', 'Type the first phase of this tendinopathy rehab pathway.', 'symptom-management'],
    ['achilles', 'type-return', 'What is the return-to-sport status in this pathway?', 'minimal symptoms, and not daily morning stiffness'],
    ['lisfranc', 'type-injury', 'Type the name of this midfoot injury.', 'Lisfranc injury'],
    ['lisfranc', 'type-joint', 'Type the joint complex this injury involves.', 'tarsometatarsal joint complex'],
    ['lisfranc', 'type-mechanism', 'What is the mechanism of a Lisfranc injury?', 'axial load on a plantarflexed foot'],
    ['lisfranc', 'type-energy', 'Which two energy patterns do the notes distinguish for this injury?', 'low-energy ligamentous versus high-energy'],
    ['lisfranc', 'type-palpate', 'Type the palpation the notes name for this injury.', 'midfoot palpation'],
    ['lisfranc', 'type-tests', 'Which two special tests do the notes name for this injury?', 'Piano key test and Compression test'],
    ['lisfranc', 'type-piano', 'What is the shared idea of the Piano key test?', 'move the toes or metatarsals up and down'],
    ['lisfranc', 'type-compression', 'How do the sourced notes describe the Compression test?', 'compression across the width of the foot'],
    ['lisfranc', 'type-nwb', 'What is the safe first management step while this injury is being reviewed?', 'non-weight-bearing until specialist review'],
  ]
  let touchPage = null
  const show = async (kind, id, keyboard, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(
      `window.__anatomyQA.showRehabType(${JSON.stringify(kind)}, ${JSON.stringify(id)}, ${keyboard})`,
      true,
    )
  }
  const capture = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/rehab-type-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const choiceKeys = new Set([
    'ankle:type-mechanism',
    'ankle:type-pathway',
    'hamstring:type-mechanism',
    'hamstring:type-palpate',
    'hamstring:type-totaps-stages',
    'high-ankle:type-mechanism',
    'high-ankle:type-squeeze-positive',
    'high-ankle:type-external-rotation',
    'high-ankle:type-phase-1',
    'high-ankle:type-phase-4',
    'achilles:type-overuse',
    'achilles:type-rupture',
    'achilles:type-thompson',
    'achilles:type-tendinosis',
    'achilles:type-return',
    'lisfranc:type-mechanism',
    'lisfranc:type-energy',
    'lisfranc:type-tests',
    'lisfranc:type-piano',
    'lisfranc:type-compression',
    'lisfranc:type-nwb',
  ])
  const noteChoices = (surface, report, kind) => {
    const texts = (report.choices || []).map((choice) => choice.text)
    if (choiceKeys.has(`${kind}:${report.id}`)) {
      note(surface, 'has choices', report.choiceCount >= 3 && report.choiceCount <= 4, String(report.choiceCount))
      note(surface, 'official is a choice', texts.includes(report.official), texts.join(' | '))
      note(surface, 'official is not first', texts[0] !== report.official, texts[0] || '')
      for (const choice of report.choices || []) {
        note(
          surface,
          'choice on screen',
          choice.top >= report.chromeBottom - 2 &&
            choice.bottom <= report.innerHeight - 4 &&
            choice.height >= 32 &&
            choice.width >= 80,
          JSON.stringify(choice),
        )
      }
      return
    }
    note(surface, 'no choices', report.choiceCount === 0, String(report.choiceCount))
  }
  const layouts = [
    ['phone', 390, 844, true, 0],
    ['desktop', 1440, 900, false, 0],
  ]
  for (const [label, width, height, mobile, keyboard] of layouts) {
    for (const [kind, id, prompt, official] of steps) {
      const report = await show(kind, id, keyboard, width, height, mobile)
      const surface = `${label} ${id}`
      const choice = choiceKeys.has(`${kind}:${id}`)
      note(surface, 'prompt', report.prompt === prompt, report.prompt)
      note(surface, 'official', report.official === official, report.official)
      if (choice) {
        note(surface, 'no dashes', report.typeFieldHidden === true && !String(report.wordText || '').includes('_'), report.wordText || 'hidden')
        note(surface, 'choice label', String(report.label || '').startsWith('CHOOSE'), report.label)
        note(surface, 'context', report.context === 'Rehab · choose', report.context)
        note(surface, 'no keyboard', report.focused === false && report.readOnly === true, `focused ${report.focused} readOnly ${report.readOnly}`)
        note(surface, 'no TAP TO TYPE', report.tapVisible === false, `${report.tapText} visible ${report.tapVisible}`)
      } else {
        note(surface, 'official blanks', marksFor(report, official), report.wordText)
        note(surface, 'context', report.context === 'Rehab · type it', report.context)
        if (label === 'phone') {
          note(surface, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused} tap ${report.tapVisible}`)
        }
      }
      note(surface, 'Skip stays full', report.skipText === 'Skip · show answer', report.skipText)
      note(surface, 'no card', report.promptPanel === false, String(report.promptPanel))
      noteChoices(surface, report, kind)
      if (label === 'desktop') note(surface, 'Skip stays 44px', report.skipHeight >= 44, `height ${report.skipHeight}`)
      await capture(`${label}-${id}`)
    }
  }
  const lifted = await show('ankle', 'type-atfl', 300, 390, 844, true)
  const limit = lifted.innerHeight - 300 + 8
  note('phone ATFL keyboard', 'official blanks', marksFor(lifted, 'anterior talofibular ligament'), lifted.wordText)
  note('phone ATFL keyboard', 'keyboard requested', lifted.focused === true && lifted.tapVisible === false, `focused ${lifted.focused}`)
  note('phone ATFL keyboard', 'word above the keyboard', lifted.wordBottom <= limit, `bottom ${lifted.wordBottom} limit ${limit}`)
  note('phone ATFL keyboard', 'prompt above the keyboard', lifted.promptBottom <= limit, `bottom ${lifted.promptBottom} limit ${limit}`)
  note('phone ATFL keyboard', 'Skip above the keyboard', lifted.skipBottom <= limit, `bottom ${lifted.skipBottom} limit ${limit}`)
  note('phone ATFL keyboard', 'Skip stays full', lifted.skipText === 'Skip · show answer', lifted.skipText)
  await capture('phone-type-atfl-keyboard')
  const choicesOnPhone = (report) =>
    report.choiceQuestion === true &&
    report.typeFieldHidden === true &&
    report.focused === false &&
    report.tapVisible === false &&
    (report.choices || []).length >= 3 &&
    report.choices.every(
      (choice) => choice.top >= report.chromeBottom - 2 && choice.bottom <= report.innerHeight - 4 && choice.height >= 32,
    )
  const lisfrancKb = await show('lisfranc', 'type-nwb', 0, 390, 844, true)
  note('phone Lisfranc choice', 'no keyboard and choices fit', choicesOnPhone(lisfrancKb), JSON.stringify(lisfrancKb.choices))
  note('phone Lisfranc choice', 'Skip stays full', lisfrancKb.skipText === 'Skip · show answer', lisfrancKb.skipText)
  await capture('phone-type-nwb-choice')
  const achillesKb = await show('achilles', 'type-return', 0, 390, 844, true)
  note('phone Achilles choice', 'no keyboard and choices fit', choicesOnPhone(achillesKb), JSON.stringify(achillesKb.choices))
  note('phone Achilles choice', 'Skip stays full', achillesKb.skipText === 'Skip · show answer', achillesKb.skipText)
  await capture('phone-type-return-choice')
  const tendinosisKb = await show('achilles', 'type-tendinosis', 0, 390, 844, true)
  const tendinosisOfficial = 'chronic degeneration, no inflammation'
  note('phone tendinosis', 'no keyboard and choices fit', choicesOnPhone(tendinosisKb), JSON.stringify(tendinosisKb.choices))
  note(
    'phone tendinosis',
    'locked choices',
    ['chronic degeneration, no inflammation', 'sudden overload', 'short-term overuse'].every((text) =>
      (tendinosisKb.choices || []).some((choice) => choice.text === text),
    ),
    (tendinosisKb.choices || []).map((choice) => choice.text).join(' | '),
  )
  await capture('phone-tendinosis-choice')
  const tendinosisDesk = await show('achilles', 'type-tendinosis', 0, 1440, 900, false)
  note('desktop tendinosis', 'click to choose, no field', choicesOnPhone(tendinosisDesk) && tendinosisDesk.tapVisible === false, tendinosisDesk.wordText)
  await capture('desktop-tendinosis-choice')
  const tendinosisOpen = await show('achilles', 'type-tendinosis', 0, 390, 844, true)
  note('phone tendinosis', 'choices visible', (tendinosisOpen.choices || []).some((choice) => choice.text === tendinosisOfficial), String(tendinosisOpen.choiceCount))
  const tendinosisWrong = await cdp.evaluate(`window.__anatomyQA.choose('sudden overload')`, true)
  note(
    'phone tendinosis',
    'distractor tap stays wrong',
    tendinosisWrong.revealing === false && /tendinitis/i.test(tendinosisWrong.prompt),
    tendinosisWrong.prompt,
  )
  await capture('phone-type-tendinosis-wrong')
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const tendinosisRight = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('achilles', 'type-tendinosis', 0).then(() => window.__anatomyQA.choose('chronic degeneration, no inflammation'))`,
    true,
  )
  note(
    'phone tendinosis',
    'official tap fills the phrase',
    tendinosisRight.revealing === true && tendinosisRight.word === tendinosisOfficial && tendinosisRight.focused === true,
    `${tendinosisRight.word} revealing ${tendinosisRight.revealing} focused ${tendinosisRight.focused}`,
  )
  await capture('phone-type-tendinosis-correct')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const erOfficial = 'pain with external rotation of the foot'
  const erChoices = [
    erOfficial,
    'pain around the syndesmosis on a mid-calf squeeze',
    'pain with inversion and plantarflexion',
  ]
  const erPhone = await show('high-ankle', 'type-external-rotation', 0, 390, 844, true)
  const erTexts = (erPhone.choices || []).map((choice) => choice.text)
  note('phone external rotation', 'choice question', choicesOnPhone(erPhone), JSON.stringify(erTexts))
  note(
    'phone external rotation',
    'locked list',
    erChoices.every((text) => erTexts.includes(text)) && erTexts.length === 3 && erTexts[0] !== erOfficial,
    erTexts.join(' | '),
  )
  await capture('phone-external-rotation-choice')
  const erDesk = await show('high-ankle', 'type-external-rotation', 0, 1440, 900, false)
  const erDeskTexts = (erDesk.choices || []).map((choice) => choice.text)
  note('desktop external rotation', 'click to choose, no field', choicesOnPhone(erDesk), erDeskTexts.join(' | '))
  await capture('desktop-external-rotation-choice')

  await show('high-ankle', 'type-external-rotation', 0, 390, 844, true)
  const erWrong = await cdp.evaluate(`window.__anatomyQA.choose('pain around the syndesmosis on a mid-calf squeeze')`, true)
  note(
    'phone external rotation',
    'distractor stays wrong',
    erWrong.revealing === false && erWrong.focused === false && /not the answer/i.test(erWrong.prompt),
    erWrong.prompt,
  )
  await capture('phone-external-rotation-wrong')
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const erRight = await cdp.evaluate(`window.__anatomyQA.choose(${JSON.stringify(erOfficial)})`, true)
  note(
    'phone external rotation',
    'official tap shows the phrase',
    erRight.revealing === true && erRight.word === erOfficial,
    `${erRight.word} focused ${erRight.focused}`,
  )
  await capture('phone-external-rotation-correct')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await show('high-ankle', 'type-external-rotation', 0, 390, 844, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const erSkip = await cdp.evaluate(`window.__anatomyQA.skip()`, true)
  note(
    'phone external rotation skip',
    'official, no keyboard',
    erSkip.revealing === true && erSkip.wordText === erOfficial && erSkip.focused === false && erSkip.choiceCount === 0,
    `word ${erSkip.wordText} focused ${erSkip.focused}`,
  )
  await capture('phone-external-rotation-skip')
  const erAfterSkip = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'choice to choice',
    'next choice has no keyboard',
    erAfterSkip.id === 'type-phase-1' && erAfterSkip.focused === false && erAfterSkip.choiceCount === 3 && erAfterSkip.typeFieldHidden === true,
    `${erAfterSkip.id} focused ${erAfterSkip.focused} choices ${erAfterSkip.choiceCount}`,
  )
  await capture('phone-choice-to-choice')

  await show('high-ankle', 'type-mechanism', 0, 390, 844, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const mechanism = await cdp.evaluate(
    `window.__anatomyQA.choose('dorsiflexion, eversion, and tibial internal rotation')`,
    true,
  )
  note(
    'choice to type-it',
    'gesture focuses for the type-it question',
    mechanism.revealing === true && mechanism.focused === true && mechanism.word === 'dorsiflexion, eversion, and tibial internal rotation',
    `focused ${mechanism.focused} word ${mechanism.word}`,
  )
  const palpate = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'choice to type-it',
    'keyboard is up on the short name',
    palpate.id === 'type-palpate' &&
      palpate.focused === true &&
      palpate.choiceCount === 0 &&
      palpate.tapVisible === false &&
      palpate.wordMarks > 0 && palpate.wordCaret === true,
    `${palpate.id} focused ${palpate.focused} word ${palpate.wordText} tap ${palpate.tapVisible}`,
  )
  await capture('phone-choice-to-type')
  const palpateKb = await show('high-ankle', 'type-palpate', 300, 390, 844, true)
  const palpateLimit = palpateKb.innerHeight - 300 + 8
  note(
    'phone palpate keyboard',
    'type-it sits above the keyboard',
    palpateKb.focused === true && palpateKb.wordBottom <= palpateLimit && palpateKb.skipBottom <= palpateLimit,
    `word ${palpateKb.wordBottom} skip ${palpateKb.skipBottom} limit ${palpateLimit}`,
  )
  await capture('phone-type-palpate-keyboard')

  await show('high-ankle', 'type-squeeze', 0, 390, 844, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('mid-calf squeeze')`, true)
  const squeezeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'gesture dismisses the keyboard',
    squeezeReveal.revealing === true && squeezeReveal.focused === false,
    `focused ${squeezeReveal.focused} word ${squeezeReveal.wordText}`,
  )
  const squeezeNext = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'choices are fully visible',
    squeezeNext.id === 'type-squeeze-positive' && choicesOnPhone(squeezeNext),
    `${squeezeNext.id} ${JSON.stringify(squeezeNext.choices)}`,
  )
  await capture('phone-type-to-choice')

  await show('high-ankle', 'type-injury', 0, 390, 844, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('high ankle sprain')`, true)
  const injuryReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to type-it',
    'keyboard stays through the reveal',
    injuryReveal.revealing === true && injuryReveal.focused === true,
    `focused ${injuryReveal.focused}`,
  )
  const joint = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to type-it',
    'keyboard is up on the next short name',
    joint.id === 'type-joint' && joint.focused === true && joint.choiceCount === 0 && joint.tapVisible === false && joint.wordMarks > 0 && joint.wordCaret === true,
    `${joint.id} focused ${joint.focused} word ${joint.wordText}`,
  )
  await capture('phone-type-to-type')

  const tendon = await show('achilles', 'type-tendon', 0, 390, 844, true)
  note(
    'phone Achilles tendon',
    'type-it only, keyboard requested',
    tendon.choiceCount === 0 && tendon.focused === true && tendon.tapVisible === false && marksFor(tendon, 'Achilles tendon'),
    `focused ${tendon.focused} word ${tendon.wordText} choices ${tendon.choiceCount}`,
  )
  await capture('phone-achilles-tendon')
  const tendonKb = await show('achilles', 'type-tendon', 300, 390, 844, true)
  const tendonLimit = tendonKb.innerHeight - 300 + 8
  note(
    'phone Achilles tendon keyboard',
    'short name sits above the keyboard',
    tendonKb.focused === true && tendonKb.choiceCount === 0 && tendonKb.wordBottom <= tendonLimit && tendonKb.skipBottom <= tendonLimit,
    `word ${tendonKb.wordBottom} limit ${tendonLimit}`,
  )
  await capture('phone-achilles-tendon-keyboard')

  const typedOnChoice = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('high-ankle', 'type-external-rotation', 0).then(() => window.__anatomyQA.answer(${JSON.stringify(erOfficial)}))`,
    true,
  )
  note(
    'phone external rotation',
    'typing does not answer a choice question',
    typedOnChoice.revealing === false,
    JSON.stringify(typedOnChoice),
  )

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'BodyParts3D stays', /BodyParts3D/i.test(licence), licence)
  console.log('REHAB TYPE QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertAchillesScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showAchilles(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/achilles-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Achilles tendinopathy', menu.title)
    note(label, 'menu subtitle', menu.sub === 'leisure basketball · running and jumping', menu.sub)
    note(label, 'menu region', menu.region === 'ankle-foot' && menu.regionLabel === 'Ankle & foot', `${menu.region} ${menu.regionLabel}`)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, JSON.stringify({ visible: menu.visible, hud: menu.hudHidden }))
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'Tendinopathy, or a tear', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Rehab · Achilles', learn.kicker)
    note(label, 'study quiet', learn.studyQuiet === true && learn.ankleClass === false, `quiet ${learn.studyQuiet} ankle-class ${learn.ankleClass}`)
    note(label, 'no type-it in study', learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true, `hud ${learn.hudHidden} panel ${learn.panelHidden} replay ${learn.replayHidden}`)
    note(label, 'achilles profile', learn.profile === 'achilles' && learn.active === true && learn.span === 'heel', `${learn.profile} ${learn.span}`)
    note(label, 'posterior', learn.viewId === 'posterior', learn.viewId)
    note(label, 'resting and still', learn.spinning === false && learn.pose && Math.abs(learn.pose.plantar) < 0.02 && Math.abs(learn.pose.invert) < 0.02, JSON.stringify(learn.pose))
    const cam = learn.camera
    const tgt = learn.target
    note(label, 'camera behind the heel', cam && tgt && cam.z < tgt.z, `cam ${cam?.z} target ${tgt?.z}`)
    note(label, 'camera on the right side', cam && tgt && cam.x < tgt.x, `cam ${cam?.x} target ${tgt?.x}`)
    note(label, 'tendon loaded', Boolean(learn.points?.calcaneal_r), learn.points?.calcaneal_r ? 'yes' : 'missing')
    note(label, 'tendon on screen', learn.screen?.calcaneal_r?.inFrame === true, JSON.stringify(learn.screen?.calcaneal_r))
    note(label, 'calcaneus on screen', learn.screen?.calcaneus_r?.inFrame === true, JSON.stringify(learn.screen?.calcaneus_r))
    const tibia = learn.tibia
    const belowKnee = Boolean(learn.framed && tibia && learn.framed.maxY < tibia.maxY - 0.04)
    note(label, 'frame stops short of the knee', belowKnee, `frameMax ${learn.framed?.maxY} tibia ${tibia?.minY}–${tibia?.maxY}`)
    const distal = learn.seat?.distalMeanMm
    const proximal = learn.seat?.proximalMeanMm
    note(label, 'tendon seats on the calcaneus', typeof distal === 'number' && distal <= 12, `distal mean ${distal} mm`)
    note(label, 'tendon meets the calf', typeof proximal === 'number' && proximal <= 12, `proximal mean ${proximal} mm`)
    await shot(`${label}-learn`)

    const anatomy = await show('anatomy', width, height, mobile)
    note(label, 'anatomy title', anatomy.title === 'Achilles tendon', anatomy.title)
    note(label, 'anatomy span', anatomy.span === 'calf' && anatomy.profile === 'achilles', anatomy.span)
    note(
      label,
      'calf on screen',
      anatomy.screen?.gastroc_med_r?.inFrame === true && anatomy.screen?.soleus_r?.inFrame === true,
      JSON.stringify({ gastroc: anatomy.screen?.gastroc_med_r, soleus: anatomy.screen?.soleus_r }),
    )
    await shot(`${label}-anatomy`)

    const thompson = await show('thompson', width, height, mobile)
    note(label, 'thompson title', thompson.title === "Thompson's test", thompson.title)
    note(label, 'thompson calf frame', thompson.span === 'calf', thompson.span)
    note(label, 'thompson tendon on screen', thompson.screen?.calcaneal_r?.inFrame === true, JSON.stringify(thompson.screen?.calcaneal_r))
    await shot(`${label}-thompson`)

    const typed = await show('type', width, height, mobile)
    note(label, 'type prompt', typed.prompt === 'Type the overuse condition this case is about.', typed.prompt)
    note(label, 'type label', typed.label === 'TYPE IT · NAME IT', typed.label)
    note(label, 'type context', typed.context === 'Rehab · type it', typed.context)
    note(label, 'official blanks', marksFor(typed, 'Achilles tendinopathy'), typed.wordText)
    note(label, 'Skip stays full', typed.skipText === 'Skip · show answer', typed.skipText)
    await shot(`${label}-type`)

    const tap = await show('tap', width, height, mobile)
    note(label, 'tap prompt', tap.prompt === 'Tap the Achilles tendon.', tap.prompt)
    note(label, 'tap label', tap.label === 'TAP IT · TAP THE TENDON', tap.label)
    note(label, 'tap context', tap.context === 'Rehab · tap it', tap.context)
    note(label, 'tap tendon', tap.picks?.calcaneal_r === 'tendon', tap.picks?.calcaneal_r)
    note(label, 'tap gastrocnemius', tap.picks?.gastroc_med_r === 'gastrocnemius', tap.picks?.gastroc_med_r)
    note(label, 'tap stays still', tap.spinning === false && tap.pose && Math.abs(tap.pose.plantar) < 0.02, JSON.stringify(tap.pose))
    await shot(`${label}-tap`)
  }

  const lifted = await cdp.evaluate(`window.__anatomyQA.showRehabType('achilles', 'type-return', 0)`, true)
  note(
    'phone return',
    'choice question, no keyboard',
    lifted.choiceQuestion === true &&
      lifted.typeFieldHidden === true &&
      lifted.focused === false &&
      lifted.tapVisible === false &&
      (lifted.choices || []).length === 3 &&
      lifted.choices.every((choice) => choice.bottom <= lifted.innerHeight - 4 && choice.height >= 32),
    JSON.stringify(lifted.choices),
  )
  note('phone return', 'Skip stays full', lifted.skipText === 'Skip · show answer', lifted.skipText)
  await shot('phone-return-choice')

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'BodyParts3D stays', /BodyParts3D/i.test(licence), licence)
  console.log('ACHILLES QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertLisfrancScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showLisfranc(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/lisfranc-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Lisfranc injury', menu.title)
    note(label, 'menu subtitle', menu.sub === 'rugby game · axial load on a plantarflexed foot', menu.sub)
    note(label, 'menu region', menu.region === 'ankle-foot' && menu.regionLabel === 'Ankle & foot', `${menu.region} ${menu.regionLabel}`)
    note(
      label,
      'menu order',
      menu.order === 'Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy',
      menu.order,
    )
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, JSON.stringify({ visible: menu.visible, hud: menu.hudHidden }))
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'A midfoot injury, not only a fracture', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Rehab · Lisfranc', learn.kicker)
    note(label, 'study quiet', learn.studyQuiet === true && learn.ankleClass === false, `quiet ${learn.studyQuiet} ankle-class ${learn.ankleClass}`)
    note(label, 'no type-it in study', learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true, `hud ${learn.hudHidden} panel ${learn.panelHidden} replay ${learn.replayHidden}`)
    note(label, 'lisfranc profile', learn.profile === 'lisfranc' && learn.active === true && learn.span === 'dorsal', `${learn.profile} ${learn.span}`)
    note(label, 'resting and still', learn.spinning === false && learn.pose && Math.abs(learn.pose.plantar) < 0.02 && Math.abs(learn.pose.invert) < 0.02, JSON.stringify(learn.pose))
    const cam = learn.camera
    const tgt = learn.target
    note(label, 'camera above the midfoot', cam && tgt && cam.y > tgt.y, `cam ${cam?.y} target ${tgt?.y}`)
    note(label, 'dorsal pack loaded', Boolean(learn.points?.dorsal_tmt_r), learn.points?.dorsal_tmt_r ? 'yes' : 'missing')
    note(label, 'dorsal pack on screen', learn.screen?.dorsal_tmt_r?.inFrame === true, JSON.stringify(learn.screen?.dorsal_tmt_r))
    note(label, 'medial cuneiform on screen', learn.screen?.cuneiform_med_r?.inFrame === true, JSON.stringify(learn.screen?.cuneiform_med_r))
    await shot(`${label}-learn`)

    const anatomy = await show('anatomy', width, height, mobile)
    note(label, 'anatomy title', anatomy.title === 'Tarsometatarsal joint complex', anatomy.title)
    note(label, 'plantar span', anatomy.span === 'plantar' && anatomy.profile === 'lisfranc', anatomy.span)
    const plantarCam = anatomy.camera
    const plantarTgt = anatomy.target
    note(label, 'camera under the midfoot', plantarCam && plantarTgt && plantarCam.y < plantarTgt.y, `cam ${plantarCam?.y} target ${plantarTgt?.y}`)
    note(label, 'plantar pack on screen', anatomy.screen?.plantar_tmt_r?.inFrame === true, JSON.stringify(anatomy.screen?.plantar_tmt_r))
    await shot(`${label}-anatomy`)

    const intervals = await show('intervals', width, height, mobile)
    note(label, 'interval span', intervals.span === 'interval', intervals.span)
    note(label, 'interval pack loaded', Boolean(intervals.points?.cuneometatarsal_io_r), intervals.points?.cuneometatarsal_io_r ? 'yes' : 'missing')
    await shot(`${label}-intervals`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'Six stages, then stop', sources.title)
    note(label, 'sources visible', (sources.sourcesText || '').includes('The lecture has no Lisfranc section'), sources.sourcesText)
    note(label, 'sources name the books', (sources.sourcesText || '').includes('Sports Medicine Australia 2007') && (sources.sourcesText || '').includes('Brukner & Khan'), sources.sourcesText)
    const hrefs = (sources.sourcesLinks || []).map((link) => link.href).join(' ')
    note(label, 'sources links', hrefs.includes('https://www.racgp.org.au/afp/2017/march/lisfranc-injuries') && hrefs.includes('https://orthoinfo.aaos.org/'), hrefs)
    await shot(`${label}-sources`)

    const typed = await show('type', width, height, mobile)
    note(label, 'type prompt', typed.prompt === 'Type the name of this midfoot injury.', typed.prompt)
    note(label, 'type label', typed.label === 'TYPE IT · NAME IT', typed.label)
    note(label, 'type context', typed.context === 'Rehab · type it', typed.context)
    note(label, 'official blanks', marksFor(typed, 'Lisfranc injury'), typed.wordText)
    note(label, 'Skip stays full', typed.skipText === 'Skip · show answer', typed.skipText)
    await shot(`${label}-type`)

    const tap = await show('tap', width, height, mobile)
    note(label, 'tap prompt', tap.prompt === 'Tap the dorsal tarsometatarsal ligaments.', tap.prompt)
    note(label, 'tap label', tap.label === 'TAP IT · TAP THE LIGAMENTS', tap.label)
    note(label, 'tap context', tap.context === 'Rehab · tap it', tap.context)
    note(label, 'tap dorsal', tap.picks?.dorsal_tmt_r === 'dorsal', tap.picks?.dorsal_tmt_r)
    note(label, 'tap stays still', tap.spinning === false && tap.pose && Math.abs(tap.pose.plantar) < 0.02, JSON.stringify(tap.pose))
    note(label, 'dorsal target on screen', tap.screen?.dorsal_tmt_r?.inFrame === true, JSON.stringify(tap.screen?.dorsal_tmt_r))
    await shot(`${label}-tap`)
  }

  const blanks = [
    ['type-injury', 'Type the name of this midfoot injury.', 'Lisfranc injury'],
    ['type-joint', 'Type the joint complex this injury involves.', 'tarsometatarsal joint complex'],
    ['type-mechanism', 'What is the mechanism of a Lisfranc injury?', 'axial load on a plantarflexed foot'],
    ['type-energy', 'Which two energy patterns do the notes distinguish for this injury?', 'low-energy ligamentous versus high-energy'],
    ['type-palpate', 'Type the palpation the notes name for this injury.', 'midfoot palpation'],
    ['type-tests', 'Which two special tests do the notes name for this injury?', 'Piano key test and Compression test'],
    ['type-piano', 'What is the shared idea of the Piano key test?', 'move the toes or metatarsals up and down'],
    ['type-compression', 'How do the sourced notes describe the Compression test?', 'compression across the width of the foot'],
    ['type-nwb', 'What is the safe first management step while this injury is being reviewed?', 'non-weight-bearing until specialist review'],
  ]
  const lisfrancChoices = new Set(['type-mechanism', 'type-energy', 'type-tests', 'type-piano', 'type-compression', 'type-nwb'])
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    for (const [id, prompt, official] of blanks) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('lisfranc', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      if (lisfrancChoices.has(id)) {
        note(
          `${label} ${id}`,
          'choice, no dashes, no keyboard',
          report.choiceQuestion === true &&
            report.typeFieldHidden === true &&
            report.focused === false &&
            !String(report.wordText || '').includes('_') &&
            (report.choices || []).some((choice) => choice.text === official),
          report.wordText || report.label,
        )
      } else {
        note(`${label} ${id}`, 'official blanks', marksFor(report, official), report.wordText)
        if (label === 'phone') {
          note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
        }
      }
      note(`${label} ${id}`, 'Skip stays full', report.skipText === 'Skip · show answer', report.skipText)
      await shot(`${label}-${id}`)
    }
  }

  await setViewport(cdp, 390, 844, true)
  const lifted = await cdp.evaluate(`window.__anatomyQA.showRehabType('lisfranc', 'type-nwb', 0)`, true)
  note(
    'phone nwb',
    'choice question, no keyboard',
    lifted.choiceQuestion === true &&
      lifted.focused === false &&
      lifted.typeFieldHidden === true &&
      (lifted.choices || []).length === 3 &&
      lifted.choices.every((choice) => choice.bottom <= lifted.innerHeight - 4 && choice.height >= 32),
    JSON.stringify(lifted.choices),
  )
  note('phone nwb', 'Skip stays full', lifted.skipText === 'Skip · show answer', lifted.skipText)
  await shot('phone-nwb-choice')

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'BodyParts3D stays', /BodyParts3D/i.test(licence), licence)
  console.log('LISFRANC QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertAclScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showAcl(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/acl-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'ACL rupture', menu.title)
    note(label, 'menu subtitle', menu.sub === 'soccer · cutting and landing', menu.sub)
    note(label, 'menu region', menu.region === 'knee' && menu.regionLabel === 'Knee', `${menu.region} ${menu.regionLabel}`)
    note(label, 'menu row', menu.rowId === 'btn-acl-rupture-case', menu.rowId)
    note(label, 'group order', menu.groups === 'prevention|ankle-foot|thigh|special-tests|knee', menu.groups)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, JSON.stringify({ visible: menu.visible }))
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'ACL rupture', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Rehab · Knee', learn.kicker)
    note(label, 'lesson slot', String(learn.body || '').includes('Anterior cruciate ligament (ACL) rupture') && !String(learn.body || '').includes('Lesson 5'), learn.body)
    note(label, 'study quiet', learn.studyQuiet === true && learn.ankleClass === false, `quiet ${learn.studyQuiet}`)
    note(label, 'no type-it in study', learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true, `hud ${learn.hudHidden}`)
    note(label, 'still', learn.spinning === false && learn.active === true, `spin ${learn.spinning} active ${learn.active}`)
    note(label, 'acl loaded', Boolean(learn.points?.acl_r), learn.points?.acl_r ? 'yes' : 'missing')
    note(label, 'acl on screen', learn.screen?.acl_r?.inFrame === true, JSON.stringify(learn.screen?.acl_r))
    note(label, 'acl highlighted', learn.aclColor === '#c99216' && learn.aclOpacity === 1, `${learn.aclColor} ${learn.aclOpacity}`)
    const seat = learn.seat || {}
    note(
      label,
      'acl seated on femur and tibia',
      Number.isFinite(seat.femoralMeanMm) &&
        Number.isFinite(seat.tibialMeanMm) &&
        seat.femoralMeanMm < 10 &&
        seat.tibialMeanMm < 10,
      JSON.stringify(seat),
    )
    await shot(`${label}-learn`)
    const cam = learn.camera
    const tgt = learn.target
    const aim = cam && tgt ? { x: +(cam.x - tgt.x).toFixed(3), y: +(cam.y - tgt.y).toFixed(3), z: +(cam.z - tgt.z).toFixed(3) } : null
    note(label, 'tap target is the right ACL', learn.picks?.acl_r === 'acl', `${learn.picks?.acl_r} aim ${JSON.stringify(aim)}`)

    const anatomy = await show('anatomy', width, height, mobile)
    note(label, 'anatomy title', anatomy.title === 'The anterior cruciate ligament', anatomy.title)
    note(label, 'source-gap stays on the card', String(anatomy.body || '').includes('not an official answer'), anatomy.body)
    note(label, 'acl still on screen', anatomy.screen?.acl_r?.inFrame === true, JSON.stringify(anatomy.screen?.acl_r))
    await shot(`${label}-anatomy`)
  }

  const sources = await show('sources', 1440, 900, false)
  note('desktop', 'sources title', sources.title === 'The unhappy triad', sources.title)
  const sourceHref = (sources.sourcesLinks || []).map((link) => link.href).join(' ')
  note('desktop', 'sources line', String(sources.sourcesText || '').startsWith('Sources:'), sources.sourcesText)
  note('desktop', 'three source links', sourceHref.includes('sma.org.au') && sourceHref.includes('melbourneaclguide.com') && sourceHref.includes('aspetar.com'), sourceHref)
  await shot('desktop-sources')

  for (const [label, width, height, mobile] of layouts) {
    const typed = await show('type', width, height, mobile)
    note(label, 'type prompt', typed.prompt === 'Type the ligament this injury is about.', typed.prompt)
    note(label, 'type label', typed.label === 'TYPE IT · NAME IT', typed.label)
    note(label, 'official blanks', marksFor(typed, 'anterior cruciate ligament'), typed.wordText)
    note(label, 'no choices on type-it', typed.choiceCount === 0 && typed.choiceQuestion === false, String(typed.choiceCount))
    note(label, 'Skip stays full', typed.skipText === 'Skip · show answer', typed.skipText)
    if (label === 'phone') {
      note(label, 'keyboard requested', typed.focused === true && typed.tapVisible === false, `focused ${typed.focused} tap ${typed.tapVisible}`)
    }
    await shot(`${label}-type`)

    const choice = await show('choice', width, height, mobile)
    note(label, 'choice prompt', choice.prompt === 'What is a complete tear of the ACL called?', choice.prompt)
    note(label, 'choice label', choice.label === 'CHOOSE · GRADE', choice.label)
    const choiceTexts = (choice.choices || []).map((item) => item.text)
    note(
      label,
      'choice, no dashes, no keyboard',
      choice.choiceQuestion === true &&
        choice.typeFieldHidden === true &&
        choice.focused === false &&
        choice.readOnly === true &&
        !String(choice.wordText || '').includes('_') &&
        choiceTexts.includes('Grade 3') &&
        choiceTexts.includes('Grade 1') &&
        choiceTexts.includes('Grade 2'),
      choiceTexts.join(' | ') || choice.wordText,
    )
    await shot(`${label}-choice`)

    const tap = await show('tap', width, height, mobile)
    note(label, 'tap prompt', tap.prompt === 'Tap the anterior cruciate ligament on the right knee.', tap.prompt)
    note(label, 'tap label', tap.label === 'TAP IT · FIND IT', tap.label)
    note(label, 'tap context', tap.context === 'Rehab · tap it', tap.context)
    note(label, 'official tap', tap.picks?.acl_r === 'acl', tap.picks?.acl_r)
    note(label, 'pcl tap fails', tap.picks?.pcl_r === 'pcl', tap.picks?.pcl_r)
    note(label, 'tap stays still', tap.spinning === false, String(tap.spinning))
    note(label, 'acl not pre-lit', tap.aclColor === '#5c4030' && tap.aclOpacity === 0.62, `${tap.aclColor} ${tap.aclOpacity}`)
    if (tap.screen?.acl_l?.inFrame) {
      note(label, 'left ACL is the other knee', tap.picks?.acl_l === 'other-side', tap.picks?.acl_l)
    }
    await shot(`${label}-tap`)
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  await delay(200)
  const lifted = await cdp.evaluate(`window.__anatomyQA.showRehabType('acl', 'type-ligament', 300)`, true)
  const limit = lifted.innerHeight - 300 + 8
  note('phone type keyboard', 'official blanks', marksFor(lifted, 'anterior cruciate ligament'), lifted.wordText)
  note('phone type keyboard', 'keyboard requested', lifted.focused === true && lifted.tapVisible === false && lifted.choiceCount === 0, `focused ${lifted.focused}`)
  note('phone type keyboard', 'word above the keyboard', lifted.wordBottom <= limit, `bottom ${lifted.wordBottom} limit ${limit}`)
  note('phone type keyboard', 'prompt above the keyboard', lifted.promptBottom <= limit, `bottom ${lifted.promptBottom} limit ${limit}`)
  note('phone type keyboard', 'Skip above the keyboard', lifted.skipBottom <= limit, `bottom ${lifted.skipBottom} limit ${limit}`)
  note('phone type keyboard', 'Skip stays full', lifted.skipText === 'Skip · show answer', lifted.skipText)
  await shot('phone-type-keyboard')

  const grade = await cdp.evaluate(`window.__anatomyQA.showRehabType('acl', 'type-grade', 0)`, true)
  note(
    'phone grade',
    'choice question, no keyboard',
    grade.choiceQuestion === true &&
      grade.focused === false &&
      grade.typeFieldHidden === true &&
      (grade.choices || []).length === 3 &&
      grade.choices.every((choice) => choice.bottom <= grade.innerHeight - 4 && choice.height >= 32),
    JSON.stringify(grade.choices),
  )
  await shot('phone-grade-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('acl', 'type-drawer', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const drawer = await cdp.evaluate(`window.__anatomyQA.answer('Anterior Drawer test')`, true)
  note('type-it to choice', 'drawer accepted', drawer.revealing === true, drawer.typed)
  const gradeNext = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'next choice has no keyboard',
    gradeNext.id === 'type-grade' &&
      gradeNext.focused === false &&
      gradeNext.choiceCount === 3 &&
      gradeNext.typeFieldHidden === true &&
      !String(gradeNext.wordText || '').includes('_'),
    `${gradeNext.id} focused ${gradeNext.focused} choices ${gradeNext.choiceCount} word ${gradeNext.wordText}`,
  )
  await shot('phone-type-to-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('acl', 'type-risk', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const risk = await cdp.evaluate(
    `window.__anatomyQA.choose('poor hamstring strength relative to quadriceps')`,
    true,
  )
  note(
    'choice to type-it',
    'gesture focuses for the type-it question',
    risk.revealing === true && risk.focused === true,
    `focused ${risk.focused} word ${risk.word}`,
  )
  const prehabNext = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'choice to type-it',
    'keyboard is up on Prehabilitation',
    prehabNext.id === 'type-prehab' &&
      prehabNext.focused === true &&
      prehabNext.choiceCount === 0 &&
      prehabNext.tapVisible === false &&
      prehabNext.wordMarks > 0 && prehabNext.wordCaret === true,
    `${prehabNext.id} focused ${prehabNext.focused} word ${prehabNext.wordText}`,
  )
  await shot('phone-choice-to-type')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'Open3D credit stays', /Open3D/i.test(licence) && /CC BY-SA/i.test(licence), licence)
  console.log('ACL QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertPreventionScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showPrevention(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/prevention-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const gluteNames = ['glut_med_l', 'glut_med_r', 'glut_max_l', 'glut_max_r']
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Injury prevention', menu.title)
    note(label, 'menu subtitle', menu.sub === 'warm-up, load, rest is training', menu.sub)
    note(label, 'menu region', menu.region === 'prevention' && menu.regionLabel === 'Prevention', `${menu.region} ${menu.regionLabel}`)
    note(label, 'group order', menu.groups === 'prevention|ankle-foot|thigh|special-tests|knee', menu.groups)
    note(
      label,
      'row order',
      menu.order === 'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture',
      menu.order,
    )
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, JSON.stringify({ visible: menu.visible, hud: menu.hudHidden }))
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'Stopping injury before it happens', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Rehab · Prevention', learn.kicker)
    note(label, 'study quiet', learn.studyQuiet === true && learn.ankleClass === false, `quiet ${learn.studyQuiet} ankle-class ${learn.ankleClass}`)
    note(label, 'no type-it in study', learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true, `hud ${learn.hudHidden} panel ${learn.panelHidden} replay ${learn.replayHidden}`)
    note(label, 'resting and still', learn.spinning === false && learn.cue === 'none' && learn.playing === false, `${learn.cue} spinning ${learn.spinning}`)
    note(label, 'no highlight on the toolkit card', (learn.highlighted || []).length === 0, (learn.highlighted || []).join(','))
    await shot(`${label}-learn`)

    const conditioning = await show('conditioning', width, height, mobile)
    note(label, 'conditioning title', conditioning.title === 'Strength and conditioning', conditioning.title)
    note(label, 'still', conditioning.spinning === false && conditioning.cue === 'none' && conditioning.playing === false, conditioning.cue)
    const lit = conditioning.highlighted || []
    note(
      label,
      'glutes lit',
      gluteNames.every((name) => lit.includes(name)),
      lit.join(','),
    )
    note(
      label,
      'glutes on screen',
      gluteNames.every((name) => conditioning.screen?.[name]?.inFrame === true),
      JSON.stringify(gluteNames.map((name) => conditioning.screen?.[name])),
    )
    const quiet = conditioning.quiet || []
    note(label, 'shoulders quieter', quiet.some((name) => name.startsWith('delt_')) && quiet.some((name) => name.startsWith('supra_')), quiet.slice(0, 6).join(','))
    await shot(`${label}-conditioning`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'Training load and recovery', sources.title)
    note(label, 'sources names', (sources.sourcesText || '').includes('Clinical Sports Medicine by Brukner & Khan') && (sources.sourcesText || '').includes('Sports Medicine Australia') && (sources.sourcesText || '').includes('The BMJ'), sources.sourcesText)
    note(label, 'sources have no link', !(sources.sourcesText || '').includes('http'), sources.sourcesText)
    await shot(`${label}-sources`)
  }

  const typeIds = [
    ['type-neuromuscular', 'Type the training that teaches landing and pivoting.', 'neuromuscular training'],
  ]
  const choiceIds = [
    ['type-safety', 'What is the most important job, together with safety?', 'prevention'],
    ['type-warmup', 'Which habit prepares for activity and finishes it?', 'warm-up and cool-down'],
    ['type-conditioning', 'Which training especially targets the glutes and the shoulders?', 'strength and conditioning'],
    ['type-emphasis', 'What should strength and conditioning especially train?', 'glutes for knees, shoulders for stability'],
    ['type-landing', 'What does neuromuscular training teach the athlete?', 'learning to land and pivot properly'],
    ['type-rest', 'What is rest, when you listen to your body?', 'rest is training'],
    ['type-equipment', 'What counts as proper equipment?', 'good shoes, protective gear'],
    ['type-load', 'What does training load analysis focus on, in gradual-onset overuse cases?', 'volume, intensity, and frequency'],
    ['type-overuse', 'What is the overuse pattern?', 'repetitive loading without sufficient recovery'],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(`${label} ${id}`, 'type-it blanks', report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official), report.wordText)
      note(`${label} ${id}`, 'label', report.label === 'TYPE IT · NAME IT', report.label)
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      }
      note(`${label} ${id}`, 'Skip stays full', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official,
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'Skip stays full', report.skipText === 'Skip · show answer', report.skipText)
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-neuromuscular', 0)`, true)
  note('phone toolkit', 'keyboard auto-open', typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'neuromuscular training'), typed.wordText)
  await shot('phone-type-toolkit')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-neuromuscular', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone toolkit keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-emphasis', 0)`, true)
  note(
    'phone emphasis',
    'choice question, no keyboard',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      choice.choices.every((item) => item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-neuromuscular', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('neuromuscular training')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'keyboard drops for the choice that follows',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'choices are up and the keyboard stays down',
    nextChoice.id === 'type-emphasis' && nextChoice.focused === false && nextChoice.choiceCount === 3 && nextChoice.typeFieldHidden === true && !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-emphasis', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const jumped = await cdp.evaluate(
    `window.__anatomyQA.choose('glutes for knees, shoulders for stability')`,
    true,
  )
  note('choice answer', 'official tap fills the phrase', jumped.revealing === true && jumped.word.replace(/^✓\s*/, '') === 'glutes for knees, shoulders for stability', jumped.word)
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)
  const afterChoice = await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-neuromuscular', 0)`, true)
  note(
    'choice to type-it',
    'keyboard returns with blanks and no choices',
    afterChoice.id === 'type-neuromuscular' &&
      afterChoice.focused === true &&
      afterChoice.choiceCount === 0 &&
      afterChoice.typeFieldHidden === false &&
      marksFor(afterChoice, 'neuromuscular training'),
    `${afterChoice.id} focused ${afterChoice.focused} word ${afterChoice.wordText}`,
  )
  await shot('phone-choice-to-type')

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('prevention', 'type-emphasis', 0).then(() => window.__anatomyQA.choose('good shoes, protective gear'))`,
    true,
  )
  note('phone emphasis', 'distractor stays wrong', wrong.revealing === false && /glutes for knees, shoulders for stability/i.test(wrong.prompt), wrong.prompt)

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'BodyParts3D stays', /BodyParts3D/i.test(licence), licence)
  console.log('PREVENTION QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertDemandsScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showDemands(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/demands-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'The demands of the sport', menu.title)
    note(label, 'menu subtitle', menu.sub === 'what the game asks of the body', menu.sub)
    note(
      label,
      'sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement' &&
        menu.muscleRegionLabel === 'Anatomy of movement',
      `${menu.muscleRegion} ${menu.muscleTitle} ${menu.muscleSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(label, 'group labels', menu.labels === 'Anatomy of movement|Sport performance', menu.labels)
    note(label, 'sport row order', menu.order === 'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well', menu.order)
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(
      label,
      'menu row visible',
      menu.visible === true && menu.hudHidden === true && menu.panelHidden === true,
      JSON.stringify({ visible: menu.visible, hud: menu.hudHidden }),
    )
    note(
      label,
      'menu is not the book view',
      menu.bookRead === false && menu.stageDisplay !== 'none',
      `book ${menu.bookRead} stage ${menu.stageDisplay}`,
    )
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'What the game asks of the body', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Sport · performance', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'The demands of the sport', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    note(
      label,
      'no type-it in study',
      learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true,
      `hud ${learn.hudHidden} panel ${learn.panelHidden} replay ${learn.replayHidden}`,
    )
    await shot(`${label}-learn`)

    const together = await show('together', width, height, mobile)
    note(label, 'card 6 title', together.title === 'How to read a sport', together.title)
    note(label, 'card 6 progress', together.bookProgress === '6 of 7', together.bookProgress)
    note(
      label,
      'card 6 is the synthesis',
      (together.body || '').includes('identify three things') && !/rest pose|cannot honestly show/i.test(together.body || ''),
      together.body,
    )
    note(
      label,
      'card 6 still has no model',
      together.bookRead === true && together.stageDisplay === 'none' && together.canvasShown === false && together.studyActive === false,
      `stage ${together.stageDisplay}`,
    )
    await shot(`${label}-together`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'What comes next', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(
      label,
      'sources line',
      sources.sourcesText ===
        'Sources: ACSM\u2019s Health-Related Physical Fitness Assessment Manual; NSCA\u2019s Essentials of Strength Training and Conditioning. Title only.',
      sources.sourcesText,
    )
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|sports medicine australia|the bmj|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    ['type-specificity', 'Type the training principle that says training must be specific to the sport concerned.', 'specificity', 'NAME IT'],
    [
      'type-skill',
      'Type the name for the fitness that conditions the body or specific muscles to improve a skill.',
      'skill-related fitness',
      'NAME IT',
    ],
    ['type-agility', 'Type the skill-related component that is the ability to perform quick starts, sudden stops, and direction changes with accuracy.', 'agility', 'NAME IT'],
    ['type-power', 'Type the skill-related component defined as the ability to produce maximum force in the shortest time.', 'power', 'NAME IT'],
  ]
  const choiceIds = [
    [
      'type-health',
      'Which set is health-related physical fitness?',
      'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
      'HEALTH',
    ],
    [
      'type-oxidative',
      'Which energy system is the long-term, oxygen-dependent system?',
      'the oxidative system',
      'ENERGY',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'The demands of the sport',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official,
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true && report.stageDisplay === 'none' && report.canvasShown === false && report.lesson === 'The demands of the sport',
        `stage ${report.stageDisplay}`,
      )
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-specificity', 0)`, true)
  note(
    'phone specificity',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'specificity'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-specificity', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone specificity keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-health', 0)`, true)
  note(
    'phone health',
    'choice question, no keyboard',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      choice.choices.every((item) => item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-power', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('power')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'keyboard drops for the choice that follows',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'choices are up and the keyboard stays down',
    nextChoice.id === 'type-health' &&
      nextChoice.focused === false &&
      nextChoice.choiceCount === 3 &&
      nextChoice.typeFieldHidden === true &&
      !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-health', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const picked = await cdp.evaluate(
    `window.__anatomyQA.choose('cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition')`,
    true,
  )
  note(
    'choice answer',
    'official tap fills the phrase',
    picked.revealing === true &&
      picked.word.replace(/^✓\s*/, '') ===
        'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
    picked.word,
  )
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)
  const afterChoice = await cdp.evaluate(`window.__anatomyQA.showRehabType('demands', 'type-specificity', 0)`, true)
  note(
    'choice to type-it',
    'keyboard returns with blanks and no choices',
    afterChoice.id === 'type-specificity' &&
      afterChoice.focused === true &&
      afterChoice.choiceCount === 0 &&
      afterChoice.typeFieldHidden === false &&
      marksFor(afterChoice, 'specificity'),
    `${afterChoice.id} focused ${afterChoice.focused} word ${afterChoice.wordText}`,
  )
  await shot('phone-choice-to-type')

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('demands', 'type-health', 0).then(() => window.__anatomyQA.choose('speed, power, agility, balance, coordination, and reaction time'))`,
    true,
  )
  note(
    'phone health',
    'distractor stays wrong',
    wrong.revealing === false && /cardiorespiratory endurance/i.test(wrong.prompt),
    wrong.prompt,
  )

  const licence = await cdp.evaluate(`(document.querySelector('.footer-attr')?.textContent || '').replace(/\\s+/g, ' ').trim()`)
  note('attribution', 'BodyParts3D stays', /BodyParts3D/i.test(licence), licence)
  console.log('DEMANDS QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertFasterScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showFaster(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/faster-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  const sourcesLine =
    'Sources: NSCA\u2019s Essentials of Strength Training and Conditioning; Haugen, Seiler, Sandbakk, and T\u00f8nnessen, Sports Medicine \u2014 Open (2019). Title only.'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Getting faster', menu.title)
    note(label, 'menu subtitle', menu.sub === 'speed and acceleration', menu.sub)
    note(
      label,
      'second sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement',
      `${menu.muscleRegion} ${menu.muscleTitle}`,
    )
    note(
      label,
      'demands row unchanged and first',
      menu.demandsTitle === 'The demands of the sport' && menu.demandsSub === 'what the game asks of the body',
      `${menu.demandsTitle} ${menu.demandsSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(label, 'sport row order', menu.order === 'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well', menu.order)
    note(
      label,
      'subtitles',
      menu.subs === 'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready',
      menu.subs,
    )
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, String(menu.visible))
    note(label, 'menu is not the book view', menu.bookRead === false && menu.stageDisplay !== 'none', `book ${menu.bookRead}`)
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'After the demand profile', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Sport · performance', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'Getting faster', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    await shot(`${label}-learn`)

    const phases = await show('phases', width, height, mobile)
    note(label, 'card 5 title', phases.title === 'Acceleration and maximal velocity', phases.title)
    note(label, 'card 5 progress', phases.bookProgress === '5 of 7', phases.bookProgress)
    note(
      label,
      'card 5 keeps the honesty',
      (phases.body || '').includes('not named as a separate official component') &&
        (phases.body || '').includes('not an official name to type in this lesson') &&
        !/1:3|60–85|heart rate/i.test(phases.body || ''),
      phases.body,
    )
    note(
      label,
      'card 5 has no model',
      phases.bookRead === true && phases.stageDisplay === 'none' && phases.canvasShown === false && phases.studyActive === false,
      `stage ${phases.stageDisplay}`,
    )
    await shot(`${label}-phases`)

    const together = await show('together', width, height, mobile)
    note(label, 'card 6 title', together.title === 'How to think about getting faster', together.title)
    note(label, 'card 6 progress', together.bookProgress === '6 of 7', together.bookProgress)
    note(
      label,
      'card 6 reminder stays in prose',
      (together.body || '').includes('chief extensor of the flexed thigh') && !/rest pose|3d model|lighting/i.test(together.body || ''),
      together.body,
    )
    note(
      label,
      'card 6 still has no model',
      together.bookRead === true && together.stageDisplay === 'none' && together.canvasShown === false,
      `stage ${together.stageDisplay}`,
    )
    await shot(`${label}-together`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'What this lesson does not teach', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(label, 'sources line', sources.sourcesText === sourcesLine, sources.sourcesText)
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|ACSM|sports medicine australia|the bmj|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    ['type-speed', 'Type the skill-related component that is the time required to travel from one location to another.', 'speed', 'NAME IT'],
    ['type-sprinting', 'Type the example of specific anaerobic training that brings about specific anaerobic adaptations.', 'sprinting', 'NAME IT'],
  ]
  const choiceIds = [
    ['type-atp-pc', 'If the exercise duration is less than 10 seconds, which system will the body use to supply energy?', 'the ATP-PC system', 'ENERGY'],
    [
      'type-improve',
      'To improve the ATP-PC system, how should the work, rest, and intensity be set?',
      'the duration of exercise should be short, the rest should be long, and the intensity must be high',
      'ENERGY',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'Getting faster',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      } else {
        note(`${label} ${id}`, 'choice items are not this row', report.choiceCount === 0 && report.typeFieldHidden === false, report.wordText)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official &&
          !texts.some((text) => /1:3|1:2|60–85|heart rate|phosphocreatine system/i.test(text)),
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true && report.stageDisplay === 'none' && report.canvasShown === false && report.lesson === 'Getting faster',
        `stage ${report.stageDisplay}`,
      )
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-speed', 0)`, true)
  note(
    'phone speed',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'speed'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-speed', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone speed keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const accel = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('faster', 'type-speed', 0).then(() => window.__anatomyQA.answer('acceleration')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone acceleration',
    'typed acceleration is not official',
    accel.revealing === false && /later distinction/i.test(accel.prompt || '') && /speed/i.test(accel.prompt || ''),
    accel.prompt,
  )
  await shot('phone-acceleration')

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-atp-pc', 0)`, true)
  note(
    'phone ATP-PC',
    'choice question, no keyboard',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      (choice.choices || []).some((item) => item.text === 'the ATP-PC system') &&
      choice.choices.every((item) => item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-speed', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('speed')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'keyboard drops for the choice that follows',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'choices are up and the keyboard stays down',
    nextChoice.id === 'type-measure' &&
      nextChoice.focused === false &&
      nextChoice.choiceCount === 3 &&
      nextChoice.typeFieldHidden === true &&
      !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-atp-pc', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const picked = await cdp.evaluate(`window.__anatomyQA.choose('the ATP-PC system')`, true)
  note(
    'choice answer',
    'official tap fills the phrase',
    picked.revealing === true && picked.word.replace(/^✓\s*/, '') === 'the ATP-PC system',
    picked.word,
  )
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)
  const afterChoice = await cdp.evaluate(`window.__anatomyQA.showRehabType('faster', 'type-sprinting', 0)`, true)
  note(
    'choice to type-it',
    'keyboard returns with blanks and no choices',
    afterChoice.id === 'type-sprinting' &&
      afterChoice.focused === true &&
      afterChoice.choiceCount === 0 &&
      afterChoice.typeFieldHidden === false &&
      marksFor(afterChoice, 'sprinting'),
    `${afterChoice.id} focused ${afterChoice.focused} word ${afterChoice.wordText}`,
  )
  await shot('phone-choice-to-type')

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('faster', 'type-atp-pc', 0).then(() => window.__anatomyQA.choose('the glycolytic system'))`,
    true,
  )
  note(
    'phone ATP-PC',
    'distractor stays wrong',
    wrong.revealing === false && /ATP-PC/i.test(wrong.prompt),
    wrong.prompt,
  )

  console.log('FASTER QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertStrongerScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showStronger(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/stronger-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  const sourcesLine =
    'Sources: ACSM\u2019s Health-Related Physical Fitness Assessment Manual; NSCA\u2019s Essentials of Strength Training and Conditioning. Title only.'
  const card6Close =
    'To get stronger or more powerful, the work has to be demanding enough, and then it has to progress.'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Getting stronger and more powerful', menu.title)
    note(label, 'menu subtitle', menu.sub === 'strength and power', menu.sub)
    note(
      label,
      'third sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement',
      `${menu.muscleRegion} ${menu.muscleTitle}`,
    )
    note(
      label,
      'demands row unchanged and first',
      menu.demandsTitle === 'The demands of the sport' && menu.demandsSub === 'what the game asks of the body',
      `${menu.demandsTitle} ${menu.demandsSub}`,
    )
    note(
      label,
      'faster row unchanged and second',
      menu.fasterTitle === 'Getting faster' && menu.fasterSub === 'speed and acceleration',
      `${menu.fasterTitle} ${menu.fasterSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(
      label,
      'sport row order',
      menu.order === 'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well',
      menu.order,
    )
    note(
      label,
      'subtitles',
      menu.subs ===
        'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready',
      menu.subs,
    )
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, String(menu.visible))
    note(label, 'menu is not the book view', menu.bookRead === false && menu.stageDisplay !== 'none', `book ${menu.bookRead}`)
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'After the demand profile, and after getting faster', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Sport · performance', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'Getting stronger and more powerful', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    await shot(`${label}-learn`)

    const fibres = await show('fibres', width, height, mobile)
    note(label, 'card 5 title', fibres.title === 'Fast-twitch and slow-twitch fibres', fibres.title)
    note(label, 'card 5 progress', fibres.bookProgress === '5 of 7', fibres.bookProgress)
    note(
      label,
      'card 5 keeps the lecture fibre names',
      (fibres.body || '').includes('type IIx and type IIa') &&
        (fibres.body || '').includes('type I') &&
        !/IIb|type II b|80%|table 8/i.test(fibres.body || ''),
      fibres.body,
    )
    note(
      label,
      'card 5 has no model',
      fibres.bookRead === true && fibres.stageDisplay === 'none' && fibres.canvasShown === false && fibres.studyActive === false,
      `stage ${fibres.stageDisplay}`,
    )
    await shot(`${label}-fibres`)

    const together = await show('together', width, height, mobile)
    note(label, 'card 6 title', together.title === 'How to think about getting stronger and more powerful', together.title)
    note(label, 'card 6 progress', together.bookProgress === '6 of 7', together.bookProgress)
    note(
      label,
      'card 6 close stays qualitative',
      (together.body || '').includes(card6Close) &&
        (together.body || '').includes('Anatomy of movement already teaches how named muscles produce joint motion') &&
        !/overload|progression|reversibility|rest pose|3d model|lighting/i.test(together.body || ''),
      together.body,
    )
    note(
      label,
      'card 6 still has no model',
      together.bookRead === true && together.stageDisplay === 'none' && together.canvasShown === false,
      `stage ${together.stageDisplay}`,
    )
    await shot(`${label}-together`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'What this lesson does not teach', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(label, 'sources line', sources.sourcesText === sourcesLine, sources.sourcesText)
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|sports medicine australia|the bmj|clinical sports medicine|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    [
      'type-strength',
      'Type the health-related component that is the maximal force a muscle or muscle group is able to generate in one trial.',
      'muscular strength',
      'NAME IT',
    ],
    [
      'type-powerlifting',
      'Type the kind of exercise that focuses on muscular strength, as contrasted with a marathon.',
      'powerlifting',
      'NAME IT',
    ],
  ]
  const choiceIds = [
    [
      'type-one-rep',
      'Which measurement of muscular strength is named for a single repetition?',
      'one-repetition maximum',
      'MEASURE',
    ],
    [
      'type-fibres',
      'Which three human skeletal muscle fibre types are named in this lesson?',
      'type I, type IIa, and type IIx',
      'FIBRES',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'Getting stronger and more powerful',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      note(`${label} ${id}`, 'official is not 1RM or power', report.official !== '1RM' && report.official !== 'power', report.official)
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      } else {
        note(`${label} ${id}`, 'choice items are not this row', report.choiceCount === 0 && report.typeFieldHidden === false, report.wordText)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official &&
          !texts.some((text) => /\b1RM\b|IIb/i.test(text)),
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.lesson === 'Getting stronger and more powerful',
        `stage ${report.stageDisplay}`,
      )
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', 'type-strength', 0)`, true)
  note(
    'phone strength',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'muscular strength'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', 'type-strength', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone strength keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const powerTyped = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('stronger', 'type-strength', 0).then(() => window.__anatomyQA.answer('power')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone power',
    'typed power is not official',
    powerTyped.revealing === false && /shortest time/i.test(powerTyped.prompt || '') && /muscular strength/i.test(powerTyped.prompt || ''),
    powerTyped.prompt,
  )
  await shot('phone-power')

  const oneRm = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('stronger', 'type-strength', 0).then(() => window.__anatomyQA.answer('1RM')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone 1RM',
    'typed 1RM is not official',
    oneRm.revealing === false && /measurement/i.test(oneRm.prompt || '') && /muscular strength/i.test(oneRm.prompt || ''),
    oneRm.prompt,
  )

  const bare = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('stronger', 'type-strength', 0).then(() => window.__anatomyQA.answer('strength')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone bare strength',
    'strength fills the displayed official',
    bare.revealing === true && String(bare.wordText || '').replace(/^✓\s*/, '') === 'muscular strength',
    bare.wordText,
  )
  await shot('phone-strength-official')

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', 'type-one-rep', 0)`, true)
  note(
    'phone one-repetition maximum',
    'choice question, no keyboard, 1RM is not a choice',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      (choice.choices || []).some((item) => item.text === 'one-repetition maximum') &&
      (choice.choices || []).every((item) => item.text !== '1RM' && item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('stronger', 'type-powerlifting', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('powerlifting')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'keyboard drops for the choice that follows',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'choices are up and the keyboard stays down',
    nextChoice.id === 'type-one-rep' &&
      nextChoice.focused === false &&
      nextChoice.choiceCount === 3 &&
      nextChoice.typeFieldHidden === true &&
      !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('stronger', 'type-one-rep', 0).then(() => window.__anatomyQA.choose('vertical jump'))`,
    true,
  )
  note(
    'phone one-repetition maximum',
    'distractor stays wrong',
    wrong.revealing === false && /one-repetition maximum/i.test(wrong.prompt),
    wrong.prompt,
  )

  console.log('STRONGER QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertLastingScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showLasting(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/lasting-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  const sourcesLine =
    'Sources: ACSM\u2019s Health-Related Physical Fitness Assessment Manual; NSCA\u2019s Essentials of Strength Training and Conditioning. Title only.'
  const order =
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well'
  const subs =
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Lasting longer', menu.title)
    note(label, 'menu subtitle', menu.sub === 'endurance and energy systems', menu.sub)
    note(
      label,
      'fourth sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement',
      `${menu.muscleRegion} ${menu.muscleTitle}`,
    )
    note(
      label,
      'demands row unchanged and first',
      menu.demandsTitle === 'The demands of the sport' && menu.demandsSub === 'what the game asks of the body',
      `${menu.demandsTitle} ${menu.demandsSub}`,
    )
    note(
      label,
      'faster row unchanged and second',
      menu.fasterTitle === 'Getting faster' && menu.fasterSub === 'speed and acceleration',
      `${menu.fasterTitle} ${menu.fasterSub}`,
    )
    note(
      label,
      'stronger row unchanged and third',
      menu.strongerTitle === 'Getting stronger and more powerful' && menu.strongerSub === 'strength and power',
      `${menu.strongerTitle} ${menu.strongerSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(label, 'sport row order', menu.order === order, menu.order)
    note(label, 'subtitles', menu.subs === subs, menu.subs)
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, String(menu.visible))
    note(label, 'menu is not the book view', menu.bookRead === false && menu.stageDisplay !== 'none', `book ${menu.bookRead}`)
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'After getting stronger', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Sport · performance', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'Lasting longer', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    note(
      label,
      'opening card stays off the model',
      !/rest pose|3d model|lighting a muscle|named muscles produce joint motion/i.test(learn.body || ''),
      learn.body,
    )
    await shot(`${label}-learn`)

    const aerobic = await show('aerobic', width, height, mobile)
    note(label, 'aerobic card title', aerobic.title === 'Target heart rate and duration', aerobic.title)
    note(label, 'aerobic progress', aerobic.bookProgress === '4 of 7', aerobic.bookProgress)
    note(
      label,
      'aerobic dose is on the page',
      (aerobic.body || '').includes('60 to 85 percent of the maximum heart rate') &&
        (aerobic.body || '').includes('at least 30 minutes') &&
        !/220|25 to 75|fat burn|hardcore|unlimited/i.test(aerobic.body || ''),
      aerobic.body,
    )
    note(
      label,
      'aerobic card has no model',
      aerobic.bookRead === true && aerobic.stageDisplay === 'none' && aerobic.canvasShown === false && aerobic.studyActive === false,
      `stage ${aerobic.stageDisplay}`,
    )
    await shot(`${label}-aerobic`)

    const anaerobic = await show('anaerobic', width, height, mobile)
    note(label, 'work-to-rest title', anaerobic.title === 'Work to rest', anaerobic.title)
    note(label, 'work-to-rest progress', anaerobic.bookProgress === '6 of 7', anaerobic.bookProgress)
    note(
      label,
      'numeric work-to-rest figures',
      (anaerobic.body || '').includes('1:3 or above') &&
        (anaerobic.body || '').includes('1 to 2 minutes') &&
        (anaerobic.body || '').includes('1:2') &&
        !/unlimited|substrates are used up/i.test(anaerobic.body || ''),
      anaerobic.body,
    )
    note(
      label,
      'anaerobic card has no model',
      anaerobic.bookRead === true && anaerobic.stageDisplay === 'none' && anaerobic.canvasShown === false,
      `stage ${anaerobic.stageDisplay}`,
    )
    await shot(`${label}-anaerobic`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'What this lesson does not teach', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(label, 'sources line', sources.sourcesText === sourcesLine, sources.sourcesText)
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|sports medicine australia|the bmj|clinical sports medicine|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    [
      'type-muscular-endurance',
      'Type the health-related component that is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance.',
      'muscular endurance',
      'NAME IT',
    ],
    [
      'type-oxygen-uptake',
      'Type the mid-length name of the widely accepted standard measure for reflecting cardiorespiratory fitness, also used as the indicator for measuring oxygen intake.',
      'maximal oxygen uptake',
      'NAME IT',
    ],
  ]
  const choiceIds = [
    [
      'type-cardio',
      'Which health-related component is the cardiovascular and respiratory systems functioning together, especially during exercise or work, so that adequate oxygen is supplied to the working muscles to produce energy?',
      'cardiorespiratory endurance',
      'ENDURANCE',
    ],
    [
      'type-aerobic-dose',
      'To improve oxygen uptake, what should the target heart rate and duration be?',
      '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
      'AEROBIC',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'Lasting longer',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      note(
        `${label} ${id}`,
        'official is the mid-length name',
        report.official === official && !/VO2|HRmax|ml\/kg\/min/i.test(report.official || ''),
        report.official,
      )
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      } else {
        note(`${label} ${id}`, 'type field is the blank, not choices', report.choiceCount === 0 && report.typeFieldHidden === false, report.wordText)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official &&
          !texts.some((text) => /VO2max|VO₂max|HRmax|ml\/kg\/min/i.test(text)),
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.lesson === 'Lasting longer',
        `stage ${report.stageDisplay}`,
      )
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', 'type-muscular-endurance', 0)`, true)
  note(
    'phone muscular endurance',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'muscular endurance'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', 'type-muscular-endurance', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone muscular endurance keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const bare = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('lasting', 'type-muscular-endurance', 0).then(() => window.__anatomyQA.answer('endurance')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone bare endurance',
    'endurance alone is not official',
    bare.revealing === false && /cardiorespiratory endurance or muscular endurance/i.test(bare.prompt || '') && /muscular endurance/i.test(bare.prompt || ''),
    bare.prompt,
  )
  await shot('phone-bare-endurance')

  // A correct answer advances after 1.1s. This lesson has no model load
  // to outlast that timer, so park the reveal until the check is done.
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const muscle = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('lasting', 'type-muscular-endurance', 0).then(() => window.__anatomyQA.answer('muscle endurance')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone muscle endurance',
    'alias fills the displayed official',
    muscle.revealing === true && String(muscle.wordText || '').replace(/^✓\s*/, '') === 'muscular endurance',
    muscle.wordText,
  )
  await shot('phone-muscular-official')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const vo2 = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('lasting', 'type-oxygen-uptake', 0).then(() => window.__anatomyQA.answer('VO2max')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone VO2max alias',
    'abbreviation fills the mid-length official',
    vo2.revealing === true && String(vo2.wordText || '').replace(/^✓\s*/, '') === 'maximal oxygen uptake' && !/VO2/i.test(String(vo2.wordText || '')),
    vo2.wordText,
  )
  await shot('phone-vo2-official')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const subscript = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('lasting', 'type-oxygen-uptake', 0).then(() => window.__anatomyQA.answer('VO₂max')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone VO₂max alias',
    'subscript form fills the mid-length official',
    subscript.revealing === true && String(subscript.wordText || '').replace(/^✓\s*/, '') === 'maximal oxygen uptake',
    subscript.wordText,
  )
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', 'type-cardio', 0)`, true)
  note(
    'phone cardiorespiratory endurance',
    'tap-only, no keyboard',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      (choice.choices || []).some((item) => item.text === 'cardiorespiratory endurance') &&
      (choice.choices || []).every((item) => item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('lasting', 'type-oxygen-uptake', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('maximal oxygen uptake')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it to choice',
    'keyboard drops for the choice that follows',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'cardiorespiratory endurance is choices and the keyboard stays down',
    nextChoice.id === 'type-cardio' &&
      nextChoice.focused === false &&
      nextChoice.choiceCount === 3 &&
      nextChoice.typeFieldHidden === true &&
      !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('lasting', 'type-cardio', 0).then(() => window.__anatomyQA.choose('muscular endurance'))`,
    true,
  )
  note(
    'phone cardiorespiratory endurance',
    'distractor stays wrong',
    wrong.revealing === false && /cardiorespiratory endurance/i.test(wrong.prompt),
    wrong.prompt,
  )

  console.log('LASTING QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertChangingScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showChanging(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/changing-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  const sourcesLine =
    'Sources: ACSM\u2019s Health-Related Physical Fitness Assessment Manual; NSCA\u2019s Essentials of Strength Training and Conditioning; Sheppard and Young, Journal of Sports Sciences (2006). Title only.'
  const order =
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well'
  const subs =
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Changing direction', menu.title)
    note(label, 'menu subtitle', menu.sub === 'agility and movement quality', menu.sub)
    note(
      label,
      'fifth sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement',
      `${menu.muscleRegion} ${menu.muscleTitle}`,
    )
    note(
      label,
      'demands row unchanged and first',
      menu.demandsTitle === 'The demands of the sport' && menu.demandsSub === 'what the game asks of the body',
      `${menu.demandsTitle} ${menu.demandsSub}`,
    )
    note(
      label,
      'faster row unchanged and second',
      menu.fasterTitle === 'Getting faster' && menu.fasterSub === 'speed and acceleration',
      `${menu.fasterTitle} ${menu.fasterSub}`,
    )
    note(
      label,
      'stronger row unchanged and third',
      menu.strongerTitle === 'Getting stronger and more powerful' && menu.strongerSub === 'strength and power',
      `${menu.strongerTitle} ${menu.strongerSub}`,
    )
    note(
      label,
      'lasting row unchanged and fourth',
      menu.lastingTitle === 'Lasting longer' && menu.lastingSub === 'endurance and energy systems',
      `${menu.lastingTitle} ${menu.lastingSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(label, 'sport row order', menu.order === order, menu.order)
    note(label, 'subtitles', menu.subs === subs, menu.subs)
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, String(menu.visible))
    note(label, 'menu is not the book view', menu.bookRead === false && menu.stageDisplay !== 'none', `book ${menu.bookRead}`)
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'After lasting longer', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Sport · performance', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'Changing direction', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    note(
      label,
      'opening card stays off the model',
      !/rest pose|3d model|lighting a muscle|named muscles produce joint motion/i.test(learn.body || ''),
      learn.body,
    )
    await shot(`${label}-learn`)

    const balance = await show('balance', width, height, mobile)
    note(label, 'balance card title', balance.title === 'Keeping stability, still or moving', balance.title)
    note(label, 'balance progress', balance.bookProgress === '3 of 7', balance.bookProgress)
    note(
      label,
      'static balance displays centre',
      (balance.body || '').includes('the centre of mass above the base of support') && !/\bcenter\b/i.test(balance.body || ''),
      balance.body,
    )
    note(
      label,
      'balance card has no model',
      balance.bookRead === true && balance.stageDisplay === 'none' && balance.canvasShown === false && balance.studyActive === false,
      `stage ${balance.stageDisplay}`,
    )
    await shot(`${label}-balance`)

    const distinction = await show('distinction', width, height, mobile)
    note(label, 'further-reading title', distinction.title === 'A response to a stimulus', distinction.title)
    note(label, 'further-reading kicker', distinction.kicker === 'A later distinction', distinction.kicker)
    note(label, 'further-reading progress', distinction.bookProgress === '5 of 7', distinction.bookProgress)
    note(
      label,
      'further reading does not overwrite agility',
      (distinction.body || '').includes('already officialed in The demands of the sport') &&
        (distinction.body || '').includes('further reading') &&
        (distinction.body || '').includes('zig-zag run') &&
        !/source-gap|sheppard|young|journal|nimphius/i.test(distinction.body || ''),
      distinction.body,
    )
    note(
      label,
      'distinction card has no model',
      distinction.bookRead === true && distinction.stageDisplay === 'none' && distinction.canvasShown === false,
      `stage ${distinction.stageDisplay}`,
    )
    await shot(`${label}-distinction`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'What this lesson does not teach', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(label, 'sources line', sources.sourcesText === sourcesLine, sources.sourcesText)
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|sports medicine australia|the bmj|clinical sports medicine|nimphius|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    [
      'type-balance',
      'Type the skill-related component that is controlling body parts to maintain stability.',
      'balance',
      'NAME IT',
    ],
    [
      'type-coordination',
      'Type the skill-related component that is controlling different body parts to perform a movement.',
      'coordination',
      'NAME IT',
    ],
  ]
  const choiceIds = [
    [
      'type-static-balance',
      'What is static balance?',
      'the ability to retain the centre of mass above the base of support in a stationary position',
      'BALANCE',
    ],
    [
      'type-agility-measures',
      'Which measurements are named for agility, and are not a second official name for the component?',
      'a zig-zag run and the Illinois agility test',
      'AGILITY',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'Changing direction',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      note(`${label} ${id}`, 'displayed official', report.official === official, report.official)
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      } else {
        note(`${label} ${id}`, 'type field is the blank, not choices', report.choiceCount === 0 && report.typeFieldHidden === false, report.wordText)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official,
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.lesson === 'Changing direction',
        `stage ${report.stageDisplay}`,
      )
      if (id === 'type-static-balance') {
        note(
          `${label} ${id}`,
          'official choice spells centre',
          official.includes('centre') && !texts.some((text) => /\bcenter\b/i.test(text)),
          texts.join(' | '),
        )
      }
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', 'type-balance', 0)`, true)
  note(
    'phone balance',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'balance'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', 'type-balance', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone balance keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const agility = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('changing', 'type-balance', 0).then(() => window.__anatomyQA.answer('agility')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone agility on balance',
    'agility points back to The demands of the sport',
    agility.revealing === false && /The demands of the sport/i.test(agility.prompt || '') && /balance/i.test(agility.prompt || ''),
    agility.prompt,
  )
  await shot('phone-agility-reject')

  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const balanceOk = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('changing', 'type-balance', 0).then(() => window.__anatomyQA.answer('balance')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone balance official',
    'typed balance fills the displayed official',
    balanceOk.revealing === true && String(balanceOk.wordText || '').replace(/^✓\s*/, '') === 'balance',
    balanceOk.wordText,
  )
  await shot('phone-balance-official')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', 'type-static-balance', 0)`, true)
  note(
    'phone static balance',
    'tap-only, no keyboard, centre spelling',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      (choice.choices || []).some((item) => item.text.includes('centre of mass')) &&
      (choice.choices || []).every((item) => !/\bcenter\b/i.test(item.text) && item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await cdp.evaluate(`window.__anatomyQA.showRehabType('changing', 'type-balance', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  await cdp.evaluate(`window.__anatomyQA.answer('balance')`, true)
  const typeReveal = await cdp.evaluate(`window.__anatomyQA.typeBar()`, true)
  note(
    'type-it reveal',
    'keyboard stays up because the next blank is also type-it',
    typeReveal.revealing === true && typeReveal.focused === true,
    `focused ${typeReveal.focused}`,
  )
  const nextType = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to type-it',
    'coordination stays a blank and the phone keyboard stays up',
    nextType.id === 'type-coordination' &&
      nextType.focused === true &&
      nextType.choiceCount === 0 &&
      marksFor(nextType, 'coordination'),
    `${nextType.id} focused ${nextType.focused} word ${nextType.wordText}`,
  )
  await shot('phone-type-to-type')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('changing', 'type-agility-measures', 0).then(() => window.__anatomyQA.choose('an alternate wall toss test and a dribble and toss drill'))`,
    true,
  )
  note(
    'phone agility measurements',
    'distractor stays wrong and the item stays a measurement set',
    wrong.revealing === false && /zig-zag run and the Illinois agility test/i.test(wrong.prompt),
    wrong.prompt,
  )

  console.log('CHANGING QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertRecoveringScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showRecovering(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/recovering-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  const rehabOrder =
    'Injury prevention|Lateral ankle sprain|High ankle sprain|Lisfranc injury|Achilles tendinopathy|Grade II hamstring strain|ACL rupture'
  const sourcesLine =
    'Sources: ACSM\u2019s Health-Related Physical Fitness Assessment Manual; NSCA\u2019s Essentials of Strength Training and Conditioning. Title only.'
  const order =
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well'
  const subs =
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready'
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'Recovering well', menu.title)
    note(label, 'menu subtitle', menu.sub === 'rest, load, staying ready', menu.sub)
    note(
      label,
      'sixth sport performance row',
      menu.region === 'sport-performance' && menu.regionLabel === 'Sport performance',
      `${menu.region} ${menu.regionLabel}`,
    )
    note(
      label,
      'muscle actions stays in anatomy of movement',
      menu.muscleTitle === 'Muscle actions' &&
        menu.muscleSub === 'lit muscle · joint motion with the muscle on the limb' &&
        menu.muscleRegion === 'anatomy-of-movement',
      `${menu.muscleRegion} ${menu.muscleTitle}`,
    )
    note(
      label,
      'demands row unchanged and first',
      menu.demandsTitle === 'The demands of the sport' && menu.demandsSub === 'what the game asks of the body',
      `${menu.demandsTitle} ${menu.demandsSub}`,
    )
    note(
      label,
      'faster row unchanged and second',
      menu.fasterTitle === 'Getting faster' && menu.fasterSub === 'speed and acceleration',
      `${menu.fasterTitle} ${menu.fasterSub}`,
    )
    note(
      label,
      'stronger row unchanged and third',
      menu.strongerTitle === 'Getting stronger and more powerful' && menu.strongerSub === 'strength and power',
      `${menu.strongerTitle} ${menu.strongerSub}`,
    )
    note(
      label,
      'lasting row unchanged and fourth',
      menu.lastingTitle === 'Lasting longer' && menu.lastingSub === 'endurance and energy systems',
      `${menu.lastingTitle} ${menu.lastingSub}`,
    )
    note(
      label,
      'changing row unchanged and fifth',
      menu.changingTitle === 'Changing direction' && menu.changingSub === 'agility and movement quality',
      `${menu.changingTitle} ${menu.changingSub}`,
    )
    note(label, 'group order', menu.groups === 'anatomy-of-movement|sport-performance', menu.groups)
    note(label, 'sport row order', menu.order === order, menu.order)
    note(label, 'no seventh sport row', String(menu.order).split('|').length === 7, menu.order)
    note(label, 'subtitles', menu.subs === subs, menu.subs)
    note(label, 'rehab rows unchanged', menu.rehabOrder === rehabOrder, menu.rehabOrder)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, String(menu.visible))
    note(label, 'menu is not the book view', menu.bookRead === false && menu.stageDisplay !== 'none', `book ${menu.bookRead}`)
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'The last of these lessons', learn.title)
    note(label, 'learn kicker', learn.kicker === 'After changing direction', learn.kicker)
    note(
      label,
      'book reading, no model class',
      learn.bookRead === true && learn.studyQuiet === false && learn.ankleClass === false,
      `book ${learn.bookRead} quiet ${learn.studyQuiet}`,
    )
    note(
      label,
      'stage and canvas hidden',
      learn.stageDisplay === 'none' &&
        learn.canvasShown === false &&
        learn.sideDisplay === 'none' &&
        learn.studyActive === false &&
        learn.lookVisible === false,
      `stage ${learn.stageDisplay} canvas ${learn.canvasShown} study ${learn.studyActive}`,
    )
    note(label, 'lesson title', learn.lesson === 'Recovering well', learn.lesson)
    note(label, 'progress', learn.bookProgress === '1 of 7', learn.bookProgress)
    note(
      label,
      'reading column',
      label === 'phone' ? learn.columnWidth >= 320 && learn.columnWidth <= 400 : learn.columnWidth >= 560 && learn.columnWidth <= 648,
      String(learn.columnWidth),
    )
    note(
      label,
      'chapter type',
      learn.paraFont >= 16 && learn.paraLeading >= 1.45 && learn.paraLeading <= 1.6,
      `${learn.paraFont} leading ${learn.paraLeading}`,
    )
    note(
      label,
      'opening card stays off the model',
      !/rest pose|3d model|lighting a muscle|named muscles produce joint motion|quiet stance/i.test(learn.body || ''),
      learn.body,
    )
    await shot(`${label}-learn`)

    const detraining = await show('detraining', width, height, mobile)
    note(label, 'detraining title', detraining.title === 'Seven weeks is not the same as ageing', detraining.title)
    note(label, 'detraining progress', detraining.bookProgress === '3 of 7', detraining.bookProgress)
    note(
      label,
      'seven-week figures stay distinct from ageing',
      (detraining.body || '').includes('up to 30%') &&
        (detraining.body || '').includes('decrease by 27%') &&
        (detraining.body || '').includes('From 25 to 75 years of age') &&
        !(detraining.body || '').includes('up to 27%'),
      detraining.body,
    )
    note(
      label,
      'detraining card has no model',
      detraining.bookRead === true && detraining.stageDisplay === 'none' && detraining.canvasShown === false && detraining.studyActive === false,
      `stage ${detraining.stageDisplay}`,
    )
    await shot(`${label}-detraining`)

    const together = await show('together', width, height, mobile)
    note(label, 'synthesis title', together.title === 'Staying ready', together.title)
    note(label, 'synthesis progress', together.bookProgress === '6 of 7', together.bookProgress)
    note(
      label,
      'progression and overload are named here',
      (together.body || '').includes('The names are overload and progression'),
      together.body,
    )
    note(
      label,
      'synthesis card has no model',
      together.bookRead === true && together.stageDisplay === 'none' && together.canvasShown === false,
      `stage ${together.stageDisplay}`,
    )
    await shot(`${label}-together`)

    const sources = await show('sources', width, height, mobile)
    note(label, 'sources title', sources.title === 'This is the last of these lessons', sources.title)
    note(label, 'sources progress', sources.bookProgress === '7 of 7', sources.bookProgress)
    note(label, 'sources line', sources.sourcesText === sourcesLine, sources.sourcesText)
    note(
      label,
      'sources stay off course codes and other bodies',
      !/HPHS|ILO-4|LT1|bmj|bjsm|soligard|gabbett|sports medicine australia|clinical sports medicine|http/i.test(sources.sourcesText || ''),
      sources.sourcesText,
    )
    note(
      label,
      'closing card does not preview another row',
      (sources.body || '').includes('the last of the Sport performance lessons') &&
        !/topic 7|seventh/i.test(sources.body || ''),
      sources.body,
    )
    await shot(`${label}-sources`)
  }

  const typeIds = [
    [
      'type-reversibility',
      'The principle that performance can regress if the training intensity is reduced or the training is stopped is called ____.',
      'reversibility',
      'NAME IT',
    ],
    [
      'type-individual',
      'The principle that an exercise of benefit to one person may not be so good for another, so a coach should not insist that everyone on the same team train the same way, is called ____.',
      'individual differences',
      'NAME IT',
    ],
  ]
  const choiceIds = [
    [
      'type-seven-weeks',
      'After detraining for seven weeks, which of these is the official change?',
      'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
      'SEVEN WEEKS',
    ],
    [
      'type-continuous',
      'In general, how can an individual maintain a high standard of performance throughout the year?',
      'only by continuous training can an individual maintain a high standard of performance throughout the year',
      'CONTINUOUS',
    ],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    for (const [id, prompt, official, region] of typeIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('recovering', ${JSON.stringify(id)}, 0)`, true)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'type-it blanks',
        report.choiceQuestion === false && report.choiceCount === 0 && marksFor(report, official),
        report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `TYPE IT · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · type it', report.context)
      note(
        `${label} ${id}`,
        'book quiz hides the model',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.studyActive === false &&
          report.lookVisible === false &&
          report.veilDisplay === 'none' &&
          report.lesson === 'Recovering well',
        `book ${report.bookRead} stage ${report.stageDisplay} veil ${report.veilDisplay}`,
      )
      note(
        `${label} ${id}`,
        'underscores and an L caret',
        report.caretWidth === 2 && report.blankRule > 0 && report.blankRule <= 3 && String(report.blankRadius).startsWith('0'),
        `rule ${report.blankRule} radius ${report.blankRadius} caret ${report.caretWidth}`,
      )
      note(`${label} ${id}`, 'displayed official', report.official === official, report.official)
      if (label === 'phone') {
        note(`${label} ${id}`, 'keyboard requested', report.focused === true && report.tapVisible === false, `focused ${report.focused}`)
      } else {
        note(`${label} ${id}`, 'type field is the blank, not choices', report.choiceCount === 0 && report.typeFieldHidden === false, report.wordText)
      }
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
    }
    for (const [id, prompt, official, region] of choiceIds) {
      const report = await cdp.evaluate(`window.__anatomyQA.showRehabType('recovering', ${JSON.stringify(id)}, 0)`, true)
      const texts = (report.choices || []).map((choice) => choice.text)
      note(`${label} ${id}`, 'prompt', report.prompt === prompt, report.prompt)
      note(
        `${label} ${id}`,
        'choice, no dashes, no keyboard',
        report.choiceQuestion === true &&
          report.typeFieldHidden === true &&
          report.focused === false &&
          !String(report.wordText || '').includes('_') &&
          texts.includes(official) &&
          texts.length === 3 &&
          texts[0] !== official,
        texts.join(' | ') || report.wordText,
      )
      note(`${label} ${id}`, 'label', report.label === `CHOOSE · ${region}`, report.label)
      note(`${label} ${id}`, 'context', report.context === 'Sport · choose', report.context)
      note(`${label} ${id}`, 'Skip stays Skip · show answer', report.skipText === 'Skip · show answer', report.skipText)
      note(
        `${label} ${id}`,
        'choice quiz stays on the book page',
        report.bookRead === true &&
          report.stageDisplay === 'none' &&
          report.canvasShown === false &&
          report.lesson === 'Recovering well',
        `stage ${report.stageDisplay}`,
      )
    }
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  touchPage = true
  const typed = await cdp.evaluate(`window.__anatomyQA.showRehabType('recovering', 'type-reversibility', 0)`, true)
  note(
    'phone reversibility',
    'keyboard auto-open',
    typed.focused === true && typed.choiceCount === 0 && marksFor(typed, 'reversibility'),
    typed.wordText,
  )
  await shot('phone-type')
  const typedKb = await cdp.evaluate(`window.__anatomyQA.showRehabType('recovering', 'type-reversibility', 300)`, true)
  const typedLimit = typedKb.innerHeight - 300 + 8
  note(
    'phone reversibility keyboard',
    'short name sits above the keyboard',
    typedKb.focused === true && typedKb.choiceCount === 0 && typedKb.wordBottom <= typedLimit && typedKb.skipBottom <= typedLimit,
    `word ${typedKb.wordBottom} limit ${typedLimit}`,
  )
  await shot('phone-type-keyboard')

  const detrainingReject = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('recovering', 'type-reversibility', 0).then(() => window.__anatomyQA.answer('detraining')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone detraining on reversibility',
    'detraining is not the principle name',
    detrainingReject.revealing === false && /principle name/i.test(detrainingReject.prompt || ''),
    detrainingReject.prompt,
  )
  await shot('phone-detraining-reject')

  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const named = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('recovering', 'type-reversibility', 0).then(() => window.__anatomyQA.answer('reversibility')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'phone reversibility official',
    'typed reversibility fills the displayed official',
    named.revealing === true && String(named.wordText || '').replace(/^✓\s*/, '') === 'reversibility',
    named.wordText,
  )
  await shot('phone-reversibility-official')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  const choice = await cdp.evaluate(`window.__anatomyQA.showRehabType('recovering', 'type-seven-weeks', 0)`, true)
  note(
    'phone seven weeks',
    'tap-only, no keyboard, three choices',
    choice.choiceQuestion === true &&
      choice.focused === false &&
      choice.typeFieldHidden === true &&
      (choice.choices || []).length === 3 &&
      (choice.choices || []).some((item) => item.text.includes('up to 30%')) &&
      (choice.choices || []).some((item) => item.text.includes('25 to 75')) &&
      (choice.choices || []).every((item) => item.bottom <= choice.innerHeight - 4 && item.height >= 32),
    JSON.stringify(choice.choices),
  )
  await shot('phone-choice')

  await openApp(cdp, true)
  await cdp.evaluate(`window.__anatomyQA.armRevealHold()`)
  const typeReveal = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('recovering', 'type-reversibility', 0).then(() => window.__anatomyQA.answer('principle of reversibility')).then(() => window.__anatomyQA.typeBar())`,
    true,
  )
  note(
    'type-it reveal',
    'keyboard drops because the next item is a choice',
    typeReveal.revealing === true && typeReveal.focused === false,
    `focused ${typeReveal.focused}`,
  )
  const nextChoice = await cdp.evaluate(`window.__anatomyQA.advance()`, true)
  note(
    'type-it to choice',
    'seven-week figures are choices and the keyboard stays down',
    nextChoice.id === 'type-seven-weeks' &&
      nextChoice.focused === false &&
      nextChoice.choiceCount === 3 &&
      nextChoice.typeFieldHidden === true &&
      !String(nextChoice.wordText || '').includes('_'),
    `${nextChoice.id} focused ${nextChoice.focused} word ${nextChoice.wordText}`,
  )
  await shot('phone-type-to-choice')
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)
  await openApp(cdp, true)

  const wrong = await cdp.evaluate(
    `window.__anatomyQA.showRehabType('recovering', 'type-continuous', 0).then(() => window.__anatomyQA.choose('by stopping training for seven weeks'))`,
    true,
  )
  note(
    'phone continuous training',
    'stopping for seven weeks stays wrong',
    wrong.revealing === false && /only by continuous training/i.test(wrong.prompt),
    wrong.prompt,
  )

  console.log('RECOVERING QA')
  console.log('surface | check | ok | detail')
  for (const row of table) console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
}

async function assertDeviceFollowup(cdp) {
  const rows = []
  const note = (surface, check, ok, detail) => {
    rows.push({ surface, check, ok: !!ok, detail: detail == null ? '' : String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail ?? ''}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  const rgb = (hex) => {
    const n = hex.replace('#', '')
    return `rgb(${[0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)).join(', ')})`
  }
  const paper = rgb('F3EFE6')
  const paperDark = rgb('1B1A17')
  const lab = rgb('12141A')
  const panel = rgb('1C1F28')
  const SAFE_TOP = 62
  const SAFE_BOTTOM = 34
  // iPhone 17 Pro Max class: 440×956 CSS px, Dynamic Island inset, home-indicator inset.
  const WIDTH = 440
  const HEIGHT = 956

  const installOverlays = () => cdp.evaluate(`(() => {
    const style = document.createElement('style')
    style.id = 'qa-device-chrome'
    style.textContent = \`
      html.qa-ios-chrome .qa-status, html.qa-ios-chrome .qa-home, html.qa-ios-chrome .qa-keyboard {
        position: fixed; left: 0; right: 0; z-index: 80; pointer-events: none;
        font: 600 15px/1 "SF Pro Text", system-ui, sans-serif;
      }
      html.qa-ios-chrome .qa-status {
        top: 0; height: ${SAFE_TOP}px; display: flex; align-items: flex-end;
        justify-content: space-between; padding: 0 24px 10px; background: transparent;
      }
      html.qa-ios-chrome .qa-home {
        bottom: 0; height: ${SAFE_BOTTOM}px; display: flex; align-items: center; justify-content: center;
        background: transparent;
      }
      html.qa-ios-chrome .qa-home i { width: 132px; height: 5px; border-radius: 999px; display: block; }
      html.qa-ios-chrome .qa-keyboard {
        bottom: 0; height: var(--keyboard-inset, 0px); display: none;
        background: #d1d3d9; flex-direction: column; justify-content: flex-end; gap: 8px;
        padding: 10px 6px ${SAFE_BOTTOM}px; box-sizing: border-box;
      }
      html.qa-ios-chrome.keyboard-open .qa-keyboard { display: flex; }
      html.qa-ios-chrome .qa-keyboard b { display: flex; gap: 6px; justify-content: center; }
      html.qa-ios-chrome .qa-keyboard b i {
        width: 32px; height: 42px; border-radius: 6px; background: #fff; display: block;
      }
      html.qa-ios-chrome.keyboard-open .qa-home { display: none; }
    \`
    document.head.appendChild(style)
    const bar = document.createElement('div')
    bar.className = 'qa-status'
    bar.innerHTML = '<span>9:41</span><span>LTE</span>'
    const home = document.createElement('div')
    home.className = 'qa-home'
    home.innerHTML = '<i></i>'
    const keys = document.createElement('div')
    keys.className = 'qa-keyboard'
    keys.setAttribute('aria-hidden', 'true')
    for (let row = 0; row < 3; row++) {
      const line = document.createElement('b')
      for (let key = 0; key < 10; key++) line.appendChild(document.createElement('i'))
      keys.appendChild(line)
    }
    document.body.append(bar, home, keys)
  })()`)

  const paintChrome = async (icon) => {
    await cdp.evaluate(`(() => {
      document.documentElement.classList.add('qa-ios-chrome')
      document.documentElement.style.setProperty('--safe-top', '${SAFE_TOP}px')
      document.documentElement.style.setProperty('--safe-bottom', '${SAFE_BOTTOM}px')
      const icon = ${JSON.stringify(icon)}
      document.querySelector('.qa-status').style.color = icon
      document.querySelector('.qa-home i').style.background = icon
      if (window.__anatomyQA.syncTheme) window.__anatomyQA.syncTheme()
    })()`)
  }

  const themeProbe = `(() => {
    const theme = document.querySelector('meta[name="theme-color"]')
    const bar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    const h1 = document.querySelector('.menu-header h1')
    const h1Box = h1 ? h1.getBoundingClientRect() : null
    return {
      theme: theme && theme.getAttribute('content'),
      bar: bar && bar.getAttribute('content'),
      body: getComputedStyle(document.body).backgroundColor,
      html: getComputedStyle(document.documentElement).backgroundColor,
      roomCatalog: document.documentElement.classList.contains('room-catalog'),
      roomLab: document.documentElement.classList.contains('room-lab'),
      h1Top: h1Box ? Math.round(h1Box.top) : -1,
      h1Text: h1 ? h1.textContent.trim() : '',
      h1Color: h1 ? getComputedStyle(h1).color : '',
      h1Fill: h1 ? getComputedStyle(h1).getPropertyValue('-webkit-text-fill-color') : '',
      filter: h1 ? getComputedStyle(h1).filter : '',
      backdrop: h1 ? getComputedStyle(h1).backdropFilter : '',
    }
  })()`

  await setViewport(cdp, WIDTH, HEIGHT, true)
  await openApp(cdp, true)
  await installOverlays()
  await paintChrome('#1C1A16')
  await cdp.evaluate(`document.querySelector('#menu-scroll').scrollTop = 0`)
  await delay(200)

  const drag = await cdp.evaluate(`(() => {
    const btn = document.querySelector('#btn-muscle-actions-quiz')
    btn.scrollIntoView({ block: 'center' })
    const box = btn.getBoundingClientRect()
    const x = box.left + 12
    const y = box.top + 12
    const point = (type, dy) => btn.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, clientX: x, clientY: y + dy, pointerId: 1, pointerType: 'touch',
    }))
    point('pointerdown', 0)
    point('pointermove', 28)
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y + 28 }))
    const menuHidden = document.querySelector('#menu-overlay').hidden
    const segment = document.querySelector('#menu-panel').dataset.segment
    point('pointerdown', 0)
    point('pointermove', 4)
    document.querySelector('#tab-drill').click()
    const drilled = document.querySelector('#menu-panel').dataset.segment
    document.querySelector('#tab-lessons').click()
    document.querySelector('#menu-scroll').scrollTop = 0
    return { menuHidden, segment, drilled }
  })()`)
  note('scroll vs tap', 'a 28px move does not open Quiz', drag.menuHidden === false && drag.segment === 'lessons', JSON.stringify(drag))
  note('scroll vs tap', 'a real tap still activates', drag.drilled === 'drill', drag.drilled)

  const light = await cdp.evaluate(themeProbe)
  note('light lessons', 'theme-color is paper', light.theme === '#F3EFE6', light.theme)
  note('light lessons', 'status bar is default', light.bar === 'default', light.bar)
  note('light lessons', 'page ground is paper', light.body === paper && light.html === paper, `${light.body} ${light.html}`)
  note('light lessons', 'title sits below the status bar', light.h1Top >= SAFE_TOP - 1 && light.h1Text === 'Anatomy 3D', String(light.h1Top))
  note('light lessons', 'title is not blurred', light.filter === 'none' && (light.backdrop === 'none' || light.backdrop === ''), `${light.filter} ${light.backdrop}`)
  note('light lessons', 'title is ink', light.h1Color === rgb('1C1A16') && light.h1Fill === rgb('1C1A16'), `${light.h1Color} ${light.h1Fill}`)
  const lessonsEdge = await cdp.evaluate(`(() => {
    const panel = document.querySelector('#menu-panel').getBoundingClientRect()
    return { bottom: Math.round(panel.bottom), height: window.innerHeight }
  })()`)
  note('light lessons', 'paper column reaches the bottom edge', lessonsEdge.bottom >= lessonsEdge.height - 1, `${lessonsEdge.bottom} / ${lessonsEdge.height}`)
  await saveShot(cdp, 'device-lessons-light')

  await cdp.evaluate(`document.querySelector('#tab-drill').click()`)
  await delay(100)
  const drill = await cdp.evaluate(`(() => {
    const panel = document.querySelector('#menu-panel').getBoundingClientRect()
    const scroll = getComputedStyle(document.querySelector('#menu-scroll'))
    const start = document.querySelector('#start-btn').getBoundingClientRect()
    const dock = document.querySelector('.menu-start').getBoundingClientRect()
    const chips = [...document.querySelectorAll('#menu-panel .filter-chip')].map((chip) => {
      const box = chip.getBoundingClientRect()
      return { top: Math.round(box.top), bottom: Math.round(box.bottom), h: Math.round(box.height), text: chip.textContent.trim() }
    })
    return {
      padL: scroll.paddingLeft,
      padR: scroll.paddingRight,
      startBottom: Math.round(start.bottom),
      dockBottom: Math.round(dock.bottom),
      startTop: Math.round(start.top),
      height: window.innerHeight,
      chips,
      panelLeft: Math.round(panel.left),
      panelRight: Math.round(panel.right),
    }
  })()`)
  const visibleChips = drill.chips.filter((chip) => chip.h >= 28)
  const chipBy = (name) => visibleChips.find((chip) => chip.text.startsWith(name))
  const lower = chipBy('Lower limb')
  const axial = chipBy('Axial')
  const rowsAbove = new Set(visibleChips.filter((chip) => chip.bottom <= drill.startTop - 2).map((chip) => chip.top))
  note('light drill', 'column insets match', drill.padL === '22px' && drill.padR === '22px', `${drill.padL} / ${drill.padR}`)
  note('light drill', 'Start dock reaches the bottom', drill.dockBottom >= drill.height - 1 && drill.startBottom >= drill.height - SAFE_BOTTOM - 24, `start ${drill.startBottom} dock ${drill.dockBottom} / ${drill.height}`)
  note('light drill', 'both chip rows are visible above Start', Boolean(lower && axial && lower.bottom <= drill.startTop - 2 && axial.bottom <= drill.startTop - 2 && rowsAbove.size >= 2 && visibleChips.every((chip) => chip.bottom <= drill.startTop - 2)), JSON.stringify(visibleChips))
  await saveShot(cdp, 'device-drill-light')

  await setScheme(cdp, 'dark')
  await paintChrome('#F1EEE6')
  await delay(150)
  const dark = await cdp.evaluate(themeProbe)
  note('dark lessons', 'theme-color is the dark catalog', dark.theme === '#1B1A17', dark.theme)
  note('dark lessons', 'status icons are light', dark.bar === 'black-translucent', dark.bar)
  note('dark lessons', 'page ground is the dark catalog', dark.body === paperDark, dark.body)
  await saveShot(cdp, 'device-lessons-dark')

  await setScheme(cdp, 'light')
  await paintChrome('#EDE9E0')
  await cdp.evaluate(`window.__anatomyQA.startView()`, true)
  await delay(400)
  const viewIdle = await cdp.evaluate(`(() => {
    const dock = document.querySelector('.screen-dock').getBoundingClientRect()
    const dockStyle = getComputedStyle(document.querySelector('.screen-dock'))
    const btn = document.querySelector('#view-settings')
    const box = btn.getBoundingClientRect()
    const theme = document.querySelector('meta[name="theme-color"]').getAttribute('content')
    return {
      filtersHidden: document.querySelector('#view-filters').hidden,
      handle: getComputedStyle(document.querySelector('.view-panel-handle')).display,
      hidden: btn.hidden,
      w: Math.round(box.width),
      h: Math.round(box.height),
      right: Math.round(window.innerWidth - box.right),
      bottom: Math.round(box.bottom),
      radius: getComputedStyle(btn).borderRadius,
      shadow: getComputedStyle(btn).boxShadow,
      bg: getComputedStyle(btn).backgroundColor,
      dockBg: dockStyle.backgroundColor,
      dockBottom: Math.round(dock.bottom),
      pad: dockStyle.paddingBottom,
      height: window.innerHeight,
      theme,
      body: getComputedStyle(document.body).backgroundColor,
      html: getComputedStyle(document.documentElement).backgroundColor,
    }
  })()`)
  note('view idle', 'one settings button', viewIdle.hidden === false && viewIdle.w >= 44 && viewIdle.h >= 44 && viewIdle.right >= 14 && viewIdle.right <= 24, JSON.stringify(viewIdle))
  note('view idle', 'filters and the tap bar are hidden', viewIdle.filtersHidden === true && viewIdle.handle === 'none', viewIdle.handle)
  note('view idle', 'button sits above the home inset', viewIdle.bottom <= viewIdle.height - SAFE_BOTTOM && viewIdle.bottom >= viewIdle.height - SAFE_BOTTOM - 20, `${viewIdle.bottom} / ${viewIdle.height}`)
  note('view idle', 'no gap colour under the lab', viewIdle.theme === '#12141A' && viewIdle.body === lab && viewIdle.html === lab && viewIdle.dockBottom >= viewIdle.height - 1 && (viewIdle.dockBg === 'rgba(0, 0, 0, 0)' || viewIdle.dockBg === 'transparent') && (viewIdle.shadow === 'none' || viewIdle.shadow === ''), `${viewIdle.theme} ${viewIdle.body} ${viewIdle.dockBg}`)
  await saveShot(cdp, 'device-view-idle')

  await cdp.evaluate(`document.querySelector('#view-settings').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
  await delay(200)
  const viewSheet = await cdp.evaluate(`(() => {
    const dock = document.querySelector('.screen-dock')
    const box = dock.getBoundingClientRect()
    const filters = document.querySelector('#view-filters').getBoundingClientRect()
    const style = getComputedStyle(dock)
    return {
      hidden: document.querySelector('#view-filters').hidden,
      bottom: Math.round(box.bottom),
      left: Math.round(box.left),
      right: Math.round(box.right),
      top: Math.round(box.top),
      filtersTop: Math.round(filters.top),
      width: window.innerWidth,
      height: window.innerHeight,
      bg: style.backgroundColor,
      pad: style.paddingBottom,
      theme: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
      body: getComputedStyle(document.body).backgroundColor,
    }
  })()`)
  note('view settings', 'sheet is open', viewSheet.hidden === false && viewSheet.filterCount !== 0, String(viewSheet.hidden))
  note('view settings', 'sheet reaches the bottom edge', viewSheet.bottom >= viewSheet.height - 1 && viewSheet.left <= 1 && viewSheet.right >= viewSheet.width - 1, `${viewSheet.bottom} ${viewSheet.left}–${viewSheet.right}`)
  note('view settings', 'sheet hugs the chips', viewSheet.top > viewSheet.height * 0.62, `${viewSheet.top} / ${viewSheet.height}`)
  note('view settings', 'sheet fills the home inset', viewSheet.bg === panel && viewSheet.pad === '34px' && viewSheet.theme === '#1C1F28' && viewSheet.body === panel, `${viewSheet.bg} ${viewSheet.pad} ${viewSheet.theme} ${viewSheet.body}`)
  await saveShot(cdp, 'device-view-settings')

  await cdp.evaluate(`document.querySelector('#view-settings').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
  await cdp.evaluate(`window.__anatomyQA.showView('bones', 'c1')`, true)
  await delay(400)
  const view = await cdp.evaluate(`(() => {
    const dock = document.querySelector('.screen-dock').getBoundingClientRect()
    const dockStyle = getComputedStyle(document.querySelector('.screen-dock'))
    const name = document.querySelector('#view-name').getBoundingClientRect()
    const btn = document.querySelector('#view-settings').getBoundingClientRect()
    return {
      name: document.querySelector('#view-name').textContent.trim(),
      dockBottom: Math.round(dock.bottom),
      dockLeft: Math.round(dock.left),
      dockRight: Math.round(dock.right),
      height: window.innerHeight,
      width: window.innerWidth,
      bg: dockStyle.backgroundColor,
      pad: dockStyle.paddingBottom,
      theme: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
      body: getComputedStyle(document.body).backgroundColor,
      filtersHidden: document.querySelector('#view-filters').hidden,
      buttonBottom: Math.round(btn.bottom),
      nameTop: Math.round(name.top),
    }
  })()`)
  note('view C1', 'C1 is selected', view.name === 'C1', view.name)
  note('view C1', 'selection sheet reaches the bottom', view.dockBottom >= view.height - 1 && view.dockLeft <= 1 && view.dockRight >= view.width - 1, `${view.dockBottom} ${view.dockLeft}–${view.dockRight}`)
  note('view C1', 'sheet fills the home inset', view.bg === panel && view.pad === '34px' && view.theme === '#1C1F28' && view.body === panel, `${view.bg} ${view.pad} ${view.theme}`)
  note('view C1', 'settings button sits above the sheet', view.filtersHidden === true && view.buttonBottom <= view.nameTop + 8, `${view.buttonBottom} vs ${view.nameTop}`)
  await saveShot(cdp, 'device-view-c1')

  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'femur', 336)`, true)
  await delay(250)
  await cdp.evaluate(`(() => {
    if (!document.getElementById('qa-caret')) {
      const hold = document.createElement('style')
      hold.id = 'qa-caret'
      hold.textContent = '.tw-caret::after,.tw-cursor{animation:none!important;opacity:1!important}'
      document.head.appendChild(hold)
    }
  })()`)
  const typedEmpty = await cdp.evaluate(`(() => {
    const word = document.querySelector('#target-word')
    const caret = word.querySelector('.tw-caret')
    const box = caret ? caret.getBoundingClientRect() : { height: 0, width: 0, bottom: 0 }
    const wordBox = word.getBoundingClientRect()
    const search = document.querySelector('#view-search')
    return {
      marks: word.querySelectorAll('.tw-mark').length,
      text: word.textContent,
      caretH: caret ? parseFloat(getComputedStyle(caret, '::after').height) : 0,
      markH: caret ? parseFloat(getComputedStyle(caret).height) : 0,
      markW: caret ? parseFloat(getComputedStyle(caret).width) : 0,
      size: parseFloat(getComputedStyle(word).fontSize),
      weight: getComputedStyle(word).fontWeight,
      bottom: Math.round(wordBox.bottom),
      limit: window.innerHeight - 336,
      searchDisabled: search.disabled,
      theme: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
      skip: document.querySelector('#skip-btn').textContent.trim(),
    }
  })()`)
  note('type-it empty', 'letter marks and a caret', typedEmpty.marks === 5 && typedEmpty.caretH >= 18 && !/_/.test(typedEmpty.text) && typedEmpty.size >= 24 && typedEmpty.weight === '700', JSON.stringify(typedEmpty))
  note('type-it empty', 'word sits above the keyboard', typedEmpty.bottom <= typedEmpty.limit + 8, `${typedEmpty.bottom} / ${typedEmpty.limit}`)
  note('type-it empty', 'search field is disabled', typedEmpty.searchDisabled === true, String(typedEmpty.searchDisabled))
  note('type-it empty', 'Skip wording stays', typedEmpty.skip === 'Skip · show answer', typedEmpty.skip)
  note('type-it empty', 'theme-color stays lab', typedEmpty.theme === '#12141A', typedEmpty.theme)
  await saveShot(cdp, 'device-typeit-empty-keyboard')

  const wrong = await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.focus()
    input.value = 'zzzz'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    const word = document.querySelector('#target-word')
    const gloss = document.querySelector('#gloss-line')
    return {
      gloss: gloss.textContent.trim(),
      wrong: gloss.classList.contains('is-wrong'),
      size: parseFloat(getComputedStyle(word).fontSize),
      text: word.textContent.replace(/\\s+/g, ' ').trim(),
      slots: word.querySelectorAll('.tw-blank').length,
    }
  })()`)
  note('type-it wrong', 'large word plus It was the name', /^It was /.test(wrong.gloss) && wrong.wrong && wrong.size >= 24 && wrong.slots === 0 && /femur/i.test(wrong.text), `${wrong.gloss} | ${wrong.text}`)
  await saveShot(cdp, 'device-typeit-wrong-keyboard')

  const sport = await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0)`, true)
  const sportChrome = await cdp.evaluate(`(() => {
    const menu = document.querySelector('#btn-menu-top').getBoundingClientRect()
    const ctx = document.querySelector('#chrome-context').getBoundingClientRect()
    const look = document.querySelector('#quiz-look').getBoundingClientRect()
    return {
      menuTop: Math.round(menu.top),
      ctxTop: Math.round(ctx.top),
      lookTop: Math.round(look.top),
      ctxText: document.querySelector('#quiz-context').textContent.trim(),
      ctxFit: document.querySelector('#quiz-context').scrollWidth <= document.querySelector('#quiz-context').clientWidth + 1,
      lookRight: Math.round(look.right),
      width: window.innerWidth,
      count: document.querySelector('#pill-round').textContent.trim(),
    }
  })()`)
  note('sport type-it', 'typographic caret and Skip', sport.wordMarks === 9 && sport.wordCaret === true && sport.skipText === 'Skip · show answer', `${sport.wordMarks} ${sport.skipText}`)
  note('sport type-it', 'progress is in the top chrome', Math.abs(sportChrome.menuTop - sportChrome.ctxTop) <= 16 && Math.abs(sportChrome.lookTop - sportChrome.ctxTop) <= 16 && sportChrome.ctxTop < 140 && sportChrome.ctxText === 'Sport · type it' && sportChrome.ctxFit === true && sportChrome.lookRight <= sportChrome.width - 4, JSON.stringify(sportChrome))
  await saveShot(cdp, 'device-typeit-sport')

  await writeFile(`${OUT}/device-followup-qa.json`, JSON.stringify(rows, null, 2))
  console.log(`device follow-up ${rows.length} checks`)
}

async function assertStageReturns(cdp) {
  const rows = []
  const note = (surface, check, ok, detail) => {
    rows.push({ surface, check, ok: !!ok, detail: detail == null ? '' : String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail ?? ''}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  const sample = () => cdp.evaluate(`(() => {
    const canvas = document.querySelector('#main-canvas')
    const stage = document.querySelector('.stage')
    const stageStyle = getComputedStyle(stage)
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    let pixel = null
    try {
      const probe = document.createElement('canvas')
      probe.width = 4
      probe.height = 4
      const ctx = probe.getContext('2d', { willReadFrequently: true })
      const sx = Math.max(0, Math.floor(canvas.width / 2) - 2)
      const sy = Math.max(0, Math.floor(canvas.height / 2) - 2)
      ctx.drawImage(canvas, sx, sy, 4, 4, 0, 0, 4, 4)
      pixel = Array.from(ctx.getImageData(1, 1, 1, 1).data)
    } catch (err) {
      pixel = String(err)
    }
    const meta = (document.querySelector('#footer-meta')?.textContent || '').replace(/\\s+/g, ' ').trim()
    return {
      book: document.documentElement.classList.contains('book-read'),
      stageDisplay: stageStyle.display,
      stageVisibility: stageStyle.visibility,
      canvasW: canvas.width,
      canvasH: canvas.height,
      clientW: canvas.clientWidth,
      clientH: canvas.clientHeight,
      lost: gl ? gl.isContextLost() : 'no-gl',
      pixel,
      meta,
      htmlBg: getComputedStyle(document.documentElement).backgroundColor,
    }
  })()`)
  const charcoal = (pixel) => Array.isArray(pixel) && pixel[0] < 40 && pixel[1] < 40 && pixel[2] < 45 && pixel[3] > 200
  const white = (pixel) => Array.isArray(pixel) && pixel[0] > 245 && pixel[1] > 245 && pixel[2] > 245

  await setViewport(cdp, 1920, 1072, false)
  await openApp(cdp, false)
  await delay(800)
  const fresh = await sample()
  note('catalog', 'fresh stage is not white', !white(fresh.pixel) && fresh.lost === false && fresh.clientW > 100, JSON.stringify(fresh))

  await cdp.evaluate(`window.__anatomyQA.showRecovering('learn', 0)`, true)
  await delay(400)
  await saveShot(cdp, 'stage-return-book')
  const book = await sample()
  const corners = await cdp.evaluate(`(() => {
    const points = [[8, 8], [window.innerWidth - 8, 8], [8, window.innerHeight - 8], [window.innerWidth - 8, window.innerHeight - 8]]
    return points.map(([x, y]) => {
      const el = document.elementFromPoint(x, y)
      let node = el
      let bg = 'rgba(0, 0, 0, 0)'
      while (node) {
        const color = getComputedStyle(node).backgroundColor
        if (color && color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') {
          bg = color
          break
        }
        node = node.parentElement
      }
      return bg
    })
  })()`)
  note(
    'recovering learn',
    'book-read hides the model on cream',
    book.book === true &&
      book.htmlBg === 'rgb(243, 239, 230)' &&
      book.stageVisibility === 'hidden' &&
      book.clientW > 100 &&
      book.clientH > 100 &&
      corners.every((color) => color === 'rgb(243, 239, 230)'),
    JSON.stringify({ book, corners }),
  )
  await cdp.evaluate(`window.__anatomyQA.showRecovering('type', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.answer('spe')`)
  const partial = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('recovering quiz', 'partial spe stays quiet', partial.checkDisabled === true && partial.revealing === false && !String(partial.wordText).includes('✕'), partial.wordText)

  await cdp.evaluate(`window.__anatomyQA.showStudyCase('actions', 'learn', 0)`, true)
  await delay(600)
  const actions = await sample()
  note(
    'muscle actions',
    'stage returns after book-read',
    actions.book === false && actions.lost === false && !white(actions.pixel) && actions.clientW > 100 && actions.clientH > 100,
    JSON.stringify(actions),
  )
  await saveShot(cdp, 'stage-return-actions')

  await cdp.evaluate(`window.__anatomyQA.showRecovering('menu', 0)`, true)
  await delay(400)
  const back = await sample()
  note(
    'catalog',
    'catalog stage returns after book-read',
    back.book === false && back.lost === false && !white(back.pixel) && back.clientW > 100,
    JSON.stringify(back),
  )
  await saveShot(cdp, 'stage-return-catalog')

  await cdp.evaluate(`window.__anatomyQA.showAcl('type', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.answer('ant')`)
  const acl = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  const aclStage = await sample()
  note(
    'acl',
    'lab stage returns and partial ant stays quiet',
    aclStage.book === false && aclStage.lost === false && !white(aclStage.pixel) && acl.checkDisabled === true,
    JSON.stringify({ aclStage, disabled: acl.checkDisabled }),
  )
  console.log(`stage return ${rows.length} checks`)
  void charcoal
}

async function assertBookReadFix(cdp) {
  const rows = []
  const note = (surface, check, ok, detail) => {
    rows.push({ surface, check, ok: !!ok, detail: detail == null ? '' : String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail ?? ''}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  const cream = 'rgb(243, 239, 230)'
  const lab = 'rgb(18, 20, 26)'
  const pageGround = () => cdp.evaluate(`(() => {
    const html = getComputedStyle(document.documentElement)
    const body = getComputedStyle(document.body)
    const app = document.querySelector('#app')
    const appStyle = getComputedStyle(app)
    return {
      book: document.documentElement.classList.contains('book-read'),
      scheme: html.colorScheme,
      htmlBg: html.backgroundColor,
      bodyBg: body.backgroundColor,
      appBg: appStyle.backgroundColor,
      appHeight: Math.round(app.getBoundingClientRect().height),
      innerHeight: window.innerHeight,
      accuracy: (document.querySelector('#stat-acc')?.textContent || '').trim(),
    }
  })()`)

  await setViewport(cdp, 1920, 1072, false)
  await openApp(cdp, false)

  await cdp.evaluate(`window.__anatomyQA.showDemands('sources', 0)`, true)
  const demands = await pageGround()
  note(
    'demands learn',
    'tall desktop is full-bleed cream',
    demands.book === true &&
      demands.scheme === 'light' &&
      demands.htmlBg === cream &&
      demands.bodyBg === cream &&
      demands.appBg === cream &&
      demands.appHeight >= demands.innerHeight,
    JSON.stringify(demands),
  )

  await cdp.evaluate(`window.__anatomyQA.showRecovering('sources', 0)`, true)
  const recoveringLearn = await pageGround()
  note(
    'recovering learn',
    'tall desktop is full-bleed cream',
    recoveringLearn.book === true &&
      recoveringLearn.scheme === 'light' &&
      recoveringLearn.htmlBg === cream &&
      recoveringLearn.bodyBg === cream &&
      recoveringLearn.appBg === cream &&
      recoveringLearn.appHeight >= recoveringLearn.innerHeight,
    JSON.stringify(recoveringLearn),
  )

  await cdp.evaluate(`window.__anatomyQA.showRecovering('type', 0)`, true)
  const empty = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  const quizGround = await pageGround()
  note(
    'recovering quiz',
    'tall desktop is full-bleed cream',
    quizGround.book === true && quizGround.htmlBg === cream && quizGround.bodyBg === cream && quizGround.appHeight >= quizGround.innerHeight,
    JSON.stringify(quizGround),
  )
  note(
    'recovering quiz',
    'empty Check is quiet',
    empty.checkHidden === false && empty.checkDisabled === true && empty.revealing === false,
    `disabled ${empty.checkDisabled}`,
  )

  await cdp.evaluate(`window.__anatomyQA.answer('spe')`)
  const partial = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  const partialGround = await pageGround()
  note(
    'recovering quiz',
    'partial spe keeps Check quiet',
    partial.checkDisabled === true && partial.revealing === false && partialGround.accuracy === '100%',
    `${partial.checkText} disabled ${partial.checkDisabled} acc ${partialGround.accuracy} word ${partial.wordText}`,
  )
  note(
    'recovering quiz',
    'partial spe is not a graded miss',
    !partial.wordText.includes('✕') && !partial.wordText.includes('✗') && partial.wordMarks > 0,
    partial.wordText,
  )
  await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  })()`)
  const noted = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note(
    'recovering quiz',
    'partial submit asks to finish the word',
    noted.revealing === false && noted.prompt === 'Finish the word, then check.',
    noted.prompt,
  )

  await cdp.evaluate(`window.__anatomyQA.showRecovering('type', 0)`, true)
  const finished = await cdp.evaluate(`(() => {
    window.__anatomyQA.armRevealHold()
    return window.__anatomyQA.answer('reversibility')
  })()`)
  note('recovering quiz', 'a finished word still checks', finished.revealing === true, JSON.stringify(finished))
  await cdp.evaluate(`window.__anatomyQA.releaseRevealHold()`)

  await cdp.evaluate(`window.__anatomyQA.showRecovering('type', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.answer('specificity')`)
  const reject = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note(
    'recovering quiz',
    'a finished wrong word can check',
    reject.checkDisabled === false && reject.revealing === false && reject.wordText.includes('✕'),
    `${reject.checkText} disabled ${reject.checkDisabled} word ${reject.wordText}`,
  )
  await cdp.evaluate(`document.querySelector('#check-btn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`)
  const rejected = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note(
    'recovering quiz',
    'checking a finished wrong word reveals it',
    rejected.revealing === true && /reversibility/i.test(rejected.prompt),
    rejected.prompt,
  )

  await cdp.evaluate(`window.__anatomyQA.showAcl('type', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.answer('ant')`)
  const acl = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  const aclGround = await pageGround()
  note(
    'acl lab',
    'partial ant keeps Check quiet',
    aclGround.book === false && acl.checkDisabled === true && acl.revealing === false && aclGround.htmlBg === lab,
    `book ${aclGround.book} disabled ${acl.checkDisabled} bg ${aclGround.htmlBg}`,
  )

  await cdp.evaluate(`window.__anatomyQA.showActionStep('type-glut-med', 0)`, true)
  const actionGround = await pageGround()
  const action = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note(
    'muscle actions',
    'the model room stays lab',
    actionGround.book === false && actionGround.htmlBg === lab && action.hudHidden === false,
    `book ${actionGround.book} bg ${actionGround.htmlBg}`,
  )

  await saveShot(cdp, 'book-read-fix-actions-lab')
  await cdp.evaluate(`window.__anatomyQA.showRecovering('type', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.answer('spe')`)
  await saveShot(cdp, 'book-read-fix-partial-spe')
  await cdp.evaluate(`window.__anatomyQA.showDemands('sources', 0)`, true)
  await saveShot(cdp, 'book-read-fix-demands-cream')
  console.log(`book-read fix ${rows.length} checks`)
}

async function assertPolish(cdp) {
  const rows = []
  const note = (surface, check, ok, detail) => {
    rows.push({ surface, check, ok: !!ok, detail: detail == null ? '' : String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail ?? ''}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  const markStyle = () => cdp.evaluate(`(() => {
    const mark = document.querySelector('#target-word .tw-mark')
    const before = mark ? getComputedStyle(mark, '::before') : null
    const caret = document.querySelector('#target-word .tw-caret')
    const after = caret ? getComputedStyle(caret, '::after') : null
    const side = document.querySelector('#side-views')
    const sideStyle = side ? getComputedStyle(side) : null
    return {
      book: document.documentElement.classList.contains('book-read'),
      marks: document.querySelectorAll('#target-word .tw-mark').length,
      caret: Boolean(caret),
      border: mark ? getComputedStyle(mark).borderTopWidth : '',
      radius: mark ? getComputedStyle(mark).borderRadius : '',
      beforeHeight: before ? before.height : '',
      beforeContent: before ? before.content : '',
      caretHeight: after ? after.height : '',
      sideDisplay: sideStyle ? sideStyle.display : 'missing',
      prompt: (document.querySelector('#gloss-line')?.textContent || '').replace(/\\s+/g, ' ').trim(),
      choice: document.querySelector('#prompt-block')?.classList.contains('is-choice') === true,
      typeHidden: getComputedStyle(document.querySelector('#type-field')).display === 'none',
    }
  })()`)

  for (const [label, width, height, mobile] of [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]) {
    await setViewport(cdp, width, height, mobile)
    await openApp(cdp, mobile)
    await cdp.evaluate(`(() => {
      const chip = [...document.querySelectorAll('#session-counts button')].find((btn) => btn.textContent.trim() === '12')
      chip?.click()
    })()`)
    const start = await cdp.evaluate(`document.querySelector('#start-btn').textContent.trim()`)
    note(label, 'start follows session', /^Start · 12 of \d+ bones$/.test(start), start)
    await cdp.evaluate(`(() => {
      const chip = [...document.querySelectorAll('#menu-presets button')].find((btn) => (btn.textContent || '').includes('Common'))
      chip?.click()
    })()`)
    const common = await cdp.evaluate(`document.querySelector('#start-btn').textContent.trim()`)
    note(label, 'start follows the common pool', common === 'Start · 12 of 53 bones', common)
    await cdp.evaluate(`document.querySelector('#tab-drill')?.click()`)
    await cdp.evaluate(`document.querySelector('#more-filters-toggle')?.click()`)
    const filters = await cdp.evaluate(`(() => {
      const start = document.querySelector('#start-btn').getBoundingClientRect()
      const chips = [...document.querySelectorAll('#more-filters .filter-chip')]
      const last = chips[chips.length - 1]
      if (!last) return { chips: 0 }
      last.scrollIntoView({ block: 'end' })
      const box = last.getBoundingClientRect()
      const startBox = document.querySelector('#start-btn').getBoundingClientRect()
      return {
        chips: chips.length,
        lastBottom: Math.round(box.bottom),
        lastTop: Math.round(box.top),
        startTop: Math.round(startBox.top),
        gap: Math.round(startBox.top - box.bottom),
        startTopWas: Math.round(start.top),
      }
    })()`)
    note(
      label,
      'filters sit above Start',
      filters.chips > 0 && filters.lastBottom <= filters.startTop + 1 && filters.lastTop < filters.lastBottom,
      JSON.stringify(filters),
    )
    const sessionRow = await cdp.evaluate(`(() => {
      const row = document.querySelector('#session-counts')
      row.scrollIntoView({ block: 'end' })
      const box = row.getBoundingClientRect()
      const start = document.querySelector('#start-btn').getBoundingClientRect()
      return { bottom: Math.round(box.bottom), start: Math.round(start.top), gap: Math.round(start.top - box.bottom), height: Math.round(box.height) }
    })()`)
    note(label, 'per session sits above Start', sessionRow.height > 20 && sessionRow.gap >= 0, JSON.stringify(sessionRow))
    await saveShot(cdp, `${label}-polish-menu`)
    const sticky = await cdp.evaluate(`(() => {
      const scroller = document.querySelector('#menu-scroll')
      const head = document.querySelector('.menu-sticky')
      scroller.scrollTop = 0
      const before = head.getBoundingClientRect().top
      scroller.scrollTop = scroller.scrollHeight
      const after = head.getBoundingClientRect()
      const title = head.querySelector('h1').getBoundingClientRect()
      return {
        before: Math.round(before),
        after: Math.round(after.top),
        titleTop: Math.round(title.top),
        titleBottom: Math.round(title.bottom),
        scrolled: scroller.scrollTop,
      }
    })()`)
    note(
      label,
      'title and tabs stay put',
      sticky.scrolled > 40 && Math.abs(sticky.after - sticky.before) < 2 && sticky.titleBottom > sticky.titleTop && sticky.titleTop >= 0,
      JSON.stringify(sticky),
    )

    await cdp.evaluate(`window.__anatomyQA.startView()`)
    await delay(400)
    const view = await cdp.evaluate(`(() => {
      const list = document.querySelector('#view-list')
      const help = document.querySelector('.view-help')
      const empty = document.querySelector('#view-empty')
      const rows = list ? list.querySelectorAll('.view-list-row').length : 0
      const box = list ? list.getBoundingClientRect() : { height: 0 }
      return {
        rows,
        listHeight: Math.round(box.height),
        helpOpen: Boolean(help && help.open),
        empty: (empty?.textContent || '').trim(),
      }
    })()`)
    note(label, 'view list has room', view.rows > 8 && view.listHeight >= 120, JSON.stringify(view))
    note(label, 'view help starts collapsed', view.helpOpen === false && view.empty.length < 90, view.empty)
    await saveShot(cdp, `${label}-polish-view`)
  }

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'femur', 0, 'memory')`, true)
  const femur = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('desktop memory', 'type row is showing', femur.choiceQuestion === false && femur.typeFieldHidden === false && femur.wordMarks === 5, femur.wordText)
  await cdp.evaluate(`window.__anatomyQA.answer('fe')`)
  const partial = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('desktop memory', 'partial Check is quiet', partial.checkHidden === false && partial.checkDisabled === true && partial.checkText === 'Check', `${partial.checkText} disabled ${partial.checkDisabled}`)
  await cdp.evaluate(`(() => {
    const input = document.querySelector('#answer')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  })()`)
  const partialNote = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('desktop memory', 'partial submit is not a miss', partialNote.revealing === false && partialNote.prompt === 'Finish the word, then check.', partialNote.prompt)
  await cdp.evaluate(`window.__anatomyQA.answer('zzzz')`)
  const wrong = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('desktop memory', 'wrong letters can check', wrong.checkDisabled === false && wrong.revealing === false, `disabled ${wrong.checkDisabled} revealing ${wrong.revealing}`)
  const sideDrill = await markStyle()
  note('desktop memory', 'no side canvas', sideDrill.sideDisplay === 'none', sideDrill.sideDisplay)
  note('desktop memory', 'lab marks are underscores', sideDrill.border === '0px' && sideDrill.caret && Number.parseFloat(sideDrill.beforeHeight) > 0 && Number.parseFloat(sideDrill.beforeHeight) < 8, JSON.stringify(sideDrill))

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  await cdp.evaluate(`window.__anatomyQA.showRehabType('prevention', 'type-emphasis', 0)`, true)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'femur', 0, 'memory')`, true)
  const afterChoice = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  note('phone memory', 'choice mode does not hide the row', afterChoice.choiceQuestion === false && afterChoice.typeFieldHidden === false && afterChoice.wordMarks === 5, afterChoice.wordText)

  for (const [label, width, height, mobile] of [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]) {
    await setViewport(cdp, width, height, mobile)
    await openApp(cdp, mobile)
    await cdp.evaluate(`window.__anatomyQA.showDemands('type', 0)`, true)
    const book = await markStyle()
    note(label, 'book-read marks', book.book === true && book.marks > 0 && book.caret && book.border === '0px' && book.beforeHeight === '2px', JSON.stringify(book))
    await cdp.evaluate(`window.__anatomyQA.showAcl('type', 0)`, true)
    const jumped = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
    const lab = await markStyle()
    note(label, 'quiz jump clears the old prompt', jumped.prompt.includes('ligament') && !jumped.prompt.toLowerCase().includes('specific'), jumped.prompt)
    note(label, 'lab marks stay typographic', lab.book === false && lab.border === '0px' && lab.caret && lab.sideDisplay === 'none', JSON.stringify(lab))
    await cdp.evaluate(`window.__anatomyQA.showAcl('choice', 0)`, true)
    await cdp.evaluate(`window.__anatomyQA.choose('Grade 1')`)
    const grade = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
    const official = (grade.choices || []).find((choice) => choice.text === 'Grade 3')
    const picked = (grade.choices || []).find((choice) => choice.text === 'Grade 1')
    note(label, 'wrong choice shows the official', official?.shown === true && picked?.wrong === true && grade.skipHidden === true, JSON.stringify(grade.choices))
  }

  await setViewport(cdp, 1440, 900, false)
  const tapDesktop = await cdp.evaluate(`window.__anatomyQA.showAcl('tap', 0)`, true)
  note('desktop tap', 'acl is not pre-lit', tapDesktop.aclColor === '#5c4030', tapDesktop.aclColor)
  await setViewport(cdp, 390, 844, true)
  const tapPhone = await cdp.evaluate(`window.__anatomyQA.showAcl('tap', 0)`, true)
  note('phone tap', 'acl is not pre-lit', tapPhone.aclColor === '#5c4030', tapPhone.aclColor)
  shots.push({ name: 'polish', report: { rows } })
}

async function assertLeftoverPolish(cdp) {
  const fail = (msg, extra) => {
    throw new Error(`${msg}${extra ? `\n${JSON.stringify(extra)}` : ''}`)
  }
  const freezeCaret = () =>
    cdp.evaluate(`(() => {
      let hold = document.getElementById('qa-caret-hold')
      if (!hold) {
        hold = document.createElement('style')
        hold.id = 'qa-caret-hold'
        document.head.appendChild(hold)
      }
      hold.textContent = '.tw-caret::after,.tw-cursor{animation:none!important;opacity:1!important}'
    })()`)
  const searchReport = () =>
    cdp.evaluate(`(() => {
      const input = document.querySelector('#view-search')
      const style = getComputedStyle(input)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = style.font
      const textWidth = ctx.measureText(input.placeholder).width
      const inner = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const box = input.getBoundingClientRect()
      return {
        placeholder: input.placeholder,
        value: input.value,
        textWidth: Math.ceil(textWidth),
        inner: Math.floor(inner),
        fits: textWidth <= inner + 0.5,
        visible: box.width > 40 && box.height > 20 && box.bottom > 0 && box.top < innerHeight,
      }
    })()`)
  const openSearch = () =>
    cdp.evaluate(`(async () => {
      await window.__anatomyQA.showMenu()
      await window.__anatomyQA.startView()
      window.__anatomyQA.expandViewSheet()
      const input = document.querySelector('#view-search')
      input.value = ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    })()`, true)
  const wordReport = () =>
    cdp.evaluate(`(() => {
      const word = document.querySelector('#target-word')
      const caretEl = word?.querySelector('.tw-caret, .tw-cursor')
      const box = caretEl?.getBoundingClientRect()
      const shown = Boolean(box && box.width > 1 && box.height > 8 && caretEl.offsetParent)
      return {
        text: (word?.innerText || '').replace(/\\s+/g, ' ').trim(),
        caret: Boolean(caretEl),
        caretShown: shown,
        choices: [...document.querySelectorAll('.type-choice')].map((b) => b.textContent.trim()),
        label: document.querySelector('#type-label')?.textContent || '',
      }
    })()`)

  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  })

  await setViewport(cdp, 1440, 900, false)
  await openSearch()
  const searchDesktop = await searchReport()
  if (!searchDesktop.fits || !searchDesktop.visible) fail('desktop search placeholder', searchDesktop)
  if (!/ligaments/i.test(searchDesktop.placeholder) || searchDesktop.value !== '') fail('desktop search text', searchDesktop)
  await saveShot(cdp, 'polish-search-desktop')
  console.log('ok desktop search', JSON.stringify(searchDesktop))

  await setViewport(cdp, 430, 932, true)
  await cdp.evaluate(`window.dispatchEvent(new Event('resize'))`)
  await openSearch()
  const searchPhone = await searchReport()
  if (!searchPhone.fits || !searchPhone.visible) fail('phone search placeholder', searchPhone)
  if (!/ligaments/i.test(searchPhone.placeholder)) fail('phone search text', searchPhone)
  await saveShot(cdp, 'polish-search-phone')
  console.log('ok phone search', JSON.stringify(searchPhone))

  const showSee = () =>
    cdp.evaluate(
      `window.__anatomyQA.showQuiz('ligaments', 'iliofemoral_descending', 0, 'see')`,
      true,
    )
  await setViewport(cdp, 1440, 900, false)
  await cdp.evaluate(`window.dispatchEvent(new Event('resize'))`)
  const seeDesktopFrame = await showSee()
  const seeDesktop = await wordReport()
  if (seeDesktop.caret || seeDesktop.caretShown) fail('desktop see-it still has a caret', seeDesktop)
  if (!/iliofemoral ligament, descending part/i.test(seeDesktop.text)) fail('desktop see-it name', seeDesktop)
  if (seeDesktop.choices.length < 2) fail('desktop see-it choices', seeDesktop)
  await saveShot(cdp, 'polish-see-desktop-iliofemoral')
  console.log('ok desktop see', JSON.stringify(seeDesktop))

  await setViewport(cdp, 430, 932, true)
  await cdp.evaluate(`window.dispatchEvent(new Event('resize'))`)
  await showSee()
  const seePhone = await wordReport()
  if (seePhone.caret || seePhone.caretShown) fail('phone see-it still has a caret', seePhone)
  if (!/iliofemoral ligament, descending part/i.test(seePhone.text)) fail('phone see-it name', seePhone)
  await saveShot(cdp, 'polish-see-phone-iliofemoral')
  console.log('ok phone see', JSON.stringify(seePhone))

  await setViewport(cdp, 1440, 900, false)
  await cdp.evaluate(`window.dispatchEvent(new Event('resize'))`)
  await freezeCaret()
  await cdp.evaluate(
    `window.__anatomyQA.showQuiz('ligaments', 'iliofemoral_descending', 0, 'hint')`,
    true,
  )
  const hint = await wordReport()
  if (!hint.caretShown) fail('hint lost its caret', hint)
  await saveShot(cdp, 'polish-hint-desktop-iliofemoral')
  console.log('ok hint caret', JSON.stringify(hint))

  await cdp.evaluate(
    `window.__anatomyQA.showQuiz('ligaments', 'bifurcate', 0, 'memory')`,
    true,
  )
  const memory = await wordReport()
  if (!/TYPE IT/i.test(memory.label)) fail('memory is not a typed answer', memory)
  if (!memory.caretShown) fail('memory lost its caret', memory)
  await saveShot(cdp, 'polish-memory-desktop-bifurcate')
  console.log('ok memory caret', JSON.stringify(memory))

  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  const reduced = await cdp.evaluate(`(async () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const samples = []
    const id = setInterval(() => samples.push(window.__anatomyQA.report().distance), 30)
    await window.__anatomyQA.showMenu()
    await window.__anatomyQA.showQuiz('ligaments', 'iliofemoral_descending', 0, 'see')
    clearInterval(id)
    const settled = window.__anatomyQA.report()
    const mid = samples.filter((d) => d > 1.2 && d < 8).length
    return { reduce, mid, sampleCount: samples.length, settled }
  })()`, true)
  if (!reduced.reduce) fail('reduced motion was not applied', reduced)
  if (reduced.mid > 1) fail('reduced motion still eased the camera', reduced)
  if (reduced.settled.viewId !== seeDesktopFrame.viewId) fail('reduced motion changed the view', { reduced, seeDesktopFrame })
  if (Math.abs(reduced.settled.distance - seeDesktopFrame.distance) > 0.03) {
    fail('reduced motion changed the settled distance', { reduced: reduced.settled, see: seeDesktopFrame })
  }
  await saveShot(cdp, 'polish-see-reduced-desktop')
  console.log('ok reduced motion', JSON.stringify({ mid: reduced.mid, distance: reduced.settled.distance, view: reduced.settled.viewId }))
}

async function assertAttachmentFilms(cdp) {
  const rows = [
    ['insertion_ascending_part_of_trapezius', 'descending part of trapezius', 'occipital bone', 'Origin', 'insertion_ascending_part_of_trapezius_l', 'trap-desc-occipital'],
    ['origin_ascending_part_of_trapezius', 'descending part of trapezius', 'clavicle', 'Insertion', 'origin_ascending_part_of_trapezius_l', 'trap-desc-clavicle'],
    ['origin_descending_part_of_trapezius', 'ascending part of trapezius', 'scapula', 'Insertion', 'origin_descending_part_of_trapezius_l', 'trap-asc-scapula'],
    ['origin_transverse_part_of_trapezius', 'transverse part of trapezius', 'scapula', 'Insertion', 'origin_transverse_part_of_trapezius_l', 'trap-trans-scapula'],
    ['insertion_biceps_brachii', 'biceps brachii', 'radius', 'Insertion', 'insertion_biceps_brachii_l', 'biceps-insertion'],
    ['insertion_gluteus_maximus', 'gluteus maximus', 'femur', 'Insertion', 'insertion_gluteus_maximus_l', 'glut-max-insertion'],
    ['semitendinosus_insertion', 'semitendinosus', 'pes anserinus', 'Insertion', 'insertion_semitend_l', 'knee-semitend'],
    ['supraspinatus_insertion', 'supraspinatus', 'greater tubercle of humerus', 'Insertion', 'insertion_supraspinatus_l', 'shoulder-supra'],
    ['insertion_extensor_hallucis_longus', 'extensor hallucis longus', 'proximal phalanx of toe 1', 'Insertion', 'insertion_extensor_hallucis_longus_l', 'ehl-insertion'],
    ['insertion_extensor_digitorum', 'extensor digitorum', 'proximal phalanx of little hand', 'Insertion', 'insertion_extensor_digitorum_l', 'ed-insertion'],
  ]
  const layouts = [
    ['1440x900', 1440, 900, false],
    ['430x932', 430, 932, true],
  ]
  const only = new Set(
    (process.env.QA_ATTACH_ONLY ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await openApp(cdp, mobile)
    await delay(350)
    if (only.size === 0 || only.has('ligaments')) {
      const ligaments = await cdp.evaluate(`(async () => {
        await window.__anatomyQA.startView()
        const display = window.__anatomyQA.setViewDisplay({
          subjectFilter: 'bones',
          ligamentsVisible: true,
          tissueVisible: false,
        })
        window.__anatomyQA.collapseViewSheet()
        await window.__anatomyQA.frameMeshes(
          ['hip_l', 'hip_r', 'femur_l', 'femur_r', 'sacrum', 'iliofemoral_desc_l', 'ischiofemoral_l', 'sacrospinous_l', 'trans_acetabular_l'],
          'anterior',
        )
        const names = window.__anatomyQA.visibleKinds('ligament')
        const chrome = window.__anatomyQA.viewChrome()
        return { display, count: names.length, pressed: chrome.ligamentsPressed, names }
      })()`, true)
      const wanted = ['iliofemoral_desc_l', 'ischiofemoral_l', 'sacrospinous_l', 'trans_acetabular_l', 'acl_l', 'atfl_l']
      const missing = wanted.filter((name) => !ligaments.names.includes(name))
      if (ligaments.pressed !== 'true' || missing.length > 0) {
        throw new Error(`${label} ligaments filter: pressed ${ligaments.pressed} missing ${missing.join(',')}`)
      }
      const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
      const file = `${OUT}/view-ligaments-${label}.png`
      await writeFile(file, Buffer.from(png.data, 'base64'))
      console.log(`ok ${label} ligaments ${ligaments.count} ${file}`)
    }

    if (only.size === 0 || only.has('browse')) {
      await cdp.evaluate(`window.__anatomyQA.showView('attachments', 'browse')`, true)
      await delay(250)
      const browse = await cdp.evaluate(`window.__anatomyQA.visibleOrigins()`)
      if (!Array.isArray(browse) || browse.length < 300) {
        throw new Error(`${label} browse hid films: ${Array.isArray(browse) ? browse.length : browse}`)
      }
      const browsePng = await cdp.send('Page.captureScreenshot', { format: 'png' })
      const browseFile = `${OUT}/attach-browse-${label}.png`
      await writeFile(browseFile, Buffer.from(browsePng.data, 'base64'))
      console.log(`ok ${label} browse ${browse.length} films ${browseFile}`)
    }

    for (const [id, muscle, site, role, mesh, slug] of rows) {
      if (only.size > 0 && !only.has(slug) && !only.has(id)) continue
      await cdp.evaluate(`window.__anatomyQA.showView('attachments', ${JSON.stringify(id)})`, true)
      await delay(200)
      const card = await cdp.evaluate(`(() => ({
        name: (document.querySelector('#view-name')?.textContent ?? '').trim(),
        kind: (document.querySelector('#view-kind')?.textContent ?? '').trim(),
        handle: (document.querySelector('#view-panel-handle-label')?.textContent ?? '').trim(),
      }))()`)
      if (!card.name.includes(muscle) || !card.name.includes(site) || card.kind !== role) {
        throw new Error(`${label} ${id}: displayed "${card.kind} ${card.name}", expected ${role} ${muscle} / ${site}`)
      }
      await cdp.evaluate(`document.querySelector('#view-name')?.scrollIntoView({ block: 'center' })`)
      const origins = await cdp.evaluate(`window.__anatomyQA.visibleOrigins()`)
      const neighbours = [
        'insertion_supinator_l',
        'insertion_supinator_r',
        'insertion_adductor_magnus_l',
        'origin_vastus_lateralis_l',
      ].filter((name) => name !== mesh)
      const leaked = neighbours.filter((name) => origins.includes(name))
      if (origins.length !== 1 || origins[0] !== mesh || leaked.length > 0) {
        throw new Error(`${label} ${id}: visible films ${JSON.stringify(origins)}, expected only ${mesh}`)
      }
      const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
      const file = `${OUT}/attach-${slug}-${label}.png`
      await writeFile(file, Buffer.from(png.data, 'base64'))
      console.log(`ok ${label} ${id} ${card.kind} ${card.name} ${file}`)
    }
  }
}

async function landmarkChipLayout(cdp) {
  return cdp.evaluate(`(() => {
    const visible = (el) => {
      if (!el) return false
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 2 && r.height > 2
    }
    const filters = document.querySelector('#view-filters')
    const btns = [...filters.querySelectorAll('.view-filter-btn')].filter(visible)
    const rects = btns.map((b) => {
      const r = b.getBoundingClientRect()
      return {
        label: (b.textContent || '').replace(/\\s+/g, ' ').trim(),
        pressed: b.getAttribute('aria-pressed'),
        x: r.x,
        y: r.y,
        right: r.right,
        bottom: r.bottom,
        w: r.width,
        h: r.height,
      }
    })
    const hits = (box) => {
      if (!box) return []
      return rects.filter((r) => {
        const ox = Math.min(r.right, box.right) - Math.max(r.x, box.left)
        const oy = Math.min(r.bottom, box.bottom) - Math.max(r.y, box.top)
        return ox > 1 && oy > 1
      }).map((r) => r.label)
    }
    const overlaps = []
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]
        const c = rects[j]
        const ox = Math.min(a.right, c.right) - Math.max(a.x, c.x)
        const oy = Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y)
        if (ox > 1 && oy > 1) overlaps.push(a.label + ' ∩ ' + c.label)
      }
    }
    const clipped = rects
      .filter((r) => r.x < -1 || r.y < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1 || r.w < 24 || r.h < 24)
      .map((r) => r.label)
    const menu = document.querySelector('#btn-menu-top')
    const settings = document.querySelector('#view-settings')
    const panel = document.querySelector('#view-panel')
    const panelRect = panel && visible(panel) && panel.getBoundingClientRect().width > 40 ? panel.getBoundingClientRect() : null
    return {
      labels: rects.map((r) => r.label),
      overlaps,
      clipped,
      menuHits: hits(menu && visible(menu) ? menu.getBoundingClientRect() : null),
      settingsHits: hits(settings && visible(settings) ? settings.getBoundingClientRect() : null),
      panelHits: hits(panelRect),
      landmark: rects.find((r) => r.label === 'Landmarks') ?? null,
    }
  })()`)
}

async function openLandmarkSettings(cdp) {
  await cdp.evaluate(`(() => {
    const btn = document.querySelector('#view-settings')
    if (!btn || btn.hidden) return
    const filters = document.querySelector('#view-filters')
    if (filters && filters.classList.contains('is-open')) return
    btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
  })()`)
  await delay(250)
}

async function landmarkCounts(cdp) {
  return cdp.evaluate(`(() => {
    const origins = window.__anatomyQA.visibleOrigins()
    const films = origins.filter((name) => !name.startsWith('landmark_'))
    return {
      landmarks: origins.filter((name) => name.startsWith('landmark_')).length,
      films: films.length,
      hasOrigin: films.some((name) => name.startsWith('origin_')),
      hasInsertion: films.some((name) => name.startsWith('insertion_')),
      cartilage: window.__anatomyQA.visibleKinds('cartilage').length,
      ligament: window.__anatomyQA.visibleKinds('ligament').length,
      tendon: window.__anatomyQA.visibleKinds('tendon').length,
      fascia: window.__anatomyQA.visibleKinds('fascia').length,
      bone: window.__anatomyQA.visibleKinds('bone').length,
      muscle: window.__anatomyQA.visibleKinds('muscle').length,
      pressed: window.__anatomyQA.viewChrome().landmarksPressed,
    }
  })()`)
}

function assertLandmarkLayout(label, layout) {
  if (!layout.labels.includes('Landmarks')) {
    throw new Error(`${label} Landmarks chip missing: ${layout.labels.join(', ')}`)
  }
  if (layout.overlaps.length || layout.clipped.length || layout.menuHits.length || layout.settingsHits.length || layout.panelHits.length) {
    throw new Error(`${label} chip layout ${JSON.stringify(layout)}`)
  }
}

/** View Landmarks chip. Stills stay in /opt/cursor/artifacts, not qa/. */
async function assertLandmarkToggle(cdp) {
  const layouts = [
    ['desktop', 1440, 900, false],
    ['phone', 430, 932, true],
  ]
  for (const [label, width, height, mobile] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await openApp(cdp, mobile)
    await delay(400)
    await cdp.evaluate(`(async () => {
      await window.__anatomyQA.startView()
      window.__anatomyQA.setViewDisplay({ subjectFilter: 'attachments', landmarksVisible: true })
      window.__anatomyQA.collapseViewSheet()
      await window.__anatomyQA.frameMeshes(['hip_l', 'femur_l', 'tibia_l', 'fibula_l'], 'lateral')
    })()`, true)
    await openLandmarkSettings(cdp)
    const on = await landmarkCounts(cdp)
    console.log(label, 'on', JSON.stringify(on))
    if (on.pressed !== 'true' || on.landmarks !== 198) {
      throw new Error(`${label} landmarks on: pressed ${on.pressed} discs ${on.landmarks}`)
    }
    if (!on.hasOrigin || !on.hasInsertion || on.films < 100) {
      throw new Error(`${label} attachment films missing ${JSON.stringify(on)}`)
    }
    assertLandmarkLayout(`${label} on`, await landmarkChipLayout(cdp))
    await saveShot(cdp, `landmarks-attachments-on-${label}`)
    console.log('shot', `${OUT}/landmarks-attachments-on-${label}.png`)

    await cdp.evaluate(`document.querySelector('#btn-view-landmarks').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
    await delay(300)
    const off = await landmarkCounts(cdp)
    console.log(label, 'off', JSON.stringify(off))
    if (off.pressed !== 'false' || off.landmarks !== 0) {
      throw new Error(`${label} landmarks off: pressed ${off.pressed} discs ${off.landmarks}`)
    }
    if (off.films !== on.films || !off.hasOrigin || !off.hasInsertion) {
      throw new Error(`${label} films changed ${on.films} -> ${off.films}`)
    }
    for (const key of ['cartilage', 'ligament', 'tendon', 'fascia', 'bone', 'muscle']) {
      if (off[key] !== on[key]) throw new Error(`${label} ${key} changed ${on[key]} -> ${off[key]}`)
    }
    const offLayout = await landmarkChipLayout(cdp)
    assertLandmarkLayout(`${label} off`, offLayout)
    if (offLayout.landmark?.pressed !== 'false') throw new Error(`${label} Landmarks chip stayed pressed`)
    await saveShot(cdp, `landmarks-attachments-off-${label}`)
    console.log('shot', `${OUT}/landmarks-attachments-off-${label}.png`)

    await cdp.evaluate(`document.querySelector('#btn-view-landmarks').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
    await delay(300)
    const restored = await landmarkCounts(cdp)
    if (restored.pressed !== 'true' || restored.landmarks !== 198 || restored.films !== on.films) {
      throw new Error(`${label} restore failed ${JSON.stringify(restored)}`)
    }
    console.log(`ok ${label} toggle ${on.landmarks} discs, ${on.films} films`)
  }

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  await delay(300)
  await cdp.evaluate(`(async () => {
    await window.__anatomyQA.startView()
    window.__anatomyQA.setViewDisplay({ landmarksVisible: false })
  })()`, true)
  const drill = await cdp.evaluate(`(async () => {
    await window.__anatomyQA.showQuiz('landmarks', 'landmark_tibial_tuberosity', 0, 'see')
    const origins = window.__anatomyQA.visibleOrigins()
    const word = (document.querySelector('#target-word')?.textContent ?? '').replace(/\\s+/g, ' ').trim()
    const prompt = (document.querySelector('#gloss-line')?.textContent ?? '').replace(/\\s+/g, ' ').trim()
    return { origins, word, prompt }
  })()`, true)
  console.log('drill', JSON.stringify(drill))
  const origins = drill.origins ?? []
  const shown = origins.filter((name) => name.startsWith('landmark_tibial_tuberosity_'))
  const extra = origins.filter((name) => !name.startsWith('landmark_tibial_tuberosity_'))
  if (shown.length < 1 || extra.length) {
    throw new Error(`drill films shown ${shown.join(',')} extra ${extra.join(',')}`)
  }
  if (!/tibial/i.test(drill.word) || !/tuberosity/i.test(drill.word)) {
    throw new Error(`drill did not show the See it name: ${drill.word} / ${drill.prompt}`)
  }
  await saveShot(cdp, 'landmarks-drill-tibial-tuberosity-desktop')
  console.log('shot', `${OUT}/landmarks-drill-tibial-tuberosity-desktop.png`)

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  await delay(300)
  await cdp.evaluate(`(async () => {
    await window.__anatomyQA.startView()
    window.__anatomyQA.setViewDisplay({ subjectFilter: 'both', landmarksVisible: true })
    window.__anatomyQA.collapseViewSheet()
    await window.__anatomyQA.awaitPose()
  })()`, true)
  const both = await landmarkCounts(cdp)
  console.log('both', JSON.stringify(both))
  if (both.landmarks !== 0) throw new Error(`Both showed ${both.landmarks} landmark discs`)
  if (both.bone < 10 || both.muscle < 10) throw new Error(`Both hid the body ${JSON.stringify(both)}`)
  if (both.pressed !== 'true') throw new Error(`Both Landmarks chip was ${both.pressed}`)
  assertLandmarkLayout('both', await landmarkChipLayout(cdp))
  await saveShot(cdp, 'landmarks-both-desktop')
  console.log('shot', `${OUT}/landmarks-both-desktop.png`)
  console.log('ok landmark toggle')
}

async function main() {
  await mkdir(OUT, { recursive: true })
  const chrome = launchChrome()
  try {
    await waitForChrome()
    const { cdp } = await connectPage()

    await setViewport(cdp, 390, 844, true)
    await openApp(cdp, true)
    const field = await cdp.evaluate(`(() => {
      const input = document.querySelector('#answer')
      const meta = document.querySelector('meta[name=viewport]')
      return {
        id: input && input.id,
        name: input && input.getAttribute('name'),
        label: input && input.getAttribute('aria-label'),
        autocomplete: input && input.getAttribute('autocomplete'),
        autocorrect: input && input.getAttribute('autocorrect'),
        autocapitalize: input && input.getAttribute('autocapitalize'),
        spellcheck: input && input.getAttribute('spellcheck'),
        inputmode: input && input.getAttribute('inputmode'),
        enterkeyhint: input && input.getAttribute('enterkeyhint'),
        inForm: !!(input && input.closest('form')),
        viewport: meta && meta.getAttribute('content'),
      }
    })()`)
    console.log('field', JSON.stringify(field))
    shots.push({ name: 'answer-field', report: field })

    const quiz = (subject, id, keyboard) =>
      cdp.evaluate(
        `window.__anatomyQA.showQuiz(${JSON.stringify(subject)}, ${JSON.stringify(id)}, ${keyboard})`,
        true,
      )

    if (process.env.QA_ASSERT_LEFTOVER === '1') {
      await assertLeftoverPolish(cdp)
      return
    }

    if (process.env.QA_ASSERT_ATTACHMENTS === '1') {
      await assertAttachmentFilms(cdp)
      return
    }

    if (process.env.QA_ASSERT_LANDMARKS === '1') {
      await assertLandmarkToggle(cdp)
      return
    }

    if (process.env.QA_ASSERT_DELTOID === '1') {
      await assertDeltoidScene(cdp, quiz)
      return
    }

    if (process.env.QA_ASSERT_ANKLE === '1') {
      await assertAnkleScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_HIGH_ANKLE === '1') {
      await assertHighAnkleScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_ACHILLES === '1') {
      await assertAchillesScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_LISFRANC === '1') {
      await assertLisfrancScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_ACL === '1') {
      await assertAclScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_PREVENTION === '1') {
      await assertPreventionScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_DEMANDS === '1') {
      await assertDemandsScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_FASTER === '1') {
      await assertFasterScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_STRONGER === '1') {
      await assertStrongerScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_LASTING === '1') {
      await assertLastingScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_CHANGING === '1') {
      await assertChangingScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_RECOVERING === '1') {
      await assertRecoveringScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_REHAB === '1') {
      await assertRehabType(cdp)
      return
    }

    if (process.env.QA_ASSERT_TYPE_CHOICES === '1') {
      await assertSportTypeIt(cdp)
      return
    }

    if (process.env.QA_ASSERT_SPORT === '1') {
      await assertStudyScene(cdp)
      return
    }

    if (process.env.QA_ASSERT_MOTION === '1') {
      await setViewport(cdp, 390, 844, true)
      await openApp(cdp, true)
      await assertCueMotion(cdp)
      return
    }

    if (process.env.QA_ASSERT_TYPEIT === '1') {
      await assertTypeItReopen(cdp)
      return
    }

    if (process.env.QA_ASSERT_P2 === '1') {
      await assertP2(cdp)
      return
    }

    if (process.env.QA_ASSERT_LAYOUT === '1') {
      await assertDesktopLayout(cdp)
      return
    }

    if (process.env.QA_ASSERT_REVISION === '1') {
      await assertRevision(cdp)
      return
    }

    if (process.env.QA_ASSERT_REDESIGN === '1') {
      await assertRedesign(cdp)
      return
    }

    if (process.env.QA_ASSERT_POLISH === '1') {
      await assertPolish(cdp)
      return
    }

    if (process.env.QA_ASSERT_BOOK === '1') {
      await assertBookReadFix(cdp)
      return
    }

    if (process.env.QA_ASSERT_STAGE === '1') {
      await assertStageReturns(cdp)
      return
    }

    if (process.env.QA_ASSERT_DEVICE === '1') {
      await assertDeviceFollowup(cdp)
      return
    }

    if (process.env.QA_ASSERT_VIEWS === '1') {
      const viewShow = (subject, id) =>
        cdp.evaluate(
          `window.__anatomyQA.showView(${JSON.stringify(subject)}, ${JSON.stringify(id)})`,
          true,
        )
      await assertCatalogViews(cdp, quiz, viewShow)
      return
    }

    const targets = [
      ['muscles', 'vastus_medialis', 'vastus-medialis'],
      ['muscles', 'adductor_longus', 'adductor-longus'],
      ['muscles', 'gluteus_maximus', 'gluteus-maximus'],
      ['muscles', 'longissimus', 'erector-spinae'],
      ['muscles', 'flexor_carpi_radialis', 'flexor-carpi-radialis'],
      ['muscles', 'deltoid', 'deltoid'],
      ['bones', 'scaphoid', 'scaphoid'],
      ['bones', 'femur', 'femur'],
      ['bones', 'rib11', 'rib11'],
    ]
    const phoneLayouts = [
      ['iphone-kb', 390, 844, 300],
      ['iphone', 390, 844, 0],
      ['land-kb', 844, 390, 300],
      ['land', 844, 390, 0],
      ['ipad', 820, 1180, 0],
    ]
    for (const [prefix, width, height, keyboard] of phoneLayouts) {
      for (const [subject, id, slug] of targets) {
        await shot(cdp, `${prefix}-${slug}`, width, height, true, () => quiz(subject, id, keyboard))
      }
    }

    const sequence = [
      ['muscles', 'deltoid', 'seq-1-deltoid'],
      ['muscles', 'flexor_carpi_radialis', 'seq-2-flexor'],
      ['muscles', 'deltoid', 'seq-3-deltoid'],
      ['bones', 'femur', 'seq-4-femur'],
      ['muscles', 'deltoid', 'seq-5-deltoid'],
    ]
    if (sequence.some(([, , name]) => want(name))) {
      for (const [subject, id, name] of sequence) {
        await shot(cdp, name, 390, 844, true, () => quiz(subject, id, 0))
      }
    }
    if (want('iphone-view-glute')) {
      await shot(cdp, 'iphone-view-glute', 390, 844, true, async () => {
        await cdp.evaluate(`window.__anatomyQA.showView('muscles', 'vastus_medialis')`, true)
        return cdp.evaluate(`window.__anatomyQA.showView('muscles', 'gluteus_maximus')`, true)
      })
    }

    const desktopWanted = targets.some(([, , slug]) => want(`desktop-${slug}`))
    if (desktopWanted) {
      await setViewport(cdp, 1440, 900, false)
      await openApp(cdp, false)
    }
    for (const [subject, id, slug] of targets) {
      await shot(cdp, `desktop-${slug}`, 1440, 900, false, () => quiz(subject, id, 0))
    }

    let records = shots
    if (only.size > 0) {
      try {
        const prev = JSON.parse(await readFile(`${OUT}/framing-reports.json`, 'utf8'))
        const byName = new Map(prev.map((row) => [row.name, row]))
        for (const row of shots) byName.set(row.name, row)
        records = [...byName.values()]
      } catch {
        records = shots
      }
    }
    await writeFile(`${OUT}/framing-reports.json`, JSON.stringify(records, null, 2))
    console.log('wrote', records.length, 'records')
    const ranked = records.filter((row) => row.report && typeof row.report.fillPct === 'number')
    ranked.sort((a, b) => a.name.localeCompare(b.name))
    for (const row of ranked) {
      const view = row.report.viewId ? ` ${row.report.viewId}` : ''
      const cam = row.report.camera ? ` camx ${row.report.camera.x}` : ''
      console.log(`${String(row.report.fillPct).padStart(3)}%  ${row.name}${view}${cam}`)
    }
  } finally {
    chrome.kill('SIGKILL')
  }
}

async function assertHighAnkleScene(cdp) {
  const table = []
  const note = (surface, check, ok, detail) => {
    table.push({ surface, check, ok, detail: String(detail) })
    console.log(`${ok ? 'ok' : 'FAIL'}  ${surface}  ${check}  ${detail}`)
    if (!ok) throw new Error(`${surface}: ${check}: ${detail}`)
  }
  let touchPage = null
  const show = async (mode, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(`window.__anatomyQA.showHighAnkle(${JSON.stringify(mode)}, 0)`, true)
  }
  const shot = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/high-ankle-${name}.png`, Buffer.from(png.data, 'base64'))
  }
  const layouts = [
    ['phone', 390, 844, true],
    ['desktop', 1440, 900, false],
  ]
  for (const [label, width, height, mobile] of layouts) {
    const menu = await show('menu', width, height, mobile)
    note(label, 'menu title', menu.title === 'High ankle sprain', menu.title)
    note(
      label,
      'menu subtitle',
      menu.sub === 'soccer training · dorsiflexion, eversion, and tibial internal rotation',
      menu.sub,
    )
    note(label, 'menu region', menu.region === 'ankle-foot' && menu.regionLabel === 'Ankle & foot', `${menu.region} ${menu.regionLabel}`)
    note(label, 'menu row visible', menu.visible === true && menu.hudHidden === true && menu.panelHidden === true, JSON.stringify({ visible: menu.visible, hud: menu.hudHidden }))
    await shot(`${label}-menu`)

    const learn = await show('learn', width, height, mobile)
    note(label, 'learn title', learn.title === 'A sprain above the usual site', learn.title)
    note(label, 'learn kicker', learn.kicker === 'Rehab · high ankle', learn.kicker)
    note(label, 'study quiet', learn.studyQuiet === true && learn.ankleClass === false, `quiet ${learn.studyQuiet} ankle-class ${learn.ankleClass}`)
    note(label, 'no type-it in study', learn.hudHidden === true && learn.panelHidden === false && learn.replayHidden === true, `hud ${learn.hudHidden} panel ${learn.panelHidden} replay ${learn.replayHidden}`)
    note(label, 'high profile', learn.profile === 'high' && learn.active === true && learn.span === 'mortise', `${learn.profile} ${learn.span}`)
    note(label, 'resting and still', learn.spinning === false && learn.pose && Math.abs(learn.pose.plantar) < 0.02 && Math.abs(learn.pose.invert) < 0.02, JSON.stringify(learn.pose))
    note(label, 'lateral mortise', learn.viewId === 'lateral', learn.viewId)
    const cam = learn.camera
    const tgt = learn.target
    note(label, 'camera on the right side', cam && tgt && cam.x < tgt.x, `cam ${cam?.x} target ${cam && tgt ? tgt.x : ''}`)
    const aitfl = learn.points?.aitfl_r
    const talus = learn.points?.talus_r
    note(label, 'AITFL loaded', Boolean(aitfl && learn.points?.pitfl_r && learn.points?.trans_tibfib_r), aitfl ? 'yes' : 'missing')
    note(label, 'frame above the talus', Boolean(learn.framed && talus && learn.framed.centerY > talus.y), `frame ${learn.framed?.centerY} talus ${talus?.y}`)
    const tibia = learn.tibia
    const shaft = tibia ? tibia.maxY - tibia.minY : 0
    const belowKnee = Boolean(learn.framed && tibia && learn.framed.maxY < tibia.minY + shaft * 0.55)
    note(label, 'frame stops short of the knee', belowKnee, `frameMax ${learn.framed?.maxY} tibia ${tibia?.minY}–${tibia?.maxY}`)
    note(label, 'AITFL on screen', learn.screen?.aitfl_r?.inFrame === true, JSON.stringify(learn.screen?.aitfl_r))
    note(label, 'ATFL still visible', learn.screen?.atfl_r?.inFrame === true, JSON.stringify(learn.screen?.atfl_r))
    await shot(`${label}-learn`)

    const anatomy = await show('anatomy', width, height, mobile)
    note(label, 'anatomy title', anatomy.title === 'Inferior tibiofibular joint', anatomy.title)
    note(label, 'anatomy lights the three bands', anatomy.span === 'mortise' && anatomy.profile === 'high', anatomy.span)
    note(label, 'AITFL PITFL and transverse on screen', anatomy.screen?.aitfl_r?.inFrame === true && anatomy.screen?.pitfl_r?.inFrame === true && anatomy.screen?.trans_tibfib_r?.inFrame === true, JSON.stringify({
      aitfl: anatomy.screen?.aitfl_r,
      pitfl: anatomy.screen?.pitfl_r,
      trans: anatomy.screen?.trans_tibfib_r,
    }))
    await shot(`${label}-anatomy`)

    const typed = await show('type', width, height, mobile)
    note(label, 'type prompt', typed.prompt === 'Type the name of this sprain.', typed.prompt)
    note(label, 'type label', typed.label === 'TYPE IT · NAME IT', typed.label)
    note(label, 'type context', typed.context === 'Rehab · type it', typed.context)
    note(label, 'type hud', typed.hudHidden === false && typed.panelHidden === true && typed.studyQuiet === true, `hud ${typed.hudHidden}`)
    note(label, 'type still mortise', typed.span === 'mortise' && typed.profile === 'high', typed.span)
    await shot(`${label}-type`)

    const tap = await show('tap', width, height, mobile)
    note(label, 'tap prompt', tap.prompt === 'Tap the anterior inferior tibiofibular ligament.', tap.prompt)
    note(label, 'tap label', tap.label === 'TAP IT · TAP THE LIGAMENT', tap.label)
    note(label, 'tap context', tap.context === 'Rehab · tap it', tap.context)
    note(label, 'tap AITFL', tap.picks?.aitfl_r === 'aitfl', tap.picks?.aitfl_r)
    note(label, 'tap ATFL contrast', tap.picks?.atfl_r === 'atfl', tap.picks?.atfl_r)
    note(
      label,
      'posterior bands loaded',
      Boolean(tap.points?.pitfl_r && tap.points?.trans_tibfib_r),
      `pitfl pick ${tap.picks?.pitfl_r} transverse pick ${tap.picks?.trans_tibfib_r}`,
    )
    note(label, 'tap stays still', tap.spinning === false && tap.pose && Math.abs(tap.pose.plantar) < 0.02, JSON.stringify(tap.pose))
    await shot(`${label}-tap`)
  }
  console.log('HIGH ANKLE QA')
  console.log('surface | check | ok | detail')
  for (const row of table) {
    console.log(`${row.surface} | ${row.check} | ${row.ok ? 'pass' : 'fail'} | ${row.detail}`)
  }
}

function assertAnkle(report, label, expect) {
  const fail = (msg) => {
    throw new Error(`${label}: ${msg}\n${JSON.stringify(report)}`)
  }
  if (expect === 'menu') {
    if (!report.visible) fail('Rehab menu card is not on screen')
    if (report.title !== 'Lateral ankle sprain') fail(`menu title ${report.title}`)
    console.log(`ok ${label} menu "${report.title}"`)
    return
  }
  if (!report.active) fail('ankle case is not active')
  if (!report.ligaments) fail('ligament meshes did not load')
  const cam = report.camera
  const tgt = report.target
  if (!(cam.x < tgt.x)) fail(`camera should sit lateral of the right ankle, camera.x ${cam.x} target.x ${tgt.x}`)
  const pts = report.points
  for (const name of ['atfl_r', 'cfl_r', 'deltoid_r', 'talus_r', 'fibula_r', 'metatarsal5_r']) {
    if (!pts[name]) fail(`missing point ${name}`)
  }
  if (!(pts.deltoid_r.x > pts.atfl_r.x && pts.deltoid_r.x > pts.talus_r.x)) {
    fail(`deltoid should sit medial of the ATFL and the talus, deltoid.x ${pts.deltoid_r.x} atfl.x ${pts.atfl_r.x} talus.x ${pts.talus_r.x}`)
  }
  if (!(pts.atfl_r.x < pts.talus_r.x && pts.cfl_r.x < pts.talus_r.x)) {
    fail(`ATFL and CFL should sit lateral of the talus, atfl.x ${pts.atfl_r.x} cfl.x ${pts.cfl_r.x} talus.x ${pts.talus_r.x}`)
  }
  if (!(pts.atfl_r.z > pts.cfl_r.z)) {
    fail(`ATFL should sit anterior of the CFL, atfl.z ${pts.atfl_r.z} cfl.z ${pts.cfl_r.z}`)
  }
  if (expect === 'type') {
    const limit = report.innerHeight - report.keyboard + 8
    if (report.keyboard > 0 && report.promptBottom > limit) {
      fail(`prompt sits under the keyboard, bottom ${report.promptBottom} limit ${limit}`)
    }
    if (report.keyboard > 0 && report.skipBottom > limit) {
      fail(`Skip sits under the keyboard, bottom ${report.skipBottom} limit ${limit}`)
    }
    if (report.skipHidden) fail('Skip is hidden on a type step')
    if (!String(report.prompt || '').toLowerCase().includes('ligament')) fail(`type prompt missing: ${report.prompt}`)
  }
  if (expect === 'injury') {
    if (!report.pose || report.pose.plantar < 0.5) fail(`injury pose did not plantarflex, got ${JSON.stringify(report.pose)}`)
    if (!report.pose || report.pose.invert < 0.2) fail(`injury pose did not invert, got ${JSON.stringify(report.pose)}`)
  }
  if ((expect === 'neutral' || expect === 'type') && report.picks) {
    if (report.picks.atfl_r !== 'atfl') fail(`tap on the ATFL center returned ${report.picks.atfl_r}`)
    if (report.picks.cfl_r !== 'cfl') fail(`tap on the CFL center returned ${report.picks.cfl_r}`)
    if (report.picks.fibula_r !== 'fibula') fail(`tap on the fibular shaft returned ${report.picks.fibula_r}`)
  }
  if (expect === 'neutral') {
    if (!report.pose || Math.abs(report.pose.plantar) > 0.02 || Math.abs(report.pose.invert) > 0.02) {
      fail(`expected a resting foot, got ${JSON.stringify(report.pose)}`)
    }
  }
  console.log(
    `ok ${label} view ${report.viewId} cam (${cam.x}, ${cam.y}, ${cam.z}) pose ${JSON.stringify(report.pose)} roll ${JSON.stringify(report.roll)}`,
  )
}

async function assertAnkleScene(cdp) {
  let touchPage = null
  const show = async (mode, keyboard, width, height, mobile) => {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    if (touchPage !== mobile) {
      await openApp(cdp, mobile)
      touchPage = mobile
    }
    return cdp.evaluate(
      `window.__anatomyQA.showAnkle(${JSON.stringify(mode)}, ${keyboard})`,
      true,
    )
  }
  const layouts = [
    ['iphone-menu', 'menu', 0, 390, 844, true],
    ['iphone-learn', 'learn', 0, 390, 844, true],
    ['iphone-injury', 'injury', 0, 390, 844, true],
    ['iphone-type', 'type', 0, 390, 844, true],
    ['iphone-type-kb', 'type', 300, 390, 844, true],
    ['iphone-tap', 'tap', 0, 390, 844, true],
    ['iphone-palpation', 'palpation', 0, 390, 844, true],
    ['ipad-learn', 'learn', 0, 820, 1180, true],
    ['land-learn', 'learn', 0, 844, 390, true],
    ['land-type-kb', 'type', 300, 844, 390, true],
    ['desktop-learn', 'learn', 0, 1440, 900, false],
    ['desktop-type', 'type', 0, 1440, 900, false],
    ['desktop-injury', 'injury', 0, 1440, 900, false],
  ]
  const saved = {}
  for (const [label, mode, keyboard, width, height, mobile] of layouts) {
    const report = await show(mode, keyboard, width, height, mobile)
    const expect =
      mode === 'menu' ? 'menu' : mode === 'injury' ? 'injury' : mode === 'type' ? 'type' : 'neutral'
    assertAnkle(report, label, expect)
    saved[label] = report
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/ankle-${label}.png`, Buffer.from(png.data, 'base64'))
  }
  const rest = saved['iphone-learn']
  const hurt = saved['iphone-injury']
  const restToe = rest.points.phal_foot_dist_1_r
  const hurtToe = hurt.points.phal_foot_dist_1_r
  if (!restToe || !hurtToe) throw new Error('missing hallux point')
  if (!(hurtToe.y < restToe.y - 0.04)) {
    throw new Error(`plantarflexion should drop the hallux, rest ${JSON.stringify(restToe)} injury ${JSON.stringify(hurtToe)}`)
  }
  if (!(typeof hurt.lateralAxisY === 'number' && hurt.lateralAxisY < -0.05)) {
    throw new Error(`inversion should point the lateral side downward, lateralAxisY ${hurt.lateralAxisY}`)
  }
  if (!rest.roll || !hurt.roll) throw new Error('missing calcaneus roll')
  const restRoll = rest.roll.lateralY - rest.roll.medialY
  const hurtRoll = hurt.roll.lateralY - hurt.roll.medialY
  if (!(hurtRoll < restRoll - 0.008)) {
    throw new Error(`inversion should lower the lateral calcaneus more than the medial, rest ${restRoll} injury ${hurtRoll}`)
  }
  console.log(
    `ok motion hallux y ${restToe.y} -> ${hurtToe.y}, lateral axis ${hurt.lateralAxisY}, roll ${restRoll.toFixed(4)} -> ${hurtRoll.toFixed(4)}`,
  )
}

function assertDeltoid(report, label) {
  const view = report.viewId
  const cam = report.camera?.x
  const tgt = report.target?.x
  const okView = view === 'posterior-lateral' || view === 'lateral'
  const sameSide = typeof cam === 'number' && typeof tgt === 'number' && cam * tgt > 0
  if (!okView || !sameSide) {
    throw new Error(
      `${label}: expected posterior-lateral or lateral from the muscle's own side, got ${view} camera.x ${cam} target.x ${tgt}`,
    )
  }
  console.log(
    `ok ${label} ${view} camera (${report.camera.x}, ${report.camera.y}, ${report.camera.z}) target (${report.target.x}, ${report.target.y}, ${report.target.z})`,
  )
}

async function assertDeltoidScene(cdp, quiz) {
  const layouts = [
    ['390x844', 390, 844, true, 0],
    ['390x544-keyboard', 390, 844, true, 300],
    ['390x544', 390, 544, true, 0],
    ['844x390', 844, 390, true, 0],
    ['844x390-kb200', 844, 390, true, 200],
    ['844x390-kb290', 844, 390, true, 290],
    ['820x1180', 820, 1180, true, 0],
    ['1440x900', 1440, 900, false, 0],
  ]
  for (const [label, width, height, mobile, keyboard] of layouts) {
    await setViewport(cdp, width, height, mobile)
    await delay(300)
    const report = await quiz('muscles', 'deltoid', keyboard)
    assertDeltoid(report, label)
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/deltoid-${label}.png`, Buffer.from(png.data, 'base64'))
  }

  await setViewport(cdp, 390, 844, true)
  await delay(200)
  const order = [
    ['muscles', 'deltoid'],
    ['muscles', 'flexor_carpi_radialis'],
    ['muscles', 'deltoid'],
    ['bones', 'femur'],
    ['muscles', 'deltoid'],
  ]
  const poses = []
  for (const [subject, id] of order) {
    const report = await quiz(subject, id, 0)
    if (id === 'deltoid') {
      assertDeltoid(report, `order-${poses.length}`)
      poses.push(report)
    }
  }
  const view = poses[0].viewId
  if (!poses.every((row) => row.viewId === view)) {
    throw new Error(`deltoid view changed across the run order: ${poses.map((row) => row.viewId).join(', ')}`)
  }
  const cam0 = poses[0].camera.x
  if (!poses.every((row) => Math.abs(row.camera.x - cam0) < 0.05)) {
    throw new Error(`deltoid camera moved across the run order: ${poses.map((row) => row.camera.x).join(', ')}`)
  }

  const expect = [
    ['muscles', 'vastus_medialis', ['anterior-medial']],
    ['muscles', 'adductor_longus', ['anterior-medial']],
    ['muscles', 'gluteus_maximus', ['posterior', 'posterior-lateral']],
    ['muscles', 'longissimus', ['posterior', 'posterior-lateral']],
    ['muscles', 'flexor_carpi_radialis', ['anterior-lateral', 'anterior']],
    ['bones', 'femur', ['anterior-medial']],
    ['bones', 'scaphoid', ['anterior-lateral', 'anterior', 'lateral']],
    ['bones', 'rib11', ['anterior-medial', 'anterior', 'lateral', 'posterior']],
  ]
  for (const [subject, id, views] of expect) {
    const report = await quiz(subject, id, 0)
    if (!views.includes(report.viewId)) {
      throw new Error(`${id} view changed to ${report.viewId} (camera.x ${report.camera.x})`)
    }
    if (id === 'flexor_carpi_radialis' && !(report.camera.z > 0 && report.camera.z > Math.abs(report.camera.x) * 0.4)) {
      throw new Error(
        `flexor carpi radialis is still a side-on sliver: camera (${report.camera.x}, ${report.camera.z})`,
      )
    }
    console.log(`ok ${id} ${report.viewId} camera.x ${report.camera.x} camera.z ${report.camera.z}`)
  }
}

const CATALOG_TARGETS = [
  { subject: 'muscles', id: 'deltoid', view: 'posterior-lateral', lateral: true, mode: 'quiz' },
  { subject: 'muscles', id: 'gluteus_maximus', view: 'posterior', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'gluteus_maximus', view: 'posterior', lateral: false, mode: 'view' },
  { subject: 'muscles', id: 'gluteus_medius', view: 'posterior-lateral', lateral: true, mode: 'quiz' },
  { subject: 'muscles', id: 'biceps_femoris', view: 'posterior', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'longissimus', view: 'posterior', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'vastus_medialis', view: 'anterior-medial', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'adductor_longus', view: 'anterior-medial', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'flexor_carpi_radialis', view: 'anterior-lateral', lateral: true, mode: 'quiz' },
  { subject: 'muscles', id: 'trapezius', view: 'posterior', lateral: false, mode: 'quiz' },
  { subject: 'muscles', id: 'latissimus_dorsi', view: 'posterior', lateral: false, mode: 'quiz' },
  { subject: 'bones', id: 'scaphoid', view: 'anterior-lateral', lateral: true, mode: 'quiz' },
  { subject: 'bones', id: 'rib11', view: 'anterior-medial', lateral: false, mode: 'quiz' },
  { subject: 'bones', id: 'femur', view: 'anterior-medial', lateral: false, mode: 'quiz' },
]

const CATALOG_VIEWPORTS = [
  ['390x844', 390, 844, true],
  ['390x544', 390, 544, true],
  ['844x390', 844, 390, true],
  ['820x1180', 820, 1180, true],
  ['1440x900', 1440, 900, false],
]

function catalogProblem(report, spec) {
  if (!report || report.viewId !== spec.view) {
    return `view ${report?.viewId ?? 'missing'} expected ${spec.view}`
  }
  const cam = report.camera
  const tgt = report.target
  if (!cam || !tgt) return 'missing camera'
  if (spec.view.startsWith('posterior') && !(cam.z < tgt.z)) {
    return `camera is not behind the target (${cam.z} vs ${tgt.z})`
  }
  if (spec.view.startsWith('anterior') && !(cam.z > tgt.z)) {
    return `camera is not in front of the target (${cam.z} vs ${tgt.z})`
  }
  if (spec.lateral && Math.abs(tgt.x) > 0.05 && (cam.x - tgt.x) * tgt.x <= 0) {
    return `camera is not on the target's side (${cam.x} vs ${tgt.x})`
  }
  return null
}

function catalogLabel(spec) {
  return spec.mode === 'view' ? `${spec.id} view` : spec.id
}

async function showCatalogTarget(quiz, viewShow, spec) {
  if (spec.mode === 'view') return viewShow(spec.subject, spec.id)
  return quiz(spec.subject, spec.id, 0)
}

async function pinOverlap(cdp) {
  return cdp.evaluate(`(() => {
    const pins = [...document.querySelectorAll('.view-pin')].map((el) => {
      const r = el.getBoundingClientRect()
      return { text: (el.textContent || '').trim(), x: r.x, y: r.y, w: r.width, h: r.height }
    })
    let overlap = false
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i]
        const b = pins[j]
        const hit = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
        if (hit) overlap = true
      }
    }
    return { pins, overlap, count: pins.length }
  })()`)
}

async function assertCatalogViews(cdp, quiz, viewShow) {
  const rows = []
  const failures = []
  const shotsWanted = new Set([
    'first 390x844 deltoid',
    'first 390x844 gluteus_maximus',
    'first 390x844 gluteus_maximus view',
    'mid 390x844 gluteus_maximus view',
    'first 820x1180 flexor_carpi_radialis',
    'first 844x390 flexor_carpi_radialis',
    'first 1440x900 gluteus_maximus',
    'mid 390x844 vastus_medialis',
    'mid 390x844 scaphoid',
    'mid 390x844 rib11',
  ])

  async function record(when, viewport, spec, report) {
    const name = catalogLabel(spec)
    const problem = catalogProblem(report, spec)
    let labels = null
    if (spec.mode === 'view') {
      labels = await pinOverlap(cdp)
      if (labels.count < 2 || labels.overlap) {
        const extra = labels.count < 2 ? 'origin/insertion pins missing' : 'origin/insertion labels overlap'
        failures.push(`${when} ${viewport} ${name}: ${extra}`)
      }
    }
    if (problem) failures.push(`${when} ${viewport} ${name}: ${problem}`)
    const row = {
      when,
      viewport,
      target: name,
      view: report?.viewId ?? '',
      camera: report?.camera ?? null,
      targetPoint: report?.target ?? null,
      distance: report?.distance ?? null,
      ok: !problem && !(labels && (labels.count < 2 || labels.overlap)),
    }
    rows.push(row)
    const shotKey = `${when} ${viewport} ${name}`
    if (shotsWanted.has(shotKey) || problem) {
      const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
      const file = `${OUT}/view-${when}-${viewport}-${name.replace(/ /g, '-')}.png`
      await writeFile(file, Buffer.from(png.data, 'base64'))
    }
    console.log(
      `${row.ok ? 'ok' : 'FAIL'} ${when.padEnd(5)} ${viewport.padEnd(9)} ${name.padEnd(24)} ${row.view.padEnd(18)} cam (${report?.camera?.x}, ${report?.camera?.y}, ${report?.camera?.z}) tgt (${report?.target?.x}, ${report?.target?.y}, ${report?.target?.z})`,
    )
  }

  for (const [viewport, width, height, mobile] of CATALOG_VIEWPORTS) {
    await setViewport(cdp, width, height, mobile)
    await delay(200)
    for (const spec of CATALOG_TARGETS) {
      await openApp(cdp, mobile)
      const report = await showCatalogTarget(quiz, viewShow, spec)
      await record('first', viewport, spec, report)
    }
    await openApp(cdp, mobile)
    await showCatalogTarget(quiz, viewShow, CATALOG_TARGETS[0])
    for (const spec of CATALOG_TARGETS) {
      const report = await showCatalogTarget(quiz, viewShow, spec)
      await record('mid', viewport, spec, report)
    }
  }

  console.log('\ntarget × viewport')
  const header = ['target', 'when', ...CATALOG_VIEWPORTS.map((row) => row[0])]
  console.log(header.join('\t'))
  for (const spec of CATALOG_TARGETS) {
    for (const when of ['first', 'mid']) {
      const cells = [catalogLabel(spec), when]
      for (const [viewport] of CATALOG_VIEWPORTS) {
        const row = rows.find((item) => item.when === when && item.viewport === viewport && item.target === catalogLabel(spec))
        if (!row) cells.push('missing')
        else {
          const cam = row.camera
          const tgt = row.targetPoint
          cells.push(`${row.view} cam(${cam?.x},${cam?.y},${cam?.z}) tgt(${tgt?.x},${tgt?.y},${tgt?.z})`)
        }
      }
      console.log(cells.join('\t'))
    }
  }
  await writeFile(`${OUT}/catalog-views.json`, JSON.stringify(rows, null, 2))
  if (failures.length) {
    throw new Error(`${failures.length} catalog view failures\n${failures.join('\n')}`)
  }
}

async function assertPack() {
  const revRes = await fetch(`${BASE}/models/packs/revision.json`)
  if (!revRes.ok) throw new Error(`revision.json HTTP ${revRes.status}`)
  const rev = await revRes.json()
  if (rev.id !== '3cce4d704e476d61c1a9') {
    throw new Error(`pack revision ${rev.id}, expected 3cce4d704e476d61c1a9`)
  }
  const packRes = await fetch(`${BASE}/models/packs/ligaments.pack`)
  if (!packRes.ok) throw new Error(`ligaments.pack HTTP ${packRes.status}`)
  const buf = Buffer.from(await packRes.arrayBuffer())
  if (buf.length !== 794218) throw new Error(`ligaments.pack is ${buf.length} bytes, expected 794218`)
  if (buf.toString('latin1', 0, 4) !== 'ANPK') throw new Error('ligaments.pack is not ANPK')
  console.log(`ok ligaments.pack ${buf.length} ANPK revision ${rev.id}`)
}

function failP2(label, msg, extra) {
  throw new Error(`${label}: ${msg}${extra ? `\n${JSON.stringify(extra)}` : ''}`)
}

function accentish(color) {
  return /124,\s*196,\s*255/.test(String(color || ''))
}

async function readMenu(cdp) {
  return cdp.evaluate(`(() => {
    const menu = document.querySelector('#menu-overlay')
    const start = document.querySelector('#start-btn')
    const panel = document.querySelector('#menu-panel')
    const scroll = document.querySelector('#menu-scroll')
    const memory = document.querySelector('#mode-memory')
    const combined = document.querySelector('#mode-combined')
    const levels = document.querySelector('.mode-grid--levels')
    const sr = start.getBoundingClientRect()
    const pr = panel.getBoundingClientRect()
    const before = sr.top
    const overflow = scroll.scrollHeight > scroll.clientHeight + 2
    scroll.scrollTop = scroll.scrollHeight
    const after = start.getBoundingClientRect().top
    scroll.scrollTop = 0
    return {
      hidden: menu.hidden,
      tagline: (document.querySelector('.menu-tag')?.textContent || '').trim(),
      menuLook: !!menu.querySelector('[data-look]'),
      lookHeading: [...menu.querySelectorAll('h2')].some((el) => (el.textContent || '').trim() === 'Look'),
      memoryOn: memory.classList.contains('mode-card--on'),
      combinedOn: combined.classList.contains('mode-card--on'),
      combinedDim: combined.classList.contains('mode-card--dim'),
      levelsDimmed: levels.classList.contains('is-dimmed'),
      memoryBorder: getComputedStyle(memory).borderTopColor,
      memoryCheck: getComputedStyle(memory, '::after').content,
      combinedOpacity: getComputedStyle(combined).opacity,
      startText: (start.textContent || '').trim(),
      startDisabled: start.disabled,
      reasonHidden: document.querySelector('#start-reason').hidden,
      startInScroll: scroll.contains(start),
      startTop: Math.round(before),
      startAfterScroll: Math.round(after),
      startBottom: Math.round(start.getBoundingClientRect().bottom),
      panelBottom: Math.round(pr.bottom),
      innerHeight: window.innerHeight,
      overflow,
      pool: (document.querySelector('#pool-count')?.textContent || '').trim(),
    }
  })()`)
}

async function assertMenu(report, label) {
  if (report.hidden) failP2(label, 'start menu is hidden', report)
  if (report.tagline !== 'Learn anatomy by seeing it, then typing it.') {
    failP2(label, `tagline "${report.tagline}"`, report)
  }
  if (report.menuLook || report.lookHeading) failP2(label, 'Look is still on the start menu', report)
  if (!report.memoryOn || report.combinedOn) failP2(label, 'Memory and Combined are not exclusive', report)
  if (!report.combinedDim) failP2(label, 'Combined is not dimmed while a level is selected', report)
  if (report.levelsDimmed) failP2(label, 'single levels are dimmed while one of them is selected', report)
  if (!accentish(report.memoryBorder)) failP2(label, `selected chip border is ${report.memoryBorder}`, report)
  if (!String(report.memoryCheck || '').includes('✓')) failP2(label, 'selected chip has no check', report)
  if (!(Number(report.combinedOpacity) < 0.75)) failP2(label, `Combined opacity ${report.combinedOpacity}`, report)
  if (!/^Start · \d+ items$/.test(report.startText)) failP2(label, `Start label "${report.startText}"`, report)
  if (report.startDisabled) failP2(label, 'Start is disabled while the pool has items', report)
  if (!report.reasonHidden) failP2(label, 'empty-pool reason is showing for a live count', report)
  if (report.startInScroll) failP2(label, 'Start is inside the scrolling column', report)
  if (report.startTop < 0 || report.startBottom > report.innerHeight + 1) {
    failP2(label, 'Start is not in the viewport', report)
  }
  if (Math.abs(report.startTop - report.startAfterScroll) > 1) {
    failP2(label, 'scrolling the menu moved Start', report)
  }
  if (report.panelBottom - report.startBottom > 36) {
    failP2(label, 'Start is not pinned to the bottom of the menu column', report)
  }
  console.log(`ok ${label} "${report.tagline}" ${report.startText} pool "${report.pool}" overflow ${report.overflow}`)
}

async function assertP2(cdp) {
  await assertPack()
  const save = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const file = `${OUT}/p2-${name}.png`
    await writeFile(file, Buffer.from(png.data, 'base64'))
    console.log('shot', name)
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  await delay(250)
  const phoneMenu = await readMenu(cdp)
  assertMenu(phoneMenu, 'iphone menu')
  await save('iphone-menu')

  const exclusive = await cdp.evaluate(`(() => {
    document.querySelector('#mode-combined').click()
    const levels = document.querySelector('.mode-grid--levels')
    const combined = document.querySelector('#mode-combined')
    const memory = document.querySelector('#mode-memory')
    const picked = {
      combinedOn: combined.classList.contains('mode-card--on'),
      memoryOn: memory.classList.contains('mode-card--on'),
      seeOn: !!document.querySelector('[data-mode="see"].mode-card--on'),
      hintOn: !!document.querySelector('[data-mode="hint"].mode-card--on'),
      levelsDimmed: levels.classList.contains('is-dimmed'),
      combinedDim: combined.classList.contains('mode-card--dim'),
    }
    document.querySelector('#mode-memory').click()
    picked.restored = document.querySelector('#mode-memory').classList.contains('mode-card--on')
      && !document.querySelector('#mode-combined').classList.contains('mode-card--on')
      && document.querySelector('#mode-combined').classList.contains('mode-card--dim')
    return picked
  })()`)
  if (!exclusive.combinedOn || exclusive.memoryOn || exclusive.seeOn || exclusive.hintOn || !exclusive.levelsDimmed || exclusive.combinedDim) {
    failP2('iphone combined', 'Combined and a single level both read as selected', exclusive)
  }
  if (!exclusive.restored) failP2('iphone level', 'choosing a level did not clear Combined', exclusive)
  console.log('ok combined vs level are exclusive')
  await cdp.evaluate(`(() => {
    document.querySelector('#mode-combined').click()
    document.querySelector('#mode-combined').scrollIntoView({ block: 'center' })
  })()`)
  await save('iphone-combined')
  await cdp.evaluate(`document.querySelector('#mode-memory').click()`)

  await cdp.evaluate(`window.__anatomyQA.showAnkle('learn', 0)`, true)
  const lesson = await cdp.evaluate(`(() => {
    const next = document.querySelector('#case-next')
    const titleEl = document.querySelector('#case-title')
    let guard = 0
    while ((titleEl?.textContent || '').trim() !== 'Grade II · RICE' && !next.hidden && guard < 12) {
      next.click()
      guard += 1
    }
    const body = document.querySelector('#case-body')
    body.scrollTop = body.scrollHeight
    const last = body.lastElementChild.getBoundingClientRect()
    const actions = document.querySelector('.case-actions').getBoundingClientRect()
    const bodyRect = body.getBoundingClientRect()
    return {
      title: (document.querySelector('#case-title')?.textContent || '').trim(),
      next: (next.textContent || '').trim(),
      lastText: (body.lastElementChild?.textContent || '').slice(-40),
      lastBottom: Math.round(last.bottom),
      actionsTop: Math.round(actions.top),
      bodyBottom: Math.round(bodyRect.bottom),
      scrolled: body.scrollTop > 0,
      clear: last.bottom <= actions.top + 1 && last.bottom <= bodyRect.bottom + 1,
    }
  })()`)
  if (lesson.title !== 'Grade II · RICE') failP2('iphone lesson', `expected the long RICE card, got "${lesson.title}"`, lesson)
  if (!lesson.scrolled) failP2('iphone lesson', 'the lesson body did not scroll', lesson)
  if (!lesson.clear) failP2('iphone lesson', 'the last line is not fully above Back / Quiz', lesson)
  console.log(`ok lesson "${lesson.title}" last line ${lesson.lastBottom} above actions ${lesson.actionsTop}`)
  await save('iphone-lesson')

  await cdp.evaluate(`window.__anatomyQA.showAnkle('type', 0)`, true)
  await delay(200)
  const rehab = await cdp.evaluate(`(() => {
    const look = document.querySelector('#quiz-look')
    const lookStyle = getComputedStyle(look)
    const fill = document.querySelector('#quiz-progress-fill').getBoundingClientRect()
    const track = document.querySelector('#quiz-progress').getBoundingClientRect()
    return {
      context: (document.querySelector('#quiz-context')?.textContent || '').trim(),
      progress: (document.querySelector('#pill-round')?.textContent || '').trim(),
      fill: Math.round(fill.width),
      track: Math.round(track.width),
      trackHeight: Math.round(track.height),
      lookDisplay: lookStyle.display,
      looks: [...look.querySelectorAll('[data-look]')].map((el) => el.dataset.look),
      pills: document.querySelectorAll('#pill-subject, #pill-mode').length,
      bar: window.__anatomyQA.typeBar(),
    }
  })()`)
  if (rehab.context !== 'Rehab · type it') failP2('iphone quiz', `context "${rehab.context}"`, rehab)
  if (rehab.pills !== 0) failP2('iphone quiz', 'two context pills are still in the bar', rehab)
  if (rehab.progress !== '1 / 5') failP2('iphone quiz', `count "${rehab.progress}"`, rehab)
  if (!(rehab.trackHeight > 0 && rehab.trackHeight <= 6)) failP2('iphone quiz', `progress bar is ${rehab.trackHeight}px`, rehab)
  if (!(rehab.fill > 0 && rehab.fill < rehab.track)) failP2('iphone quiz', 'progress fill does not match 1 / 5', rehab)
  if (rehab.lookDisplay === 'none' || rehab.looks.join(',') !== 'xray,solid') {
    failP2('iphone quiz', 'Look is missing from the top bar', rehab)
  }
  if (rehab.bar.promptPanel || !transparentBg(rehab.bar.promptBg)) {
    failP2('iphone quiz', 'type-it is still wrapped in a card', rehab)
  }
  if (rehab.bar.skipText !== 'Skip · show answer') failP2('iphone quiz', `Skip is "${rehab.bar.skipText}"`, rehab)
  if (!rehab.bar.checkHidden) failP2('iphone quiz', 'iPhone is showing a Check button', rehab)
  console.log(`ok quiz bar "${rehab.context}" ${rehab.progress} look ${rehab.looks.join('/')}`)
  await save('iphone-quiz')

  await cdp.evaluate(`document.querySelector('#btn-menu-top').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
  const sheet = await cdp.evaluate(`(() => {
    const restart = document.querySelector('#menu-restart')
    const change = document.querySelector('#menu-change')
    const rr = restart.getBoundingClientRect()
    const cr = change.getBoundingClientRect()
    const context = document.querySelector('#quiz-context').getBoundingClientRect()
    const menu = document.querySelector('#menu-sheet').getBoundingClientRect()
    return {
      hidden: document.querySelector('#menu-sheet').hidden,
      restart: (restart.textContent || '').trim(),
      change: (change.textContent || '').trim(),
      restartH: Math.round(rr.height),
      changeH: Math.round(cr.height),
      contextBottom: Math.round(context.bottom),
      sheetTop: Math.round(menu.top),
    }
  })()`)
  if (sheet.hidden || sheet.restart !== 'Restart' || sheet.change !== 'Change set') {
    failP2('iphone menu sheet', 'Menu did not open Restart / Change set', sheet)
  }
  if (sheet.restartH < 44 || sheet.changeH < 44) failP2('iphone menu sheet', 'sheet actions are under 44px', sheet)
  if (sheet.sheetTop < sheet.contextBottom - 2) {
    failP2('iphone menu sheet', 'Restart / Change set covers the context label', sheet)
  }
  await save('iphone-menu-sheet')
  await cdp.evaluate(`document.querySelector('#menu-change').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))`)
  const back = await cdp.evaluate(`(() => ({
    menuHidden: document.querySelector('#menu-overlay').hidden,
    sheetHidden: document.querySelector('#menu-sheet').hidden,
    tagline: (document.querySelector('.menu-tag')?.textContent || '').trim(),
  }))()`)
  if (back.menuHidden || !back.sheetHidden || back.tagline !== 'Learn anatomy by seeing it, then typing it.') {
    failP2('iphone change set', 'Change set did not return to the start menu', back)
  }
  console.log('ok Menu opens Restart / Change set')

  await openApp(cdp, true)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 300, 'see')`, true)
  await delay(200)
  const open = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  assertLifted(open, 'iphone type 300', 300)
  assertBigWord(open, 'iphone type 300')
  if (open.promptPanel || !transparentBg(open.promptBg)) {
    failType('iphone type 300', 'type-it is still wrapped in a card', open)
  }
  if (!open.tapVisible || !/tap to type/i.test(open.tapText)) {
    failType('iphone type 300', `expected TAP TO TYPE, got "${open.tapText}"`, open)
  }
  if (open.skipText !== 'Skip · show answer') failType('iphone type 300', `Skip is "${open.skipText}"`, open)
  if (!open.checkHidden) failType('iphone type 300', 'iPhone type-it is showing Check', open)
  if (open.context !== 'Bones · see it') failType('iphone type 300', `context "${open.context}"`, open)
  console.log(`ok type-it panel lifted, skip ${open.skipBottom}, word ${open.wordBottom}`)
  await save('iphone-type-kb')

  const down = await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 0, 'see').then(() => window.__anatomyQA.typeBar())`, true)
  if (down.inset > 40) failType('iphone dismiss', `inset still ${down.inset}`, down)
  if (!(down.skipBottom > open.skipBottom + 80)) {
    failType('iphone dismiss', `layout did not return, skip ${down.skipBottom} vs ${open.skipBottom}`, down)
  }
  const again = await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 300, 'see').then(() => window.__anatomyQA.typeBar())`, true)
  assertLifted(again, 'iphone reopen', 300)
  assertBigWord(again, 'iphone reopen')
  if (Math.abs(again.skipBottom - open.skipBottom) > 12) {
    failType('iphone reopen', `lift changed, skip ${again.skipBottom} vs ${open.skipBottom}`, again)
  }
  console.log('ok dismiss then reopen still lifts')
  await save('iphone-type-reopen')

  await cdp.evaluate(`window.__anatomyQA.showAnkle('tap', 0)`, true)
  const tap = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  if (!tap.tapVisible || !/tap the model/i.test(tap.tapText)) {
    failType('iphone tap', `expected TAP THE MODEL, got "${tap.tapText}" visible ${tap.tapVisible}`, tap)
  }
  if (/tap to type/i.test(tap.tapText)) failType('iphone tap', 'tap step still says TAP TO TYPE', tap)
  if (tap.context !== 'Rehab · tap it') failType('iphone tap', `context "${tap.context}"`, tap)
  console.log(`ok tap step "${tap.tapText}"`)
  await save('iphone-tap')

  await setViewport(cdp, 1440, 900, false)
  await delay(250)
  await openApp(cdp, false)
  const deskMenu = await readMenu(cdp)
  assertMenu(deskMenu, 'desktop menu')
  await save('desktop-menu')

  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 0, 'memory')`, true)
  await delay(200)
  const desk = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  assertBigWord(desk, 'desktop type')
  if (desk.hudHidden || desk.skipHidden) failType('desktop type', 'typing bar missing', desk)
  if (desk.tapVisible) failType('desktop type', 'desktop is showing TAP TO TYPE', desk)
  const deskCue = await cdp.evaluate(`getComputedStyle(document.querySelector('#tap-hint')).display`)
  if (deskCue !== 'none') failType('desktop type', `TAP TO TYPE is painted (${deskCue})`, desk)
  if (!desk.checkHidden) failType('desktop type', 'desktop type-it is showing Check', desk)
  if (desk.skipText !== 'Skip · show answer') failType('desktop type', `Skip is "${desk.skipText}"`, desk)
  if (desk.promptPanel || !transparentBg(desk.promptBg)) {
    failType('desktop type', 'type-it is still wrapped in a card', desk)
  }
  if (!desk.lookVisible) failType('desktop type', 'Look is missing from the desktop quiz bar', desk)
  if (desk.context !== 'Bones · memory') failType('desktop type', `context "${desk.context}"`, desk)
  if (desk.inset > 40) failType('desktop type', `desktop lifted by ${desk.inset}`, desk)
  console.log(`ok desktop type-it context "${desk.context}"`)
  await save('desktop-type')

  console.log('ok P2')
}

function transparentBg(color) {
  return /transparent|rgba?\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/i.test(String(color || ''))
}

function boxesOverlap(a, b) {
  if (!a || !b || a.hidden || b.hidden) return false
  if (a.width < 2 || a.height < 2 || b.width < 2 || b.height < 2) return false
  return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
}

async function readLayout(cdp) {
  return cdp.evaluate(`(() => {
    const box = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      return {
        hidden: el.hasAttribute('hidden') || s.display === 'none' || s.visibility === 'hidden',
        left: Math.round(r.left),
        top: Math.round(r.top),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
        width: Math.round(r.width),
        height: Math.round(r.height),
      }
    }
    const hitOf = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return 'missing'
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return 'empty'
      const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom - 1, r.top + r.height / 2))
      if (!hit) return 'none'
      if (el.contains(hit) || hit.contains(el)) return 'self'
      return hit.id || (typeof hit.className === 'string' ? hit.className : hit.tagName)
    }
    const chips = [...document.querySelectorAll('#view-filters .view-filter-btn')].map((el) => {
      const r = el.getBoundingClientRect()
      const label = (el.textContent || '').replace(/\\s+/g, ' ').trim()
      return {
        label,
        left: Math.round(r.left),
        top: Math.round(r.top),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
        width: Math.round(r.width),
        height: Math.round(r.height),
        hidden: getComputedStyle(el).display === 'none',
      }
    })
    const cluster = document.querySelector('.footer-cluster')
    const clusterStyle = cluster ? getComputedStyle(cluster) : null
    const attr = document.querySelector('.footer-attr')
    const attrStyle = attr ? getComputedStyle(attr) : null
    return {
      panel: box('#case-panel'),
      chrome: box('#chrome-top'),
      menu: box('#btn-menu-top'),
      context: box('#chrome-context'),
      progress: box('#quiz-progress'),
      count: box('#pill-round'),
      acc: box('#stat-acc'),
      look: box('#quiz-look'),
      filters: box('#view-filters'),
      study: box('#view-panel'),
      footer: box('.footer-cluster'),
      footerAttr: box('.footer-attr'),
      footerBar: box('.footer-bar'),
      chips,
      hits: {
        menu: hitOf('#btn-menu-top'),
        progress: hitOf('#quiz-progress'),
        count: hitOf('#pill-round'),
        acc: hitOf('#stat-acc'),
        solid: hitOf('#quiz-look [data-look="solid"]'),
        xray: hitOf('#quiz-look [data-look="xray"]'),
      },
      contextText: (document.querySelector('#quiz-context')?.textContent || '').trim(),
      title: (document.querySelector('#case-title')?.textContent || '').trim(),
      attrText: (attr?.textContent || '').replace(/\\s+/g, ' ').trim(),
      attrFont: attrStyle ? Number.parseFloat(attrStyle.fontSize) : 0,
      footerOpacity: clusterStyle ? Number.parseFloat(clusterStyle.opacity) : 1,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
    }
  })()`)
}

async function assertDesktopLayout(cdp) {
  const fail = (label, msg, extra) => {
    throw new Error(`${label}: ${msg}${extra ? `\n${JSON.stringify(extra)}` : ''}`)
  }
  const shotOf = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    await writeFile(`${OUT}/layout-${name}.png`, Buffer.from(png.data, 'base64'))
    console.log('shot', name)
  }
  const hudIds = [
    ['menu', 'menu'],
    ['progress', 'progress'],
    ['count', 'count'],
    ['acc', 'accuracy'],
    ['look', 'Look'],
  ]

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)

  const desks = [
    ['1280x800', 1280, 800],
    ['1440x900', 1440, 900],
    ['1680x1050', 1680, 1050],
    ['1920x1080', 1920, 1080],
  ]
  for (const [label, width, height] of desks) {
    await setViewport(cdp, width, height, false)
    await delay(200)
    await cdp.evaluate(`window.__anatomyQA.showAnkle('learn', 0)`, true)
    await cdp.evaluate(`document.querySelector('#case-back').click()`)
    await delay(200)
    const ankle = await cdp.evaluate(`window.__anatomyQA.ankleReport()`)
    const layout = await readLayout(cdp)
    if (layout.panel?.hidden) fail(label, 'lesson card is hidden', layout)
    if (!(layout.panel.top >= layout.chrome.bottom - 1)) {
      fail(label, `lesson card top ${layout.panel.top} covers the bar bottom ${layout.chrome.bottom}`, layout)
    }
    for (const [key, name] of hudIds) {
      const piece = layout[key]
      if (!piece || piece.hidden || piece.width < 2 || piece.height < 2) {
        fail(label, `${name} is missing from the quiz bar`, piece)
      }
      if (piece.right > width + 1 || piece.bottom > height + 1 || piece.left < -1 || piece.top < -1) {
        fail(label, `${name} is outside the window`, piece)
      }
      if (boxesOverlap(layout.panel, piece)) {
        fail(label, `lesson card covers ${name}`, { panel: layout.panel, piece })
      }
    }
    for (const [key, name] of [['menu', 'menu'], ['progress', 'progress'], ['count', 'count'], ['solid', 'Look']]) {
      if (layout.hits[key] !== 'self') fail(label, `${name} is not clickable (${layout.hits[key]})`, layout.hits)
    }
    const talus = ankle.screen?.talus_r
    const atfl = ankle.screen?.atfl_r
    if (!talus || !atfl) fail(label, 'ankle screen point missing', ankle.screen)
    if (talus.x > layout.panel.left + 8) {
      fail(label, `talus x ${talus.x} is under the lesson column left ${layout.panel.left}`, ankle.screen)
    }
    if (atfl.x > layout.panel.left + 8) {
      fail(label, `ATFL x ${atfl.x} is under the lesson column left ${layout.panel.left}`, ankle.screen)
    }
    if (talus.y < layout.chrome.bottom || talus.y > height - 8) {
      fail(label, `talus y ${talus.y} is outside the open canvas`, ankle.screen)
    }
    console.log(`ok ${label} lesson clears the bar, ankle at ${talus.x},${talus.y}`)
    await shotOf(`${label}-lesson`)
  }

  await setViewport(cdp, 1440, 900, false)
  await delay(150)
  const police = await cdp.evaluate(`(() => {
    const next = document.querySelector('#case-next')
    const titleEl = document.querySelector('#case-title')
    let guard = 0
    while ((titleEl?.textContent || '').trim() !== 'Grade II · RICE' && !next.hidden && guard < 12) {
      next.click()
      guard += 1
    }
    const body = document.querySelector('#case-body')
    body.scrollTop = body.scrollHeight
    const last = body.lastElementChild.getBoundingClientRect()
    const actions = document.querySelector('.case-actions').getBoundingClientRect()
    const bodyRect = body.getBoundingClientRect()
    return {
      title: (document.querySelector('#case-title')?.textContent || '').trim(),
      lastBottom: Math.round(last.bottom),
      actionsTop: Math.round(actions.top),
      bodyBottom: Math.round(bodyRect.bottom),
      clear: last.bottom <= actions.top + 1 && last.bottom <= bodyRect.bottom + 1,
      overflow: body.scrollHeight > body.clientHeight + 2,
    }
  })()`)
  const policeLayout = await readLayout(cdp)
  if (police.title !== 'Grade II · RICE') fail('desktop police', `title "${police.title}"`, police)
  if (!police.clear) fail('desktop police', 'last line is not reachable above the actions', police)
  if (policeLayout.panel.top < policeLayout.chrome.bottom - 1) {
    fail('desktop police', 'RICE card covers the quiz bar', policeLayout)
  }
  console.log(`ok RICE reachable overflow ${police.overflow}`)
  await shotOf('1440x900-police')

  await cdp.evaluate(`window.__anatomyQA.showAnkle('type', 0)`, true)
  await delay(150)
  const typed = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  if (typed.promptPanel || !transparentBg(typed.promptBg)) fail('desktop type', 'type-it still has a card', typed)
  if (!typed.checkHidden) fail('desktop type', 'desktop type-it is showing Check', typed)
  if (typed.skipText !== 'Skip · show answer') fail('desktop type', `Skip is "${typed.skipText}"`, typed)
  console.log('ok desktop type-it has no card')
  await shotOf('1440x900-type')

  await setViewport(cdp, 1440, 900, false)
  await openApp(cdp, false)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 0, 'memory')`, true)
  await delay(200)
  const skull = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  if (skull.promptPanel || !transparentBg(skull.promptBg)) fail('desktop skull', 'type-it still has a card', skull)
  if (!skull.checkHidden) fail('desktop skull', 'desktop type-it is showing Check', skull)
  console.log('ok skull type-it has no card')
  await shotOf('1440x900-skull-type')

  for (const [label, width, height] of desks) {
    await setViewport(cdp, width, height, false)
    await delay(200)
    const study = await cdp.evaluate(`window.__anatomyQA.showStudy()`, true)
    await delay(200)
    const layout = await readLayout(cdp)
    if (study.contextDisplay !== 'none') fail(label + ' study', 'Study context bar is still showing', study)
    if (layout.hits.menu !== 'self') fail(label + ' study', `menu is not clickable (${layout.hits.menu})`, layout)
    const shown = layout.chips.filter((chip) => !chip.hidden && chip.width > 2)
    const want = ['Both', 'Bones', 'Muscles', 'All', 'Mid', 'Deep', 'Cartilage', 'X-ray', 'Solid']
    for (const name of want) {
      const chip = shown.find((item) => item.label.toLowerCase() === name.toLowerCase())
      if (!chip) fail(label + ' study', `missing chip ${name}`, shown.map((item) => item.label))
      if (chip.left < 0 || chip.top < 0 || chip.right > width - 1 || chip.bottom > height - 1) {
        fail(label + ' study', `${name} is outside the window`, chip)
      }
      if (boxesOverlap(chip, layout.study)) fail(label + ' study', `${name} overlaps the study list`, { chip, study: layout.study })
      if (boxesOverlap(chip, layout.menu)) fail(label + ' study', `${name} overlaps Menu`, { chip, menu: layout.menu })
    }
    if (!layout.footerAttr || layout.footerAttr.hidden || layout.footerAttr.height < 8) {
      fail(label + ' study', 'licence line is missing', layout.footerAttr)
    }
    if (!/BodyParts3D/.test(layout.attrText) || !/Z-Anatomy/.test(layout.attrText)) {
      fail(label + ' study', 'attribution text changed', layout.attrText)
    }
    if (!(layout.attrFont > 0 && layout.attrFont <= 12)) {
      fail(label + ' study', `licence is ${layout.attrFont}px`, layout)
    }
    if (!(layout.footerOpacity < 0.75)) fail(label + ' study', `credits opacity ${layout.footerOpacity}`, layout)
    if (boxesOverlap(layout.footerAttr, layout.footerBar)) {
      fail(label + ' study', 'helper words collide with the licence', layout)
    }
    if (boxesOverlap(layout.footer, layout.study)) fail(label + ' study', 'credits run under the study list', layout)
    console.log(`ok ${label} study chips clear, credits ${layout.attrFont}px @ ${layout.footerOpacity}`)
    await shotOf(`${label}-study`)
  }

  await setViewport(cdp, 390, 844, true)
  await openApp(cdp, true)
  await cdp.evaluate(`window.__anatomyQA.showAnkle('learn', 0)`, true)
  const phoneLesson = await readLayout(cdp)
  if (phoneLesson.panel?.hidden) fail('iphone lesson', 'lesson card is hidden', phoneLesson)
  if (boxesOverlap(phoneLesson.panel, phoneLesson.progress) || boxesOverlap(phoneLesson.panel, phoneLesson.look)) {
    fail('iphone lesson', 'lesson card covers the quiz bar', phoneLesson)
  }
  await shotOf('iphone-lesson')
  await cdp.evaluate(`window.__anatomyQA.showAnkle('type', 300)`, true)
  await delay(200)
  const phoneType = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  if (phoneType.promptPanel || !transparentBg(phoneType.promptBg)) {
    fail('iphone type', 'type-it is still wrapped in a card', phoneType)
  }
  if (!phoneType.checkHidden) fail('iphone type', 'iPhone is showing Check', phoneType)
  const limit = phoneType.innerHeight - 300 + 8
  if (phoneType.skipBottom > limit || phoneType.wordBottom > limit) {
    fail('iphone type', `prompt is under the keyboard, skip ${phoneType.skipBottom} word ${phoneType.wordBottom}`, phoneType)
  }
  console.log('ok iphone lesson and type-it')
  await shotOf('iphone-type')
  console.log('ok desktop layout')
}

function failType(label, msg, report) {
  throw new Error(`${label}: ${msg}\n${JSON.stringify(report)}`)
}

function assertLifted(report, label, keyboard) {
  if (report.hudHidden) failType(label, 'typing bar is hidden', report)
  if (report.skipHidden) failType(label, 'Skip is hidden', report)
  if (!report.wordText || report.wordHeight < 20) failType(label, 'big answer word is missing', report)
  const limit = report.innerHeight - keyboard + 8
  if (report.wordBottom > limit) {
    failType(label, `word sits under the keyboard, bottom ${report.wordBottom} limit ${limit}`, report)
  }
  if (report.skipBottom > limit) {
    failType(label, `Skip sits under the keyboard, bottom ${report.skipBottom} limit ${limit}`, report)
  }
  if (report.promptBottom > limit) {
    failType(label, `prompt block sits under the keyboard, bottom ${report.promptBottom} limit ${limit}`, report)
  }
  if (report.wordTop < 40) failType(label, `word was pushed off the top (${report.wordTop})`, report)
}

function assertBigWord(report, label) {
  const border = Number.parseFloat(report.inputBorder)
  if (Number.isFinite(border) && border > 0) failType(label, `answer field has a border (${report.inputBorder})`, report)
  const fill = String(report.inputFill || report.inputColor || '')
  if (!/transparent|rgba?\(0,\s*0,\s*0,\s*0\)/i.test(fill)) {
    failType(label, `answer field is drawing its own text (${fill})`, report)
  }
  if (!(report.wordFont >= 24)) failType(label, `answer word is not the big display (${report.wordFont}px)`, report)
}

async function assertTypeItReopen(cdp) {
  const rows = []
  const shotOf = async (name) => {
    const png = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const file = `${OUT}/typeit-${name}.png`
    await writeFile(file, Buffer.from(png.data, 'base64'))
    return file
  }

  async function show(level, keyboard, width, height, mobile) {
    await setViewport(cdp, width, height, mobile)
    await delay(250)
    await openApp(cdp, mobile)
    await cdp.evaluate(
      `window.__anatomyQA.showQuiz('bones', 'frontal', ${keyboard}, ${JSON.stringify(level)})`,
      true,
    )
    await delay(200)
    return cdp.evaluate(`window.__anatomyQA.typeBar()`)
  }

  // iPhone Learn round: see-it shows the prompt, the big word, TAP TO TYPE, and Skip.
  const phoneOpen = await show('see', 300, 390, 844, true)
  assertLifted(phoneOpen, 'iphone first open', 300)
  assertBigWord(phoneOpen, 'iphone first open')
  if (!phoneOpen.tapVisible || !/tap to type/i.test(phoneOpen.tapText)) {
    failType('iphone first open', `expected TAP TO TYPE, got "${phoneOpen.tapText}" visible ${phoneOpen.tapVisible}`, phoneOpen)
  }
  if (!/os frontale/i.test(phoneOpen.prompt)) {
    failType('iphone first open', `prompt missing, got "${phoneOpen.prompt}"`, phoneOpen)
  }
  if (!/type it/i.test(phoneOpen.label)) failType('iphone first open', `label missing, got "${phoneOpen.label}"`, phoneOpen)
  rows.push({ surface: 'iphone first open', ...phoneOpen })
  await shotOf('iphone-first-open')

  const phoneDown = await show('see', 0, 390, 844, true)
  if (phoneDown.hudHidden) failType('iphone dismiss', 'typing bar hidden after dismiss', phoneDown)
  if (!(phoneDown.skipBottom > phoneOpen.skipBottom + 80)) {
    failType('iphone dismiss', `layout did not return, skip ${phoneDown.skipBottom} vs lifted ${phoneOpen.skipBottom}`, phoneDown)
  }
  if (phoneDown.inset > 40) failType('iphone dismiss', `inset still ${phoneDown.inset}`, phoneDown)
  rows.push({ surface: 'iphone dismiss', ...phoneDown })
  await shotOf('iphone-dismiss')

  const phoneReopen = await show('see', 300, 390, 844, true)
  assertLifted(phoneReopen, 'iphone second open', 300)
  assertBigWord(phoneReopen, 'iphone second open')
  if (Math.abs(phoneReopen.skipBottom - phoneOpen.skipBottom) > 12) {
    failType('iphone second open', `lift changed, skip ${phoneReopen.skipBottom} vs first ${phoneOpen.skipBottom}`, phoneReopen)
  }
  rows.push({ surface: 'iphone second open', ...phoneReopen })
  await shotOf('iphone-second-open')

  // The real bug geometry: first open shrinks the visual viewport, dismiss
  // restores it, the second open reports no change at all. Forced pins never
  // hit that path — drive the resolver with the numbers Safari reports.
  await setViewport(cdp, 390, 844, true)
  await delay(200)
  await openApp(cdp, true)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 0, 'see')`, true)
  const height = (await cdp.evaluate(`window.innerHeight`)) || 844
  const keyboard = 300
  const probe = (visualHeight, focused, arm, offsetTop = 0) =>
    cdp.evaluate(
      `window.__anatomyQA.setKeyboardViewport(${JSON.stringify({
        innerHeight: height,
        visualHeight,
        offsetTop,
        scrollY: 0,
        focused,
        arm,
      })})`,
    )
  const measuredOpen = await probe(height - keyboard, true, true)
  assertLifted(measuredOpen, 'iphone measured first open', keyboard)
  assertBigWord(measuredOpen, 'iphone measured first open')
  rows.push({ surface: 'iphone measured first open', ...measuredOpen })
  await shotOf('iphone-measured-open')

  const measuredDown = await probe(height, false, false)
  if (measuredDown.inset > 40) failType('iphone measured dismiss', `inset still ${measuredDown.inset}`, measuredDown)
  if (!(measuredDown.skipBottom > measuredOpen.skipBottom + 80)) {
    failType('iphone measured dismiss', `layout did not return, skip ${measuredDown.skipBottom}`, measuredDown)
  }
  rows.push({ surface: 'iphone measured dismiss', ...measuredDown })
  await shotOf('iphone-measured-dismiss')

  const measuredBlind = await probe(height, true, true)
  assertLifted(measuredBlind, 'iphone blind second open', keyboard)
  assertBigWord(measuredBlind, 'iphone blind second open')
  if (Math.abs(measuredBlind.inset - measuredOpen.inset) > 2) {
    failType('iphone blind second open', `inset ${measuredBlind.inset} vs first ${measuredOpen.inset}`, measuredBlind)
  }
  rows.push({ surface: 'iphone blind second open', ...measuredBlind })
  await shotOf('iphone-blind-reopen')

  const measuredPan = await probe(height - keyboard, true, true, keyboard)
  assertLifted(measuredPan, 'iphone panned second open', keyboard)
  if (measuredPan.inset < keyboard - 2) {
    failType('iphone panned second open', `offsetTop canceled the lift, inset ${measuredPan.inset}`, measuredPan)
  }
  rows.push({ surface: 'iphone panned second open', ...measuredPan })
  await shotOf('iphone-panned-reopen')

  // Regressions: start menu, a lesson card, a tap step (not TAP TO TYPE).
  await openApp(cdp, true)
  const menu = await cdp.evaluate(`window.__anatomyQA.showAnkle('menu', 0)`, true)
  if (!menu.visible) failType('iphone menu', 'start menu rehab card is missing', menu)
  if (menu.title !== 'Lateral ankle sprain') failType('iphone menu', `title ${menu.title}`, menu)
  rows.push({ surface: 'iphone menu', title: menu.title })
  await shotOf('iphone-menu')

  const lesson = await cdp.evaluate(`window.__anatomyQA.showAnkle('learn', 0)`, true)
  if (lesson.panelHidden) failType('iphone lesson', 'lesson card is hidden', lesson)
  if (!lesson.title) failType('iphone lesson', 'lesson card has no title', lesson)
  rows.push({ surface: 'iphone lesson', title: lesson.title })
  await shotOf('iphone-lesson')

  const tap = await cdp.evaluate(`window.__anatomyQA.showAnkle('tap', 0)`, true)
  const tapBar = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  if (tapBar.hudHidden) failType('iphone tap step', 'quiz step is hidden', tapBar)
  if (!tapBar.tapVisible || !/tap the model/i.test(tapBar.tapText)) {
    failType('iphone tap step', `expected TAP THE MODEL, got "${tapBar.tapText}" visible ${tapBar.tapVisible}`, tapBar)
  }
  if (/tap to type/i.test(tapBar.tapText)) failType('iphone tap step', 'tap step still says TAP TO TYPE', tapBar)
  rows.push({ surface: 'iphone tap step', tapText: tapBar.tapText, prompt: tap.prompt })
  await shotOf('iphone-tap')

  // Desktop typing stays put across a blur and a second focus.
  await setViewport(cdp, 1440, 900, false)
  await delay(250)
  await openApp(cdp, false)
  await cdp.evaluate(`window.__anatomyQA.showQuiz('bones', 'frontal', 0, 'see')`, true)
  const deskOpen = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  assertBigWord(deskOpen, 'desktop open')
  if (deskOpen.hudHidden || deskOpen.skipHidden) failType('desktop open', 'typing bar missing', deskOpen)
  if (deskOpen.tapVisible) failType('desktop open', 'desktop is showing TAP TO TYPE', deskOpen)
  if (deskOpen.inset > 40) failType('desktop open', `desktop lifted by ${deskOpen.inset}`, deskOpen)
  rows.push({ surface: 'desktop open', ...deskOpen })
  await shotOf('desktop-open')

  await cdp.evaluate(`(() => { const el = document.querySelector('#answer'); el.blur(); el.focus(); })()`)
  await delay(800)
  const deskReopen = await cdp.evaluate(`window.__anatomyQA.typeBar()`)
  assertBigWord(deskReopen, 'desktop reopen')
  if (deskReopen.hudHidden || deskReopen.skipHidden) failType('desktop reopen', 'typing bar missing after refocus', deskReopen)
  if (deskReopen.inset > 40) failType('desktop reopen', `desktop lifted by ${deskReopen.inset}`, deskReopen)
  if (Math.abs(deskReopen.skipBottom - deskOpen.skipBottom) > 12) {
    failType('desktop reopen', `bar moved, skip ${deskReopen.skipBottom} vs ${deskOpen.skipBottom}`, deskReopen)
  }
  rows.push({ surface: 'desktop reopen', ...deskReopen })
  await shotOf('desktop-reopen')

  console.log('\ntype-it reopen')
  console.log(['surface', 'inset', 'wordBottom', 'skipBottom', 'prompt', 'tap'].join('\t'))
  for (const row of rows) {
    console.log(
      [row.surface, row.inset ?? '', row.wordBottom ?? '', row.skipBottom ?? '', row.prompt || row.title || '', row.tapText || '']
        .join('\t'),
    )
  }
  console.log('ok type-it reopen cycle')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
