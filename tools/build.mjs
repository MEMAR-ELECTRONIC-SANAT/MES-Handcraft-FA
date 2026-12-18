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
${read('body.html').replaceAll('__ICON__', icon)}
<template id="credits">${fs.readFileSync('LICENSE', 'utf8')}
${fs.readFileSync('NOTICE', 'utf8')}</template>
<noscript>برای مشاهده انیمیشن‌های دست، JavaScript را در مرورگر فعال کنید.</noscript>
<script>${out.code.replace(/<\/script/gi, '<\\/script').replaceAll('__MES_LOGO__', './MES_Animated_Logo_800x726.webp')}</script>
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
fs.copyFileSync('preview/MES_Animated_Logo_800x726.webp', 'dist/MES_Animated_Logo_800x726.webp')
fs.writeFileSync(dest, html)
console.log(dest, (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB')
