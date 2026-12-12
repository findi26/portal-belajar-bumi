import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown, ArrowLeft, CheckCircle2, Compass, Gauge, Layers3, Lightbulb,
  MapPin, Presentation, RotateCcw, Sparkles, Thermometer, Volume2, VolumeX, X,
} from 'lucide-react'
import Molie from './Molie'
import { supabase } from '../lib/supabaseClient'
import { sound } from '../lib/sound'
import { catatAktivitas } from '../lib/analytics'

const LAPISAN = [
  {
    id: 'permukaan',
    nama: 'Permukaan Bumi',
    kedalaman: '0 km',
    suhu: '15 °C',
    komposisi: 'Udara, tanah, dan air',
    warna: '#5FB85F',
    partikel: '#D8F3A8',
    cerita: [
      'Halo! Aku Molie, pemandu misimu hari ini. Kita akan turun dari permukaan Bumi sampai ke intinya.',
      'Di bawah kaki kita ada dunia rahasia yang tersusun berlapis-lapis. Pasang sabuk pengaman, lentera sudah menyala. Ayo mulai penyelaman!',
    ],
    fakta: 'Semua kehidupan yang kita lihat berada di lapisan paling tipis, yaitu kerak Bumi.',
    quiz: null,
  },
  {
    id: 'kerak',
    nama: 'Kerak Bumi',
    kedalaman: '0 - 35 km',
    suhu: '15 - 400 °C',
    komposisi: 'Batuan padat, granit, dan basalt',
    warna: '#C68642',
    partikel: '#E8C39E',
    cerita: [
      'Kita baru saja menembus tanah dan batuan. Ini kerak Bumi, lapisan terluar yang keras dan tipis.',
      'Di sini tersimpan fosil, mineral, dan air tanah. Jika Bumi diibaratkan apel, kerak hanyalah kulitnya.',
    ],
    fakta: 'Kerak Bumi terbagi menjadi lempeng-lempeng besar yang bergerak sangat lambat.',
    quiz: {
      nomor: 1,
      tanya: 'Lapisan paling luar Bumi yang kita pijak setiap hari disebut ...',
      pilihan: ['Kerak Bumi', 'Mantel Bumi', 'Inti Luar'],
      jawaban: 0,
      penjelasan: 'Kerak Bumi adalah lapisan terluar tempat kita tinggal, tempat tanah, batuan, dan kehidupan berada.',
    },
  },
  {
    id: 'mantel-atas',
    nama: 'Mantel Atas',
    kedalaman: '35 - 660 km',
    suhu: '500 - 900 °C',
    komposisi: 'Batuan panas semi-padat',
    warna: '#E07A2F',
    partikel: '#FFC17A',
    cerita: [
      'Lentera kita makin terang. Suhu di sini jauh lebih panas, dan batuan mulai bergerak sangat lambat seperti adonan kental.',
      'Arus konveksi di mantel membawa panas dari dalam Bumi. Pergerakan ini ikut menggeser lempeng di kerak.',
    ],
    fakta: 'Arus konveksi mantel adalah salah satu penyebab gempa dan letusan gunung berapi.',
    quiz: {
      nomor: 2,
      tanya: 'Pergerakan material panas di mantel dapat menyebabkan ...',
      pilihan: ['Hujan turun', 'Lempeng Bumi bergerak', 'Awan berubah warna'],
      jawaban: 1,
      penjelasan: 'Arus konveksi mantel menggerakkan lempeng di atasnya. Gerakan lempeng inilah yang memicu gempa dan gunung berapi.',
    },
  },
  {
    id: 'mantel-bawah',
    nama: 'Mantel Bawah',
    kedalaman: '660 - 2.900 km',
    suhu: '900 - 3.700 °C',
    komposisi: 'Batuan padat dan mineral bertekanan tinggi',
    warna: '#B5401C',
    partikel: '#FF9B5E',
    cerita: [
      'Kita sudah melewati mantel atas. Tekanan di sini sangat besar, batuan menjadi lebih padat dan panas.',
      'Meski padat, batuan tetap mengalir dalam waktu yang sangat lama. Perjalanan panas ini bisa memakan jutaan tahun.',
    ],
    fakta: 'Mantel adalah lapisan paling tebal, sekitar 84 persen dari volume Bumi.',
    quiz: {
      nomor: 3,
      tanya: 'Semakin ke dalam, suhu mantel Bumi semakin ...',
      pilihan: ['Dingin', 'Tetap', 'Panas'],
      jawaban: 2,
      penjelasan: 'Panas berasal dari dalam Bumi. Semakin dalam posisinya, suhu batuan semakin tinggi.',
    },
  },
  {
    id: 'inti-luar',
    nama: 'Inti Luar',
    kedalaman: '2.900 - 5.150 km',
    suhu: '3.700 - 4.500 °C',
    komposisi: 'Logam cair, besi dan nikel',
    warna: '#FFB703',
    partikel: '#FFE08A',
    cerita: [
      'Kita tiba di inti luar. Di sini besi dan nikel meleleh dan berputar seperti lautan emas yang berpijar.',
      'Putaran logam cair ini menghasilkan medan magnet Bumi. Medan magnet melindungi kita dari angin Matahari.',
    ],
    fakta: 'Tanpa medan magnet, atmosfer Bumi bisa terkikis oleh angin Matahari.',
    quiz: {
      nomor: 4,
      tanya: 'Inti luar Bumi tersusun dari logam cair dan diperkirakan menghasilkan ...',
      pilihan: ['Medan magnet Bumi', 'Air hujan', 'Angin musim'],
      jawaban: 0,
      penjelasan: 'Logam cair yang berputar di inti luar menghasilkan medan magnet Bumi, pelindung alami planet kita.',
    },
  },
  {
    id: 'inti-dalam',
    nama: 'Inti Dalam',
    kedalaman: '5.150 - 6.371 km',
    suhu: '4.500 - 5.400 °C',
    komposisi: 'Bola logam padat, besi dan nikel',
    warna: '#FFE066',
    partikel: '#FFF3B0',
    cerita: [
      'Inilah inti dalam, bola logam sepanas permukaan Matahari. Tekanannya luar biasa besar.',
      'Meskipun sangat panas, besi di sini tetap padat karena tekanan yang sangat tinggi. Kita sudah sampai di jantung Bumi!',
    ],
    fakta: 'Inti dalam berputar lebih lambat dari permukaan dan ukurannya hampir sebesar Bulan.',
    quiz: {
      nomor: 5,
      tanya: 'Mengapa inti dalam tetap berwujud padat walaupun suhunya sangat tinggi?',
      pilihan: ['Karena tekanan sangat besar', 'Karena banyak air', 'Karena angin dari luar'],
      jawaban: 0,
      penjelasan: 'Tekanan di inti dalam sangat besar sehingga besi tetap padat meskipun suhunya lebih panas dari permukaan Matahari.',
    },
  },
]

const LAPISAN_IDS = LAPISAN.map((lap) => lap.id)
const TOTAL_QUIZ = LAPISAN.filter((lap) => lap.quiz).length

const PARTIKEL = [
  { left: 5, delay: 0, duration: 12, size: 4 },
  { left: 12, delay: 4, duration: 15, size: 3 },
  { left: 19, delay: 2, duration: 11, size: 5 },
  { left: 27, delay: 6, duration: 16, size: 3 },
  { left: 34, delay: 1, duration: 13, size: 4 },
  { left: 41, delay: 8, duration: 17, size: 3 },
  { left: 48, delay: 3, duration: 12, size: 5 },
  { left: 55, delay: 7, duration: 14, size: 3 },
  { left: 62, delay: 2, duration: 16, size: 4 },
  { left: 69, delay: 5, duration: 12, size: 3 },
  { left: 76, delay: 9, duration: 18, size: 4 },
  { left: 83, delay: 1, duration: 13, size: 3 },
  { left: 90, delay: 6, duration: 15, size: 5 },
  { left: 96, delay: 3, duration: 11, size: 3 },
]

function MisiParticles({ color = '#FFD166', opacity = 0.5 }) {
  return (
    <div className="misi-particles" aria-hidden="true">
      {PARTIKEL.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: color,
            opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

function SurfaceArt() {
  return (
    <svg className="misi-art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="s-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5FC0EE" />
          <stop offset="55%" stopColor="#B8E6FF" />
          <stop offset="100%" stopColor="#EAF8E6" />
        </linearGradient>
        <radialGradient id="s-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF6C9" />
          <stop offset="55%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#FFC93C" />
        </radialGradient>
        <linearGradient id="s-hill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A8DE8A" />
          <stop offset="100%" stopColor="#7BC96F" />
        </linearGradient>
        <linearGradient id="s-hill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7BC96F" />
          <stop offset="100%" stopColor="#4E9E5A" />
        </linearGradient>
        <linearGradient id="s-soil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8B5E34" />
          <stop offset="100%" stopColor="#5A3A22" />
        </linearGradient>
      </defs>
      <rect width="900" height="600" fill="url(#s-sky)" />
      <circle cx="738" cy="108" r="78" fill="#FFE066" opacity=".22" />
      <circle cx="738" cy="108" r="52" fill="url(#s-sun)" />
      <g fill="#FFFFFF" opacity=".82">
        <path d="M120 150 q14 -24 42 -24 q10 -20 34 -20 q28 0 36 24 q26 2 30 22 q2 16 -18 18 h-104 q-24 -2 -20 -20 Z" />
        <path d="M470 96 q10 -18 32 -18 q8 -15 26 -15 q22 0 28 19 q20 2 23 17 q1 12 -14 13 h-80 q-18 -1 -15 -16 Z" opacity=".72" />
        <path d="M286 208 q8 -14 25 -14 q7 -12 21 -12 q18 0 23 15 q16 1 18 13 q1 10 -11 11 h-64 q-14 -1 -12 -13 Z" opacity=".56" />
      </g>
      <path d="M0 366 Q 140 310 290 352 T 590 342 T 900 362 V600 H0 Z" fill="url(#s-hill1)" />
      <path d="M0 420 Q 170 368 350 410 T 700 402 T 900 424 V600 H0 Z" fill="url(#s-hill2)" />
      <path d="M0 474 Q 190 438 390 466 T 760 456 T 900 474 V600 H0 Z" fill="#3F8A4B" />
      <rect y="506" width="900" height="94" fill="url(#s-soil)" />
      <path d="M0 506 Q 60 498 120 506 T 240 506 T 360 506 T 480 506 T 600 506 T 720 506 T 840 506 T 900 506 V520 H0 Z" fill="#4E9E5A" />
      <g>
        <rect x="150" y="424" width="10" height="52" rx="4" fill="#6B4226" />
        <circle cx="155" cy="408" r="30" fill="#3F8A4B" />
        <circle cx="136" cy="424" r="21" fill="#4E9E5A" />
        <circle cx="176" cy="424" r="21" fill="#4E9E5A" />
      </g>
      <g>
        <rect x="690" y="438" width="8" height="42" rx="3" fill="#6B4226" />
        <circle cx="694" cy="426" r="24" fill="#3F8A4B" />
        <circle cx="678" cy="438" r="16" fill="#4E9E5A" />
        <circle cx="710" cy="438" r="16" fill="#4E9E5A" />
      </g>
      <g transform="translate(470 430)">
        <rect x="0" y="26" width="94" height="58" rx="8" fill="#FFF3D6" />
        <path d="M-8 28 L47 0 L102 28 Z" fill="#D96B4A" />
        <rect x="38" y="50" width="20" height="34" rx="4" fill="#9B5DE5" />
        <rect x="12" y="42" width="18" height="16" rx="3" fill="#87CEEB" />
        <rect x="66" y="42" width="18" height="16" rx="3" fill="#87CEEB" />
      </g>
      <path d="M0 560 Q 150 540 300 558 T 600 556 T 900 562" stroke="#3E2716" strokeWidth="10" fill="none" opacity=".5" />
    </svg>
  )
}

function CrustArt() {
  return (
    <svg className="misi-art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="c-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6B4A2E" />
          <stop offset="55%" stopColor="#4A2F1B" />
          <stop offset="100%" stopColor="#2E1B10" />
        </linearGradient>
        <linearGradient id="c-strata" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8B5E34" />
          <stop offset="50%" stopColor="#A9714B" />
          <stop offset="100%" stopColor="#7A4E2B" />
        </linearGradient>
        <radialGradient id="c-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD166" stopOpacity=".55" />
          <stop offset="100%" stopColor="#FFD166" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="600" fill="url(#c-bg)" />
      <path d="M0 0 H900 V20 Q 760 34 620 18 T 340 24 T 0 14 Z" fill="#4E9E5A" />
      <path d="M0 18 Q 30 32 60 18 T 120 18 T 180 18 T 240 18 T 300 18 T 360 18 T 420 18 T 480 18 T 540 18 T 600 18 T 660 18 T 720 18 T 780 18 T 840 18 T 900 18 V30 H0 Z" fill="#3F8A4B" opacity=".8" />
      <path d="M0 90 Q 150 62 300 94 T 600 88 T 900 96 V150 Q 740 178 580 148 T 260 156 T 0 146 Z" fill="url(#c-strata)" opacity=".7" />
      <path d="M0 210 Q 180 180 360 214 T 720 206 T 900 216 V260 Q 720 292 540 258 T 180 268 T 0 254 Z" fill="#8B5E34" opacity=".55" />
      <path d="M0 348 Q 150 322 300 352 T 600 344 T 900 354 V402 Q 720 430 540 400 T 180 408 T 0 396 Z" fill="#A9714B" opacity=".35" />
      <path d="M0 480 Q 200 450 400 482 T 800 470 T 900 484 V540 Q 700 570 500 538 T 100 548 T 0 536 Z" fill="#6B4226" opacity=".65" />
      <g>
        <ellipse cx="170" cy="300" rx="58" ry="36" fill="#8B5E34" stroke="#5A3A22" strokeWidth="4" />
        <ellipse cx="155" cy="290" rx="22" ry="12" fill="#C68642" opacity=".65" />
        <ellipse cx="700" cy="420" rx="72" ry="44" fill="#7A4E2B" stroke="#4A2F1B" strokeWidth="4" />
        <ellipse cx="680" cy="406" rx="26" ry="14" fill="#C68642" opacity=".5" />
        <ellipse cx="470" cy="520" rx="46" ry="28" fill="#8B5E34" stroke="#4A2F1B" strokeWidth="3" />
      </g>
      <g fill="none" stroke="#D9A066" strokeWidth="4" strokeLinecap="round" opacity=".8">
        <path d="M320 210 a30 30 0 1 0 30 30 a20 20 0 1 0 -20 -20 a10 10 0 1 0 10 10" />
        <path d="M540 360 q 18 -22 40 0 q 18 20 -6 28 q -24 8 -24 -12" />
      </g>
      <g fill="none" stroke="#6B4226" strokeWidth="6" strokeLinecap="round" opacity=".8">
        <path d="M120 0 q 10 70 -18 120" />
        <path d="M120 0 q 34 58 64 96" />
        <path d="M760 0 q -16 58 8 102" />
        <path d="M760 0 q -46 44 -60 86" />
      </g>
      <circle cx="250" cy="470" r="80" fill="url(#c-glow)" />
      <g>
        <path d="M250 432 L268 462 L250 500 L232 462 Z" fill="#FFD166" opacity=".9" />
        <path d="M250 432 L250 500 L232 462 Z" fill="#FFF3B0" opacity=".8" />
      </g>
      <circle cx="760" cy="180" r="60" fill="url(#c-glow)" opacity=".6" />
      <g fill="#D9A066" opacity=".55">
        <circle cx="380" cy="160" r="4" />
        <circle cx="610" cy="250" r="3" />
        <circle cx="100" cy="400" r="4" />
        <circle cx="820" cy="330" r="3" />
      </g>
    </svg>
  )
}

function MantleArt({ lower = false }) {
  const p = lower ? 'ml' : 'mu'
  const top = lower ? '#2A0806' : '#5C1A0B'
  const bottom = lower ? '#7A1F0E' : '#D65A1F'
  const glow = lower ? '#FF7A2F' : '#FFB347'
  return (
    <svg className="misi-art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="55%" stopColor={bottom} />
          <stop offset="100%" stopColor={lower ? '#120404' : '#7A2410'} />
        </linearGradient>
        <radialGradient id={`${p}-blob`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE08A" stopOpacity=".85" />
          <stop offset="45%" stopColor={glow} stopOpacity=".55" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <filter id={`${p}-blur`}>
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <marker id={`${p}-arrow`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill={glow} />
        </marker>
      </defs>
      <rect width="900" height="600" fill={`url(#${p}-bg)`} />
      <path d="M0 0 H900 V26 Q 760 44 620 26 T 340 34 T 0 22 Z" fill={lower ? '#4A130B' : '#8C3A18'} opacity=".75" />
      <g filter={`url(#${p}-blur)`} opacity=".9">
        <circle cx="180" cy="160" r="120" fill={`url(#${p}-blob)`} />
        <circle cx="690" cy="360" r="150" fill={`url(#${p}-blob)`} />
        <circle cx="410" cy="540" r="110" fill={`url(#${p}-blob)`} />
        <circle cx="810" cy="90" r="90" fill={`url(#${p}-blob)`} opacity=".7" />
      </g>
      <g fill="none" stroke={glow} strokeWidth="3" strokeLinecap="round" opacity=".55" strokeDasharray="14 12">
        <path d="M90 520 C 220 400, 280 540, 420 420 S 620 520, 790 380" className="misi-dash" />
        <path d="M160 120 C 300 230, 380 80, 520 200 S 700 160, 860 250" className="misi-dash misi-dash-slow" />
        <path d="M60 300 C 180 250, 220 370, 340 310" className="misi-dash misi-dash-fast" opacity=".4" />
      </g>
      <g stroke={lower ? '#8C2A12' : '#A63A1A'} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M306 216 L352 190 L380 236 L330 264 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".85" />
        <path d="M306 216 L352 190 L358 226 L330 264 Z" fill={lower ? '#6B2410' : '#A85423'} opacity=".55" />
        <path d="M628 476 L674 446 L712 500 L652 528 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".8" />
        <path d="M628 476 L674 446 L680 480 L652 528 Z" fill={lower ? '#6B2410' : '#A85423'} opacity=".5" />
        <path d="M128 424 L166 404 L184 444 L142 464 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".75" />
        <path d="M128 424 L166 404 L170 428 L142 464 Z" fill={lower ? '#6B2410' : '#A85423'} opacity=".45" />
        <path d="M764 206 L800 190 L818 226 L784 242 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".7" />
        <path d="M764 206 L800 190 L804 212 L784 242 Z" fill={lower ? '#6B2410' : '#A85423'} opacity=".4" />
        <path d="M470 108 L496 96 L508 122 L482 134 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".6" />
        <path d="M216 520 L238 510 L248 532 L226 542 Z" fill={lower ? '#3D0F0A' : '#6B2110'} opacity=".6" />
      </g>
      <g fill="none" stroke={glow} strokeWidth="2.5" strokeLinecap="round" opacity=".5">
        <path d="M248 168 C 342 218, 342 362, 248 432" markerEnd={`url(#${p}-arrow)`} />
        <path d="M652 432 C 558 382, 558 238, 652 168" markerEnd={`url(#${p}-arrow)`} />
      </g>
      <g fill={lower ? '#FFC17A' : '#FFE08A'} opacity=".4">
        <path d="M540 318 L556 348 L540 378 L524 348 Z" />
        <path d="M568 350 L579 368 L568 386 L557 368 Z" />
        <path d="M300 468 L314 494 L300 520 L286 494 Z" />
        <path d="M208 260 L218 278 L208 296 L198 278 Z" />
      </g>
      <g fill="none" stroke={lower ? '#FF7A2F' : '#FFC96B'} strokeWidth="3" strokeLinecap="round" opacity=".42">
        <path d="M42 246 q 40 24 30 58 t 46 54 q 22 20 14 48" />
        <path d="M842 152 q -40 22 -32 54 t -42 50" />
        <path d="M424 562 q 14 -40 50 -44 t 40 -40" opacity=".75" />
      </g>
      <g fill="#FFE08A" opacity=".28">
        <circle cx="238" cy="342" r="2.5" />
        <circle cx="338" cy="146" r="2" />
        <circle cx="492" cy="408" r="2.5" />
        <circle cx="604" cy="252" r="2" />
        <circle cx="724" cy="340" r="2.5" />
        <circle cx="176" cy="206" r="2" />
        <circle cx="806" cy="470" r="2.5" />
      </g>
      <g fill="none" stroke="#FFE08A" strokeWidth="2" opacity=".32">
        <path d="M0 180 Q 160 152 300 184 T 600 176 T 900 190" />
        <path d="M0 380 Q 200 350 400 384 T 800 372 T 900 386" />
      </g>
      {lower && (
        <g fill="#FFB347" opacity=".5">
          <path d="M200 250 L218 286 L200 322 L182 286 Z" />
          <path d="M500 150 L514 180 L500 210 L486 180 Z" />
          <path d="M700 420 L716 452 L700 484 L684 452 Z" />
          <path d="M380 470 L392 496 L380 522 L368 496 Z" />
        </g>
      )}
      {!lower && (
        <g fill="#FFD166" opacity=".45">
          <circle cx="120" cy="250" r="7" />
          <circle cx="560" cy="120" r="5" />
          <circle cx="820" cy="300" r="6" />
          <circle cx="470" cy="330" r="4" />
          <circle cx="260" cy="460" r="5" />
        </g>
      )}
    </svg>
  )
}

function OuterCoreArt() {
  return (
    <svg className="misi-art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="o-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#140B24" />
          <stop offset="45%" stopColor="#3B1508" />
          <stop offset="100%" stopColor="#1A0808" />
        </linearGradient>
        <radialGradient id="o-glow" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#FFF6C9" stopOpacity=".95" />
          <stop offset="32%" stopColor="#FFD166" stopOpacity=".7" />
          <stop offset="65%" stopColor="#FF8C42" stopOpacity=".28" />
          <stop offset="100%" stopColor="#FF8C42" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="o-swirl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFB703" stopOpacity="0" />
          <stop offset="45%" stopColor="#FFE08A" stopOpacity=".9" />
          <stop offset="100%" stopColor="#FF7A2F" stopOpacity="0" />
        </linearGradient>
        <filter id="o-blur">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <rect width="900" height="600" fill="url(#o-bg)" />
      <circle cx="450" cy="300" r="330" fill="url(#o-glow)" />
      <g filter="url(#o-blur)" opacity=".8" fill="none" stroke="url(#o-swirl)" strokeWidth="16" strokeLinecap="round">
        <path d="M110 360 C 210 200, 360 240, 430 320 S 600 430, 800 260" />
        <path d="M80 220 C 240 330, 340 120, 500 200 S 700 330, 850 180" opacity=".7" />
        <path d="M180 480 C 300 380, 420 500, 560 390 S 760 430, 860 360" opacity=".6" />
      </g>
      <g fill="none" stroke="#FFE08A" strokeWidth="2" opacity=".45">
        <ellipse cx="450" cy="300" rx="300" ry="110" transform="rotate(-14 450 300)" strokeDasharray="10 14" />
        <ellipse cx="450" cy="300" rx="220" ry="80" transform="rotate(18 450 300)" strokeDasharray="8 12" />
        <ellipse cx="450" cy="300" rx="360" ry="140" transform="rotate(-4 450 300)" strokeDasharray="4 18" opacity=".5" />
      </g>
      <g fill="#FFE08A" opacity=".65">
        <circle cx="190" cy="140" r="6" />
        <circle cx="690" cy="110" r="5" />
        <circle cx="780" cy="420" r="7" />
        <circle cx="120" cy="470" r="5" />
        <circle cx="600" cy="520" r="6" />
        <circle cx="350" cy="82" r="4" />
      </g>
      <g fill="#FFB703" opacity=".35">
        <circle cx="260" cy="300" r="26" />
        <circle cx="640" cy="380" r="20" />
        <circle cx="560" cy="180" r="16" />
      </g>
    </svg>
  )
}

function InnerCoreArt() {
  return (
    <svg className="misi-art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="i-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B0714" />
          <stop offset="100%" stopColor="#1C0B18" />
        </linearGradient>
        <radialGradient id="i-core" cx="42%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#FFFDF0" />
          <stop offset="38%" stopColor="#FFF3B0" />
          <stop offset="70%" stopColor="#FFD166" />
          <stop offset="100%" stopColor="#E07A1F" />
        </radialGradient>
        <radialGradient id="i-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE066" stopOpacity=".55" />
          <stop offset="100%" stopColor="#FFE066" stopOpacity="0" />
        </radialGradient>
        <filter id="i-soft">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>
      <rect width="900" height="600" fill="url(#i-bg)" />
      <circle cx="450" cy="310" r="300" fill="url(#i-halo)" filter="url(#i-soft)" />
      <circle cx="450" cy="310" r="178" fill="#FFB703" opacity=".28" filter="url(#i-soft)" />
      <circle cx="450" cy="310" r="158" fill="url(#i-core)" />
      <g fill="none" stroke="#FFFDF0" strokeWidth="2" opacity=".35">
        <path d="M450 152 L520 220 L500 310 L560 390 L470 468 L380 410 L340 320 L392 230 Z" />
        <path d="M450 152 L450 310 L470 468" />
        <path d="M520 220 L450 310 L340 320" />
        <path d="M500 310 L560 390" />
      </g>
      <g fill="none" stroke="#FFE066" strokeWidth="2" opacity=".4">
        <circle cx="450" cy="310" r="220" strokeDasharray="4 16" />
        <circle cx="450" cy="310" r="268" strokeDasharray="2 20" opacity=".6" />
      </g>
      <g fill="#FFF3B0" opacity=".7">
        <path d="M220 150 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6 l16 -6 Z" />
        <path d="M720 180 l5 13 l13 5 l-13 5 l-5 13 l-5 -13 l-13 -5 l13 -5 Z" />
        <path d="M690 440 l7 18 l18 7 l-18 7 l-7 18 l-7 -18 l-18 -7 l18 -7 Z" />
        <path d="M180 420 l4 11 l11 4 l-11 4 l-4 11 l-4 -11 l-11 -4 l11 -4 Z" />
      </g>
      <circle cx="265" cy="250" r="4" fill="#FFFDF0" opacity=".8" />
      <circle cx="650" cy="310" r="5" fill="#FFFDF0" opacity=".7" />
      <circle cx="580" cy="150" r="3" fill="#FFFDF0" opacity=".8" />
    </svg>
  )
}

function LayerArt({ id }) {
  if (id === 'permukaan') return <SurfaceArt />
  if (id === 'kerak') return <CrustArt />
  if (id === 'mantel-atas') return <MantleArt />
  if (id === 'mantel-bawah') return <MantleArt lower />
  if (id === 'inti-luar') return <OuterCoreArt />
  return <InnerCoreArt />
}

function Quiz({ quiz, jawaban, onPilih }) {
  const sudah = jawaban != null
  const benar = sudah && jawaban === quiz.jawaban

  return (
    <div className="misi-quiz">
      <div className="misi-quiz-head">
        <span><Gauge size={15} /> Cek pemahaman {quiz.nomor}/{TOTAL_QUIZ}</span>
        {sudah && <span className={benar ? 'misi-quiz-status benar' : 'misi-quiz-status salah'}>{benar ? 'Tepat' : 'Perlu diingat'}</span>}
      </div>
      <p className="misi-quiz-q">{quiz.tanya}</p>
      <div className="misi-options" role="group" aria-label={`Pilihan jawaban nomor ${quiz.nomor}`}>
        {quiz.pilihan.map((opsi, i) => {
          const dipilih = jawaban === i
          const kunci = quiz.jawaban === i
          let kelas = ''
          if (sudah) {
            if (kunci) kelas = 'correct'
            else if (dipilih) kelas = 'wrong'
            else kelas = 'muted'
          }
          return (
            <button
              key={opsi}
              type="button"
              className={`misi-option ${kelas}`}
              onClick={() => onPilih(i)}
              disabled={sudah}
              aria-pressed={dipilih}
            >
              <span className="misi-option-letter">{String.fromCharCode(65 + i)}</span>
              <span style={{ flex: 1 }}>{opsi}</span>
              {sudah && kunci && <CheckCircle2 size={17} />}
              {sudah && dipilih && !kunci && <X size={17} />}
            </button>
          )
        })}
      </div>
      {sudah && (
        <div className={`misi-feedback ${benar ? 'benar' : 'salah'}`}>
          <strong>{benar ? 'Tepat sekali.' : 'Belum tepat.'}</strong> {quiz.penjelasan}
        </div>
      )}
    </div>
  )
}

function SkorRing({ skor }) {
  const radius = 52
  const keliling = 2 * Math.PI * radius
  const isi = (Math.max(0, Math.min(100, skor)) / 100) * keliling
  return (
    <div className="misi-skor-ring" aria-label={`Skor ${skor} dari 100`}>
      <svg viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#F0E2CD" strokeWidth="12" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#9B5DE5"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${isi} ${keliling - isi}`}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div>
        <strong>{skor}</strong>
        <span>/ 100</span>
      </div>
    </div>
  )
}

export default function JourneyToCore({ studentId }) {
  const [stopIndex, setStopIndex] = useState(0)
  const [jawaban, setJawaban] = useState({})
  const [selesai, setSelesai] = useState(false)
  const [skor, setSkor] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [pesanSimpan, setPesanSimpan] = useState('')
  const [suara, setSuara] = useState(true)
  const [showPresent, setShowPresent] = useState(false)
  const sudahSimpanRef = useRef(false)
  const journalBodyRef = useRef(null)

  const lap = LAPISAN[stopIndex]
  const jawabanLap = jawaban[lap.id]
  const bisaLanjut = !lap.quiz || jawabanLap != null
  const terakhir = stopIndex === LAPISAN.length - 1

  useEffect(() => {
    sound.setEnabled(suara)
    return () => sound.setEnabled(true)
  }, [suara])

  useEffect(() => {
    if (!showPresent) return
    const onKey = (e) => { if (e.key === 'Escape') setShowPresent(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showPresent])

  useEffect(() => {
    const body = journalBodyRef.current
    if (!body) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    body.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }, [stopIndex, selesai])

  const pilihJawaban = (opsi) => {
    if (jawabanLap != null) return
    setJawaban((prev) => ({ ...prev, [lap.id]: opsi }))
    if (opsi === lap.quiz.jawaban) sound.success()
    else sound.error()
  }

  const simpanSkor = async (nilai, benar, total, semuaJawaban) => {
    if (sudahSimpanRef.current) return
    if (!studentId) {
      setPesanSimpan('Skor dihitung, tetapi belum tersimpan karena sesi pengguna tidak ditemukan.')
      return
    }

    sudahSimpanRef.current = true
    setMenyimpan(true)
    setPesanSimpan('')

    const rincian = LAPISAN.map((item) => ({
      lapisan: item.nama,
      jawaban: semuaJawaban[item.id] ?? null,
      kunci: item.quiz ? item.quiz.jawaban : null,
      benar: item.quiz ? semuaJawaban[item.id] === item.quiz.jawaban : null,
    }))

    const { error } = await supabase.from('student_scores').insert({
      student_id: studentId,
      activity_type: 'simulasi_drag_drop',
      score: nilai,
      max_score: 100,
      details: { mode: 'misi_inti_bumi', benar, total, jawaban: rincian },
      completed_at: new Date().toISOString(),
    })

    setMenyimpan(false)

    if (error) {
      sudahSimpanRef.current = false
      setPesanSimpan('Skor gagal disimpan. Periksa koneksi lalu coba selesaikan misi lagi.')
      console.error(error.message)
      return
    }

    setPesanSimpan('Skor berhasil disimpan ke rekap nilai.')
    void catatAktivitas({
      studentId,
      eventType: 'assessment',
      resource: 'simulasi',
      metadata: { activity: 'simulasi_drag_drop', mode: 'misi_inti_bumi', score: nilai, maxScore: 100, benar, total },
    })
    void catatAktivitas({
      studentId,
      eventType: 'completion',
      resource: 'simulasi',
      metadata: { mode: 'misi_inti_bumi', score: nilai },
    })
  }

  const selesaikanMisi = () => {
    const benar = LAPISAN.filter((item) => item.quiz && jawaban[item.id] === item.quiz.jawaban).length
    const nilai = Math.round((benar / TOTAL_QUIZ) * 100)
    setSkor(nilai)
    setSelesai(true)
    sound.win()
    void simpanSkor(nilai, benar, TOTAL_QUIZ, jawaban)
  }

  const lanjut = () => {
    if (!bisaLanjut) return
    if (terakhir) {
      selesaikanMisi()
      return
    }
    sound.drop()
    setStopIndex((n) => n + 1)
  }

  const kembali = () => {
    if (stopIndex === 0) return
    sound.back()
    setSelesai(false)
    setStopIndex((n) => Math.max(0, n - 1))
  }

  const ulangi = () => {
    sound.back()
    setStopIndex(0)
    setJawaban({})
    setSelesai(false)
    setSkor(0)
    setPesanSimpan('')
    setShowPresent(false)
    sudahSimpanRef.current = false
  }

  return (
    <div className="misi-wrap">
      <div className="misi-head">
        <div>
          <p className="label-pill" style={{ marginBottom: 8, fontSize: 12 }}>
            <Compass size={14} /> Simulasi Digital
          </p>
          <h2 style={{ margin: 0, fontSize: 32, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.15 }}>
            Misi Inti Bumi
          </h2>
          <p style={{ margin: '6px 0 0 0', color: '#7A5A30', lineHeight: 1.75, maxWidth: 720 }}>
            Turun bersama Molie dari permukaan Bumi sampai inti. Di setiap persinggahan, dengar ceritanya, catat faktanya,
            lalu jawab satu tantangan sebelum melanjutkan.
          </p>
        </div>
        <div className="misi-head-actions">
          <button className="btn-secondary" style={{ padding: '10px 14px' }} onClick={() => setSuara((v) => !v)} aria-label={suara ? 'Matikan efek suara' : 'Nyalakan efek suara'} aria-pressed={suara}>
            {suara ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span style={{ fontSize: 13 }}>{suara ? 'Efek suara' : 'Efek mati'}</span>
          </button>
          <button className="btn-secondary" style={{ padding: '10px 14px' }} onClick={ulangi}>
            <RotateCcw size={16} /> <span style={{ fontSize: 13 }}>Ulangi</span>
          </button>
        </div>
      </div>

      <div className="misi-layout">
        <section className="misi-stage" aria-label={`Penampang Bumi, ${lap.nama}`}>
          <div
            className="misi-world"
            style={{
              height: `${LAPISAN.length * 100}%`,
              transform: `translateY(${-(stopIndex * 100) / LAPISAN.length}%)`,
            }}
          >
            {LAPISAN.map((item) => (
              <div className="misi-layer" key={item.id} style={{ height: `${100 / LAPISAN.length}%` }}>
                <LayerArt id={item.id} />
                <MisiParticles color={item.partikel} opacity={item.id === 'permukaan' ? 0.25 : 0.5} />
              </div>
            ))}
          </div>

          <div className="misi-cable" aria-hidden="true" />
          <div className="misi-pulley" aria-hidden="true" />

          <div className="misi-hud">
            <div className="misi-badge">
              <span className="misi-badge-dot" style={{ background: lap.warna }} />
              <div>
                <span>Titik {stopIndex + 1} dari {LAPISAN.length}</span>
                <strong>{lap.nama}</strong>
              </div>
            </div>
            <div className="misi-gauges">
              <span><MapPin size={14} /> {lap.kedalaman}</span>
              <span><Thermometer size={14} /> {lap.suhu}</span>
            </div>
          </div>

          <div className="misi-rail" aria-hidden="true">
            <div className="misi-rail-line" />
            {LAPISAN.map((item, i) => (
              <div
                key={item.id}
                className={`misi-rail-item${i === stopIndex ? ' active' : ''}${i < stopIndex ? ' passed' : ''}`}
                style={{ top: `${(i / (LAPISAN.length - 1)) * 100}%` }}
              >
                <span className="misi-rail-dot" style={{ background: item.warna }} />
                <span className="misi-rail-label">{item.nama}</span>
              </div>
            ))}
          </div>

          <div className="misi-pod-wrap" aria-hidden="true">
            <div className="misi-pod" style={{ '--pod-glow': lap.warna }}>
              <div className="misi-pod-ring">
                <div className="misi-pod-glass">
                  <Molie size={86} />
                </div>
              </div>
              <span className="misi-pod-bolt a" />
              <span className="misi-pod-bolt b" />
              <span className="misi-pod-bolt c" />
              <span className="misi-pod-bolt d" />
              <span className="misi-pod-lamp left" />
              <span className="misi-pod-lamp right" />
              <span className="misi-pod-thruster" />
            </div>
            <span className="misi-pod-tag">Molie</span>
          </div>

          <div className="misi-vignette" aria-hidden="true" />

          {selesai && (
            <div className="misi-finish misi-finish-in">
              <Sparkles size={18} /> Misi selesai, inti Bumi berhasil dijangkau
            </div>
          )}

          <div className="misi-progress" aria-hidden="true">
            <div style={{ width: `${((stopIndex + 1) / LAPISAN.length) * 100}%`, background: lap.warna }} />
          </div>
        </section>

        <aside className="misi-journal" aria-live="polite">
          <div className="misi-journal-head">
            <span className="misi-journal-label"><Layers3 size={15} /> Jurnal Misi</span>
            <span className="misi-journal-count">{String(stopIndex + 1).padStart(2, '0')} / {String(LAPISAN.length).padStart(2, '0')}</span>
          </div>

          {selesai ? (
            <>
              <div className="misi-journal-body misi-finish-panel" ref={journalBodyRef}>
                <SkorRing skor={skor} />
                <h3>{skor === 100 ? 'Sempurna, penjelajah inti Bumi!' : skor >= 80 ? 'Hebat, hampir semua tepat!' : skor >= 60 ? 'Bagus, terus eksplorasi!' : 'Misi selesai, ayo coba lagi!'}</h3>
                <p>
                  Kamu berhasil mencatat {LAPISAN.length} titik perjalanan dari permukaan sampai inti Bumi dan menjawab {Math.round((skor / 100) * TOTAL_QUIZ)} dari {TOTAL_QUIZ} tantangan dengan tepat.
                </p>
                {menyimpan && <p className="misi-save">Menyimpan skor ke rekap nilai...</p>}
                {pesanSimpan && <p className="misi-save">{pesanSimpan}</p>}
                <div className="misi-recap">
                  {LAPISAN.map((item) => (
                    <div key={item.id} className="misi-recap-row">
                      <span className="misi-recap-dot" style={{ background: item.warna }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{item.nama}</strong>
                        <span>{item.kedalaman} · {item.suhu}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="misi-journal-foot">
                <div className="misi-finish-actions">
                  <button className="btn-primary" onClick={() => { sound.click(); setShowPresent(true) }} style={{ padding: '12px 16px' }}>
                    <Presentation size={17} /> Mode Presentasi
                  </button>
                  <button className="btn-secondary" onClick={ulangi} style={{ padding: '12px 16px' }}>Ulangi Misi</button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="misi-journal-body" ref={journalBodyRef}>
                <div key={lap.id} className="misi-panel-in">
                  <h3 className="misi-layer-title">{lap.nama}</h3>
                  <div className="misi-stats">
                    <span><MapPin size={14} /> {lap.kedalaman}</span>
                    <span><Thermometer size={14} /> {lap.suhu}</span>
                  </div>
                  <p className="misi-komposisi"><Layers3 size={14} /> {lap.komposisi}</p>
                  <div className="misi-cerita">
                    {lap.cerita.map((paragraf) => <p key={paragraf}>{paragraf}</p>)}
                  </div>
                  <div className="misi-fakta">
                    <Lightbulb size={18} />
                    <div>
                      <strong>Catatan Molie</strong>
                      <p>{lap.fakta}</p>
                    </div>
                  </div>
                  {lap.quiz && (
                    <Quiz quiz={lap.quiz} jawaban={jawabanLap} onPilih={pilihJawaban} />
                  )}
                </div>
              </div>

              <div className="misi-journal-foot">
                <div className="misi-actions">
                  {stopIndex > 0 ? (
                    <button className="btn-secondary" onClick={kembali} style={{ padding: '12px 16px' }}>
                      <ArrowLeft size={17} /> Kembali
                    </button>
                  ) : (
                    <span className="misi-actions-note">6 titik menanti</span>
                  )}
                  <button
                    className="btn-primary"
                    onClick={lanjut}
                    disabled={!bisaLanjut}
                    style={{ padding: '12px 18px', opacity: bisaLanjut ? 1 : 0.55 }}
                  >
                    {terakhir ? 'Selesaikan Misi' : 'Turun Lebih Dalam'} <ArrowDown size={17} />
                  </button>
                </div>
                {!bisaLanjut && <p className="misi-hint">Jawab tantangan di atas untuk membuka jalan turun.</p>}
              </div>
            </>
          )}
        </aside>
      </div>

      {showPresent && (
        <div className="misi-present" role="dialog" aria-modal="true" aria-labelledby="misi-present-title" onClick={() => setShowPresent(false)}>
          <div className="misi-present-card" onClick={(e) => e.stopPropagation()}>
            <div className="misi-present-head">
              <div>
                <p className="label-pill" style={{ marginBottom: 6, fontSize: 12 }}>Mode Presentasi Hasil Pengamatan</p>
                <h3 id="misi-present-title">Perjalanan dari Kerak ke Inti Bumi</h3>
              </div>
              <button className="misi-present-close" onClick={() => setShowPresent(false)} aria-label="Tutup presentasi">
                <X size={20} />
              </button>
            </div>
            <div className="misi-present-score">
              <SkorRing skor={skor} />
              <p>Skor misi: <strong>{skor} / 100</strong></p>
            </div>
            <div className="misi-present-grid">
              {LAPISAN.map((item, i) => (
                <article key={item.id} className="misi-present-item" style={{ borderTopColor: item.warna }}>
                  <span className="misi-present-num">{String(i + 1).padStart(2, '0')}</span>
                  <h4>{item.nama}</h4>
                  <p className="misi-present-meta">{item.kedalaman} · {item.suhu}</p>
                  <p>{item.fakta}</p>
                </article>
              ))}
            </div>
            <p className="misi-present-foot">
              Presentasikan hasil pengamatanmu: sebutkan urutan lapisan, ciri utamanya, dan satu fakta menarik di setiap lapisan.
            </p>
          </div>
        </div>
      )}

      <style>{`
        .misi-wrap { display: grid; gap: 18px; }
        .misi-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
        .misi-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

        .misi-layout { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(340px, 0.92fr); gap: 18px; align-items: stretch; }

        .misi-stage {
          position: relative;
          min-height: 560px;
          border-radius: 26px;
          overflow: hidden;
          background: #0B1026;
          box-shadow: 0 8px 0 #D9C8B0, 0 16px 28px rgba(40, 24, 8, .18);
          isolation: isolate;
        }
        .misi-world { position: absolute; inset: 0 0 auto 0; width: 100%; will-change: transform; transition: transform .95s cubic-bezier(.22, .8, .24, 1); }
        .misi-layer { position: relative; width: 100%; overflow: hidden; }
        .misi-art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
        .misi-particles { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
        .misi-particles span {
          position: absolute; bottom: -12px; border-radius: 50%;
          animation-name: misi-rise; animation-timing-function: linear; animation-iteration-count: infinite;
        }
        .misi-vignette {
          position: absolute; inset: 0; pointer-events: none;
          background: radial-gradient(circle at 50% 44%, transparent 34%, rgba(3, 6, 18, .42) 100%);
        }
        .misi-cable {
          position: absolute; left: 50%; top: 0; height: 40%; width: 2px; transform: translateX(-50%);
          background: linear-gradient(180deg, rgba(255,255,255,.04), rgba(255, 224, 138, .55));
          pointer-events: none;
        }
        .misi-pulley {
          position: absolute; left: 50%; top: 0; width: 22px; height: 8px; transform: translateX(-50%);
          border-radius: 0 0 8px 8px; background: rgba(255, 224, 138, .42); pointer-events: none;
        }
        .misi-hud { position: absolute; inset: 16px 16px auto 16px; display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; pointer-events: none; }
        .misi-badge {
          display: flex; align-items: center; gap: 10px; padding: 10px 14px 10px 10px; border-radius: 16px;
          background: rgba(8, 12, 28, .62); border: 1px solid rgba(255,255,255,.14);
          color: #FFF8ED; backdrop-filter: blur(8px); box-shadow: 0 6px 18px rgba(0,0,0,.22);
        }
        .misi-badge > div { display: grid; gap: 1px; }
        .misi-badge span { font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: rgba(255,248,237,.7); }
        .misi-badge strong { font-size: 15px; font-family: Fredoka, sans-serif; }
        .misi-badge-dot { width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 0 4px rgba(255,255,255,.12); }
        .misi-gauges { display: grid; gap: 6px; justify-items: end; }
        .misi-gauges span {
          display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px;
          background: rgba(8, 12, 28, .58); border: 1px solid rgba(255,255,255,.12);
          color: #FFF8ED; font-size: 11px; font-weight: 700; backdrop-filter: blur(6px);
        }
        .misi-rail { position: absolute; left: 12px; top: 92px; bottom: 88px; width: 150px; pointer-events: none; }
        .misi-rail-line { position: absolute; left: 7px; top: 0; bottom: 0; width: 2px; background: linear-gradient(180deg, rgba(255,255,255,.08), rgba(255,255,255,.32), rgba(255,255,255,.08)); }
        .misi-rail-item { position: absolute; left: 0; display: flex; align-items: center; gap: 8px; transform: translateY(-50%); }
        .misi-rail-dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(255,255,255,.45); box-shadow: 0 0 0 3px rgba(8,12,28,.55); opacity: .45; transition: opacity .2s ease, transform .2s ease; }
        .misi-rail-label { font-size: 10px; color: rgba(255,248,237,.55); font-weight: 700; white-space: nowrap; text-shadow: 0 1px 4px rgba(0,0,0,.6); }
        .misi-rail-item.passed .misi-rail-dot, .misi-rail-item.passed .misi-rail-label { opacity: .8; }
        .misi-rail-item.active .misi-rail-dot { opacity: 1; transform: scale(1.5); box-shadow: 0 0 0 4px rgba(255,255,255,.16), 0 0 16px rgba(255,255,255,.45); }
        .misi-rail-item.active .misi-rail-label { opacity: 1; color: #FFF8ED; }

        .misi-pod-wrap { position: absolute; left: 50%; top: 55%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; }
        .misi-pod {
          position: relative; width: 158px; height: 158px; border-radius: 50%;
          display: grid; place-items: center;
          background: radial-gradient(circle at 50% 32%, rgba(255,255,255,.35), rgba(9, 14, 32, .18) 70%);
          border: 3px solid rgba(255, 248, 237, .55);
          box-shadow: 0 0 0 7px rgba(8, 12, 28, .34), 0 0 34px var(--pod-glow), inset 0 0 24px rgba(255,255,255,.18);
          animation: misi-bob 4.8s ease-in-out infinite;
        }
        .misi-pod-ring { width: 128px; height: 128px; border-radius: 50%; border: 2px dashed rgba(255,255,255,.35); display: grid; place-items: center; }
        .misi-pod-glass {
          width: 108px; height: 108px; border-radius: 50%; display: grid; place-items: center;
          background: radial-gradient(circle at 38% 26%, rgba(255,255,255,.38), rgba(255,255,255,.08) 55%, rgba(9, 14, 32, .2));
          border: 1px solid rgba(255,255,255,.35);
          overflow: hidden;
        }
        .misi-pod-glass .molie { filter: drop-shadow(0 6px 8px rgba(0,0,0,.25)); }
        .misi-pod-bolt { position: absolute; width: 7px; height: 7px; border-radius: 50%; background: rgba(255,248,237,.72); box-shadow: 0 0 0 2px rgba(8,12,28,.3); }
        .misi-pod-bolt.a { top: 12px; left: 50%; transform: translateX(-50%); }
        .misi-pod-bolt.b { bottom: 12px; left: 50%; transform: translateX(-50%); }
        .misi-pod-bolt.c { left: 12px; top: 50%; transform: translateY(-50%); }
        .misi-pod-bolt.d { right: 12px; top: 50%; transform: translateY(-50%); }
        .misi-pod-lamp { position: absolute; bottom: 26px; width: 14px; height: 10px; border-radius: 50%; background: #FFE066; box-shadow: 0 0 16px #FFE066; opacity: .85; }
        .misi-pod-lamp.left { left: 16px; }
        .misi-pod-lamp.right { right: 16px; }
        .misi-pod-thruster { position: absolute; bottom: -12px; left: 50%; transform: translateX(-50%); width: 44px; height: 22px; border-radius: 50%; background: radial-gradient(ellipse at 50% 20%, rgba(255,255,255,.9), var(--pod-glow) 42%, transparent 74%); filter: blur(3px); animation: misi-pulse 1.8s ease-in-out infinite; }
        .misi-pod-tag { font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,248,237,.82); text-shadow: 0 2px 6px rgba(0,0,0,.55); }

        .misi-finish { position: absolute; left: 50%; bottom: 44px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; background: rgba(255,248,237,.94); color: #4A2C00; font-weight: 800; font-size: 13px; box-shadow: 0 6px 0 #D9C8B0, 0 10px 22px rgba(0,0,0,.2); white-space: nowrap; }
        .misi-progress { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(255,255,255,.12); }
        .misi-progress > div { height: 100%; transition: width .4s ease, background .4s ease; }

        .misi-journal {
          background: #FFFBF0; border: 2px solid #F0E2CD; border-radius: 26px; padding: 20px;
          box-shadow: 0 7px 0 #E4D5C0, 0 12px 20px rgba(0,0,0,.08);
          display: flex; flex-direction: column; gap: 12px; max-height: 640px; overflow: hidden;
        }
        .misi-journal-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-shrink: 0; }
        .misi-journal-label { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: #8A6A3E; }
        .misi-journal-count { font-size: 11px; font-weight: 800; color: #7A5A30; background: #F3E9DA; padding: 4px 8px; border-radius: 999px; }
        .misi-journal-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; scrollbar-gutter: stable; box-shadow: inset 0 -12px 12px -14px rgba(74, 44, 0, .28); }
        .misi-journal-body::-webkit-scrollbar { width: 8px; }
        .misi-journal-body::-webkit-scrollbar-track { background: #F3E9DA; border-radius: 999px; }
        .misi-journal-body::-webkit-scrollbar-thumb { background: #D9C8B0; border-radius: 999px; }
        .misi-journal-body::-webkit-scrollbar-thumb:hover { background: #C6B096; }
        .misi-journal-foot { flex-shrink: 0; display: grid; gap: 8px; padding-top: 12px; border-top: 2px dashed #E4D5C0; }
        .misi-layer-title { margin: 0; font-size: 28px; font-family: Fredoka, sans-serif; color: #4A2C00; line-height: 1.15; }
        .misi-stats { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .misi-stats span { display: inline-flex; align-items: center; gap: 5px; padding: 5px 9px; border-radius: 999px; background: #F3E9DA; color: #6B4A2E; font-size: 11px; font-weight: 700; }
        .misi-komposisi { display: flex; align-items: center; gap: 6px; margin: 8px 0 0 0; font-size: 12px; color: #8A6A3E; font-weight: 700; }
        .misi-cerita { margin-top: 10px; }
        .misi-cerita p { margin: 0 0 8px 0; color: #5B4326; line-height: 1.75; font-size: 14px; }
        .misi-cerita p:last-child { margin-bottom: 0; }
        .misi-fakta { display: flex; gap: 10px; align-items: flex-start; margin-top: 12px; padding: 12px; border-radius: 14px; background: #FFF3D6; border: 2px dashed #E8C39E; }
        .misi-fakta > svg { color: #D98324; flex-shrink: 0; margin-top: 2px; }
        .misi-fakta strong { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #A6631B; }
        .misi-fakta p { margin: 2px 0 0 0; font-size: 13px; line-height: 1.65; color: #6B4A2E; }

        .misi-quiz { margin-top: 14px; padding-top: 14px; border-top: 2px dashed #E4D5C0; }
        .misi-quiz-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
        .misi-quiz-head > span:first-child { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: #8A6A3E; }
        .misi-quiz-status { font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 999px; }
        .misi-quiz-status.benar { background: #E9F9F0; color: #2E8B57; }
        .misi-quiz-status.salah { background: #FFECEA; color: #B5402F; }
        .misi-quiz-q { margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #4A2C00; line-height: 1.55; }
        .misi-options { display: grid; gap: 7px; }
        .misi-option {
          display: flex; align-items: center; gap: 9px; width: 100%; text-align: left;
          padding: 10px 11px; border-radius: 12px; border: 2px solid #E4D5C0; background: #FFFFFF;
          color: #4A2C00; font-size: 13px; font-weight: 700; cursor: pointer;
          transition: border-color .15s ease, background .15s ease, transform .15s ease;
        }
        .misi-option:hover:not(:disabled) { border-color: #B79BE8; background: #FBF7FF; transform: translateY(-1px); }
        .misi-option:disabled { cursor: default; }
        .misi-option-letter { width: 24px; height: 24px; border-radius: 8px; display: grid; place-items: center; background: #F3E9DA; color: #7A5A30; font-size: 11px; font-weight: 900; flex-shrink: 0; }
        .misi-option.correct { border-color: #4CC38A; background: #E9F9F0; }
        .misi-option.correct .misi-option-letter { background: #4CC38A; color: #fff; }
        .misi-option.wrong { border-color: #FF6B5E; background: #FFECEA; }
        .misi-option.wrong .misi-option-letter { background: #FF6B5E; color: #fff; }
        .misi-option.muted { opacity: .55; }
        .misi-feedback { margin-top: 9px; padding: 10px 12px; border-radius: 12px; font-size: 12px; line-height: 1.65; }
        .misi-feedback.benar { background: #E9F9F0; color: #246B46; }
        .misi-feedback.salah { background: #FFF0E2; color: #8A4A1E; }

        .misi-actions { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
        .misi-actions-note { font-size: 11px; color: #A68A64; font-weight: 700; }
        .misi-hint { margin: 0; font-size: 11px; color: #A68A64; line-height: 1.5; }

        .misi-finish-panel { display: grid; gap: 12px; align-content: start; }
        .misi-skor-ring { position: relative; width: 140px; height: 140px; justify-self: center; }
        .misi-skor-ring svg { width: 100%; height: 100%; display: block; }
        .misi-skor-ring > div { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .misi-skor-ring strong { font-family: Fredoka, sans-serif; font-size: 38px; color: #4A2C00; line-height: 1; }
        .misi-skor-ring span { font-size: 12px; color: #8A6A3E; font-weight: 700; }
        .misi-finish-panel h3 { margin: 0; text-align: center; font-family: Fredoka, sans-serif; font-size: 22px; color: #4A2C00; line-height: 1.3; }
        .misi-finish-panel > p { margin: 0; text-align: center; font-size: 13px; color: #7A5A30; line-height: 1.7; }
        .misi-save { margin: 0; text-align: center; font-size: 12px; font-weight: 700; color: #2E8B57; }
        .misi-finish-actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
        .misi-recap { display: grid; gap: 6px; margin-top: 4px; padding-top: 12px; border-top: 2px dashed #E4D5C0; }
        .misi-recap-row { display: flex; align-items: center; gap: 9px; padding: 7px 9px; border-radius: 10px; background: #FFF8ED; }
        .misi-recap-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .misi-recap-row div { display: grid; }
        .misi-recap-row strong { font-size: 12px; color: #4A2C00; }
        .misi-recap-row span { font-size: 10px; color: #8A6A3E; }

        .misi-present {
          position: fixed; inset: 0; z-index: 300; padding: 20px; overflow-y: auto;
          display: grid; place-items: center;
          background: rgba(8, 10, 24, .86); backdrop-filter: blur(7px);
        }
        .misi-present-card { width: min(980px, 100%); max-height: 90vh; overflow-y: auto; background: #FFF8ED; border-radius: 26px; padding: 24px; box-shadow: 0 24px 60px rgba(0,0,0,.4); }
        .misi-present-head { display: flex; justify-content: space-between; gap: 14px; align-items: flex-start; margin-bottom: 14px; }
        .misi-present-head h3 { margin: 0; font-size: 28px; font-family: Fredoka, sans-serif; color: #4A2C00; }
        .misi-present-close { width: 42px; height: 42px; border-radius: 12px; border: 2px solid #E4D5C0; background: #FFFFFF; color: #7A5A30; display: grid; place-items: center; cursor: pointer; flex-shrink: 0; }
        .misi-present-score { display: flex; align-items: center; gap: 14px; padding: 10px 0 16px; }
        .misi-present-score p { margin: 0; color: #5B4326; font-size: 14px; }
        .misi-present-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .misi-present-item { background: #FFFFFF; border: 2px solid #F0E2CD; border-top: 5px solid #9B5DE5; border-radius: 16px; padding: 14px; }
        .misi-present-num { font-size: 10px; font-weight: 900; letter-spacing: .08em; color: #A68A64; }
        .misi-present-item h4 { margin: 2px 0 2px 0; font-size: 18px; font-family: Fredoka, sans-serif; color: #4A2C00; }
        .misi-present-meta { margin: 0 0 6px 0; font-size: 11px; font-weight: 700; color: #8A6A3E; }
        .misi-present-item > p:last-child { margin: 0; font-size: 12px; line-height: 1.65; color: #5B4326; }
        .misi-present-foot { margin: 16px 0 0 0; padding-top: 14px; border-top: 2px dashed #E4D5C0; font-size: 13px; line-height: 1.75; color: #7A5A30; }

        @keyframes misi-rise {
          0% { transform: translateY(0) scale(.8); opacity: 0; }
          12% { opacity: .55; }
          70% { opacity: .32; }
          100% { transform: translateY(-560px) scale(1.1); opacity: 0; }
        }
        @keyframes misi-bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes misi-pulse {
          0%, 100% { transform: translateX(-50%) scaleX(1); opacity: .75; }
          50% { transform: translateX(-50%) scaleX(1.18); opacity: 1; }
        }
        @keyframes misi-dash { to { stroke-dashoffset: -120; } }
        @keyframes misi-panel-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes misi-finish-in {
          from { opacity: 0; transform: translate(-50%, 14px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .misi-panel-in { animation: misi-panel-in .28s ease both; }
        .misi-finish-in { animation: misi-finish-in .32s ease both; }
        .misi-dash { animation: misi-dash 9s linear infinite; }
        .misi-dash-slow { animation-duration: 14s; }
        .misi-dash-fast { animation-duration: 6s; }

        @media (max-width: 1050px) {
          .misi-layout { grid-template-columns: 1fr; }
          .misi-stage { min-height: 480px; }
          .misi-journal { max-height: none; overflow: visible; }
          .misi-journal-body { overflow: visible; padding-right: 0; }
        }
        @media (max-width: 640px) {
          .misi-stage { min-height: 400px; border-radius: 22px; }
          .misi-journal { padding: 16px; border-radius: 22px; }
          .misi-hud { inset: 12px 12px auto 12px; }
          .misi-gauges { display: none; }
          .misi-rail { display: none; }
          .misi-pod { width: 126px; height: 126px; }
          .misi-pod-ring { width: 104px; height: 104px; }
          .misi-pod-glass { width: 88px; height: 88px; }
          .misi-pod-glass .molie { width: 70px; height: 74px; }
          .misi-layer-title { font-size: 24px; }
          .misi-head { gap: 10px; }
          .misi-head h2 { font-size: 27px; }
          .misi-head-actions { width: 100%; flex-wrap: nowrap; }
          .misi-head-actions .btn-secondary { width: auto; flex: 1 1 0; min-width: 0; padding: 10px 12px; }
          .misi-present-grid { grid-template-columns: 1fr; }
          .misi-present-card { padding: 18px; }
          .misi-present-head h3 { font-size: 22px; }
          .misi-finish { white-space: normal; width: calc(100% - 32px); justify-content: center; text-align: center; font-size: 11px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .misi-world { transition: none; }
          .misi-particles span, .misi-pod, .misi-pod-thruster, .misi-dash, .misi-panel-in, .misi-finish-in { animation: none !important; }
          .misi-pod-thruster { opacity: .8; }
        }
      `}</style>
    </div>
  )
}
