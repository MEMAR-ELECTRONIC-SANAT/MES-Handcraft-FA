import { pairable } from './contact.js'
import { menu, dismissMenu } from './choice.js'
import { surfaceFinish } from './finish.js'
import { createStage, T, v } from './studio.js'
import { interaction } from './interaction.js'
import { newPlayer } from './player.js'
import { keyframes, view } from './views.js'
import cards from './stills.json'
import { localizeCatalog, restoreCatalog, localizeText, restoreText } from './fa.js'
import { encodeGIF } from './gif.js'
import clips from '../library/catalog.json'
import objects from '../library/objects.json'
import { unpack, motions } from '../retarget/glb.js'
const by = (id) => document.getElementById(id)
const requestedLanguage = new URLSearchParams(location.search).get('lang')
let english = requestedLanguage ? requestedLanguage === 'en' : (() => {
  try { return localStorage.getItem('mes-handcraft-language') === 'en' } catch { return false }
})()
let applyLanguage = null
let activeInfoDialog = null
document.documentElement.lang = english ? 'en' : 'fa'
document.documentElement.dir = english ? 'ltr' : 'rtl'
const image = new Map()
const icons = {
  turnleft: 'M20 12H4l6-6M4 12l6 6',
  turnright: 'M4 12h16l-6-6m6 6-6 6',
  turnup: 'M12 20V4l-6 6m6-6 6 6',
  turndown: 'M12 4v16l6-6m-6 6-6-6',
  turnout: 'M5 12h14',
  turnin: 'M5 12h14M12 5v14',
  external: 'M5 7v12h12M7 17 19 5M8 5h11v11',
  list: 'M3 5h18M3 12h18M3 19h18',
  play: 'M6 3l14 9-14 9z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  next: 'M5 5l10 7-10 7zM19 5v14',
  prev: 'M19 5L9 12l10 7zM5 5v14',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  video: 'M15 10l5-3v10l-5-3M4 6h11v12H4z',
  rig: 'M12 4 4 9v9l8 4 8-4V9zM4 9l8 4 8-4m-8 4v9M12 4v-2M4 18l-2 1m18-1 2 1',
  search: 'M17 10.5a6.75 6.75 0 1 1-13.5 0A6.75 6.75 0 1 1 17 10.5zM15.5 15.5 21 21',
  reset: 'M4 10a8 8 0 1 1 .9 6M4 4v6h6',
  full: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  repeat:
    'M5 17H4a2 2 0 0 1-2-2v-5a3 3 0 0 1 3-3h12m-3-3 3 3-3 3m5-3h1a2 2 0 0 1 2 2v5a3 3 0 0 1-3 3H7m3 3-3-3 3-3',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.5 9a2.57 2.57 0 1 1 4.25 1.97c-1.04.84-1.75 1.05-1.75 2.53m0 3v.4',
  info: 'M12 16v-4m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  close: 'M5 5l14 14M19 5 5 19'
}
function icon(k) {
  if (!image.has(k))
    image.set(
      k,
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
        (['play', 'pause'].includes(k) ? 'currentColor' : 'none') +
        '" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="' +
        icons[k] +
        '"/></svg>'
    )
  return image.get(k)
}
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)))
const on = (el, what, fn) => (typeof el === 'string' ? by(el) : el).addEventListener(what, fn)
const click = (id, fn) => on(id, 'click', fn)
// One synchronous language entry point updates the shell immediately and the app after boot.
function applyShellLanguage() {
  const en = english
  document.documentElement.lang = en ? 'en' : 'fa'
  document.documentElement.dir = en ? 'ltr' : 'rtl'
  const text = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value }
  const attr = (selector, name, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(name, value) }
  text('.skip', en ? 'Skip to animation preview' : 'رفتن به پیش‌نمایش انیمیشن')
  text('#summary', en ? '64 motions' : '۶۴ حرکت')
  text('.repository span', en ? 'GitHub' : 'گیت‌هاب')
  text('#language span', en ? 'فارسی' : 'English')
  text('#help span', en ? 'Help' : 'کمک')
  text('#about span', en ? 'About' : 'درباره ما')
  text('#fit span', en ? 'Rig' : 'تنظیم ریگ')
  text('#export span', en ? 'Export' : 'خروجی کلیپ')
  text('#animation span', en ? 'Animation' : 'انیمیشن')
  text('#library .drawer strong', en ? 'Motion library' : 'کتابخانه حرکت‌ها')
  text('#left', en ? 'Left' : 'چپ')
  text('#right', en ? 'Right' : 'راست')
  text('#pair', en ? 'Both' : 'هر دو')
  text('#showProp', en ? 'Object' : 'شیء')
  text('#showWrist', en ? 'Wrist motion' : 'حرکت مچ')
  text('#custom', en ? 'My rig' : 'ریگ من')
  text('#camera', en ? 'Camera' : 'دوربین')
  text('#palm', en ? 'Palm' : 'کف دست')
  text('#back', en ? 'Back of hand' : 'پشت دست')
  text('#profile', en ? 'Side view' : 'نمای جانبی')
  text('#finish', en ? 'Done' : 'تمام')
  const search = by('search')
  if (search) { search.placeholder = en ? 'Search motions' : 'جست‌وجوی حرکت‌ها'; search.setAttribute('aria-label', search.placeholder) }
  const titles = en
    ? { browse:'Browse motions',dismiss:'Close motion library',reset:'Reset view',full:'Fullscreen',play:'Play or pause',prev:'Previous frame',next:'Next frame',repeat:'Loop playback',stage:'3D hand animation',category:'Filter by category',time:'Animation frame',camera:'Camera controls',adjust:'Camera controls',markers:'Motion event markers',mode:'Hand selection',speeds:'Playback speed',timebar:'Animation timeline',help:'Help and user guide',about:'About MES',fit:'Set up a character rig',export:'Export motion data',animation:'Export animation',language:'Switch to Persian',close:'Close dialog'}
    : { browse:'مرور حرکت‌ها',dismiss:'بستن کتابخانه حرکت‌ها',reset:'بازنشانی نما',full:'تمام‌صفحه',play:'پخش یا مکث',prev:'فریم قبلی',next:'فریم بعدی',repeat:'تکرار خودکار',stage:'نمای سه‌بعدی دست',category:'فیلتر بر اساس دسته',time:'فریم انیمیشن',camera:'تنظیمات دوربین',adjust:'تنظیمات دوربین',markers:'نقاط رویداد حرکت',mode:'انتخاب دست',speeds:'سرعت پخش',timebar:'خط زمان انیمیشن',help:'راهنمای برنامه',about:'درباره معمار الکترونیک صنعت',fit:'تنظیم ریگ کاراکتر',export:'خروجی داده‌های حرکت',animation:'خروجی انیمیشن',language:'تغییر زبان به انگلیسی',close:'بستن پنجره'}
  for (const [id,value] of Object.entries(titles)) {
    const el = by(id)
    if (!el) continue
    if (['browse','dismiss','reset','full','play','prev','next','repeat'].includes(id)) { el.title=value; el.setAttribute('aria-label',value) }
    else if (['category','time','camera','adjust','markers','mode','speeds','timebar','help','about','fit','export','animation','language','close','stage'].includes(id)) {
      el.setAttribute('aria-label',value)
      if (['help','about','fit','export','animation'].includes(id)) el.title=value
    }
  }
  attr('#library','aria-label',en ? 'Motion library' : 'مرورگر حرکت‌ها')
  attr('#takes','aria-label',en ? 'Motion library' : 'کتابخانه حرکت‌ها')
  attr('#player','aria-label',en ? '3D animation preview' : 'پیش‌نمایش سه‌بعدی انیمیشن')
  attr('.repository','aria-label',en ? 'MES-Handcraft-FA repository on GitHub' : 'مخزن MES-Handcraft-FA در گیت‌هاب')
  attr('.repository','title',en ? 'MES-Handcraft-FA repository on GitHub' : 'مخزن MES-Handcraft-FA در گیت‌هاب')
  attr('.mes-tools','aria-label',en ? 'MES tools' : 'ابزارهای MES')
  attr('.brand img','alt',en ? 'Memar Electronic Sanat logo' : 'لوگوی معمار الکترونیک صنعت')
  attr('#count','aria-label',en ? 'Motion count' : 'تعداد حرکت‌ها')
  attr('#dialog','lang',en ? 'en' : 'fa')
  attr('#content','dir',en ? 'ltr' : 'rtl')
  const keys = by('keys')
  if (keys) keys.textContent = en
    ? 'Use controls to rotate, pan, or zoom. Arrow keys rotate, Shift+arrows pan, plus/minus zoom, and R resets the view.'
    : 'برای چرخاندن، جابه‌جایی یا بزرگ‌نمایی دوربین از کنترل‌ها استفاده کنید. کلیدهای جهت‌نما برای چرخش، Shift و جهت‌نما برای جابه‌جایی، مثبت و منفی برای بزرگ‌نمایی و R برای بازنشانی است.'
  const moves = en ? ['Rotate','Pan','Zoom'] : ['چرخش','جابه‌جایی','بزرگ‌نمایی']
  ;[...by('move').children].forEach((row,i) => { if(row.firstElementChild) row.firstElementChild.textContent = moves[i] || '' })
  document.querySelectorAll('.speeds [data-rate]').forEach(el => {
    const n=Number(el.dataset.rate)
    el.textContent=(en ? String(n) : ({0.25:'۰٫۲۵',0.5:'۰٫۵',1:'۱'}[n] || String(n)))+'×'
  })
}
function setLanguage(next) {
  if (english === next) return
  english = next
  try { localStorage.setItem('mes-handcraft-language', english ? 'en' : 'fa') } catch {}
  const url = new URL(location.href)
  url.searchParams.set('lang', english ? 'en' : 'fa')
  history.replaceState(null, '', url.pathname + url.search + url.hash)
  clearTimeout(toastTimer)
  if (by('message')) by('message').hidden = true
  if (applyLanguage) applyLanguage()
  else applyShellLanguage()
}
applyShellLanguage()
click('language', () => setLanguage(!english))
const pressed = (id, b) => by(id).setAttribute('aria-pressed', String(!!b))
const mobile = matchMedia('(max-width:880px)')
const narrow = matchMedia('(max-width:620px)')
const { min, max, round, floor, abs } = Math
const clamp = T.MathUtils.clamp
const frameLabel = (f) => (f / 60).toFixed(2) + (english ? ' s' : ' ثانیه')
const faGroup = (g) => english ? ({ Presence:'Presence', Signals:'Signals', Dexterity:'Dexterity', Touch:'Touch', Grips:'Grips', Manipulation:'Manipulation', Climbing:'Climbing', Exchange:'Exchange' }[g] || g) : ({ Presence: 'حالت و واکنش', Signals: 'اشاره‌ها', Dexterity: 'مهارت انگشتان', Touch: 'لمس', Grips: 'گرفتن', Manipulation: 'کار با اشیا', Climbing: 'صخره‌نوردی', Exchange: 'تعامل و تبادل' }[g] || g)
const nextTick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
function download(name, bytes, type = 'application/octet-stream') {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([bytes], { type }))
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
const win = by('dialog'),
  content = by('content')
function modal(label, html) {
  activeInfoDialog = null
  by('dialogTitle').textContent = label
  const informational = label === 'راهنمای کامل برنامه و وب‌سایت' || label === 'درباره ما' || label === 'Handcraft — User Guide' || label === 'About MES'
  if (informational) {
    const categoryGuide = english ? '<h3>Motion categories</h3><div class="guide-categories"><div class="guide-category"><b>Presence</b><span>Resting, breathing, stretching, and expressive hand states.</span></div><div class="guide-category"><b>Signals</b><span>Gestures and communicative signs made with the hand.</span></div><div class="guide-category"><b>Dexterity</b><span>Finger coordination and fine motor sequences.</span></div><div class="guide-category"><b>Touch</b><span>Contact and exploratory tactile movements.</span></div><div class="guide-category"><b>Grips</b><span>Holding and maintaining a grip on objects.</span></div><div class="guide-category"><b>Manipulation</b><span>Handling, moving, or operating objects.</span></div><div class="guide-category"><b>Climbing</b><span>Hand poses and transitions for climbing holds.</span></div><div class="guide-category"><b>Exchange</b><span>Interaction, handover, and object-exchange motions.</span></div></div>' : '<h3>دسته‌بندی حرکت‌ها</h3><div class="guide-categories"><div class="guide-category"><b>حالت و واکنش (Presence)</b><span>استراحت، تنفس، کشش و واکنش‌های طبیعی دست.</span></div><div class="guide-category"><b>اشاره‌ها (Signals)</b><span>ژست‌ها و علامت‌های ارتباطی با دست.</span></div><div class="guide-category"><b>مهارت انگشتان (Dexterity)</b><span>هماهنگی انگشتان و توالی‌های حرکتی ظریف.</span></div><div class="guide-category"><b>لمس (Touch)</b><span>تماس و حرکت‌های اکتشافی مرتبط با لامسه.</span></div><div class="guide-category"><b>گرفتن (Grips)</b><span>گرفتن و نگه‌داشتن اشیا با دست.</span></div><div class="guide-category"><b>کار با اشیا (Manipulation)</b><span>دستکاری، جابه‌جایی و کارکردن با اشیا.</span></div><div class="guide-category"><b>صخره‌نوردی (Climbing)</b><span>حالت‌ها و حرکت‌های دست برای گرفتن گیره‌ها.</span></div><div class="guide-category"><b>تعامل و تبادل (Exchange)</b><span>تعامل، تحویل‌دادن، دریافت و تبادل اشیا.</span></div></div>'
    if (label === 'راهنمای کامل برنامه و وب‌سایت' || label === 'Handcraft — User Guide') html = html.replace('<h3>۵. کلیدهای میان‌بر</h3>', categoryGuide + '<h3>۵. کلیدهای میان‌بر</h3>')
  }
  content.innerHTML = html
  win.classList.toggle('informational', informational)
  if (!win.open) win.showModal()
}
click('close', () => win.close())
on(win, 'click', (e) => {
  const b = win.getBoundingClientRect()
  if (e.target === win && (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y || e.clientY > b.bottom))
    win.close()
})
let toastTimer
function tell(s, stay = false) {
  clearTimeout(toastTimer)
  const m = by('message')
  m.textContent = s
  m.hidden = false
  if (!stay) toastTimer = setTimeout(() => (m.hidden = true), 2300)
}
function setupImports(play, choose) {
  const state = play.state
  click('fit', () => {
    const target = play.custom()
    modal(
      (english ? 'Character rig setup' : 'تنظیم ریگ کاراکتر'),
      '<p>' + (english ? 'Choose a rigged GLB file. The preview shows the hand surface, and processing runs locally on this device.' : 'فایل GLB دارای اسکلت‌بندی انتخاب کنید. پیش‌نمایش سطح دست را نشان می‌دهد و پردازش روی همین دستگاه انجام می‌شود.') + '</p>' +
        (target ? '<p id="loaded"></p>' : '') +
        '<label class="field">' + (english ? 'Character file' : 'فایل کاراکتر') + '<input type="file" id="rigfile" accept=".glb"></label>' +
        '<label class="field">' + (english ? 'Custom bone map (optional)' : 'نقشه استخوان‌بندی سفارشی (اختیاری)') + '<input type="file" id="bonefile" accept=".json"></label>' +
        '<label><input type="checkbox" id="fitWidth" checked>' + (english ? 'Fit by finger thickness' : 'تنظیم بر اساس ضخامت انگشتان') + '</label>' +
        '<label><input type="checkbox" id="relative">' + (english ? 'Preserve target model rest pose' : 'حفظ خمیدگی اولیه مدل مقصد') + '</label>' +
        '<p>' + (english ? 'Each mapped hand requires a wrist and three bones per finger. Check your object grips after export.' : 'هر دست نگاشت‌شده به مچ و سه استخوان برای هر انگشت نیاز دارد. پس از خروجی، گرفتن اشیای خود را بررسی کنید.') + '</p>' +
        '<p class="error" role="status" id="errors"></p><div class="submit">' +
        (target ? '<button id="clearRig">' + (english ? 'Remove rig' : 'حذف ریگ') + '</button>' : '') +
        '<button class="accent" id="loadRig">' + (english ? 'Set up rig' : 'تنظیم ریگ') + '</button></div>'
    )
    if (target) {
      by('loaded').textContent = (english ? 'Current rig · ' : 'ریگ فعلی · ') + target.title
      click('clearRig', () => {
        play.remove()
        win.close()
        choose(state.id, true)
      })
    }
    click('loadRig', async () => {
      const file = by('rigfile').files[0],
        map = by('bonefile').files[0],
        submit = by('loadRig'),
        warning = by('errors')
      if (!file) {
        warning.textContent = english ? 'Select a character file first.' : 'ابتدا فایل کاراکتر را انتخاب کنید.'
        return
      }
      if (file.size > 160 * 1024 * 1024) {
        warning.textContent = english ? 'Choose a character file smaller than 160 MB.' : 'فایل کاراکتری کوچک‌تر از ۱۶۰ مگابایت انتخاب کنید.'
        return
      }
      submit.disabled = true
      submit.textContent = english ? 'Setting up…' : 'در حال تنظیم…'
      warning.textContent = ''
      const keepRest = by('relative').checked,
        fit = by('fitWidth').checked
      try {
        const options = { keepRest, fit, map: map ? JSON.parse(await map.text()) : {} }
        const result = await play.importRig(await file.arrayBuffer(), options, file.name)
        if (win.open) win.close()
        choose(state.id, true)
        tell((english ? 'Loaded: ' : 'بارگذاری شد: ') + result.title)
      } catch (e) {
        warning.textContent = english && e.message.includes('سطح دستِ دارای وزن استخوان‌بندی') ? 'No skinned hand surface was found. Choose a rigged GLB file that includes a hand mesh.' : e.message
      } finally {
        submit.disabled = false
        submit.textContent = english ? 'Set up rig' : 'تنظیم ریگ'
      }
    })
  })
  click('export', () => {
    const m = play.lookup.get(state.id),
      side = state.hand === 'l' ? (english ? 'Left hand' : 'دست چپ') : (english ? 'Right hand' : 'دست راست')
    modal(
      (english ? 'Export motion' : 'خروجی گرفتن از حرکت'),
      '<p>' +
        m.label +
        ' · ' +
        side +
        (english ? ' · 60 FPS</p>' : ' · ۶۰ فریم بر ثانیه</p>') +
        '<div class="field"><label for="destination">' + (english ? 'Rig' : 'اسکلت') + '</label><button id="destination" type="button"></button></div>' +
        '<div class="field"><label for="format">' + (english ? 'Format' : 'قالب') + '</label><button id="format" type="button"></button></div>' +
        '<label id="layerOption"><input type="checkbox" id="wristOption">' + (english ? 'Include wrist motion' : 'افزودن حرکت مچ') + '</label><p id="advice"></p><p class="error" id="failed" role="alert"></p><div class="submit"><button id="save" class="accent">' +
        icon('save') + (english ? 'Download' : 'دانلود') + '</button></div>'
    )
    const rigs = [['reference', english ? 'Reference hands' : 'دست‌های مرجع']]
    if (play.custom()) rigs.push(['custom', english ? 'My character' : 'کاراکتر من'])
    menu(by('destination'), english ? 'Rig' : 'اسکلت', rigs, state.showTarget ? 'custom' : 'reference')
    const layers = [
      ['clip', english ? 'Finger animation' : 'لایه انگشتان', '.glb'],
      ['keys', english ? 'Local rotations and timing' : 'چرخش‌های محلی و زمان‌بندی', '.json'],
      ['all', english ? 'All 64 finger animations' : 'تمام ۶۴ لایه انگشتان', '.glb'],
      ['catalog', english ? 'Motion catalog' : 'فهرست حرکت‌ها', '.json']
    ]
    const full = [['interaction', english ? 'Full interaction' : 'تعامل کامل', '.glb'], ...layers]
    const formats = menu(by('format'), english ? 'Format' : 'قالب')
    function updateقالبs() {
      const custom = by('destination').value === 'custom'
      formats.options(custom ? layers : full, custom ? 'clip' : 'interaction')
    }
    updateقالبs()
    on('destination', 'change', updateقالبs)
    function guidance() {
      const guide = by('format').value === 'catalog',
        custom = by('destination').value === 'custom'
      by('destination').disabled = guide
      const staged = by('format').value === 'interaction'
      by('layerOption').hidden = guide || staged
      by('advice').textContent = staged
        ? (english ? 'Includes forearm, wrist, and configured finger motion.' +
          (objects[m.id] || m.parts ? ' Objects move with the hand grip.' : '') +
          (pairable(m) ? ' Both hands move together.' : '') : 'شامل حرکت ساعد، مچ و انگشتان تنظیم‌شده است.' +
          (objects[m.id] || m.parts ? ' اشیا همراه با گرفتن دست حرکت می‌کنند.' : '') +
          (pairable(m) ? ' هر دو دست هم‌زمان حرکت می‌کنند.' : ''))
        : guide
          ? (english ? 'Each motion includes frame markers, compatible start/end poses, and object dimensions.' : 'هر حرکت شامل نشانگر فریم، حالت‌های شروع و پایان سازگار و ابعاد شیء است.')
          : (by('wristOption').checked
              ? (english ? '16 rotation channels include wrist motion.' : '۱۶ کانال چرخش شامل حرکت مچ هستند.')
              : (english ? '15 finger channels; current arm and wrist pose are preserved.' : '۱۵ کانال انگشت، حرکت فعلی بازو و مچ را حفظ می‌کنند.')) +
            (custom ? (english ? ' The GLB contains the rigged character and selected hand motion tracks.' : ' فایل GLB مدل اسکلت‌بندی‌شده و مسیرهای حرکت دست انتخاب‌شده را دارد.') : '')
    }
    guidance()
    for (const id of ['format', 'destination', 'wristOption']) on(id, 'change', guidance)
    click('save', async () => {
      const button = by('save'),
        mode = by('format').value,
        wrist = by('wristOption').checked,
        custom = by('destination').value === 'custom'
      button.disabled = true
      button.textContent = english ? 'Preparing…' : 'در حال آماده‌سازی…'
      try {
        await nextTick()
        if (mode === 'interaction')
          download('HC_' + m.id + '_' + state.hand + '.glb', interaction(play, objects), 'model/gltf-binary')
        else if (mode === 'catalog')
          download('Handcraft catalog.json', JSON.stringify(clips, null, 2), 'application/json')
        else {
          const keys = mode === 'all' ? clips.takes.map((t) => t.id) : [m.id]
          const raw = play.exportMotion(keys, state.hand, wrist, custom)
          const name = (mode === 'all' ? 'Handcraft' : m.id) + '_' + state.hand + (wrist ? '_with_wrist' : '')
          if (mode === 'keys') {
            const glb = unpack(raw),
              motion = [...motions(glb).values()][0]
            const data = { ...m, side: state.hand, rate: 60, wrist, xyzw: {} }
            for (const k of motion.keys)
              data.xyzw[glb.doc.nodes[k.node].name] = Array.from(k.times, (_, i) =>
                Array.from(k.values.subarray(4 * i, 4 * i + 4))
              )
            download(name + '.json', JSON.stringify(data), 'application/json')
          } else download(name + '.glb', raw, 'model/gltf-binary')
        }
        win.close()
      } catch (e) {
        by('failed').textContent = english && e.message.includes('سطح دستِ دارای وزن استخوان‌بندی') ? 'No skinned hand surface was found. Choose a rigged GLB file that includes a hand mesh.' : e.message
      } finally {
        button.disabled = false
        button.innerHTML = icon('save') + (english ? 'Download' : 'دانلود')
      }
    })
  })
}
export async function boot(bytes) {
  const canvas = by('stage'),
    port = by('viewport')
  const stage = createStage(canvas, { shadows: narrow.matches ? 1024 : 2048 })
  if (!english) localizeCatalog(clips)
  const play = await newPlayer(stage, bytes, clips, objects)
  const finish = surfaceFinish(stage.studio, play.actors)
  const x = play.state
  let m,
    playing = false,
    loop = true,
    rate = 1,
    dirty = true,
    last = 0
  let look, pan, zoom
  const show = () => (dirty = true)
  const results = by('takes')
  const buttons = new Map()
  const panel = by('library')
  function drawer(open) {
    dismissMenu()
    const back = panel.classList.contains('open')
    panel.classList.toggle('open', open)
    by('browse').setAttribute('aria-expanded', String(open))
    by('scrim').hidden = !open
    by('player').inert = open
    for (const b of document.querySelectorAll('header,.skip')) b.inert = open
    if (open) {
      panel.setAttribute('role', 'dialog')
      panel.setAttribute('aria-modal', 'true')
    } else {
      panel.setAttribute('role', 'complementary')
      panel.removeAttribute('aria-modal')
    }
    if (open) {
      by('search').focus()
      buttons.get(x.id)?.scrollIntoView({ block: 'nearest' })
    } else if (mobile.matches && back) by('browse').focus()
  }
  on(document.querySelector('.skip'), 'click', (e) => {
    e.preventDefault()
    by('player').focus()
  })
  click('browse', () => drawer(by('scrim').hidden))
  click('dismiss', () => drawer(false))
  click('scrim', () => drawer(false))
  mobile.addEventListener('change', () => drawer(false))
  let recording = null
  function run(b) {
    playing = b
    last = 0
    by('play').innerHTML = icon(playing ? 'pause' : 'play')
    by('play').setAttribute('aria-label', playing ? (english ? 'Pause' : 'مکث') : (english ? 'Play' : 'پخش'))
    show()
  }
  function finishAnimationCapture(reason = '') {
    const current = recording
    if (!current) return
    recording = null
    if (current.kind === 'webm') {
      if (current.recorder.state !== 'inactive') current.recorder.stop()
    } else {
      tell(english ? 'Encoding GIF…' : 'در حال ساخت فایل GIF…', true)
      setTimeout(() => {
        try {
          if (current.frames.length < 2) throw new Error(english ? 'Not enough frames were captured.' : 'فریم کافی برای ساخت GIF ثبت نشد.')
          const bytes = encodeGIF(current.frames, current.width, current.height, 7)
          const name = 'MES_Handcraft_' + current.motion + '_' + current.hand + '.gif'
          download(name, bytes, 'image/gif')
          tell((english ? 'GIF saved · ' : 'فایل GIF ذخیره شد · ') + current.frames.length + (english ? ' frames' : ' فریم'))
        } catch (e) {
          tell((english ? 'GIF export failed: ' : 'ساخت GIF ناموفق بود: ') + e.message)
        }
      }, 30)
    }
    x.frame = current.frame
    by('time').value = x.frame
    loop = current.loop
    speeds(current.rate)
    pressed('repeat', loop)
    run(current.playing)
    by('animation').innerHTML = icon('video') + (english ? 'Animation' : 'انیمیشن')
    if (reason) tell(reason)
  }
  function paintGifOverlay(current, sourceFrame) {
    const ctx = current.context
    const w = current.width, h = current.height
    const en = current.language === 'en'
    const pad = Math.max(12, Math.round(w * .025))
    const titleSize = Math.max(17, Math.round(w * .033))
    const smallSize = Math.max(10, Math.round(w * .019))
    const lineHeight = smallSize + 5
    ctx.save()
    ctx.direction = en ? 'ltr' : 'rtl'
    ctx.textBaseline = 'top'
    ctx.fillStyle = 'rgba(5, 9, 14, .82)'
    ctx.fillRect(0, 0, w, Math.min(112, Math.round(h * .31)))
    ctx.fillStyle = '#f4f7fb'
    ctx.font = '700 ' + titleSize + 'px system-ui, sans-serif'
    ctx.textAlign = en ? 'left' : 'right'
    const x = en ? pad : w - pad
    ctx.fillText(current.title, x, pad, w - pad * 2)
    ctx.fillStyle = '#9ed2ff'
    ctx.font = '600 ' + smallSize + 'px system-ui, sans-serif'
    ctx.fillText(current.group + '  ·  ' + current.handLabel, x, pad + titleSize + 5, w - pad * 2)
    ctx.fillStyle = '#d7e0e9'
    ctx.font = '400 ' + smallSize + 'px system-ui, sans-serif'
    const words = String(current.description || '').split(/\s+/)
    const lines = []
    let line = ''
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word
      if (line && ctx.measureText(candidate).width > w - pad * 2) {
        lines.push(line); line = word
        if (lines.length === 2) break
      } else line = candidate
    }
    if (line && lines.length < 2) lines.push(line)
    const descY = pad + titleSize + 8 + smallSize + 4
    lines.forEach((value, i) => ctx.fillText(value, x, descY + i * lineHeight, w - pad * 2))

    // A compact, right-aligned event tag appears at the marked frame.
    const tolerance = 60 / 14 / 2
    const eventIndex = current.events.findIndex((event, index) =>
      !current.shownEvents.has(index) && Math.abs(sourceFrame - event.frame) <= tolerance
    )
    if (eventIndex < 0) { ctx.restore(); return false }
    const event = current.events[eventIndex]
    current.shownEvents.add(eventIndex)
    const eventText = en ? event.label + '  ·  Frame ' + event.frame : event.label + '  ·  فریم ' + event.frame
    const eventFont = Math.max(12, Math.round(smallSize * 1.15))
    ctx.font = '700 ' + eventFont + 'px system-ui, sans-serif'
    ctx.textAlign = 'right'
    const bannerHeight = Math.max(34, smallSize + 18)
    const bannerWidth = Math.min(w - pad * 2, Math.ceil(ctx.measureText(eventText).width + 26))
    const bannerX = w - pad - bannerWidth
    const bannerY = h - bannerHeight - pad
    ctx.fillStyle = 'rgba(5, 9, 14, .9)'
    ctx.fillRect(bannerX, bannerY, bannerWidth, bannerHeight)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(eventText, w - pad - 12, bannerY + 9, bannerWidth - 20)
    ctx.restore()
    return true
  }
  function beginAnimationCapture(kind) {
    const fps = Number(by('animationFps').value)
    const targetWidth = kind === 'gif' ? 640 : Number(by('animationWidth').value)
    const width = Math.max(2, Math.min(canvas.width, targetWidth))
    const height = Math.max(2, Math.round(width * canvas.height / canvas.width))
    const surface = document.createElement('canvas')
    surface.width = width
    surface.height = height
    const context = surface.getContext('2d', { alpha: false, willReadFrequently: kind === 'gif' })
    if (!context) throw new Error(english ? 'Could not create the recording surface.' : 'ساخت سطح ضبط امکان‌پذیر نیست.')
    const current = {
      kind, width, height, context, surface, includeOverlay: kind === 'gif' && by('gifOverlayOption')?.checked === true, frame: x.frame, playing, loop, rate,
      motion: m.id, hand: x.pair ? 'both' : x.hand, frames: [], motionFrames: 0, lastFrame: -Infinity,
      language: english ? 'en' : 'fa', title: m.label, description: m.description, events: (m.events || []).map(event => ({ frame: event.frame, label: event.label })), shownEvents: new Set(), holdFrame: null, holdFramesRemaining: 0,
      group: m.parts ? (english ? 'Climbing / Sequence' : 'صخره‌نوردی / توالی حرکتی') : faGroup(m.group),
      handLabel: x.pair ? (english ? 'Both hands' : 'هر دو دست') : x.hand === 'l' ? (english ? 'Left hand' : 'دست چپ') : (english ? 'Right hand' : 'دست راست'),
      camera: { look: { ...look }, pan: pan.clone(), zoom }
    }
    if (kind === 'webm') {
      if (!canvas.captureStream || !window.MediaRecorder) throw new Error(english ? 'WebM recording is not supported by this browser.' : 'ضبط WebM در این مرورگر پشتیبانی نمی‌شود.')
      const mime = ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type))
      if (!mime) throw new Error(english ? 'No supported WebM encoder was found.' : 'رمزگذار WebM سازگار پیدا نشد.')
      current.stream = canvas.captureStream(fps)
      current.chunks = []
      current.recorder = new MediaRecorder(current.stream, { mimeType: mime, videoBitsPerSecond: 8000000 })
      current.recorder.ondataavailable = (event) => { if (event.data.size) current.chunks.push(event.data) }
      current.recorder.onerror = () => tell(english ? 'WebM recording failed.' : 'ضبط WebM ناموفق بود.')
      current.recorder.onstop = () => {
        current.stream.getTracks().forEach((track) => track.stop())
        if (!current.chunks.length) { tell(english ? 'The browser produced an empty WebM file.' : 'مرورگر فایل WebM خالی تولید کرد.'); return }
        const blob = new Blob(current.chunks, { type: current.recorder.mimeType || 'video/webm' })
        download('MES_Handcraft_' + current.motion + '_' + current.hand + '.webm', blob, 'video/webm')
        tell(english ? 'WebM video saved (VP8-compatible).' : 'ویدئوی WebM با رمزگذار سازگار ذخیره شد.')
      }
      current.recorder.start()
    }
    recording = current
    win.close()
    loop = false
    speeds(1)
    seek(0, false)
    run(true)
    by('animation').innerHTML = icon('video') + (english ? 'Stop recording' : 'پایان ضبط')
    tell(english ? 'Recording one complete motion. Select Stop recording to finish early.' : 'ضبط یک دور کامل حرکت آغاز شد؛ برای پایان زودتر، دکمه «پایان ضبط» را بزنید.', true)
  }
  click('animation', () => {
    if (recording) {
      finishAnimationCapture()
      return
    }
    modal(english ? 'Export animation' : 'خروجی انیمیشن',
      '<p>' + (english ? 'Record the selected 3D motion for one complete cycle. The recording uses the exact current camera angle and direction.' : 'از حرکت سه‌بعدی انتخاب‌شده یک دور کامل ضبط می‌شود. حالت دست حفظ می‌شود و ضبط دقیقاً از همان زاویه و جهت دوربین فعلی سایت انجام می‌شود.') + '</p>' +
      '<label class="field">' + (english ? 'Format' : 'قالب خروجی') + '<select id="animationFormat"><option value="webm">WebM · video</option><option value="gif">GIF · animated image</option></select></label>' +
      '<label class="field" id="fpsField">' + (english ? 'Frame rate' : 'نرخ فریم') + '<select id="animationFps"><option value="15">15 FPS</option><option value="24">24 FPS</option><option value="30" selected>30 FPS</option><option value="60">60 FPS</option></select></label>' +
      '<label class="field" id="widthField">' + (english ? 'Video width' : 'عرض ویدئو') + '<select id="animationWidth"><option value="480">480 px</option><option value="720" selected>720 px</option><option value="1080">1080 px</option></select></label>' +
      '<p id="animationHint" class="guide-note">' + (english ? 'WebM uses the selected frame rate and width. GIF uses 14 FPS, 640 px and up to 10 seconds. You can optionally add a motion-details overlay.' : 'در WebM نرخ فریم و عرض دلخواه انتخاب می‌شود. GIF با ۱۴ فریم بر ثانیه، عرض ۶۴۰ پیکسل و حداکثر ۱۰ ثانیه ساخته می‌شود. افزودن نوشته‌های مشخصات حرکت اختیاری است.') + '</p>' +
      '<label class="field" id="gifOverlayField" hidden><input type="checkbox" id="gifOverlayOption">' + (english ? 'Add motion details overlay to GIF' : 'افزودن نوشته‌های مشخصات حرکت به GIF') + '</label>' + '<p class="error" id="animationError" role="alert"></p><div class="submit"><button id="startAnimation" class="accent">' + icon('video') + (english ? 'Start recording' : 'شروع ضبط') + '</button></div>')
    on('animationFormat', 'change', () => {
      const gif = by('animationFormat').value === 'gif'
      by('fpsField').hidden = gif
      by('widthField').hidden = gif
      by('gifOverlayField').hidden = !gif
    })
    by('gifOverlayField').hidden = by('animationFormat').value !== 'gif'
    click('startAnimation', () => {
      try { beginAnimationCapture(by('animationFormat').value) }
      catch (e) { by('animationError').textContent = e.message }
    })
  })
  function speeds(r) {
    rate = r
    document
      .querySelectorAll('[data-rate]')
      .forEach((el) => el.setAttribute('aria-pressed', String(Number(el.dataset.rate) === r)))
  }
  const events = by('events')
  const jumps = menu(events, english ? 'Motion events' : 'رفتن به رویداد', [], '', english ? 'Select an event' : 'رفتن به رویداد')
  function markers() {
    const last = m.frames - 1
    by('markers').replaceChildren()
    jumps.options(m.events.map((e) => [String(e.frame), e.label, (english ? 'Frame ' : 'فریم ') + e.frame]))
    by('description').textContent = m.events.map((e) => e.label + (english ? ' at frame ' : ' در فریم ') + e.frame).join('. ') + '.'
    for (const e of m.events) {
      const b = document.createElement('button')
      b.dataset.f = e.frame
      b.title = e.label + (english ? ' · frame ' : ' · فریم ') + e.frame
      b.textContent = e.label
      b.setAttribute('aria-label', b.title)
      b.onclick = () => seek(e.frame)
      by('markers').appendChild(b)
    }
    positionLabels()
  }
  on(events, 'change', () => {
    if (events.value !== '') seek(Number(events.value))
  })
  function positionLabels() {
    const el = by('markers'),
      w = by('timebar').clientWidth
    if (!w) return
    el.hidden = false
    let last = -8,
      compact = w < 492
    for (const b of el.children) {
      const x = (w * Number(b.dataset.f)) / (m.frames - 1)
      const left = clamp(x - b.offsetWidth * 0.5, 0, w - b.offsetWidth)
      if (left < last + 8 || b.offsetHeight > 38) compact = true
      b.style.left = left + 'px'
      b.style.setProperty('--mark', x - left + 'px')
      last = left + b.offsetWidth
    }
    el.hidden = compact
    if (!compact) jumps.close()
    events.hidden = !compact
    by('timebar').classList.toggle('compact', compact)
  }
  function seek(f, pause = true) {
    if (pause) run(false)
    x.frame = clamp(f, 0, m.frames - 1)
    by('time').value = x.frame
    show()
  }
  function controls() {
    const pair = x.pair && pairable(m) && !x.showTarget
    pressed('left', x.hand === 'l' && !pair)
    pressed('right', x.hand === 'r' && !pair)
    pressed('pair', pair)
    pressed('showProp', x.prop)
    pressed('showWrist', x.wrist)
    pressed('custom', x.showTarget)
    by('pair').hidden = !pairable(m) || x.showTarget
    by('showProp').hidden = !m.prop || x.showTarget
    by('custom').hidden = !play.custom()
    for (const s of ['l', 'r'])
      by(s === 'l' ? 'left' : 'right').disabled = !!x.showTarget && !play.custom().variants[s]
  }
  function reset() {
    look = view(m, x.hand, x.pair, x.showTarget)
    zoom = 1
    pan = new T.Vector3()
    show()
  }
  function choose(id, preserve = false) {
    m = play.lookup.get(id)
    const old = x.id
    x.id = id
    if (!preserve) x.frame = keyframes[id] ?? round(m.frames * 0.44)
    if (!preserve) x.pair = pairable(m)
    else x.pair = x.pair && pairable(m)
    by('family').textContent = m.parts
      ? (english ? 'Climbing / Sequence' : 'صخره‌نوردی / توالی حرکتی')
      : faGroup(m.group) +
        '  /  ' +
        String(clips.takes.filter((k) => k.group === m.group).indexOf(m) + 1).padStart(2, '0')
    by('title').textContent = m.label
    by('note').textContent = m.description
    by('time').max = m.frames - 1
    by('source').textContent = english ? frameLabel(m.frames - 1) + ' · 60 frames per second' : frameLabel(m.frames - 1) + ' · ۶۰ فریم بر ثانیه'
    buttons.get(old)?.removeAttribute('aria-current')
    buttons.get(id)?.setAttribute('aria-current', 'true')
    controls()
    markers()
    reset()
    show()
    if (!preserve && playing) seek(0, false)
    if (!preserve && mobile.matches) drawer(false)
    if (!mobile.matches && results.contains(document.activeElement))
      by('player').focus({ preventScroll: true })
    if (location.hash !== '#' + id)
      try {
        history.replaceState(null, '', location.pathname + location.search + '#' + id)
      } catch {}
  }
  const order = ['Grips', 'Manipulation', 'Climbing', 'Exchange', 'Touch', 'Signals', 'Presence', 'Dexterity']
  const categories = menu(by('category'), english ? 'Filter by category' : 'فیلتر بر اساس دسته', [
    ['', 'همه دسته‌ها', String(clips.takes.length)],
    ...order.map((section) => [
      section,
      faGroup(section),
      String(clips.takes.filter((t) => t.group === section).length)
    ])
  ])
  by('category').disabled = false
  function list() {
    const q = by('search').value.trim().toLowerCase(),
      family = by('category').value
    const content = document.createDocumentFragment()
    buttons.clear()
    for (const group of order) {
      if (family && group !== family) continue
      const items = clips.takes.filter(
        (c) =>
          c.group === group &&
          (!q ||
            [c.label, c.id, c.description, c.group, c.prop?.style, c.synchronization?.set]
              .join(' ')
              .toLowerCase()
              .includes(q))
      )
      const recipe = play.sequence
      const showRecipe =
        group === recipe.group &&
        (!q ||
          [recipe.label, recipe.id, recipe.group, 'example sequence'].join(' ').toLowerCase().includes(q))
      if (!items.length && !showRecipe) continue
      const h = content.appendChild(document.createElement('h2'))
      h.innerHTML = faGroup(group) + (items.length ? ' <b>' + items.length + '</b>' : '')
      if (showRecipe) {
        const b = content.appendChild(document.createElement('button'))
        b.id = 'linked'
        b.dataset.key = recipe.id
        b.innerHTML = icon('play') + '<span>' + recipe.label + '</span><em>' + (english ? '5 clips' : '۵ حرکت') + '</em>'
        b.onclick = () => {
          choose(recipe.id)
          seek(0, false)
          run(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        }
        if (x.id === recipe.id) b.setAttribute('aria-current', 'true')
        buttons.set(recipe.id, b)
      }
      for (const c of items) {
        const b = content.appendChild(document.createElement('button'))
        b.className = 'item'
        b.innerHTML =
          '<img alt="" src="' +
          cards[c.id] +
          '"><span>' +
          c.label +
          '<em>' +
          frameLabel(c.frames - 1) +
          (c.loop ? (english ? ' · Loop' : ' · چرخه') : pairable(c) ? (english ? ' · Both hands' : ' · دو دست') : '') +
          '</em></span>'
        b.dataset.key = c.id
        buttons.set(c.id, b)
        b.onclick = () => choose(c.id)
        if (c.id === x.id) b.setAttribute('aria-current', 'true')
      }
    }
    results.replaceChildren(content)
    if (!buttons.size)
      results.innerHTML = '<div class="empty">' + (english ? 'No matches. Try another motion, object, or category.' : 'موردی پیدا نشد. حرکت، شیء یا دسته دیگری جست‌وجو کنید.') + '</div>'
    by('count').textContent = new Intl.NumberFormat(english ? 'en-US' : 'fa-IR').format(buttons.size) + (english ? ' motions' : ' حرکت')
    results.scrollTop = 0
  }
  on('category', 'change', list)
  on('search', 'input', list)
  click('play', () => {
    if (!playing && x.frame >= m.frames - 1) seek(0, false)
    run(!playing)
  })
  click('next', () => seek(floor(x.frame + 0.001) + 1))
  click('prev', () => seek(Math.ceil(x.frame - 0.001) - 1))
  on('time', 'input', (e) => seek(Number(e.target.value)))
  on('time', 'pointerdown', () => run(false))
  click('repeat', () => {
    loop = !loop
    pressed('repeat', loop)
  })
  pressed('repeat', loop)
  for (const b of document.querySelectorAll('[data-rate]')) b.onclick = () => speeds(Number(b.dataset.rate))
  function switchHand(h) {
    x.hand = h
    x.pair = false
    controls()
    reset()
  }
  click('left', () => switchHand('l'))
  click('right', () => switchHand('r'))
  click('pair', () => {
    x.pair = true
    controls()
    reset()
  })
  click('showProp', () => {
    x.prop = !x.prop
    controls()
    show()
  })
  click('showWrist', () => {
    x.wrist = !x.wrist
    controls()
    show()
  })
  click('custom', () => {
    x.showTarget = !x.showTarget
    controls()
    reset()
  })
  click('palm', () => {
    reset()
    Object.assign(look, { azimuth: Math.PI - 0.06, pitch: 0.001, roll: 0 })
  })
  click('back', () => {
    reset()
    Object.assign(look, { azimuth: 0, pitch: 0, roll: 0 })
  })
  click('profile', () => {
    reset()
    Object.assign(look, { azimuth: 0, pitch: x.hand === 'r' ? -1.5 : 1.5, roll: 0 })
  })
  click('reset', reset)
  click('full', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else throw Error(english ? 'Fullscreen mode is not available in this browser.' : 'حالت تمام‌صفحه در این مرورگر در دسترس نیست.')
    } catch (e) {
      tell(e.message)
    }
  })
  const sequenceEntry = play.sequence
  const sequenceEventEnglish = (sequenceEntry.events || []).map(event => restoreText(event.label))
  applyLanguage = () => {
    const openDialog = win.open
    const openInfo = activeInfoDialog
    applyShellLanguage()
    if (english) restoreCatalog(clips)
    else localizeCatalog(clips)

    // Keep player-side shallow copies synchronized with the canonical catalog.
    for (const take of clips.takes) {
      const entry = play.lookup.get(take.id)
      if (entry && entry !== take) {
        entry.label = take.label
        entry.description = take.description
        entry.group = take.group
        entry.groupFa = take.groupFa
        entry.events = take.events
        entry.parts = take.parts
      }
    }

    sequenceEntry.label = english ? 'Catch and recover' : 'گرفتن گیره و بازیابی'
    sequenceEntry.description = english
      ? 'This sequence consists of five motions. Start at frame ' + (sequenceEntry.hostSyncFrame - sequenceEntry.localSyncFrame) + ' in a 60 FPS video so the hand reaches frame ' + sequenceEntry.hostSyncFrame + '.'
      : 'این توالی از پنج حرکت تشکیل شده است. حرکت را از فریم ' + (sequenceEntry.hostSyncFrame - sequenceEntry.localSyncFrame) + ' در ویدیوی ۶۰ فریم بر ثانیه آغاز کنید تا دست در فریم ' + sequenceEntry.hostSyncFrame + '.'
    for (const [i,event] of (sequenceEntry.events || []).entries()) {
      const original = sequenceEventEnglish[i] ?? restoreText(event.label)
      event.label = english ? original : localizeText(original)
    }

    categories.setLabel(english ? 'Filter by category' : 'فیلتر بر اساس دسته', english ? 'All categories' : 'همه دسته‌ها')
    categories.options([
      ['', english ? 'All categories' : 'همه دسته‌ها', String(clips.takes.length)],
      ...order.map(section => [section, faGroup(section), String(clips.takes.filter(t => t.group === section).length)])
    ], by('category').value || '')
    jumps.setLabel(english ? 'Motion events' : 'رفتن به رویداد', english ? 'Select an event' : 'رفتن به رویداد')

    const scroll = results.scrollTop
    list()
    results.scrollTop = scroll

    m = play.lookup.get(x.id) || m
    if (m) {
      by('play').setAttribute('aria-label', playing ? (english ? 'Pause' : 'مکث') : (english ? 'Play' : 'پخش'))
      by('family').textContent = m.parts
        ? (english ? 'Climbing / Sequence' : 'صخره‌نوردی / توالی حرکتی')
        : faGroup(m.group) + '  /  ' + String(clips.takes.filter(k => k.group === m.group).indexOf(m) + 1).padStart(2, '0')
      by('title').textContent = m.label
      by('note').textContent = m.description
      by('time').max = m.frames - 1
      by('source').textContent = english ? frameLabel(m.frames - 1) + ' · 60 frames per second' : frameLabel(m.frames - 1) + ' · ۶۰ فریم بر ثانیه'
      markers()
      controls()
      show()
    }

    if (recording) {
      by('animation').innerHTML = icon('video') + (english ? 'Stop recording' : 'پایان ضبط')
      recording.language = english ? 'en' : 'fa'
      recording.title = m?.label || recording.title
      recording.description = m?.description || recording.description
      recording.events = (m?.events || []).map(event => ({ frame: event.frame, label: event.label }))
      recording.group = m?.parts ? (english ? 'Climbing / Sequence' : 'صخره‌نوردی / توالی حرکتی') : faGroup(m?.group || '')
      recording.handLabel = x.pair ? (english ? 'Both hands' : 'هر دو دست') : x.hand === 'l' ? (english ? 'Left hand' : 'دست چپ') : (english ? 'Right hand' : 'دست راست')
    } else {
      // The recording button replaces its original span with raw HTML; restore its label on every language change.
      by('animation').innerHTML = icon('video') + (english ? 'Animation' : 'انیمیشن')
    }
    if (openDialog) {
      if (openInfo === 'help') showHelp()
      else if (openInfo === 'about') showAbout()
      else win.close()
    }
  }
  function showHelp() {
    if (english) { modal('Handcraft — User Guide', '<div class="guide-content" dir="ltr"><div class="mes-dialog-brand" dir="ltr"><img src="__MES_LOGO__" alt="MES logo"><div><div class="mes-brand-fa">Memar Electronic Sanat</div><div class="mes-brand-en">MEMAR ELECTRONIC SANAT (MES)</div><div class="mes-brand-slogan">Your partner in designing and building reliable circuits</div></div></div><p class="guide-lead">Handcraft is an interactive tool to explore, inspect, retarget, and export human hand animations.</p><h3>Motion library</h3><ul><li>Select a motion from the side library. Search by name or filter by category. On narrow screens, open the library with its list button.</li><li>The central 3D viewport shows the animation. Supported clips can be viewed with the left hand, right hand, or both hands.</li><li>Toggle Object to show props, Wrist Motion to show wrist animation, and My Rig after importing a custom rig.</li></ul><h3>Playback and timeline</h3><ul><li>Play/Pause starts or stops animation. Previous/Next step frame by frame.</li><li>Drag the timeline to seek. Event markers indicate key moments; select one to jump to its frame.</li><li>Playback speed: 0.25×, 0.5×, or 1×. Loop enables continuous playback. Reference rate is 60 fps.</li></ul><h3>Camera</h3><ul><li>Drag on the model to orbit; hold Shift while dragging to pan.</li><li>Use the mouse wheel or a two-finger gesture to zoom.</li><li>Palm, Back, and Side View are preset angles. Reset restores the default view; Fullscreen expands the viewport.</li></ul><h3>Rigging and export</h3><ul><li>Import a rigged GLB character to retarget hand motions. An optional JSON bone map is supported. Fit-to-finger-width and keep-rest-pose options are available. The rig needs compatible wrist and finger bones.</li><li>Select a motion and hand, then choose target skeleton and output format: full interaction GLB, finger-motion GLB, JSON rotations/timing, all motions, or catalog. Wrist motion can be included in supported formats.</li><li>Processing runs locally in your browser. Click Download to save the result.</li></ul><h3>Animated image and video export</h3><ul><li>Click Animation to record the selected motion for one complete cycle. The current hand mode and camera angle are preserved.</li><li>WebM supports 15, 24, 30, or 60 FPS and selectable output width. GIF is captured at approximately 14 FPS, 640 px wide, with a 10-second safety limit.</li><li>During recording, use Stop recording in the header to finish early. The original playback position, speed, and loop setting are restored afterward.</li></ul><h3>Keyboard shortcuts</h3><ul><li><kbd>Space</kbd> Play/Pause</li><li><kbd>←</kbd>/<kbd>→</kbd> Previous/Next frame</li><li><kbd>Home</kbd> First frame; <kbd>End</kbd> Last frame</li><li>In the viewport: arrows orbit, Shift+arrows pan, <kbd>+</kbd>/<kbd>-</kbd> zoom, <kbd>R</kbd> reset.</li></ul><h3>Website</h3><p>This is the MES-hosted bilingual adaptation of the open-source Handcraft project. Use a recent Firefox, Chrome, or Edge with WebGL 2 enabled. Initial model loading may take a little time; the browser can cache the model.</p><p class="guide-note">This community fork does not imply official affiliation or endorsement by the original developer. See the GitHub link in the header for source and changes.</p></div>'); activeInfoDialog = 'help'; return }

    modal(
      'راهنمای کامل برنامه و وب‌سایت',
      '<div class="guide-content" dir="rtl">' + '<div class="mes-dialog-brand"><img src="__MES_LOGO__" alt="لوگوی MES"><div><div class="mes-brand-fa">معمار الکترونیک صنعت</div><div class="mes-brand-en">MEMAR ELECTRONIC SANAT (MES)</div><div class="mes-brand-slogan">همراه شما در مسیر طراحی و ساخت مدارهای مطمئن</div></div></div>' +
        '<p class="guide-lead">Handcraft یک ابزار تعاملی برای مشاهده، بررسی و خروجی گرفتن از انیمیشن‌های دست انسان است. این نسخه فارسی توسط معمار الکترونیک صنعت (MES) برای دسترسی ساده‌تر به کتابخانه حرکت‌ها و ابزارهای آن ارائه شده است.</p>' +
        '<h3>۱. آشنایی با محیط برنامه</h3>' +
        '<ul>' +
          '<li><b>کتابخانه حرکت‌ها:</b> از پنل کناری، حرکت موردنظر را انتخاب کنید. کادر جست‌وجو برای یافتن حرکت بر اساس نام و فیلتر دسته‌بندی برای محدود کردن فهرست به گروه‌هایی مانند گرفتن، کار با اشیا، لمس، اشاره‌ها، مهارت انگشتان و صخره‌نوردی در نظر گرفته شده است. در نمایشگرهای کوچک، با دکمه فهرست حرکت‌ها پنل را باز کنید.</li>' +
          '<li><b>نمای سه‌بعدی:</b> مدل دست و حرکت انتخاب‌شده در بخش مرکزی نمایش داده می‌شود. در حرکت‌های پشتیبانی‌شده می‌توانید دست چپ، دست راست یا هر دو دست را مشاهده کنید.</li>' +
          '<li><b>عنوان و توضیحات:</b> بالای نمای سه‌بعدی، نام حرکت، گروه و توضیح کوتاه آن نمایش داده می‌شود.</li>' +
          '<li><b>گزینه‌های نمایش:</b> گزینه «شیء» نمایش شیء مرتبط با حرکت را روشن یا خاموش می‌کند. گزینه «حرکت مچ» نمایش لایه حرکتی مچ را کنترل می‌کند. در صورت بارگذاری ریگ سفارشی، گزینه «ریگ من» برای مشاهده آن در دسترس خواهد بود.</li>' +
        '</ul>' +
        '<h3>۲. پخش و کنترل زمان‌بندی</h3>' +
        '<ul>' +
          '<li>دکمه پخش/مکث، اجرای انیمیشن را کنترل می‌کند.</li>' +
          '<li>دکمه‌های فریم قبلی و بعدی، حرکت را فریم‌به‌فریم بررسی می‌کنند.</li>' +
          '<li>با کشیدن نشانگر روی نوار زمان، به فریم دلخواه بروید. نشانگرهای بالای نوار، رویدادهای مهم حرکت را مشخص می‌کنند؛ با انتخاب هر نشانگر به همان فریم منتقل می‌شوید. در عرض کم صفحه، فهرست رویدادها به‌صورت منوی جمع‌شونده نمایش داده می‌شود.</li>' +
          '<li>سرعت پخش را می‌توانید روی ۰٫۲۵×، ۰٫۵× یا ۱× تنظیم کنید. دکمه تکرار، اجرای پیوسته حرکت را فعال یا غیرفعال می‌کند.</li>' +
          '<li>عدد فریم جاری و زمان متناظر آن در کنار کنترل‌های پخش دیده می‌شود. نرخ انیمیشن مرجع ۶۰ فریم بر ثانیه است.</li>' +
        '</ul>' +
        '<h3>۳. کنترل دوربین سه‌بعدی</h3>' +
        '<ul>' +
          '<li>با کشیدن نشانگر ماوس روی مدل، زاویه دید را بچرخانید.</li>' +
          '<li>با نگه‌داشتن Shift و کشیدن ماوس، نمای دوربین را جابه‌جا کنید.</li>' +
          '<li>با چرخ ماوس یا حرکت دو انگشت روی صفحه لمسی، بزرگ‌نمایی یا کوچک‌نمایی کنید.</li>' +
          '<li>از گزینه‌های «کف دست»، «پشت دست» و «نمای جانبی» برای انتخاب زاویه‌های آماده استفاده کنید. دکمه بازنشانی، دوربین را به نمای پیش‌فرض برمی‌گرداند و دکمه تمام‌صفحه، فضای نمایش را گسترش می‌دهد.</li>' +
        '</ul>' +
        '<h3>۴. تنظیم ریگ و خروجی گرفتن</h3>' +
        '<ul>' +
          '<li><b>تنظیم ریگ:</b> با انتخاب فایل کاراکتر سه‌بعدی با قالب GLB می‌توانید حرکت‌های دست را روی اسکلت‌بندی مدل خود اعمال کنید. در صورت نیاز، فایل JSON نگاشت استخوان‌ها را نیز وارد کنید. گزینه‌های تنظیم بر اساس ضخامت انگشتان و حفظ خمیدگی اولیه مدل مقصد در همین پنجره قرار دارند. ریگ سفارشی باید ساختار استخوان‌بندی سازگار با مچ و بندهای انگشتان داشته باشد.</li>' +
          '<li><b>خروجی کلیپ:</b> حرکت و دست موردنظر را انتخاب کنید، سپس اسکلت مقصد و قالب خروجی را تعیین کنید. بسته به انتخاب شما، خروجی می‌تواند GLB تعامل کامل، فایل GLB حرکت انگشتان، JSON چرخش‌ها و زمان‌بندی، مجموعه حرکت‌ها یا فهرست کاتالوگ باشد. گزینه افزودن حرکت مچ نیز برای قالب‌های پشتیبانی‌شده ارائه می‌شود.</li>' +
          '<li>پردازش و آماده‌سازی خروجی در مرورگر و روی دستگاه شما انجام می‌شود و فایل نهایی با دکمه دانلود دریافت خواهد شد.</li>' +
        '</ul>' +
        '<h3>۵. خروجی ویدئویی و تصویر متحرک</h3>' +
        '<ul>' +
          '<li>با دکمه «انیمیشن» از حرکت انتخاب‌شده یک دور کامل ضبط کنید. حالت انتخاب دست و زاویه دوربین فعلی حفظ می‌شود.</li>' +
          '<li>در قالب WebM می‌توانید نرخ ۱۵، ۲۴، ۳۰ یا ۶۰ فریم بر ثانیه و عرض خروجی را انتخاب کنید. GIF با نرخ حدود ۱۴ فریم بر ثانیه، عرض ۶۴۰ پیکسل و حداکثر زمان ۱۰ ثانیه ساخته می‌شود.</li>' +
          '<li>برای پایان زودتر ضبط، دکمه «پایان ضبط» را در سربرگ بزنید. پس از پایان، موقعیت قبلی پخش، سرعت و وضعیت تکرار بازگردانده می‌شوند.</li>' +
        '</ul>' +
        '<h3>۶. کلیدهای میان‌بر</h3>' +
        '<ul>' +
          '<li><kbd>Space</kbd> پخش یا مکث انیمیشن</li>' +
          '<li><kbd>←</kbd> و <kbd>→</kbd> رفتن به فریم قبلی و بعدی</li>' +
          '<li><kbd>Home</kbd> رفتن به فریم اول و <kbd>End</kbd> رفتن به فریم آخر</li>' +
          '<li>هنگامی که نمای سه‌بعدی فوکوس دارد: کلیدهای جهت‌نما برای چرخش دوربین، <kbd>Shift</kbd> همراه جهت‌نما برای جابه‌جایی، کلیدهای <kbd>+</kbd> و <kbd>-</kbd> برای بزرگ‌نمایی و <kbd>R</kbd> برای بازنشانی نما</li>' +
        '</ul>' +
        '<h3>۶. درباره این وب‌سایت</h3>' +
        '<p>این وب‌سایت نسخه فارسی پروژه Handcraft است که در نشانی GitHub Pages معمار الکترونیک صنعت میزبانی می‌شود. مدل سه‌بعدی و فایل‌های برنامه پس از بارگذاری در مرورگر اجرا می‌شوند. برای بهترین تجربه، از نسخه به‌روز Firefox، Chrome یا Edge با پشتیبانی فعال WebGL 2 استفاده کنید. بارگذاری نخست مدل ممکن است با توجه به سرعت اینترنت و توان دستگاه کمی زمان ببرد؛ پس از دریافت، مرورگر می‌تواند فایل مدل را برای مراجعه‌های بعدی در حافظه نهان نگه دارد.</p>' +
        '<p class="guide-note">این نسخه، بازنشر و بومی‌سازی رابط کاربری پروژه متن‌باز Handcraft است و وابستگی یا تأیید رسمی از سوی توسعه‌دهنده اصلی را القا نمی‌کند. برای مشاهده کد و تاریخچه تغییرات، از پیوند GitHub در سربرگ سایت استفاده کنید.</p>' +
      '</div>'
    )
    activeInfoDialog = 'help'
  }
  click('help', showHelp)
  function showAbout() { if (english) { modal('About MES', '<div class="about-content" dir="ltr"><div class="mes-dialog-brand" dir="ltr"><img src="__MES_LOGO__" alt="MES logo"><div><div class="mes-brand-fa">Memar Electronic Sanat</div><div class="mes-brand-en">MEMAR ELECTRONIC SANAT (MES)</div><div class="mes-brand-slogan">Your partner in designing and building reliable circuits</div></div></div><p class="about-slogan">Your partner in designing and building reliable circuits</p><p>Design and development of electronic circuits, PCBs, embedded systems, robotics, and microcontroller configuration tools.</p><h3>Contact</h3><div class="contact-list"><a href="https://github.com/MEMAR-ELECTRONIC-SANAT" target="_blank" rel="noopener noreferrer"><b>GitHub:</b><span>github.com/MEMAR-ELECTRONIC-SANAT</span></a><a href="https://www.instagram.com/Memar.Electronic" target="_blank" rel="noopener noreferrer"><b>Instagram:</b><span>instagram.com/Memar.Electronic</span></a><a href="https://t.me/Memar_Electronic" target="_blank" rel="noopener noreferrer"><b>Telegram:</b><span>t.me/Memar_Electronic</span></a><a href="mailto:Memari.h@gmail.com"><b>Email:</b><span>Memari.h@gmail.com</span></a></div></div>'); activeInfoDialog = 'about'; return } 
    modal(
      'درباره ما',
      '<div class="about-content" dir="rtl">' + '<div class="mes-dialog-brand"><img src="__MES_LOGO__" alt="لوگوی MES"><div><div class="mes-brand-fa">معمار الکترونیک صنعت</div><div class="mes-brand-en">MEMAR ELECTRONIC SANAT (MES)</div><div class="mes-brand-slogan">همراه شما در مسیر طراحی و ساخت مدارهای مطمئن</div></div></div>' +
        '<p>طراحی و توسعه مدارهای الکترونیکی، PCB، سیستم‌های embedded و روباتیک و ابزارهای پیکربندی میکروکنترلر.</p>' +
        '<h3>راه‌های ارتباطی</h3>' +
        '<div class="contact-list">' +
          '<a href="https://github.com/MEMAR-ELECTRONIC-SANAT" target="_blank" rel="noopener noreferrer"><b>گیت‌هاب:</b><span>github.com/MEMAR-ELECTRONIC-SANAT</span></a>' +
          '<a href="https://www.instagram.com/Memar.Electronic" target="_blank" rel="noopener noreferrer"><b>صفحه اینستاگرام:</b><span>instagram.com/Memar.Electronic</span></a>' +
          '<a href="https://t.me/Memar_Electronic" target="_blank" rel="noopener noreferrer"><b>کانال تلگرام:</b><span>t.me/Memar_Electronic</span></a>' +
          '<a href="https://t.me/Memar_Electronic" target="_blank" rel="noopener noreferrer"><b>شناسه تلگرام:</b><span dir="ltr">@Memar_Electronic</span></a>' +
          '<a href="mailto:Memari.h@gmail.com"><b>ایمیل:</b><span dir="ltr">Memari.h@gmail.com</span></a>' +
        '</div>' +
      '</div>'
    )
    activeInfoDialog = 'about'
  }
  click('about', showAbout)
  setupImports(play, choose)
  const pointers = new Map()
  function scaleبزرگ‌نمایی(d) {
    zoom = clamp(zoom * d, 0.26, 2.8)
    show()
  }
  function adjust(open) {
    by('adjust').hidden = !open
    by('camera').setAttribute('aria-expanded', String(open))
    if (!open && by('adjust').contains(document.activeElement)) by('camera').focus()
  }
  click('camera', () => {
    adjust(by('adjust').hidden)
    if (!by('adjust').hidden) by('palm').focus()
  })
  click('finish', () => adjust(false))
  on(document, 'click', (e) => {
    if (!by('adjust').hidden && !e.target.closest('#adjust,#camera')) adjust(false)
  })
  on(by('adjust'), 'focusout', (e) => {
    if (e.relatedTarget && !e.relatedTarget.closest('#adjust,#camera')) adjust(false)
  })
  const delta = { left: [-1, 0], up: [0, 1], down: [0, -1], right: [1, 0] }
  function move(type, dir) {
    const [dx, dy] = delta[dir] || [0, 0]
    if (type === 'Zoom' || type === 'بزرگ‌نمایی') scaleبزرگ‌نمایی(dir === 'in' ? 0.84 : 1 / 0.84)
    else if (type === 'Pan' || type === 'جابه‌جایی')
      pan.add(
        v(-dx, dy, 0)
          .multiplyScalar(0.068 * look.span * zoom)
          .applyQuaternion(stage.camera.quaternion)
      )
    else {
      look.azimuth += dx * 0.197
      look.pitch = clamp(look.pitch + 0.17 * dy, -1.558, 1.558)
    }
    show()
  }
  for (const type of ['Rotate', 'Pan', 'Zoom']) {
    const row = by('move').appendChild(document.createElement('div'))
    row.appendChild(document.createElement('span')).textContent = type
    for (const dir of type === 'بزرگ‌نمایی' ? ['out', 'in'] : Object.keys(delta)) {
      const b = row.appendChild(document.createElement('button'))
      b.innerHTML = icon('turn' + dir)
      b.setAttribute('aria-label', type + ' ' + dir)
      b.title = type + ' ' + dir
      b.onclick = () => move(type, dir)
    }
  }
  const gap = () => {
    const a = [...pointers.values()]
    return a.length === 2 ? a[0].distanceTo(a[1]) : 0
  }
  on(canvas, 'wheel', (e) => {
    e.preventDefault()
    scaleبزرگ‌نمایی(Math.exp(e.deltaY * 0.00113))
  })
  on(canvas, 'pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
    canvas.classList.add('busy')
  })
  on(canvas, 'pointermove', (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const dist = gap(),
      dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.set(e.clientX, e.clientY)
    if (pointers.size > 1) {
      if (dist > 1 && gap() > 1) scaleبزرگ‌نمایی(dist / gap())
      return
    }
    if (e.shiftKey || e.buttons === 2 || e.buttons === 4) {
      const scale = (look.span * zoom) / Math.min(1.45 * canvas.clientHeight, canvas.clientWidth)
      pan.add(v(-dx * scale, dy * scale, 0).applyQuaternion(stage.camera.quaternion))
    } else {
      look.azimuth -= dx * 0.0081
      look.pitch = clamp(look.pitch + dy * 0.0078, -1.558, 1.558)
    }
    show()
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(canvas, type, (e) => {
      pointers.delete(e.pointerId)
      if (!pointers.size) canvas.classList.remove('busy')
    })
  on(canvas, 'contextmenu', (e) => e.preventDefault())
  on(canvas, 'dblclick', reset)
  on(document, 'keydown', (e) => {
    if (win.open || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Escape') {
      drawer(false)
      adjust(false)
      return
    }
    if (!by('scrim').hidden) {
      if (e.key === 'Tab') {
        const last = results.querySelector('button:last-of-type') || by('category')
        if (e.shiftKey && e.target === by('dismiss')) {
          e.preventDefault()
          last.focus()
        }
        if (!e.shiftKey && e.target === last) {
          e.preventDefault()
          by('dismiss').focus()
        }
      }
      return
    }
    if (e.target.matches('input,[role=combobox],textarea')) return
    if (e.code === 'Space' && e.target.closest('button,a')) return
    if (e.target === canvas) {
      const dir = e.code.replace('Arrow', '').toLowerCase()
      if (Object.hasOwn(delta, dir)) {
        move(e.shiftKey ? 'Pan' : 'Rotate', dir)
        e.preventDefault()
        return
      }
      if (['+', '=', '-'].includes(e.key)) {
        move('Zoom', e.key === '-' ? 'out' : 'in')
        e.preventDefault()
        return
      }
      if (e.code === 'KeyR') {
        reset()
        return
      }
    }
    const act = {
      Space: () => by('play').click(),
      ArrowLeft: () => seek(Math.ceil(x.frame - 0.001) - 1),
      ArrowRight: () => seek(floor(x.frame + 0.001) + 1),
      Home: () => seek(0),
      End: () => seek(m.frames - 1)
    }
    if (act[e.code]) {
      act[e.code]()
      e.preventDefault()
    }
  })
  on(document, 'visibilitychange', () => {
    last = 0
  })
  function resize() {
    const { clientWidth: w, clientHeight: h } = port
    if (!w || !h) return
    const px = min(devicePixelRatio || 1, 2, Math.sqrt(2900000 / (w * h)))
    stage.resize(round(w * px), round(h * px))
    positionLabels()
    show()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(port)
  function draw() {
    play.apply()
    finish()
    const focus = v(...play.focus()).add(pan)
    const k = port.clientWidth
    const size = look.span * zoom * (k < 620 ? (pairable(m) && x.pair ? 1.1 : 0.95) : k < 925 ? 1.13 : 1.065)
    const f = stage.camera.aspect
    const off = k < 620 ? 0.017 : k < 925 ? 0.083 : 0.056
    const axis = v(
      Math.sin(look.azimuth) * Math.cos(look.pitch),
      Math.sin(look.pitch),
      Math.cos(look.azimuth) * Math.cos(look.pitch)
    )
    const up = v()
      .crossVectors(axis, v().crossVectors(v(0, 1, 0), axis))
      .normalize()
      .applyAxisAngle(axis, -look.roll)
    const horizontal = new T.Vector3().crossVectors(up, axis).normalize()
    focus.addScaledVector(horizontal, -size * (k >= 680 && (!pairable(m) || !x.pair) ? 0.052 : 0))
    focus.addScaledVector(up, (size * off) / min(1.45, f))
    stage.frame({ ...look, span: size, focus: focus.toArray() })
    by('time').value = x.frame
    by('timebar').style.setProperty('--at', (100 * x.frame) / (m.frames - 1) + '%')
    const key = round(x.frame)
    by('stamp').innerHTML = (english ? 'Frame ' : 'فریم ') + key + ' <span>/ ' + (m.frames - 1) + '</span>'
    by('time').setAttribute('aria-valuetext', (english ? 'Frame ' : 'فریم ') + key + (english ? ' of ' : ' از ') + (m.frames - 1))
    by('prev').setAttribute('aria-disabled', String(key === 0))
    by('next').setAttribute('aria-disabled', String(key === m.frames - 1))
    const eventIndex = m.events.findLastIndex((e) => e.frame <= key)
    const active = m.events[eventIndex]
    jumps.sync(eventIndex)
    for (const b of by('markers').children)
      b.setAttribute('aria-current', String(Number(b.dataset.f) === active?.frame))
    dirty = false
  }
  function tick(now) {
    if (playing && !win.open && !document.hidden && events.getAttribute('aria-expanded') !== 'true' && !(recording?.kind === 'gif' && recording.holdFramesRemaining > 0)) {
      if (last) {
        x.frame += min((now - last) * 0.06, 5) * rate
        show()
      }
      if (x.frame > m.frames - 1) {
        if (loop && m.entry === m.exit) x.frame %= m.frames - 1
        else {
          x.frame = m.frames - 1
          run(false)
          if (recording) finishAnimationCapture()
        }
      }
    }
    last = now
    if (dirty) draw()
    if (recording && recording.kind === 'gif' && now - recording.lastFrame >= 1000 / 14) {
      if (recording.holdFramesRemaining > 0 && recording.holdFrame) {
        recording.frames.push(recording.holdFrame)
        recording.holdFramesRemaining--
      } else {
        recording.context.drawImage(canvas, 0, 0, recording.width, recording.height)
        const eventShown = recording.includeOverlay && paintGifOverlay(recording, x.frame)
        const frameData = recording.context.getImageData(0, 0, recording.width, recording.height).data
        recording.frames.push(frameData)
        recording.motionFrames++
        if (eventShown) {
          recording.holdFrame = frameData
          recording.holdFramesRemaining = 6
        } else recording.holdFrame = null
      }
      recording.lastFrame = now
      if (recording.motionFrames >= 140) finishAnimationCapture(english ? 'GIF reached its 10-second motion limit.' : 'ضبط حرکت GIF به محدودیت ۱۰ ثانیه رسید.')
    }
    requestAnimationFrame(tick)
  }
  speeds(1)
  const id = location.hash.substring(1)
  choose(play.lookup.has(id) ? id : 'Loop')
  applyLanguage()
  buttons.get(x.id)?.scrollIntoView({ block: 'nearest' })
  run(false)
  resize()
  draw()
  requestAnimationFrame(tick)
  by('fit').disabled = false
  by('export').disabled = false
  by('animation').disabled = false
  document.body.dataset.ready = 'true'
}
