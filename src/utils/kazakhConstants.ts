import type { UtilityId } from '../types/mysql';

export const PRIVILEGE_OPTIONS = [
  { id: 'SELECT', label: 'SELECT', desc: 'Деректерді оқу' },
  { id: 'INSERT', label: 'INSERT', desc: 'Жаңа жазба қосу' },
  { id: 'UPDATE', label: 'UPDATE', desc: 'Деректерді жаңарту' },
  { id: 'DELETE', label: 'DELETE', desc: 'Жазбаларды жою' },
  { id: 'CREATE', label: 'CREATE', desc: 'Кесте мен база құру' },
  { id: 'DROP', label: 'DROP', desc: 'Кесте мен базаны жою' },
  { id: 'ALTER', label: 'ALTER', desc: 'Кесте құрылымын өзгерту' },
  { id: 'INDEX', label: 'INDEX', desc: 'Индекс құру және жою' },
  { id: 'REFERENCES', label: 'REFERENCES', desc: 'Сыртқы кілт байланыстары' },
  { id: 'CREATE VIEW', label: 'CREATE VIEW', desc: 'Көріністер (VIEW) құру' },
  { id: 'SHOW VIEW', label: 'SHOW VIEW', desc: 'Көріністерді қарау' },
  { id: 'EXECUTE', label: 'EXECUTE', desc: 'Сақталған процедураларды орындау' },
  { id: 'CREATE ROUTINE', label: 'CREATE ROUTINE', desc: 'Процедура мен функция құру' },
  { id: 'TRIGGER', label: 'TRIGGER', desc: 'Триггерлерді басқару' },
  { id: 'EVENT', label: 'EVENT', desc: 'Жоспарлы оқиғаларды басқару' },
  { id: 'LOCK TABLES', label: 'LOCK TABLES', desc: 'Кестелерді оқшаулау' },
  { id: 'CREATE TEMPORARY TABLES', label: 'CREATE TEMPORARY TABLES', desc: 'Уақытша кестелер құру' },
  { id: 'SHOW DATABASES', label: 'SHOW DATABASES', desc: 'Барлық базалар тізімін көру' },
  { id: 'PROCESS', label: 'PROCESS', desc: 'Ағымдағы процестерді қарау' },
  { id: 'RELOAD', label: 'RELOAD', desc: 'FLUSH операцияларын орындау' },
  { id: 'CREATE USER', label: 'CREATE USER', desc: 'Пайдаланушыларды басқару' },
  { id: 'ALL PRIVILEGES', label: 'ALL PRIVILEGES', desc: 'Барлық артықшылықтар' },
];

export const COLUMN_LEVEL_PRIVILEGES = ['SELECT', 'INSERT', 'UPDATE', 'REFERENCES'];

export const VARIABLE_DESCRIPTIONS_KZ: Record<string, string> = {
  max_connections: 'Серверге бір уақытта рұқсат етілетін ең жоғары клиенттік қосылымдар саны.',
  max_allowed_packet: 'Бір пакет немесе сұраныс буферінің максималды өлшемі (байтпен).',
  innodb_buffer_pool_size: 'InnoDB кестелері мен индекстерін кэштеуге бөлінетін жедел жад көлемі.',
  wait_timeout: 'Белсенді емес интерактивті емес қосылым жабылғанға дейінгі күту уақыты (секунд).',
  interactive_timeout: 'Интерактивті қосылымның бос тұру уақыты шегі (секунд).',
  character_set_server: 'Сервер деңгейіндегі әдепкі таңбалар жиыны (UTF8MB4 ұсынылады).',
  collation_server: 'Сервер деңгейіндегі әдепкі салыстыру (сұрыптау) ережесі.',
  sql_mode: 'SQL синтаксисі мен деректерді тексеру ережелерін анықтайтын режимдер тізімі.',
  general_log: 'Барлық орындалатын SQL сұраныстарын жалпы журналға жазу күйі.',
  slow_query_log: 'Баяу орындалатын сұраныстарды тіркеу журналының қосулы/өшірулі күйі.',
  long_query_time: 'Сұранысты баяу деп санауға арналған уақыт шегі (секунд).',
  autocommit: 'Әрбір SQL сұранысынан кейін транзакцияны автоматты бекіту режимі.',
  time_zone: 'Сервердің ағымдағы уақыт белдеуі.',
  read_only: 'Серверді тек оқу режиміне ауыстыру (SUPER/SYSTEM_VARIABLES_ADMIN рұқсаты барлардан басқа).',
  version: 'Орнатылған MySQL серверінің нұсқасы.',
  datadir: 'MySQL деректер файлдары сақталатын серверлік каталог жолы.',
  port: 'MySQL сервері тыңдайтын TCP желілік порты.',
  bind_address: 'Сервер қосылымдарды қабылдайтын IP-мекенжай.',
};

export interface UtilityMetadata {
  id: UtilityId;
  name: string;
  purpose: string;
  exampleCommand: string;
  description: string;
}

export const MYSQL_UTILITIES: UtilityMetadata[] = [
  {
    id: 'mysql',
    name: 'mysql',
    purpose: 'MySQL серверіне қосылу және SQL сұраныстарын орындау.',
    exampleCommand: 'mysql -h 127.0.0.1 -P 3306 -u root -p -e "SHOW DATABASES;"',
    description:
      'Интерактивті немесе пакеттік режимде SQL сұраныстарын орындауға, кесте құрылымдарын тексеруге және әкімшілік пәрмендерді жіберуге арналған негізгі клиенттік утилита.',
  },
  {
    id: 'mysqladmin',
    name: 'mysqladmin',
    purpose: 'Серверді басқару және күйін тексеру.',
    exampleCommand: 'mysqladmin -h 127.0.0.1 -u root -p status',
    description:
      'Сервердің жұмысқа қабілеттілігін (ping), нұсқасын, белсенді ағындарын (processlist) және кеңейтілген статистикасын жылдам тексеруге арналған басқару құралы.',
  },
  {
    id: 'mysqlcheck',
    name: 'mysqlcheck',
    purpose: 'Деректер базаларын тексеру және оңтайландыру.',
    exampleCommand: 'mysqlcheck -u root -p --check mysql',
    description:
      'Сервер жұмысын тоқтатпай кестелердің бүтіндігін тексеру (CHECK), статистиканы жаңарту (ANALYZE) және индекстерді оңтайландыру (OPTIMIZE) операцияларын орындайды.',
  },
  {
    id: 'mysqldump',
    name: 'mysqldump',
    purpose: 'Деректер базасының резервтік көшірмесін жасау.',
    exampleCommand: 'mysqldump -u root -p --no-data mysql',
    description:
      'Деректер базасы немесе жеке кестелердің логикалық SQL көшірмесін (DDL құрылымын) қалыптастыруға және миграцияға дайындауға арналған резервтік көшірме утилитасы.',
  },
  {
    id: 'mysqlshow',
    name: 'mysqlshow',
    purpose: 'Сервердегі деректер базалары мен кестелерді қарау.',
    exampleCommand: 'mysqlshow -u root -p mysql',
    description:
      'MySQL серверіндегі қолжетімді деректер базаларын, таңдалған базадағы кестелер тізімін, сақтау қозғалтқыштарын және жол сандарын жылдам шолуға мүмкіндік береді.',
  },
  {
    id: 'perror',
    name: 'perror',
    purpose: 'MySQL қателерінің кодтарын түсіндіру.',
    exampleCommand: 'perror 1045',
    description:
      'Операциялық жүйе немесе MySQL сервері қайтарған сандық қате кодтарының (мысалы, 1045, 1062, 2003) мағынасын және себебін анықтауға арналған диагностикалық анықтамалық.',
  },
];

export function formatUptimeKazakh(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} күн ${hours} сағ`;
  if (hours > 0) return `${hours} сағ ${mins} мин`;
  return `${mins} мин`;
}
