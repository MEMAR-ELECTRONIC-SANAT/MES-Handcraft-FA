<!-- MES Handcraft FA | Persian + English -->
<div dir="rtl" align="right">

![MES Divider](Images/GitHub-Assets/MES-Divider.svg)

<p align="center">
  <img src="Images/GitHub-Assets/MES-Hero-Banner.svg" alt="معمار الکترونیک صنعت — MES" width="100%">
</p>

# کتابخانه انیمیشن دست | MES-Handcraft-FA

**۶۴ حرکت انیمیشنی برای هر دو دست، با نرخ ۶۰ فریم بر ثانیه**

نسخه فارسی پروژه Handcraft؛ مجموعه‌ای از انیمیشن‌های آماده و قابل استفاده مجدد برای دست‌های سه‌بعدی، همراه با ابزار پیش‌نمایش و خروجی‌گیری در مرورگر و منابع سازگار با Blender، glTF و Unreal Engine 5.9.

> این مخزن، Fork و نسخه فارسی‌سازی‌شده پروژه اصلی است. کد و دارایی‌های پروژه اصلی متعلق به نویسنده آن هستند؛ تغییرات و ترجمه فارسی توسط MES ارائه می‌شوند.

</div>

<p align="center">
  <a href="https://memar-electronic-sanat.github.io/MES-Handcraft-FA/">🌐 مشاهده نسخه فارسی وب‌سایت</a> ·
  <a href="https://github.com/MEMAR-ELECTRONIC-SANAT/MES-Handcraft-FA">مخزن MES</a> ·
  <a href="https://kevintngo.github.io/handcraft/">نسخه اصلی</a>
</p>

![MES Status](Images/GitHub-Assets/MES-Status-Strip.svg)

## معرفی پروژه

Handcraft شامل ۶۴ حرکت دست در نرخ ۶۰ فریم بر ثانیه است. هر حرکت قابلیت استفاده برای دست چپ یا راست را دارد. این مجموعه برای نمونه‌سازی، انیمیشن‌سازی، تعامل با اشیا و استفاده در پروژه‌های سه‌بعدی طراحی شده است.

## قابلیت‌ها

- پیش‌نمایش تعاملی حرکات دست در مرورگر
- خروجی‌گیری از کلیپ‌ها و تعاملات کامل، از جمله فایل GLB
- انیمیشن‌های تک‌دست و دودست
- داده‌ها و مسیرهای قابل ویرایش برای انگشتان و مچ
- منابع و نمونه‌های ویژه Blender، glTF و Unreal Engine
- ابزارهای Retargeting برای تطبیق حرکت با ریگ‌های مختلف

## شروع سریع

1. وب‌سایت فارسی را باز کنید و حرکت مورد نظر را در پیش‌نمایش انتخاب کنید.
2. سمت دست و نوع لایه یا تعامل را مشخص کنید.
3. خروجی مناسب پروژه خود را انتخاب و در نرم‌افزار مقصد وارد کنید.
4. در صورت استفاده از ریگ اختصاصی، اندازه دست، ابعاد شیء و محل تماس را بررسی و حرکت را متناسب‌سازی کنید.

## منابع بر اساس نرم‌افزار

| محیط | مسیر / راهنما |
|---|---|
| Blender | [`blender/`](blender/) |
| glTF و فایل‌های سه‌بعدی | [`library/`](library/) |
| Unreal Engine 5.9 | [`unreal/`](unreal/) |
| پیش‌نمایش وب | [`preview/`](preview/) |
| تطبیق ریگ و حرکت | [`retarget/`](retarget/) |
| نمونه‌ها | [`examples/`](examples/) |
| ابزارها | [`tools/`](tools/) |
| آزمون‌ها | [`tests/`](tests/) |

## ساختار مخزن

```text
MES-Handcraft-FA/
├── .github/workflows/   # گردش‌کارهای GitHub Actions
├── blender/             # فایل‌ها و راهنمای Blender
├── examples/             # نمونه‌های استفاده و گردش‌کار
├── library/              # داده‌ها، مدل‌ها و کاتالوگ انیمیشن
├── preview/              # رابط و منابع پیش‌نمایش
├── retarget/             # ابزارها و داده‌های تطبیق حرکت با ریگ
├── tests/                # آزمون‌ها و بررسی صحت داده‌ها
├── tools/                # ابزارهای کمکی و اسکریپت‌ها
├── unreal/               # افزونه و راهنمای Unreal Engine
├── Images/               # دارایی‌های گرافیکی MES برای مستندات
├── LICENSE               # مجوز پروژه اصلی (MIT)
├── NOTICE                # اطلاعیه‌های حقوق نشر و مجوزهای وابستگی
└── README.md             # معرفی فارسی و انگلیسی
```

## انتساب و مجوز

این پروژه بر پایه [Handcraft اثر Kevin Ngo](https://github.com/kevintngo/handcraft) ساخته شده است. نسخه اصلی شامل ۶۴ انیمیشن دست با نرخ ۶۰ فریم بر ثانیه و منابع پیش‌نمایش وب، Blender، glTF و Unreal Engine است.

- پروژه اصلی: [kevintngo/handcraft](https://github.com/kevintngo/handcraft)
- نسخه اصلی آنلاین: [kevintngo.github.io/handcraft](https://kevintngo.github.io/handcraft/)
- مجوز: [MIT](LICENSE)
- اطلاعیه‌ها: [NOTICE](NOTICE)

متن مجوز و اطلاعیه‌های حقوق نشر پروژه اصلی و اجزای ثالث باید همراه نسخه‌های بازتوزیع‌شده حفظ شوند. ترجمه و مستندات فارسی توسط **معمار الکترونیک صنعت (MES)** تهیه و نگهداری می‌شوند. این نسخه وابسته یا مورد تأیید رسمی نویسنده اصلی نیست، مگر آنکه جداگانه اعلام شود.

## تهیه و تدوین

**معمار الکترونیک صنعت | MEMAR ELECTRONIC SANAT (MES)**  
همراه شما در مسیر طراحی و ساخت مدارهای مطمئن

- GitHub: https://github.com/MEMAR-ELECTRONIC-SANAT
- Telegram: https://t.me/Memar_Electronic
- Instagram: https://www.instagram.com/Memar.Electronic
- Email: Memari.h@gmail.com

![MES Divider](Images/GitHub-Assets/MES-Divider.svg)

---

<div dir="ltr" align="left">

# Handcraft — Persian Edition | MES-Handcraft-FA

**64 reusable hand animations for both hands at 60 fps.**

MES-Handcraft-FA is the Persian-localized fork of Handcraft, a collection of reusable 3D hand motions with browser preview and export workflows, plus resources for Blender, glTF, and Unreal Engine 5.9.

> This repository is a community fork and Persian localization. Original code and assets remain attributed to their respective authors. Persian translation and MES documentation are maintained by Memar Electronic Sanat.

## Features

- Interactive browser preview
- Export clips and full interactions, including GLB
- Motions usable on either the left or right hand
- Editable finger and wrist animation tracks
- Blender, glTF, and Unreal Engine resources
- Retargeting tools and examples

## Quick Start

1. Open the [Persian web demo](https://memar-electronic-sanat.github.io/MES-Handcraft-FA/).
2. Select a motion and the desired hand or interaction layer.
3. Export the appropriate asset for your workflow.
4. Fit the animation to your character rig and prop dimensions before production use.

## Project Resources

| Resource | Directory |
|---|---|
| Blender assets and guide | [`blender/`](blender/) |
| Animation data and glTF assets | [`library/`](library/) |
| Unreal Engine 5.9 plugin | [`unreal/`](unreal/) |
| Browser preview | [`preview/`](preview/) |
| Retargeting | [`retarget/`](retarget/) |
| Examples | [`examples/`](examples/) |
| Utilities | [`tools/`](tools/) |
| Tests | [`tests/`](tests/) |

## Credits & License

Based on [Handcraft by Kevin Ngo](https://github.com/kevintngo/handcraft). See [MIT LICENSE](LICENSE) and [NOTICE](NOTICE) for copyright and third-party license information. Preserve these notices when redistributing this project.

MES maintains the Persian translation and localization. This fork is not an official project of, nor endorsed by, the original author unless explicitly stated.

## Maintained by

**Memar Electronic Sanat (MES)**  
*With you on the path to designing and building reliable circuits.*

- GitHub: https://github.com/MEMAR-ELECTRONIC-SANAT
- Telegram: https://t.me/Memar_Electronic
- Instagram: https://www.instagram.com/Memar.Electronic
- Email: Memari.h@gmail.com

</div>

<p align="center">
  <img src="Images/GitHub-Assets/MES_Animated_Logo_640x480.svg" alt="MES animated logo" width="280">
</p>
