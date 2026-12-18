import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const build = await rolldown({ input: 'preview/ui.js', platform: 'browser' })
const {
  output: [out]
} = await build.generate({
  format: 'iife',
  name: 'Handcraft',
  minify: true,
  comments: { legal: false },
  codeSplitting: false
})
await build.close()
const read = (p) => fs.readFileSync('preview/' + p, 'utf8')
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('art.svg')).toString('base64')
const mesLogo = 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20210%22%3E%3Crect%20width%3D%22240%22%20height%3D%22210%22%20rx%3D%2214%22%20fill%3D%22%2307172c%22%2F%3E%3Cpath%20d%3D%22M22%2018h196v174H22z%22%20fill%3D%22none%22%20stroke%3D%22%23168be8%22%20stroke-width%3D%225%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%2329b6ef%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M35%2042h32v30h28v-18h24v34h25v-20h35v24h25%22%2F%3E%3Cpath%20d%3D%22M35%20158h36v-28h29v26h34v-34h32v24h29%22%2F%3E%3Cpath%20d%3D%22M49%2042v116M95%2072v58M124%2088v34M155%2068v54M190%2092v58%22%2F%3E%3C%2Fg%3E%3Crect%20x%3D%2283%22%20y%3D%2280%22%20width%3D%2272%22%20height%3D%2256%22%20rx%3D%227%22%20fill%3D%22%230b2b4d%22%20stroke%3D%22%2329b6ef%22%20stroke-width%3D%224%22%2F%3E%3Ctext%20x%3D%22120%22%20y%3D%22119%22%20font-family%3D%22Arial%2Csans-serif%22%20font-size%3D%2229%22%20font-weight%3D%22bold%22%20text-anchor%3D%22middle%22%20fill%3D%22%2329b6ef%22%3EMES%3C%2Ftext%3E%3Ctext%20x%3D%22120%22%20y%3D%22177%22%20font-family%3D%22Arial%2Csans-serif%22%20font-size%3D%2212%22%20font-weight%3D%22bold%22%20text-anchor%3D%22middle%22%20fill%3D%22%236ecbff%22%3EMEMAR%20ELECTRONIC%20SANAT%3C%2Ftext%3E%3C%2Fsvg%3E'
const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#171a20">
<meta name="description" content="۶۴ حرکت مستقل دست را به‌صورت سه‌بعدی مشاهده کنید، با ریگ خود تطبیق دهید و خروجی بگیرید.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src blob:">
<link rel="canonical" href="https://memar-electronic-sanat.github.io/MES-Handcraft-FA/">
<link rel="icon" href="./favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="./favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="./apple-touch-icon.png" sizes="180x180">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Handcraft">
<meta property="og:title" content="هندکرفت | کتابخانه انیمیشن دست - MES">
<meta property="og:description" content="Explore 64 hand animations in 3D. Fit your rig and export finger and wrist motion.">
<meta property="og:image" content="https://kevintngo.github.io/handcraft/cover.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1800">
<meta property="og:image:height" content="945">
<meta property="og:image:alt" content="A porcelain hand with flexible graphite joints curls around a bronze ring.">
<meta property="og:url" content="https://kevintngo.github.io/handcraft/">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Handcraft · Hand animation library">
<meta name="twitter:description" content="Explore 64 hand animations in 3D. Fit your rig and export finger and wrist motion.">
<meta name="twitter:image" content="https://kevintngo.github.io/handcraft/cover.jpg">
<meta name="twitter:image:alt" content="A porcelain hand with flexible graphite joints curls around a bronze ring.">
<title>هندکرفت | کتابخانه انیمیشن دست - MES</title>
<style>${read('theme.css')}</style>
</head>
<body>
${read('body.html').replaceAll('__ICON__', icon).replaceAll('__MES_LOGO__', mesLogo)}
<template id="credits">${fs.readFileSync('LICENSE', 'utf8')}
${fs.readFileSync('NOTICE', 'utf8')}</template>
<noscript>برای مشاهده انیمیشن‌های دست، JavaScript را در مرورگر فعال کنید.</noscript>
<script>${out.code.replace(/<\/script/gi, '<\\/script')}</script>
<script>
(async()=>{
  const message=document.getElementById('message')
  const show=(text)=>{message.hidden=false;message.textContent=text}
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),90000)
  try {
    show('در حال دریافت مدل سه‌بعدی دست‌ها… ۰٪')
    const url=new URL('./hands.glb',document.baseURI)
    const response=await fetch(url,{cache:'no-cache',signal:controller.signal})
    if(!response.ok) throw new Error('دریافت مدل سه‌بعدی ناموفق بود (HTTP '+response.status+'). نشانی: '+url.href)
    const total=Number(response.headers.get('content-length'))||0
    let received=0
    const chunks=[]
    if(response.body&&response.body.getReader){
      const reader=response.body.getReader()
      while(true){
        const {done,value}=await reader.read()
        if(done)break
        chunks.push(value);received+=value.length
        show('در حال دریافت مدل سه‌بعدی دست‌ها… '+(total?Math.min(99,Math.floor(received*100/total)):'')+'٪')
      }
      const bytes=new Uint8Array(received)
      let offset=0
      for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
      show('مدل دریافت شد؛ در حال راه‌اندازی صحنه سه‌بعدی…')
      await Handcraft.boot(bytes)
    }else{
      const bytes=new Uint8Array(await response.arrayBuffer())
      show('مدل دریافت شد؛ در حال راه‌اندازی صحنه سه‌بعدی…')
      await Handcraft.boot(bytes)
    }
    message.hidden=true
  } catch(e) {
    console.error('Handcraft startup failed:',e)
    show(e.name==='AbortError'
      ? 'دریافت مدل سه‌بعدی بیش از ۹۰ ثانیه طول کشید. اتصال اینترنت را بررسی و صفحه را با Ctrl+F5 تازه‌سازی کنید.'
      : 'راه‌اندازی پیش‌نمایش سه‌بعدی ناموفق بود: '+e.message)
  } finally {clearTimeout(timeout)}
})()
</script>
</body>
</html>`
const dest = 'dist/index.html'
fs.mkdirSync('dist', { recursive: true })
for (const file of ['cover.jpg', 'favicon.ico', 'apple-touch-icon.png'])
  fs.copyFileSync('preview/' + file, 'dist/' + file)
fs.copyFileSync('preview/art.svg', 'dist/favicon.svg')
fs.copyFileSync('library/hands.glb', 'dist/hands.glb')
fs.writeFileSync(dest, html)
console.log(dest, (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB')
