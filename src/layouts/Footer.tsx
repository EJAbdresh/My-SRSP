import React, { useState } from 'react';
import { Modal } from '../components/common/Modal';
import type { AppPage } from '../types/mysql';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [infoModal, setInfoModal] = useState<'about' | 'contact' | null>(null);

  return (
    <>
      <footer className="border-t border-dotted border-[#2A2A2A] bg-[#050505]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.14em]">
            <span className="font-pixel text-[11px] text-[#F5F5F5] tracking-[0.16em]">
              MYSQL ADMINPRO
            </span>
            <button
              type="button"
              onClick={() => {
                onNavigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[#888888] hover:text-[#F5F5F5] underline underline-offset-4 decoration-[#333333] hover:decoration-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              Басты бет
            </button>
            <button
              type="button"
              onClick={() => onNavigate('docs')}
              className="text-[#888888] hover:text-[#F5F5F5] underline underline-offset-4 decoration-[#333333] hover:decoration-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              Құжаттама
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="text-[#888888] hover:text-[#F5F5F5] underline underline-offset-4 decoration-[#333333] hover:decoration-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              Жоба туралы
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('contact')}
              className="text-[#888888] hover:text-[#F5F5F5] underline underline-offset-4 decoration-[#333333] hover:decoration-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              Байланыс
            </button>
          </div>

          <p className="text-[11px] uppercase tracking-[0.12em] text-[#888888]">
            © 2026 MYSQL ADMINPRO. Барлық құқықтар қорғалған.
          </p>
        </div>
      </footer>

      <Modal
        open={infoModal === 'about'}
        onClose={() => setInfoModal(null)}
        title="Жоба туралы"
        subtitle="MYSQL ADMINPRO — Деректер базасын басқарудың заманауи ортасы."
      >
        <div className="space-y-4 text-sm text-[#CCCCCC] leading-relaxed">
          <p>
            MYSQL ADMINPRO — MySQL серверлерінің пайдаланушыларын, қол жеткізу құқықтарын,
            рөлдер жүйесін, ресурс шектеулерін және жүйелік айнымалыларын қауіпсіз әрі
            орталықтандырылған түрде әкімшілендіруге арналған веб-платформа.
          </p>
          <p className="text-[#888888]">
            Архитектура: React + TypeScript интерфейсі, Express серверлік API қабаты және
            mysql2/promise негізіндегі тікелей MySQL серверлік байланысы. Деректер базасының
            құпиясөздері клиенттік кодта сақталмайды.
          </p>
        </div>
      </Modal>

      <Modal
        open={infoModal === 'contact'}
        onClose={() => setInfoModal(null)}
        title="Байланыс"
        subtitle="Техникалық қолдау және әкімшілік ақпарат"
      >
        <div className="space-y-4 text-sm text-[#CCCCCC] leading-relaxed">
          <p>
            Серверлік қосылым, рөлдер баптауы немесе қауіпсіздік конфигурациясы бойынша
            ұсыныстар мен сұрақтар үшін жүйе әкімшісіне немесе техникалық бөлімге хабарласыңыз.
          </p>
          <div className="border border-[#262626] p-4 font-mono text-xs space-y-2 bg-[#050505]">
            <div className="flex justify-between">
              <span className="text-[#888888]">Электрондық пошта:</span>
              <span className="text-[#F5F5F5]">admin@mysql-adminpro.kz</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#888888]">Хаттама:</span>
              <span className="text-[#F5F5F5]">MySQL TCP/IP (3306)</span>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};
