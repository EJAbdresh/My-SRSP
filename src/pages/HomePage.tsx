import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DottedDivider } from '../components/common/DottedDivider';
import { HeroGeometry3D } from '../components/common/HeroGeometry3D';
import type { AdminModuleId, AppPage, PublicServerStatus } from '../types/mysql';

interface HomePageProps {
  status: PublicServerStatus | null;
  statusLoading: boolean;
  onNavigate: (page: AppPage, module?: AdminModuleId) => void;
}

const FEATURES: Array<{
  num: string;
  title: string;
  description: string;
  module: AdminModuleId;
  icon: React.ReactNode;
}> = [
  {
    num: '01',
    title: 'ПАЙДАЛАНУШЫЛАРДЫ БАСҚАРУ',
    description: 'MySQL пайдаланушыларын құру, өңдеу, қарау және жою.',
    module: 'users',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.25" />
        <path d="M7.5 17.5C8.3 15.2 10 14 12 14C14 14 15.7 15.2 16.5 17.5" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'ҚОЛ ЖЕТКІЗУ ҚҰҚЫҚТАРЫ',
    description: 'Деректер базасына, кестелерге және бағандарға арналған артықшылықтарды басқару.',
    module: 'privileges',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" stroke="currentColor" strokeWidth="1.25" />
        <path d="M8 10V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V10" stroke="currentColor" strokeWidth="1.25" />
        <line x1="12" y1="13.5" x2="12" y2="16.5" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'РӨЛДЕР ЖҮЙЕСІ',
    description: 'Рөлдерді құру, пайдаланушыларға тағайындау және құқықтарды басқару.',
    module: 'roles',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,3 21,8 21,16 12,21 3,16 3,8" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    ),
  },
  {
    num: '04',
    title: 'СЕРВЕР МОНИТОРИНГІ',
    description: 'Жүйелік айнымалыларды, ресурстарды және сервер күйін бақылау.',
    module: 'variables',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" stroke="currentColor" strokeWidth="1.25" />
        <polyline points="6,14 9.5,10.5 13,13.5 18,8" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    ),
  },
];

const STATS = [
  { value: '06', label: 'Әкімшілендіру модульдері' },
  { value: '06', label: 'Басқару құралдары' },
  { value: '04', label: 'Қолдау көрсетілетін операциялар' },
  { value: '04', label: 'Қауіпсіздік деңгейлері' },
];

export const HomePage: React.FC<HomePageProps> = ({
  status,
  statusLoading,
  onNavigate,
}) => {
  return (
    <main className="bg-[#050505] text-[#F5F5F5]">
      {/* SECTION 2 — HERO */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#888888]">
              MYSQL ADMINISTRATION PLATFORM
            </p>

            <h1 className="font-pixel text-[clamp(1.4rem,2.9vw,2.45rem)] leading-[1.45] tracking-[0.04em] uppercase text-[#F5F5F5]">
              ДЕРЕКТЕР
              <br />
              БАЗАСЫН
              <br />
              БАСҚАРУДЫҢ
              <br />
              ЖАҢА ДЕҢГЕЙІ
            </h1>

            <p className="text-[15px] sm:text-base text-[#A3A3A3] leading-relaxed max-w-lg">
              MySQL серверін, пайдаланушыларды, қол жеткізу құқықтарын және жүйелік
              параметрлерді бір ортада басқарыңыз.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('admin', 'connection')}
                className="inline-flex items-center gap-4 px-6 py-3.5 border border-[#404040] bg-[#050505] text-[#F5F5F5] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#F5F5F5] hover:text-[#050505] hover:border-[#F5F5F5] transition-colors whitespace-nowrap"
              >
                <span>БАСҚАРУ ОРТАСЫНА ӨТУ</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroGeometry3D />
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <DottedDivider />
      </div>

      {/* SECTION 3 — CORE FEATURES */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <h2 className="text-xl sm:text-2xl font-medium uppercase tracking-[0.14em] text-[#F5F5F5]">
              БАСҚАРУ МҮМКІНДІКТЕРІ
            </h2>
            <div className="w-10 h-[1px] bg-[#F5F5F5] mt-3" />
          </div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">
            Деректер базасын басқарудың заманауи ортасы
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[#1E1E1E]">
          {FEATURES.map((feat, idx) => (
            <button
              key={feat.num}
              type="button"
              onClick={() => onNavigate('admin', feat.module)}
              className={`group text-left p-7 bg-[#050505] hover:bg-[#0B0B0B] transition-colors flex flex-col justify-between min-h-[230px] ${
                idx < FEATURES.length - 1
                  ? 'border-b md:border-b-0 lg:border-r border-dotted border-[#262626]'
                  : ''
              } ${idx === 1 ? 'md:border-r-0 lg:border-r' : ''} ${
                idx < 2 ? 'md:border-b lg:border-b-0' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[#888888] group-hover:text-[#F5F5F5] transition-colors">
                  <span className="font-mono text-xs tracking-[0.16em] tabular-nums">
                    {feat.num}
                  </span>
                  {feat.icon}
                </div>
                <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.08em] text-[#F5F5F5]">
                  {feat.title}
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-[#888888] group-hover:text-[#B5B5B5] transition-colors">
                  {feat.description}
                </p>
              </div>
              <div className="mt-6 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#737373] group-hover:text-[#F5F5F5] transition-colors">
                <span>Ашу</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <DottedDivider />
      </div>

      {/* SECTION 4 — ADMINISTRATION PREVIEW (EX8 ASYMMETRIC EDITORIAL BLOCK) */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Vertical label + Architectural Schematic */}
          <div className="lg:col-span-5 flex items-center gap-6">
            <div className="hidden sm:flex items-center justify-center w-6 shrink-0">
              <span className="text-[11px] uppercase tracking-[0.26em] text-[#888888] [writing-mode:vertical-rl] rotate-180 whitespace-nowrap">
                СЕРВЕР КҮЙІ
              </span>
            </div>

            <div className="w-full border border-[#222222] bg-[#080808] p-6 relative overflow-hidden">
              {/* Monochrome wireframe architectural schematic SVG */}
              <svg
                viewBox="0 0 360 280"
                className="w-full h-auto text-[#F5F5F5]"
                fill="none"
                aria-label="MySQL сервер архитектурасының сызбасы"
              >
                <rect x="16" y="16" width="328" height="248" stroke="#222222" strokeWidth="1" strokeDasharray="3 3" />
                {/* Server stack wireframe */}
                <rect x="44" y="46" width="272" height="44" stroke="#555555" strokeWidth="1.2" />
                <line x1="60" y1="68" x2="140" y2="68" stroke="#F5F5F5" strokeWidth="1.2" />
                <rect x="278" y="61" width="22" height="14" stroke="#888888" strokeWidth="1" />

                <rect x="44" y="106" width="272" height="44" stroke="#555555" strokeWidth="1.2" />
                <line x1="60" y1="128" x2="176" y2="128" stroke="#A3A3A3" strokeWidth="1.2" />
                <rect x="278" y="121" width="22" height="14" stroke="#888888" strokeWidth="1" />

                <rect x="44" y="166" width="272" height="44" stroke="#555555" strokeWidth="1.2" />
                <line x1="60" y1="188" x2="124" y2="188" stroke="#737373" strokeWidth="1.2" />
                <rect x="278" y="181" width="22" height="14" stroke="#888888" strokeWidth="1" />

                {/* Connection lines */}
                <line x1="180" y1="210" x2="180" y2="238" stroke="#444444" strokeWidth="1" />
                <line x1="88" y1="238" x2="272" y2="238" stroke="#444444" strokeWidth="1" />
                <circle cx="88" cy="238" r="3" stroke="#F5F5F5" strokeWidth="1.2" fill="#050505" />
                <circle cx="180" cy="238" r="3" stroke="#F5F5F5" strokeWidth="1.2" fill="#050505" />
                <circle cx="272" cy="238" r="3" stroke="#F5F5F5" strokeWidth="1.2" fill="#050505" />
              </svg>
              <div className="mt-4 pt-3 border-t border-dotted border-[#222222] flex items-center justify-between font-mono text-[11px] text-[#888888]">
                <span>Хаттама: TCP/IP</span>
                <span>mysql2/promise</span>
              </div>
            </div>
          </div>

          {/* Right side: Actual backend server telemetry */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium uppercase tracking-[0.14em] text-[#F5F5F5]">
                БАСҚАРУ ОРТАСЫНА ШОЛУ
              </h2>
              <div className="w-10 h-[1px] bg-[#F5F5F5] mt-3" />
            </div>

            <div className="border-t border-dotted border-[#262626] divide-y divide-dotted divide-[#262626] text-sm">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">MySQL серверінің күйі</span>
                <span className="font-mono text-xs uppercase tracking-wider text-[#F5F5F5]">
                  {statusLoading
                    ? 'Тексерілуде...'
                    : status?.connected
                      ? 'ҚОСЫЛҒАН'
                      : 'ҚОСЫЛМАҒАН'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">Сервер нұсқасы</span>
                <span className="font-mono text-xs text-[#F5F5F5] tabular-nums">
                  {status?.version ?? 'Бапталмаған'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">Қосылым күйі</span>
                <span className="font-mono text-xs text-[#F5F5F5] tabular-nums">
                  {status?.connected && status.hostLabel
                    ? status.hostLabel
                    : status?.envConfigured
                      ? `${status.hostLabel} (Қолжетімсіз)`
                      : 'Қосылым баптауларын енгізу қажет'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">Пайдаланушылар саны</span>
                <span className="font-mono text-xs text-[#F5F5F5] tabular-nums">
                  {status?.userCount !== null && status?.userCount !== undefined
                    ? status.userCount
                    : '—'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">Деректер базалары саны</span>
                <span className="font-mono text-xs text-[#F5F5F5] tabular-nums">
                  {status?.databaseCount !== null && status?.databaseCount !== undefined
                    ? status.databaseCount
                    : '—'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#888888]">Белсенді қосылымдар</span>
                <span className="font-mono text-xs text-[#F5F5F5] tabular-nums">
                  {status?.activeConnections !== null && status?.activeConnections !== undefined
                    ? status.activeConnections
                    : '—'}
                </span>
              </div>
            </div>

            {!statusLoading && !status?.connected && (
              <p className="text-xs text-[#888888] leading-relaxed">
                {status?.errorMessage ||
                  'Тікелей MySQL серверіне қосылу үшін хост, порт, пайдаланушы аты және құпиясөз параметрлерін баптаңыз.'}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('admin', 'connection')}
                className="inline-flex items-center gap-4 px-6 py-3.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-white transition-colors whitespace-nowrap"
              >
                <span>БАСҚАРУ ОРТАСЫН АШУ</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('docs')}
                className="text-xs uppercase tracking-[0.14em] text-[#888888] hover:text-[#F5F5F5] underline underline-offset-4 decoration-[#333333] hover:decoration-[#F5F5F5] transition-colors whitespace-nowrap"
              >
                ТОЛЫҚ АҚПАРАТ
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <DottedDivider />
      </div>

      {/* SECTION 5 — WHY MYSQL ADMINPRO? (EX8 GEOMETRIC MOTIF + EDITORIAL SPLIT) */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Bold monochrome geometric interlocking mark inspired by EX8 */}
          <div className="lg:col-span-5 flex justify-center lg:justify-start">
            <svg
              viewBox="0 0 320 180"
              className="w-full max-w-[300px] h-auto text-[#F5F5F5]"
              fill="none"
              aria-hidden="true"
            >
              {/* Layered extrusion shadow outline */}
              <g transform="translate(0, 14)" stroke="#444444" strokeWidth="1.5">
                <path d="M40 30 L85 75 L40 120 M115 30 L70 75 L115 120" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M135 30 L180 75 L135 120 M210 30 L165 75 L210 120" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M230 30 L275 75 L230 120" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {/* Primary monochrome crisp white geometric motif */}
              <g stroke="#F5F5F5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M40 30 L85 75 L40 120 M115 30 L70 75 L115 120" strokeWidth="26" />
                <path d="M135 30 L180 75 L135 120 M210 30 L165 75 L210 120" strokeWidth="26" />
                <path d="M230 30 L275 75 L230 120" strokeWidth="26" />
              </g>
              {/* Crisp pixel cutouts */}
              <rect x="65" y="63" width="24" height="24" fill="#050505" />
              <rect x="160" y="63" width="24" height="24" fill="#050505" />
              <circle cx="275" cy="40" r="10" fill="#F5F5F5" />
            </svg>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium uppercase tracking-[0.14em] text-[#F5F5F5]">
                НЕГЕ MYSQL ADMINPRO?
              </h2>
              <div className="w-10 h-[1px] bg-[#F5F5F5] mt-3" />
            </div>

            <p className="text-[15px] text-[#A3A3A3] leading-relaxed max-w-xl">
              Деректер базасын әкімшілендіруді қарапайым, түсінікті және тиімді ету үшін
              жасалған басқару ортасы.
            </p>

            <ul className="space-y-3 pt-1">
              <li className="flex items-center gap-4 text-sm text-[#E5E5E5] border-b border-dotted border-[#222222] pb-3">
                <span className="font-mono text-xs text-[#888888] tabular-nums">01</span>
                <span>Бір орталықтан басқару.</span>
              </li>
              <li className="flex items-center gap-4 text-sm text-[#E5E5E5] border-b border-dotted border-[#222222] pb-3">
                <span className="font-mono text-xs text-[#888888] tabular-nums">02</span>
                <span>Қауіпсіз қол жеткізуді бақылау.</span>
              </li>
              <li className="flex items-center gap-4 text-sm text-[#E5E5E5] border-b border-dotted border-[#222222] pb-3">
                <span className="font-mono text-xs text-[#888888] tabular-nums">03</span>
                <span>Әкімшілендіру процестерін жеңілдету.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <DottedDivider />
      </div>

      {/* SECTION 6 — STATISTICS */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className={`py-6 px-4 text-center ${
                idx < STATS.length - 1 ? 'lg:border-r lg:border-dotted lg:border-[#2A2A2A]' : ''
              } ${idx % 2 === 0 ? 'border-r border-dotted border-[#2A2A2A] lg:border-r' : ''} ${
                idx < 2 ? 'border-b border-dotted border-[#2A2A2A] lg:border-b-0' : ''
              }`}
            >
              <div className="font-pixel text-2xl sm:text-4xl text-[#F5F5F5] tabular-nums tracking-wider">
                {stat.value}
              </div>
              <p className="mt-3 text-xs text-[#888888] tracking-wide">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};
