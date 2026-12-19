export type UserAccent =
  | "cyan"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "indigo"
  | "sky"
  | "magenta";

export type UserDirection = "engineering" | "design" | "ai" | "platform" | "quality";

export type LeaderboardPeriod = "week" | "month" | "year";

export type UserPeriodStats = {
  score: number;
  delta: number;
  tasks: number;
  commits: number;
  reviews: number;
  aiRuns: number;
};

export type UserAchievement = {
  id: string;
  title: string;
  description: string;
  icon:
    | "flame"
    | "git"
    | "bot"
    | "star"
    | "shield"
    | "trophy"
    | "sparkles"
    | "layers"
    | "target"
    | "zap"
    | "book"
    | "users";
  accent: UserAccent;
  unlocked: boolean;
  unlockedAt?: string;
  progress?: number;
  requirement?: string;
};

export type UserActivityKind =
  | "commit"
  | "task"
  | "review"
  | "doc"
  | "ai"
  | "portfolio"
  | "achievement";

export type UserActivity = {
  id: string;
  kind: UserActivityKind;
  title: string;
  detail: string;
  target?: string;
  time: string;
  accent: UserAccent;
};

export type UserProject = {
  name: string;
  description: string;
  language: string;
  accent: UserAccent;
  stars: number;
  forks: number;
  progress: number;
  tags: string[];
  href: string;
};

export type DemoUser = {
  username: string;
  name: string;
  role: string;
  initials: string;
  accent: UserAccent;
  direction: UserDirection;
  location: string;
  company: string;
  website: string;
  email: string;
  joined: string;
  availability: string;
  bio: string;
  headline: string;
  portfolioSlug?: string;
  verified: boolean;
  followers: number;
  following: number;
  skills: string[];
  organizations: { name: string; role: string }[];
  stats: {
    tasks: number;
    commits: number;
    reviews: number;
    aiRuns: number;
    projects: number;
    views: number;
  };
  streak: { current: number; longest: number };
  contributionSeed: number;
  contributionIntensity: number;
  periods: Record<LeaderboardPeriod, UserPeriodStats>;
  achievements: UserAchievement[];
  activity: UserActivity[];
  pinned: UserProject[];
};

/* -------------------------------------------------------------------------- */
/*  Contribution graph (deterministic, 53 weeks × 7 days, ending today)       */
/* -------------------------------------------------------------------------- */

const WEEKS = 53;
const DAYS = 7;
export const CONTRIBUTION_CELLS = WEEKS * DAYS;
export const CONTRIBUTION_TODAY_INDEX = 369;

function pseudoRandom(seed: number, index: number) {
  const value = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Генерирует 371 значение 0–4 (уровень вклада за день).
 * Детерминированно — одинаково на сервере и клиенте.
 */
export function buildContributions(seed: number, intensity: number) {
  const cells: number[] = [];
  for (let index = 0; index < CONTRIBUTION_CELLS; index += 1) {
    if (index > CONTRIBUTION_TODAY_INDEX) {
      cells.push(0);
      continue;
    }
    const week = Math.floor(index / DAYS);
    const day = index % DAYS;
    const recency = 0.42 + (week / (WEEKS - 1)) * 0.82;
    const weekend = day >= 5 ? 0.58 : 1;
    const energy =
      pseudoRandom(seed, index) * intensity * recency * weekend;
    if (energy < 0.19) cells.push(0);
    else if (energy < 0.38) cells.push(1);
    else if (energy < 0.62) cells.push(2);
    else if (energy < 0.9) cells.push(3);
    else cells.push(4);
  }
  return cells;
}

export function contributionTotal(cells: number[]) {
  return cells.reduce((sum, level) => sum + level, 0) * 2;
}

export const contributionStart = new Date(Date.UTC(2025, 11, 15));

export function contributionDate(index: number) {
  return new Date(
    contributionStart.getTime() + index * 24 * 60 * 60 * 1000,
  );
}

/* -------------------------------------------------------------------------- */
/*  Demo people                                                               */
/* -------------------------------------------------------------------------- */

export const demoUsers: DemoUser[] = [
  {
    username: "lev",
    name: "Лев Верещагин",
    role: "AI / Platform Engineer",
    initials: "ЛВ",
    accent: "emerald",
    direction: "ai",
    location: "Ереван · remote",
    company: "NodiFly Labs",
    website: "lev.systems",
    email: "hello@lev.systems",
    joined: "март 2024",
    availability: "Открыт к сложным задачам",
    headline: "Строю AI-системы, которым можно доверять.",
    bio: "Проектирую контекстные движки и агентные пайплайны. Люблю проверяемые ответы, честные guardrails и графы, где у каждого вывода есть источник.",
    portfolioSlug: "lev-vereshchagin",
    verified: true,
    followers: 1750,
    following: 98,
    skills: ["TypeScript", "PostgreSQL", "pgvector", "LLM orchestration", "Supabase", "Rust"],
    organizations: [
      { name: "NodiFly Labs", role: "Staff Engineer" },
      { name: "Context Protocol", role: "Maintainer" },
    ],
    stats: {
      tasks: 132,
      commits: 402,
      reviews: 110,
      aiRuns: 214,
      projects: 15,
      views: 6400,
    },
    streak: { current: 31, longest: 88 },
    contributionSeed: 47,
    contributionIntensity: 1.62,
    periods: {
      week: { score: 1180, delta: 14.2, tasks: 18, commits: 42, reviews: 12, aiRuns: 31 },
      month: { score: 4120, delta: 9.6, tasks: 64, commits: 148, reviews: 38, aiRuns: 104 },
      year: { score: 34100, delta: 22.4, tasks: 486, commits: 1108, reviews: 284, aiRuns: 812 },
    },
    achievements: [
      { id: "lev-1", title: "AI-дирижёр", description: "Запустил 200+ контекстных прогонов без галлюцинаций.", icon: "bot", accent: "emerald", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "lev-2", title: "Серия 30 дней", description: "Тридцать дней подряд вносил вклад в граф.", icon: "flame", accent: "amber", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "lev-3", title: "Архитектор контекста", description: "Связал 100+ документов с задачами и коммитами.", icon: "layers", accent: "cyan", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "lev-4", title: "Guardrail-страж", description: "Остановил 25 завершений заблокированных задач.", icon: "shield", accent: "violet", unlocked: true, unlockedAt: "август 2026" },
      { id: "lev-5", title: "Серия 100 дней", description: "Легендарная дисциплина в графе.", icon: "trophy", accent: "rose", unlocked: false, progress: 31, requirement: "31 / 100 дней" },
    ],
    activity: [
      { id: "lev-a1", kind: "ai", title: "Собрал контекстную капсулу для NF-35", detail: "9 узлов графа · 2 400 токенов вместо 14 000", target: "NF-35", time: "12 мин назад", accent: "emerald" },
      { id: "lev-a2", kind: "commit", title: "feat(context): ранжирование доказательств", detail: "Коммит 7c1e9a4 · +184 −22", target: "a4f19c2", time: "48 мин назад", accent: "cyan" },
      { id: "lev-a3", kind: "review", title: "Одобрил ревью NF-27", detail: "Gitea webhook → git_links: обработаны краевые случаи", target: "NF-27", time: "2 ч назад", accent: "violet" },
      { id: "lev-a4", kind: "doc", title: "Обновил ADR-004 о контекстных окнах", detail: "Добавил лимиты и стратегию деградации", target: "ADR-004", time: "вчера", accent: "amber" },
      { id: "lev-a5", kind: "task", title: "Закрыл задачу NF-41", detail: "Диспетчер сам предложил декомпозицию на три узла", target: "NF-41", time: "вчера", accent: "emerald" },
    ],
    pinned: [
      { name: "nodifly/context-engine", description: "Контекстные капсулы и ранжирование подграфа для AI-диспетчера.", language: "TypeScript", accent: "emerald", stars: 1284, forks: 96, progress: 88, tags: ["graph", "ai", "pgvector"], href: "/dashboard" },
      { name: "nodifly/guardrails", description: "Проверки блокеров и обязательные доказательства перед завершением задач.", language: "TypeScript", accent: "cyan", stars: 742, forks: 54, progress: 94, tags: ["guardrails", "workflow"], href: "/board" },
      { name: "context-protocol/spec", description: "Открытый черновик протокола обмена контекстом между агентами.", language: "Markdown", accent: "violet", stars: 486, forks: 38, progress: 62, tags: ["spec", "agents"], href: "/why" },
    ],
  },
  {
    username: "sofia",
    name: "София Орлова",
    role: "AI Research · Data",
    initials: "СО",
    accent: "magenta",
    direction: "ai",
    location: "Сочи · remote",
    company: "NodiFly Labs",
    website: "sofia.ml",
    email: "hello@sofia.ml",
    joined: "июнь 2024",
    availability: "Пишу статьи и провожу эксперименты",
    headline: "Ищу закономерности там, где данных больше, чем времени.",
    bio: "Исследую, как графовое представление проекта влияет на качество ответов моделей. Собираю датасеты, считаю метрики и превращаю эксперименты в продуктовые решения.",
    verified: true,
    followers: 1100,
    following: 176,
    skills: ["Python", "PyTorch", "pgvector", "Evaluation", "RAG", "dbt"],
    organizations: [
      { name: "NodiFly Labs", role: "ML Engineer" },
      { name: "Open Eval", role: "Contributor" },
    ],
    stats: {
      tasks: 92,
      commits: 231,
      reviews: 79,
      aiRuns: 198,
      projects: 10,
      views: 2890,
    },
    streak: { current: 21, longest: 58 },
    contributionSeed: 113,
    contributionIntensity: 1.55,
    periods: {
      week: { score: 1020, delta: 18.7, tasks: 14, commits: 28, reviews: 9, aiRuns: 34 },
      month: { score: 3610, delta: 12.1, tasks: 48, commits: 102, reviews: 31, aiRuns: 118 },
      year: { score: 29800, delta: 27.3, tasks: 372, commits: 846, reviews: 226, aiRuns: 694 },
    },
    achievements: [
      { id: "sofia-1", title: "Исследователь месяца", description: "Лучший эксперимент по качеству контекстных ответов.", icon: "star", accent: "magenta", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "sofia-2", title: "AI-дирижёр", description: "198 прогонов и 94% принятых выводов.", icon: "bot", accent: "violet", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "sofia-3", title: "Чистые данные", description: "Провела 40 ревью датасетов и метрик.", icon: "target", accent: "emerald", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "sofia-4", title: "Публичный отчёт", description: "Опубликовала 5 отчётов с воспроизводимыми замерами.", icon: "book", accent: "cyan", unlocked: true, unlockedAt: "август 2026" },
    ],
    activity: [
      { id: "sofia-a1", kind: "ai", title: "Запустила сравнение 4 моделей на 120 задачах", detail: "Контекстная капсула улучшила точность на 18%", target: "exp-120", time: "26 мин назад", accent: "magenta" },
      { id: "sofia-a2", kind: "doc", title: "Опубликовала отчёт «Граф vs карточка»", detail: "Воспроизводимый бенчмарк и выводы для команды", target: "REPORT-07", time: "3 ч назад", accent: "cyan" },
      { id: "sofia-a3", kind: "commit", title: "chore(eval): фиксация сидов и метрик", detail: "Коммит 3b8f21c · +96 −8", target: "3b8f21c", time: "5 ч назад", accent: "emerald" },
      { id: "sofia-a4", kind: "review", title: "Проверила разметку 48 ответов", detail: "Добавила рубрику проверки доказательств", target: "NF-38", time: "вчера", accent: "violet" },
      { id: "sofia-a5", kind: "achievement", title: "Получено достижение «Исследователь месяца»", detail: "За лучший измеримый результат ноября", time: "2 дня назад", accent: "amber" },
    ],
    pinned: [
      { name: "nodifly/eval-suite", description: "Воспроизводимые бенчмарки контекстных ответов и guardrails.", language: "Python", accent: "magenta", stars: 934, forks: 71, progress: 79, tags: ["eval", "benchmark", "ai"], href: "/brain" },
      { name: "nodifly/graph-embeddings", description: "Векторные представления узлов и связей для семантического поиска.", language: "Python", accent: "violet", stars: 612, forks: 44, progress: 84, tags: ["pgvector", "embeddings"], href: "/graph" },
      { name: "open-eval/rubrics", description: "Открытые рубрики оценки качества ответов с опорой на источники.", language: "Markdown", accent: "cyan", stars: 398, forks: 33, progress: 68, tags: ["research", "rubrics"], href: "/why" },
    ],
  },
  {
    username: "alexey",
    name: "Алексей Морозов",
    role: "Product Engineer · Fullstack",
    initials: "АМ",
    accent: "cyan",
    direction: "engineering",
    location: "Белград · remote",
    company: "NodiFly",
    website: "alexey.dev",
    email: "hello@alexey.dev",
    joined: "январь 2024",
    availability: "Открыт к проектам с января 2026",
    headline: "Собираю продукты, где сложное становится понятным.",
    bio: "Семь лет проектирую и запускаю веб-продукты на стыке интерфейсов, данных и AI. Люблю, когда за красивым экраном стоит честная инженерная система.",
    portfolioSlug: "alexey-morozov",
    verified: true,
    followers: 1284,
    following: 142,
    skills: ["Next.js 15", "React 19", "TypeScript", "Tailwind CSS 4", "Supabase", "PostgreSQL"],
    organizations: [
      { name: "NodiFly", role: "Lead Product Engineer" },
      { name: "Portfolio Forge", role: "Creator" },
    ],
    stats: {
      tasks: 148,
      commits: 312,
      reviews: 96,
      aiRuns: 88,
      projects: 12,
      views: 4280,
    },
    streak: { current: 23, longest: 64 },
    contributionSeed: 11,
    contributionIntensity: 1.5,
    periods: {
      week: { score: 940, delta: 11.8, tasks: 17, commits: 34, reviews: 10, aiRuns: 14 },
      month: { score: 3420, delta: 7.4, tasks: 58, commits: 118, reviews: 34, aiRuns: 48 },
      year: { score: 28700, delta: 19.2, tasks: 442, commits: 906, reviews: 268, aiRuns: 352 },
    },
    achievements: [
      { id: "alexey-1", title: "Первый контекст", description: "Свёл задачи, документы и код в единый граф проекта.", icon: "sparkles", accent: "cyan", unlocked: true, unlockedAt: "февраль 2024" },
      { id: "alexey-2", title: "Портфолио из доказательств", description: "Собрал публичную страницу из реальных узлов графа.", icon: "layers", accent: "violet", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "alexey-3", title: "Серия 20 дней", description: "Двадцать дней подряд двигал продукт вперёд.", icon: "flame", accent: "amber", unlocked: true, unlockedAt: "декабрь 2026" },
      { id: "alexey-4", title: "Автор недели", description: "Лучший вклад в продукт по итогам недели.", icon: "trophy", accent: "emerald", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "alexey-5", title: "Ментор сообщества", description: "Помогите 10 новым участникам войти в контекст.", icon: "users", accent: "rose", unlocked: false, progress: 60, requirement: "6 / 10 менти" },
    ],
    activity: [
      { id: "alexey-a1", kind: "task", title: "Закрыл NF-24: AI-диспетчер и guardrails", detail: "Контекстная капсула и проверка блокеров перед завершением", target: "NF-24", time: "18 мин назад", accent: "cyan" },
      { id: "alexey-a2", kind: "commit", title: "feat(ui): профили пользователей и рейтинг", detail: "Коммит d9e4b17 · +642 −38", target: "d9e4b17", time: "1 ч назад", accent: "violet" },
      { id: "alexey-a3", kind: "review", title: "Оставил ревью на NF-35", detail: "Предложил переиспользовать графовый компонент", target: "NF-35", time: "3 ч назад", accent: "amber" },
      { id: "alexey-a4", kind: "portfolio", title: "Обновил демо-портфолио", detail: "Добавил кейс NodiFly и метрики результата", target: "alexey-morozov", time: "вчера", accent: "emerald" },
      { id: "alexey-a5", kind: "doc", title: "Обновил ADR-001", detail: "Зафиксировал принципы графа вместо таблиц", target: "ADR-001", time: "2 дня назад", accent: "cyan" },
    ],
    pinned: [
      { name: "nodifly/web", description: "Next.js 15 интерфейс: канбан, граф, таймлайн и портфолио.", language: "TypeScript", accent: "cyan", stars: 1480, forks: 112, progress: 91, tags: ["nextjs", "react", "tailwind"], href: "/dashboard" },
      { name: "nodifly/portfolio-forge", description: "Генератор публичного портфолио из доказательств графа.", language: "TypeScript", accent: "violet", stars: 864, forks: 63, progress: 82, tags: ["portfolio", "evidence"], href: "/portfolio" },
      { name: "nodifly/neural-theme", description: "Дизайн-система и токены Neural для всех экранов NodiFly.", language: "CSS", accent: "amber", stars: 512, forks: 41, progress: 96, tags: ["design-system", "tokens"], href: "/why" },
    ],
  },
  {
    username: "polina",
    name: "Полина Ким",
    role: "Frontend / Design Engineer",
    initials: "ПК",
    accent: "amber",
    direction: "design",
    location: "Алматы · remote",
    company: "NodiFly",
    website: "polina.build",
    email: "hello@polina.build",
    joined: "апрель 2024",
    availability: "Беру проекты на 2–3 месяца",
    headline: "Собираю быстрые интерфейсы, которые приятно ощущать.",
    bio: "Соединяю дизайн и инженерию: интерфейсы, анимации, доступность и производительность. Верю, что хороший продукт ощущается быстрым ещё до того, как вы посмотрели на метрики.",
    portfolioSlug: "polina-kim",
    verified: true,
    followers: 830,
    following: 133,
    skills: ["React 19", "TypeScript", "Motion", "Tailwind CSS 4", "Accessibility", "Figma"],
    organizations: [
      { name: "NodiFly", role: "Frontend Engineer" },
      { name: "Precision UI", role: "Contributor" },
    ],
    stats: {
      tasks: 118,
      commits: 286,
      reviews: 61,
      aiRuns: 49,
      projects: 11,
      views: 3140,
    },
    streak: { current: 19, longest: 47 },
    contributionSeed: 61,
    contributionIntensity: 1.45,
    periods: {
      week: { score: 875, delta: 8.9, tasks: 15, commits: 31, reviews: 8, aiRuns: 9 },
      month: { score: 3180, delta: 6.8, tasks: 52, commits: 108, reviews: 26, aiRuns: 28 },
      year: { score: 24700, delta: 16.4, tasks: 384, commits: 824, reviews: 194, aiRuns: 176 },
    },
    achievements: [
      { id: "polina-1", title: "Пиксельный инженер", description: "Собрала 10 экранов с идеальной адаптивностью.", icon: "sparkles", accent: "amber", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "polina-2", title: "Доступность 100", description: "AA-контраст и клавиатурная навигация на всех страницах.", icon: "shield", accent: "cyan", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "polina-3", title: "Серия 14 дней", description: "Две недели ежедневного вклада в интерфейс.", icon: "flame", accent: "rose", unlocked: true, unlockedAt: "декабрь 2026" },
      { id: "polina-4", title: "Дизайн-система", description: "Унифицировала радиусы, тени и типографику продукта.", icon: "layers", accent: "violet", unlocked: true, unlockedAt: "сентябрь 2026" },
    ],
    activity: [
      { id: "polina-a1", kind: "commit", title: "feat(motion): анимации профиля и рейтинга", detail: "Коммит 5c2d8f1 · +318 −46", target: "5c2d8f1", time: "22 мин назад", accent: "amber" },
      { id: "polina-a2", kind: "task", title: "Закрыла NF-44: адаптивный график вклада", detail: "Горизонтальный скролл и понятные тултипы", target: "NF-44", time: "2 ч назад", accent: "cyan" },
      { id: "polina-a3", kind: "review", title: "Проверила ревью NF-35", detail: "Поправила фокус-ring и контраст подписей", target: "NF-35", time: "4 ч назад", accent: "violet" },
      { id: "polina-a4", kind: "doc", title: "Обновила дизайн-токены", detail: "Добавила семантические акценты для сообщества", target: "ADR-006", time: "вчера", accent: "rose" },
      { id: "polina-a5", kind: "portfolio", title: "Обновила кейс Precision UI", detail: "Добавила изометрические экраны и метрики", target: "polina-kim", time: "3 дня назад", accent: "emerald" },
    ],
    pinned: [
      { name: "nodifly/design-system", description: "Семантические токены, компоненты и правила для всего продукта.", language: "CSS", accent: "amber", stars: 1102, forks: 84, progress: 93, tags: ["tokens", "tailwind", "a11y"], href: "/why" },
      { name: "nodifly/motion-lab", description: "Библиотека аккуратных интерфейсных анимаций и переходов.", language: "TypeScript", accent: "cyan", stars: 728, forks: 57, progress: 76, tags: ["motion", "ui"], href: "/dashboard" },
      { name: "nodifly/mobile-board", description: "Мобильный опыт канбана и графа с жестами и bottom sheets.", language: "TypeScript", accent: "violet", stars: 446, forks: 31, progress: 68, tags: ["mobile", "ux"], href: "/board" },
    ],
  },
  {
    username: "dmitry",
    name: "Дмитрий Волков",
    role: "DevOps · SRE",
    initials: "ДВ",
    accent: "sky",
    direction: "platform",
    location: "Москва · гибрид",
    company: "NodiFly",
    website: "volkov.ops",
    email: "hello@volkov.ops",
    joined: "май 2024",
    availability: "На связи по инфраструктуре",
    headline: "Надёжность — это функция продукта, а не приложение к нему.",
    bio: "Отвечаю за деплой, наблюдаемость и восстановление. Строю пайплайны так, чтобы релиз был скучным, быстрым и предсказуемым.",
    verified: true,
    followers: 745,
    following: 121,
    skills: ["Docker", "PostgreSQL", "CI/CD", "Grafana", "Supabase", "Linux"],
    organizations: [
      { name: "NodiFly", role: "SRE" },
      { name: "Deploy Gate", role: "Maintainer" },
    ],
    stats: {
      tasks: 87,
      commits: 318,
      reviews: 54,
      aiRuns: 71,
      projects: 8,
      views: 2210,
    },
    streak: { current: 17, longest: 53 },
    contributionSeed: 101,
    contributionIntensity: 1.4,
    periods: {
      week: { score: 805, delta: 6.3, tasks: 12, commits: 36, reviews: 7, aiRuns: 11 },
      month: { score: 2890, delta: 5.2, tasks: 40, commits: 126, reviews: 21, aiRuns: 34 },
      year: { score: 23500, delta: 13.7, tasks: 312, commits: 922, reviews: 176, aiRuns: 248 },
    },
    achievements: [
      { id: "dmitry-1", title: "Ноль простоев", description: "99.98% доступности демо-среды за квартал.", icon: "shield", accent: "sky", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "dmitry-2", title: "Быстрый деплой", description: "Сократил время релиза до трёх минут.", icon: "zap", accent: "amber", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "dmitry-3", title: "Автоматизация", description: "Перевёл 18 ручных проверок в CI.", icon: "git", accent: "emerald", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "dmitry-4", title: "Наставник", description: "Провёл 8 внутренних разборов инцидентов.", icon: "users", accent: "violet", unlocked: true, unlockedAt: "август 2026" },
    ],
    activity: [
      { id: "dmitry-a1", kind: "commit", title: "ci: ускорение сборки Next.js", detail: "Коммит 8a7c3d2 · время сборки −34%", target: "8a7c3d2", time: "15 мин назад", accent: "sky" },
      { id: "dmitry-a2", kind: "task", title: "Закрыл NF-39: health-check воркеров", detail: "Метрики очередей и авто-перезапуск", target: "NF-39", time: "1 ч назад", accent: "emerald" },
      { id: "dmitry-a3", kind: "doc", title: "Обновил runbook деплоя", detail: "Добавил шаги отката и проверки guardrails", target: "RUNBOOK-03", time: "4 ч назад", accent: "amber" },
      { id: "dmitry-a4", kind: "review", title: "Проверил ревью NF-27", detail: "Вебхуки: идемпотентность и ретраи", target: "NF-27", time: "вчера", accent: "violet" },
      { id: "dmitry-a5", kind: "ai", title: "Запустил аудит контекста на staging", detail: "72 прогона без ошибок маршрутизации", target: "NF-36", time: "2 дня назад", accent: "cyan" },
    ],
    pinned: [
      { name: "nodifly/infra", description: "Декларативная инфраструктура демо-среды и превью-деплоев.", language: "HCL", accent: "sky", stars: 586, forks: 47, progress: 90, tags: ["infra", "ci", "deploy"], href: "/onboarding" },
      { name: "nodifly/observability", description: "Дашборды здоровья графа, очередей и AI-прогонов.", language: "TypeScript", accent: "cyan", stars: 402, forks: 29, progress: 74, tags: ["metrics", "logs"], href: "/dashboard" },
      { name: "nodifly/deploy-gate", description: "Проверки готовности релиза с подтверждением человеком.", language: "TypeScript", accent: "emerald", stars: 368, forks: 25, progress: 86, tags: ["release", "guardrails"], href: "/agents" },
    ],
  },
  {
    username: "mira",
    name: "Мира Соколова",
    role: "Product Designer · UX/UI",
    initials: "МС",
    accent: "violet",
    direction: "design",
    location: "Тбилиси · remote",
    company: "NodiFly",
    website: "mira.design",
    email: "hello@mira.design",
    joined: "февраль 2024",
    availability: "Свободна для проектов с февраля",
    headline: "Превращаю сложные интерфейсы в спокойные и понятные.",
    bio: "Шесть лет проектирую продукты для финансов, образования и B2B. Начинаю с вопросов и сценариев, заканчиваю дизайн-системой, которую команда действительно использует.",
    portfolioSlug: "mira-sokolova",
    verified: true,
    followers: 962,
    following: 184,
    skills: ["UX research", "JTBD", "Прототипы", "Дизайн-системы", "Figma", "Юзабилити-тесты"],
    organizations: [
      { name: "NodiFly", role: "Lead Product Designer" },
      { name: "Ux Club", role: "Mentor" },
    ],
    stats: {
      tasks: 96,
      commits: 118,
      reviews: 74,
      aiRuns: 52,
      projects: 9,
      views: 3120,
    },
    streak: { current: 14, longest: 41 },
    contributionSeed: 29,
    contributionIntensity: 1.35,
    periods: {
      week: { score: 780, delta: -2.4, tasks: 11, commits: 14, reviews: 9, aiRuns: 6 },
      month: { score: 2910, delta: 4.1, tasks: 42, commits: 48, reviews: 29, aiRuns: 21 },
      year: { score: 22400, delta: 10.8, tasks: 318, commits: 364, reviews: 212, aiRuns: 162 },
    },
    achievements: [
      { id: "mira-1", title: "Исследователь", description: "Провела 24 интервью и превратила их в сценарии.", icon: "users", accent: "violet", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "mira-2", title: "Дизайн-система", description: "Собрала 8 дизайн-систем с понятными правилами.", icon: "layers", accent: "cyan", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "mira-3", title: "Чистый сценарий", description: "Упростила онбординг на 40% шагов.", icon: "target", accent: "emerald", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "mira-4", title: "Серия 30 дней", description: "Месяц ежедневных улучшений интерфейса.", icon: "flame", accent: "amber", unlocked: false, progress: 47, requirement: "14 / 30 дней" },
    ],
    activity: [
      { id: "mira-a1", kind: "task", title: "Перевела NF-35 в ревью", detail: "Сценарий онбординга и микрокопия для диспетчеров", target: "NF-35", time: "34 мин назад", accent: "violet" },
      { id: "mira-a2", kind: "doc", title: "Добавила карту пути в онбординг", detail: "Четыре шага с понятным прогрессом", target: "NF-42", time: "2 ч назад", accent: "cyan" },
      { id: "mira-a3", kind: "review", title: "Проверила интерфейс профиля", detail: "Предложила аккуратнее расставить акценты", target: "PR-118", time: "5 ч назад", accent: "emerald" },
      { id: "mira-a4", kind: "portfolio", title: "Обновила портфолио Mira Sokolova", detail: "Новый кейс Pulse Bank и метрики", target: "mira-sokolova", time: "вчера", accent: "amber" },
      { id: "mira-a5", kind: "ai", title: "Собрала контекст для AI-диспетчера", detail: "Шаблон объяснения guardrails простыми словами", target: "NF-31", time: "2 дня назад", accent: "rose" },
    ],
    pinned: [
      { name: "nodifly/ux-flows", description: "Карты сценариев и прототипы ключевых путей продукта.", language: "Figma", accent: "violet", stars: 912, forks: 68, progress: 87, tags: ["ux", "flows", "research"], href: "/onboarding" },
      { name: "precision-ui", description: "Дизайн-система для B2B-продуктов: токены, сетки, состояния.", language: "CSS", accent: "cyan", stars: 704, forks: 52, progress: 92, tags: ["design-system", "b2b"], href: "/portfolio/demo/mira-sokolova" },
      { name: "nodifly/copy-guide", description: "Голос продукта и правила микрокопии для интерфейсов.", language: "Markdown", accent: "amber", stars: 342, forks: 24, progress: 78, tags: ["copy", "content"], href: "/why" },
    ],
  },
  {
    username: "oleg",
    name: "Олег Петров",
    role: "Backend · Infra Engineer",
    initials: "ОП",
    accent: "indigo",
    direction: "platform",
    location: "Новосибирск · remote",
    company: "NodiFly",
    website: "oleg.dev",
    email: "hello@oleg.dev",
    joined: "июль 2024",
    availability: "Открыт к задачам по данным",
    headline: "Хорошая схема данных переживает три смены интерфейса.",
    bio: "Проектирую схемы, миграции и запросы, которые остаются быстрыми при росте графа. Люблю явные ограничения и честные индексы.",
    verified: true,
    followers: 640,
    following: 109,
    skills: ["PostgreSQL", "Supabase", "SQL", "REST", "Webhooks", "Gitea"],
    organizations: [
      { name: "NodiFly", role: "Backend Engineer" },
      { name: "Graph Core", role: "Maintainer" },
    ],
    stats: {
      tasks: 104,
      commits: 344,
      reviews: 88,
      aiRuns: 38,
      projects: 8,
      views: 1880,
    },
    streak: { current: 9, longest: 32 },
    contributionSeed: 73,
    contributionIntensity: 1.3,
    periods: {
      week: { score: 720, delta: 3.8, tasks: 10, commits: 38, reviews: 9, aiRuns: 5 },
      month: { score: 2670, delta: 3.9, tasks: 36, commits: 132, reviews: 28, aiRuns: 16 },
      year: { score: 21300, delta: 9.4, tasks: 286, commits: 984, reviews: 234, aiRuns: 124 },
    },
    achievements: [
      { id: "oleg-1", title: "Ядро графа", description: "Спроектировал nodes/edges и RLS-политики.", icon: "layers", accent: "indigo", unlocked: true, unlockedAt: "март 2024" },
      { id: "oleg-2", title: "Чистые миграции", description: "Провёл 20 миграций без деградации запросов.", icon: "git", accent: "cyan", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "oleg-3", title: "Скорость", description: "Ускорил выборку подграфа в 6 раз.", icon: "zap", accent: "amber", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "oleg-4", title: "Серия 30 дней", description: "Тридцать дней стабильного вклада.", icon: "flame", accent: "emerald", unlocked: false, progress: 30, requirement: "9 / 30 дней" },
    ],
    activity: [
      { id: "oleg-a1", kind: "commit", title: "perf(db): индекс для подграфа блокеров", detail: "Коммит 2f6a9c1 · выборка быстрее на 74%", target: "2f6a9c1", time: "40 мин назад", accent: "indigo" },
      { id: "oleg-a2", kind: "task", title: "Закрыл NF-27: Gitea webhook → git_links", detail: "Идемпотентная обработка событий и ретраи", target: "NF-27", time: "3 ч назад", accent: "cyan" },
      { id: "oleg-a3", kind: "review", title: "Проверил миграцию portfolio_artifacts", detail: "Добавил проверку длины ключа evidence", target: "NF-31", time: "вчера", accent: "violet" },
      { id: "oleg-a4", kind: "doc", title: "Документировал связи графа", detail: "Таблица отношений и правила целостности", target: "ADR-002", time: "2 дня назад", accent: "amber" },
      { id: "oleg-a5", kind: "ai", title: "Подготовил выборку для AI-прогонов", detail: "Контекст задачи без лишних соседей", target: "NF-36", time: "3 дня назад", accent: "emerald" },
    ],
    pinned: [
      { name: "nodifly/graph-core", description: "Схема графа nodes/edges, RLS и быстрые запросы подграфа.", language: "SQL", accent: "indigo", stars: 1042, forks: 77, progress: 94, tags: ["postgres", "rls", "graph"], href: "/graph" },
      { name: "nodifly/git-links", description: "Интеграция Gitea и GitHub: вебхуки, коммиты и merge requests.", language: "TypeScript", accent: "cyan", stars: 618, forks: 49, progress: 89, tags: ["webhooks", "git"], href: "/integrations" },
      { name: "nodifly/query-pack", description: "Набор запросов и индексов для критической цепочки задач.", language: "SQL", accent: "amber", stars: 356, forks: 27, progress: 81, tags: ["performance", "sql"], href: "/timeline" },
    ],
  },
  {
    username: "anna",
    name: "Анна Лебедева",
    role: "QA Automation · Release",
    initials: "АЛ",
    accent: "rose",
    direction: "quality",
    location: "Казань · remote",
    company: "NodiFly",
    website: "anna.qa",
    email: "hello@anna.qa",
    joined: "август 2024",
    availability: "Беру задачи по качеству релизов",
    headline: "Хороший релиз — это скучный релиз с зелёными проверками.",
    bio: "Строю автоматизацию и проверки, которые ловят ошибки до пользователей. Особенно люблю тестировать сложные состояния: guardrails, права и конкурентные изменения.",
    verified: true,
    followers: 512,
    following: 147,
    skills: ["Playwright", "Vitest", "TypeScript", "E2E", "Accessibility", "CI"],
    organizations: [
      { name: "NodiFly", role: "QA Automation" },
      { name: "Release Crew", role: "Coordinator" },
    ],
    stats: {
      tasks: 121,
      commits: 142,
      reviews: 173,
      aiRuns: 67,
      projects: 7,
      views: 1540,
    },
    streak: { current: 12, longest: 29 },
    contributionSeed: 89,
    contributionIntensity: 1.25,
    periods: {
      week: { score: 690, delta: 5.6, tasks: 13, commits: 16, reviews: 19, aiRuns: 8 },
      month: { score: 2430, delta: 4.8, tasks: 46, commits: 58, reviews: 71, aiRuns: 26 },
      year: { score: 19100, delta: 8.1, tasks: 342, commits: 412, reviews: 486, aiRuns: 168 },
    },
    achievements: [
      { id: "anna-1", title: "Ревьюер месяца", description: "Больше всех подробных ревью за месяц.", icon: "star", accent: "rose", unlocked: true, unlockedAt: "ноябрь 2026" },
      { id: "anna-2", title: "Зелёный релиз", description: "12 релизов подряд без регрессий.", icon: "shield", accent: "emerald", unlocked: true, unlockedAt: "октябрь 2026" },
      { id: "anna-3", title: "Ловец багов", description: "Нашла 30 критических ошибок до релиза.", icon: "target", accent: "amber", unlocked: true, unlockedAt: "сентябрь 2026" },
      { id: "anna-4", title: "Автор недели", description: "Лучший вклад в надёжность недели.", icon: "trophy", accent: "violet", unlocked: false, progress: 40, requirement: "2 / 5 недель" },
    ],
    activity: [
      { id: "anna-a1", kind: "review", title: "Проверила ревью NF-44", detail: "Добавила сценарии для графика вклада", target: "NF-44", time: "28 мин назад", accent: "rose" },
      { id: "anna-a2", kind: "task", title: "Закрыла NF-46: E2E профилей и рейтинга", detail: "18 сценариев: фильтры, follow, табы", target: "NF-46", time: "2 ч назад", accent: "emerald" },
      { id: "anna-a3", kind: "commit", title: "test(e2e): стабильные селекторы для табов", detail: "Коммит 6e4b2a7 · +214 −12", target: "6e4b2a7", time: "4 ч назад", accent: "cyan" },
      { id: "anna-a4", kind: "doc", title: "Обновила чек-лист релиза", detail: "Добавила проверку тем и контраста", target: "QA-12", time: "вчера", accent: "violet" },
      { id: "anna-a5", kind: "ai", title: "Прогнала AI-сценарии guardrails", detail: "24 прогона, 23 успешных, 1 ожидаемый отказ", target: "NF-31", time: "2 дня назад", accent: "amber" },
    ],
    pinned: [
      { name: "nodifly/e2e-tests", description: "E2E-сценарии ключевых путей: канбан, граф, портфолио, профили.", language: "TypeScript", accent: "rose", stars: 498, forks: 36, progress: 88, tags: ["playwright", "e2e", "ci"], href: "/why" },
      { name: "nodifly/quality-gates", description: "Проверки доступности, тем и контраста перед релизом.", language: "TypeScript", accent: "emerald", stars: 364, forks: 29, progress: 82, tags: ["a11y", "quality"], href: "/agents" },
      { name: "nodifly/test-data", description: "Генераторы демо-данных для графа и профилей сообщества.", language: "TypeScript", accent: "amber", stars: 246, forks: 18, progress: 76, tags: ["fixtures", "demo"], href: "/import" },
    ],
  },
];

export function getDemoUser(username: string) {
  return demoUsers.find((user) => user.username === username);
}

export function rankedByPeriod(period: LeaderboardPeriod, users = demoUsers) {
  return [...users].sort(
    (a, b) => b.periods[period].score - a.periods[period].score,
  );
}

export function getDemoUserRank(username: string, period: LeaderboardPeriod = "week") {
  const index = rankedByPeriod(period).findIndex(
    (user) => user.username === username,
  );
  return index === -1 ? null : index + 1;
}

export const directionLabels: Record<UserDirection, string> = {
  engineering: "Инженерия",
  design: "Дизайн",
  ai: "AI и данные",
  platform: "Платформа",
  quality: "Качество",
};

export const periodLabels: Record<LeaderboardPeriod, string> = {
  week: "Неделя",
  month: "Месяц",
  year: "Год",
};
