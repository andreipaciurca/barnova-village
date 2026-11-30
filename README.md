# Bârnova Village - Experiență Civică Modernă

![Live Demo](https://img.shields.io/badge/demo-online-brightgreen.svg)
[![barnova.vercel.app](https://img.shields.io/badge/site-barnova.vercel.app-blue.svg)](https://barnova.vercel.app/)
![Build Status](https://github.com/andreipaciurca/barnova-village/actions/workflows/ci.yml/badge.svg)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwind-css)
![Supabase](https://img.shields.io/badge/Supabase-Backend-emerald?logo=supabase)

Un portal digital modern, rapid și transparent pentru comunitatea din Bârnova. Acest proiect transformă site-ul tradițional al comunei într-o experiență de înaltă performanță folosind **Next.js 15**, **Supabase** și **Tailwind CSS**.

---

### ⚠️ Proiect Demo & Public API
**Acest site este un proiect demonstrativ și nu este afiliat cu Primăria Bârnova sau Consiliul Județean Iași. Datele sunt preluate din surse publice și API-uri guvernamentale în scop educativ.**

Inspirat de **demoanaf.ro**, punem la dispoziție următoarele endpoint-uri publice:
- **Leadership**: `GET /api/v1/leadership` (Primar, Consiliu Local)
- **Postări**: `GET /api/v1/posts` (Știri agregate)
- **Statistici**: `GET /api/v1/stats` (Indicatori simpli)
- **Sănătate**: `GET /api/health` (Monitorizare sistem)

---

### 🚀 Caracteristici Cheie
- **UI/UX Modern**: Design curat, receptiv, optimizat pentru mobil și desktop.
- **Date Automatizate**: Scraping trimestrial pentru informații despre conducerea locală și departamente.
- **Integritate Electorală**: Sincronizare în timp real cu rezultatele oficiale BEC/AEP.
- **Admin Dashboard**: Portal securizat (Magic Link) pentru gestionarea știrilor și anunțurilor.
- **Transparență Digitală**: Integrare directă cu surse de date deschise precum `data.gov.ro`.
- **Sănătate Sistem**: Dashboard de diagnoză în timp real la `/health`.

---

### 🛠️ Tehnologii Utilizate
- **Frontend**: Next.js 16 (App Router, Turbopack)
- **Styling**: Tailwind CSS & Lucide Icons
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **Deployment**: Vercel (Hobby Tier)
- **Automatizare**: GitHub Actions (Sync trimestrial)
- **Testing**: Vitest & Playwright

---

### 📈 Monitorizare și Diagnoză
Menținem o disponibilitate ridicată printr-un dashboard public:
- **Pagina de Status**: [barnova.vercel.app/health](https://barnova.vercel.app/health)
- **Status API**: [barnova.vercel.app/api/health](https://barnova.vercel.app/api/health)

---

### 📖 Documentație Detaliată
Pentru instrucțiuni de instalare și configurare, consultați:
- [**Documentație în Română**](README.ro.md)

---

### 🤝 Misiune Civică
Acest proiect este construit pentru a oferi cetățenilor acces ușor la informații locale, promovând transparența și eficiența digitală în sectorul public.

---
*Creat pentru o comunitate mai bună.*


---

### 🎨 Design și arhitectură
- Pagina principală este un singur scroll continuu: o linie în stânga se umple pe măsură ce derulați, iar lumina de fundal trece de la albastru la verde și galben. Stilurile sunt în `src/app/home.css`, scrise în CSS simplu, fără JavaScript de animație. Efectele de scroll folosesc `animation-timeline` și respectă `prefers-reduced-motion`.
- Pagina `/` este prerenderată și reîmprospătată la 5 minute (`revalidate = 300`). Datele publice se citesc cu un client Supabase fără cookie-uri (`src/lib/public-data.ts`).
- Textele din feed-ul RSS sunt tratate ca nesigure: se afișează doar ca text simplu și doar linkuri `http(s)`.
- Doar utilizatorii autentificați pot schimba setările site-ului (`POST /api/v1/settings` returnează 401 altfel). Comutatorul pentru modul sarcastic apare doar după autentificare.
- Imaginea principală (`public/hero.webp`) se generează cu `node scripts/hero.mjs <imagine>`.
- Dependențele se actualizează săptămânal prin Dependabot, iar pull request-urile non-majore se îmbină automat doar după ce job-ul `verify` trece.
