import React, { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import type { AdminModuleId, AppPage } from '../types/mysql';

interface NavbarProps {
  currentPage: AppPage;
  activeModule: AdminModuleId;
  onNavigate: (page: AppPage, module?: AdminModuleId) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  activeModule,
  onNavigate,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: Array<{
    label: string;
    page: AppPage;
    module?: AdminModuleId;
    isActive: boolean;
  }> = [
    {
      label: 'Басты бет',
      page: 'home',
      isActive: currentPage === 'home',
    },
    {
      label: 'Басқару ортасы',
      page: 'admin',
      module: 'connection',
      isActive: currentPage === 'admin' && !['users', 'privileges'].includes(activeModule),
    },
    {
      label: 'Пайдаланушылар',
      page: 'admin',
      module: 'users',
      isActive: currentPage === 'admin' && activeModule === 'users',
    },
    {
      label: 'Артықшылықтар',
      page: 'admin',
      module: 'privileges',
      isActive: currentPage === 'admin' && activeModule === 'privileges',
    },
    {
      label: 'Құжаттама',
      page: 'docs',
      isActive: currentPage === 'docs',
    },
  ];

  const handleSelect = (page: AppPage, module?: AdminModuleId) => {
    setDrawerOpen(false);
    onNavigate(page, module);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#050505]/95 backdrop-blur-sm border-b border-dotted border-[#262626]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Logo onClick={() => handleSelect('home')} />

          <nav
            className="hidden lg:flex items-center gap-7"
            aria-label="Негізгі навигация"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSelect(item.page, item.module)}
                className={`text-xs uppercase tracking-[0.12em] whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                  item.isActive
                    ? 'text-[#F5F5F5] border-[#F5F5F5]'
                    : 'text-[#888888] border-transparent hover:text-[#F5F5F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.16em] text-[#F5F5F5] hover:text-white py-2 px-3 border border-transparent hover:border-[#2A2A2A] transition-colors whitespace-nowrap shrink-0"
            aria-label="Мәзірді ашу"
          >
            <span className="hidden sm:inline">МӘЗІР</span>
            <Menu className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex justify-end"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="w-full max-w-sm bg-[#050505] border-l border-[#262626] h-full flex flex-col justify-between p-6 sm:p-8 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-dotted border-[#262626]">
                <Logo onClick={() => handleSelect('home')} />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 text-[#888888] hover:text-[#F5F5F5] border border-[#262626]"
                  aria-label="Мәзірді жабу"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-8 space-y-1">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#888888] mb-3">
                  Беттер
                </p>
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSelect(item.page, item.module)}
                    className={`w-full flex items-center justify-between py-3 px-3 text-left text-sm uppercase tracking-[0.1em] border-b border-dotted border-[#1E1E1E] transition-colors ${
                      item.isActive
                        ? 'text-[#F5F5F5] bg-[#0F0F0F]'
                        : 'text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-[#0A0A0A]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#888888]" />
                  </button>
                ))}
              </div>

              <div className="mt-8 space-y-1">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#888888] mb-3">
                  Әкімшілендіру модульдері
                </p>
                {(
                  [
                    ['connection', 'Қосылым баптаулары'],
                    ['users', 'Пайдаланушылар'],
                    ['privileges', 'Артықшылықтар'],
                    ['roles', 'Рөлдер жүйесі'],
                    ['resources', 'Ресурстарды шектеу'],
                    ['variables', 'Жүйелік айнымалылар'],
                    ['utilities', 'MySQL утилиталары'],
                  ] as Array<[AdminModuleId, string]>
                ).map(([modId, label]) => (
                  <button
                    key={modId}
                    type="button"
                    onClick={() => handleSelect('admin', modId)}
                    className={`w-full flex items-center justify-between py-2.5 px-3 text-left text-xs uppercase tracking-[0.08em] transition-colors ${
                      currentPage === 'admin' && activeModule === modId
                        ? 'text-[#F5F5F5] bg-[#111111]'
                        : 'text-[#888888] hover:text-[#F5F5F5]'
                    }`}
                  >
                    <span>{label}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-dotted border-[#262626] text-[11px] text-[#888888]">
              MYSQL ADMINPRO — Деректер базасын басқарудың заманауи ортасы.
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
