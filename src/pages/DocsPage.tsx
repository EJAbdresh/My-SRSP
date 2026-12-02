import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DottedDivider } from '../components/common/DottedDivider';
import type { AdminModuleId, AppPage } from '../types/mysql';

interface DocsPageProps {
  onNavigate: (page: AppPage, module?: AdminModuleId) => void;
}

export const DocsPage: React.FC<DocsPageProps> = ({ onNavigate }) => {
  return (
    <main className="bg-[#050505] text-[#F5F5F5]">
      <div className="max-w-[1000px] mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-12">
        <div className="space-y-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#888888]">
            ТЕХНИКАЛЫҚ ҚҰЖАТТАМА
          </p>
          <h1 className="font-pixel text-xl sm:text-3xl leading-[1.45] uppercase tracking-[0.06em]">
            MYSQL ADMINPRO ҚҰЖАТТАМАСЫ
          </h1>
          <p className="text-sm sm:text-base text-[#A3A3A3] leading-relaxed max-w-2xl">
            Платформа архитектурасы, серверлік баптаулар, қауіпсіздік қағидалары және
            әкімшілендіру модульдері бойынша толық нұсқаулық.
          </p>
        </div>

        <DottedDivider />

        <section className="space-y-4">
          <h2 className="text-base font-semibold uppercase tracking-[0.12em]">
            01. Жүйе архитектурасы
          </h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            MYSQL ADMINPRO үш деңгейлі архитектура бойынша жұмыс істейді: React + TypeScript
            клиенттік интерфейсі, Express серверлік API қабаты және{' '}
            <span className="font-mono text-[#F5F5F5]">mysql2/promise</span> кітапханасы арқылы
            нақты MySQL серверімен байланыс. Деректер базасының құпиясөздері ешқашан
            браузерге қайтарылмайды және клиенттік жадта сақталмайды.
          </p>
        </section>

        <DottedDivider />

        <section className="space-y-4">
          <h2 className="text-base font-semibold uppercase tracking-[0.12em]">
            02. Орта айнымалылары (.env)
          </h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            Әдепкі қосылым параметрлерін серверлік орта деңгейінде баптау үшін{' '}
            <span className="font-mono text-[#F5F5F5]">.env</span> файлында келесі
            айнымалыларды көрсетуге болады:
          </p>
          <pre className="p-5 border border-[#242424] bg-[#080808] font-mono text-xs text-[#E5E5E5] overflow-x-auto leading-relaxed">
{`MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_secure_password
MYSQL_DATABASE=mysql
ADMIN_PASSCODE=your_admin_passcode`}
          </pre>
        </section>

        <DottedDivider />

        <section className="space-y-5">
          <h2 className="text-base font-semibold uppercase tracking-[0.12em]">
            03. Негізгі басқару модульдері
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Модуль A — Пайдаланушылар',
                desc: 'MySQL тіркелгілерін (user@host) құру, аутентификация плагинін таңдау, құпиясөзді ауыстыру, тіркелгіні уақытша бұғаттау/ашу және жою.',
                mod: 'users' as AdminModuleId,
              },
              {
                title: 'Модуль B — Артықшылықтар',
                desc: 'Жаһандық (*.*), деректер базасы (db.*), кесте және жеке баған деңгейінде GRANT / REVOKE операцияларын орындау.',
                mod: 'privileges' as AdminModuleId,
              },
              {
                title: 'Модуль C — Рөлдер жүйесі',
                desc: 'MySQL 8.0+ серверлерінде рөлдерді құру, пайдаланушыларға тағайындау, қайтарып алу және SET DEFAULT ROLE орнату.',
                mod: 'roles' as AdminModuleId,
              },
              {
                title: 'Модуль D — Ресурстарды шектеу',
                desc: 'MAX_QUERIES_PER_HOUR, MAX_UPDATES_PER_HOUR, MAX_CONNECTIONS_PER_HOUR және MAX_USER_CONNECTIONS лимиттерін басқару.',
                mod: 'resources' as AdminModuleId,
              },
              {
                title: 'Модуль E — Жүйелік айнымалылар',
                desc: 'GLOBAL және SESSION деңгейіндегі серверлік айнымалыларды іздеу, сипаттамасын көру және динамикалық мәндерін жаңарту.',
                mod: 'variables' as AdminModuleId,
              },
              {
                title: 'Модуль F — MySQL утилиталары',
                desc: 'mysql, mysqladmin, mysqlcheck, mysqldump, mysqlshow және perror құралдарын қауіпсіз серверлік орта арқылы орындау.',
                mod: 'utilities' as AdminModuleId,
              },
            ].map((item) => (
              <div key={item.title} className="border border-[#222222] bg-[#070707] p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#888888] mt-2 leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('admin', item.mod)}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] self-start"
                >
                  <span>Модульге өту</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <DottedDivider />

        <section className="space-y-4">
          <h2 className="text-base font-semibold uppercase tracking-[0.12em]">
            04. Қауіпсіздік стандарттары
          </h2>
          <ul className="space-y-2.5 text-sm text-[#A3A3A3]">
            <li>• Барлық SQL сұраныстары идентификаторларды тексеру және параметрлеу арқылы орындалады.</li>
            <li>• Әкімші сессиясының токені тек жедел жадта сақталады (localStorage қолданылмайды).</li>
            <li>• Пайдаланушылар мен рөлдерді жою алдында міндетті растау терезесі көрсетіледі.</li>
            <li>• Командалық утилиталар тек авторизацияланған әкімші сессиясы арқылы шектеулі параметрлермен іске қосылады.</li>
          </ul>
        </section>
      </div>
    </main>
  );
};
