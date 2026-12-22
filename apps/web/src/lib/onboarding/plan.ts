import {
  demoPeople,
  type DemoEdge,
  type DemoEdgeRelation,
  type DemoNode,
  type DemoNodeType,
  type DemoPriority,
  type DemoStatus,
} from "@/lib/demo/data";

/* ============================================================
   Онбординг: из описания идеи — в готовое рабочее пространство.

   Всё считается на клиенте и детерминированно: одна и та же idea
   всегда даёт один и тот же план. Это демо-режим без бэкенда —
   реальная версия делает то же самое через AI-диспетчеров.
   ============================================================ */

export type DispatcherKind =
  | "blockers"
  | "context"
  | "acceptance"
  | "decompose"
  | "sync"
  | "risk"
  | "release";
export type DispatcherTone = "cyan" | "violet" | "emerald" | "amber" | "rose";

export type Dispatcher = {
  id: string;
  kind: DispatcherKind;
  name: string;
  tagline: string;
  /** Зачем нужен — простыми словами. */
  why: string;
  /** Как применять — по шагам. */
  how: string[];
  /** За чем следит. */
  watches: string;
  /** Пример на данных этого проекта. */
  sample: string;
  tone: DispatcherTone;
};

export type GeneratedPlan = {
  version: 1 | 2;
  inspection?: Pick<import("@/lib/project/blueprint").Blueprint, "source" | "findings" | "dependencies" | "reality" | "map">;
  idea: string;
  createdAt: number;
  domain: { id: string; label: string; blurb: string };
  project: {
    name: string;
    key: string;
    description: string;
    sprint: string;
  };
  stages: { key: DemoStatus; label: string; hint: string }[];
  tasks: DemoNode[];
  edges: DemoEdge[];
  positions: Record<string, { x: number; y: number }>;
  dispatchers: Dispatcher[];
};

/* ---------- Универсальные стадии: понятные человеку без канбана ---------- */
const stages: { key: DemoStatus; label: string; hint: string }[] = [
  { key: "backlog", label: "Идеи", hint: "Что хотим попробовать" },
  { key: "todo", label: "Подготовка", hint: "Понятно, что делать" },
  { key: "in_progress", label: "В работе", hint: "Делаем прямо сейчас" },
  { key: "review", label: "Проверка", hint: "Нужно проверить" },
  { key: "done", label: "Готово", hint: "Проверено и связано" },
];

/* ---------- Диспетчеры: единый каталог с человеческим описанием ---------- */
const dispatcherCatalog: Record<DispatcherKind, Omit<Dispatcher, "id" | "sample">> = {
  blockers: {
    kind: "blockers",
    name: "Диспетчер блокеров",
    tagline: "Не даёт закрыть то, что на самом деле не готово",
    why: "Иногда задача стоит на месте, потому что её что-то останавливает: нет оплаты, нет решения, нет картинки. Обычный список об этом молчит — диспетчер блокеров видит эти связи и подсвечивает их.",
    how: [
      "Открывает задачу и смотрит, от чего она зависит",
      "Помечает красным то, что мешает двигаться дальше",
      "Не пропускает задачу в «Готово», пока мешающее не закрыто",
      "Пишет, что именно нужно сделать, чтобы разблокировать",
    ],
    watches: "Что или кто мешает задачам двигаться",
    tone: "rose",
  },
  context: {
    kind: "context",
    name: "Диспетчер контекста",
    tagline: "Собирает всё нужное для задачи в одном месте",
    why: "Чтобы принять решение или попросить AI помочь, нужны детали: договорённости, файлы, прошлые обсуждения. Диспетчер контекста собирает это сам — вставлять ссылки вручную не нужно.",
    how: [
      "Собирает задачу, связанные решения и материалы",
      "Готовит короткую выжимку без лишнего шума",
      "Прикладывает ссылки на источники, чтобы можно было проверить",
      "Отдаёт это AI или человеку одним нажатием",
    ],
    watches: "Что связано с задачей",
    tone: "violet",
  },
  acceptance: {
    kind: "acceptance",
    name: "Диспетчер приёмки",
    tagline: "Проверяет, что задача действительно готова",
    why: "«Сделано» у всех означает разное. Диспетчер приёмки следит, чтобы у задачи был понятный результат и он действительно достигался, а не «вроде работает».",
    how: [
      "Проверяет, что у задачи описан понятный результат",
      "Сверяет сделанное с этими критериями",
      "Просит недостающие доказательства",
      "Отмечает готовое только когда всё совпало",
    ],
    watches: "Качество и реальную готовность задач",
    tone: "emerald",
  },
  decompose: {
    kind: "decompose",
    name: "Диспетчер декомпозиции",
    tagline: "Разбивает большое на понятные шаги",
    why: "Большая задача пугает и тормозит. Диспетчер делит её на небольшие шаги, которые понятно делать по одному — и сам расставляет их по порядку.",
    how: [
      "Находит слишком крупные задачи",
      "Предлагает список маленьких шагов",
      "Расставляет шаги в нужном порядке",
      "Добавляет их на доску и в граф сам",
    ],
    watches: "Слишком крупные задачи",
    tone: "cyan",
  },
  sync: {
    kind: "sync",
    name: "Диспетчер связей",
    tagline: "Держит доску и реальность в согласии",
    why: "Работа идёт в файлах, в переписке, в коде — доска легко отстаёт от жизни. Диспетчер связей подтягивает изменения обратно, чтобы доска не врала.",
    how: [
      "Следит за связанными обновлениями",
      "Обновляет статусы и комментарии",
      "Связывает новые материалы с нужной задачей",
      "Предупреждает, если доска расходится с реальностью",
    ],
    watches: "Соответствие доски и реальной работы",
    tone: "cyan",
  },
  risk: {
    kind: "risk",
    name: "Диспетчер рисков",
    tagline: "Заранее показывает, что может сорвать сроки",
    why: "Проблемы лучше видеть заранее. Диспетчер рисков смотрит на всю картину и подсвечивает опасные места, пока их ещё дёшево починить.",
    how: [
      "Анализирует сроки и зависимости",
      "Отмечает задачи, которые могут задержаться",
      "Показывает, что тянет за собой остальное",
      "Подсказывает, что делать в первую очередь",
    ],
    watches: "Сроки, загрузку и зависимости",
    tone: "amber",
  },
  release: {
    kind: "release",
    name: "Диспетчер релиза",
    tagline: "Собирает готовое в понятный итог",
    why: "Когда закрыто много задач, трудно понять, что рассказать людям. Диспетчер релиза сам собирает итог из того, что действительно сделано.",
    how: [
      "Берёт всё готовое за период",
      "Группирует по смыслу",
      "Пишет понятное описание изменений",
      "Готовит анонс для команды и пользователей",
    ],
    watches: "Что готово к показу",
    tone: "rose",
  },
};

/* ---------- Отрасли: стадии одни, содержание задач — своё ---------- */type TaskSeed = {
  title: string;
  summary: string;
  stage: DemoStatus;
  tags: string[];
  blockedBy?: number[];
};

type DomainDef = {
  id: string;
  label: string;
  blurb: string;
  key: string;
  keywords: string[];
  tasks: TaskSeed[];
  relates: [number, number][];
  dispatchers: DispatcherKind[];
  samples: Partial<Record<DispatcherKind, string>>;
};

const domains: DomainDef[] = [
  {
    id: "ecommerce",
    label: "Интернет-магазин",
    blurb: "Продажи товаров онлайн: каталог, корзина, оплата и доставка.",
    key: "SHOP",
    keywords: [
      "магазин", "товар", "продаж", "маркетплейс", "покуп", "корзин",
      "оплат", "доставк", "заказ", "shop", "store", "ecommerce", "e-commerce",
    ],
    tasks: [
      { title: "Изучить, кто наши покупатели", summary: "Понять, что важно людям, которые будут покупать.", stage: "done", tags: ["исследование", "покупатели"] },
      { title: "Решить, что будем продавать", summary: "Список товаров и категорий для старта.", stage: "done", tags: ["каталог"] },
      { title: "Описать карточки товаров", summary: "Фото, цена и понятное описание у каждого товара.", stage: "in_progress", tags: ["каталог", "контент"], blockedBy: [1] },
      { title: "Сделать корзину", summary: "Чтобы выбранные товары копились перед покупкой.", stage: "todo", tags: ["оформление"], blockedBy: [1] },
      { title: "Настроить приём оплаты", summary: "Оплата картой и подтверждение заказа.", stage: "todo", tags: ["оплата"], blockedBy: [3] },
      { title: "Подключить доставку", summary: "Варианты доставки и их стоимость.", stage: "backlog", tags: ["доставка"], blockedBy: [4] },
      { title: "Личный кабинет покупателя", summary: "История заказов и их статусы.", stage: "backlog", tags: ["кабинет"], blockedBy: [2] },
      { title: "Продумать возвраты", summary: "Как вернуть товар и получить деньги назад.", stage: "backlog", tags: ["возвраты"] },
      { title: "Проверить заказ от начала до конца", summary: "Тест всего пути: от корзины до доставки.", stage: "review", tags: ["тест"], blockedBy: [4, 5] },
      { title: "Запустить первую версию", summary: "Открыть магазин для первых покупателей.", stage: "todo", tags: ["запуск"], blockedBy: [8] },
    ],
    relates: [
      [3, 6],
      [5, 7],
    ],
    dispatchers: ["blockers", "context", "acceptance", "sync", "risk"],
    samples: {
      blockers: "«Запустить первую версию» не пройдёт, пока не закрыта «Проверить заказ целиком».",
      acceptance: "«Приём оплаты» закрыт только после успешной тестовой покупки.",
      sync: "Оплата приходит — статус заказа и доска обновляются сами.",
      risk: "Доставка и оплата на одном критическом пути: задержка одной тормозит запуск.",
    },
  },
  {
    id: "mobile",
    label: "Мобильное приложение",
    blurb: "Приложение для телефона: экраны, вход, уведомления и публикация.",
    key: "APP",
    keywords: [
      "мобильн", "приложен", "телефон", "ios", "android", "экран", "push",
      "смартфон", "app", "mobile",
    ],
    tasks: [
      { title: "Понять, кому нужно приложение", summary: "Кто и зачем будет им пользоваться.", stage: "done", tags: ["исследование"] },
      { title: "Определить главные экраны", summary: "Три-четыре экрана, которые закрывают основную задачу.", stage: "done", tags: ["сценарии"] },
      { title: "Собрать первый экран", summary: "Тот, который человек видит при открытии.", stage: "in_progress", tags: ["интерфейс"], blockedBy: [1] },
      { title: "Сделать вход и профиль", summary: "Как человек входит и где его данные.", stage: "todo", tags: ["аккаунт"], blockedBy: [1] },
      { title: "Подключить уведомления", summary: "Напоминания и важные события на телефоне.", stage: "todo", tags: ["уведомления"], blockedBy: [2] },
      { title: "Офлайн-режим", summary: "Чтобы приложение работало без интернета.", stage: "backlog", tags: ["надёжность"] },
      { title: "Собирать статистику использования", summary: "Понимать, что люди делают внутри.", stage: "backlog", tags: ["аналитика"] },
      { title: "Протестировать на разных телефонах", summary: "Проверить, что всё работает у всех.", stage: "review", tags: ["тест"], blockedBy: [2, 3, 4] },
      { title: "Опубликовать в сторах", summary: "Выложить приложение в App Store и Google Play.", stage: "todo", tags: ["запуск"], blockedBy: [7] },
      { title: "План улучшений после запуска", summary: "Что добавим в следующих версиях.", stage: "backlog", tags: ["план"] },
    ],
    relates: [[3, 5], [6, 9]],
    dispatchers: ["decompose", "blockers", "acceptance", "risk", "release"],
    samples: {
      decompose: "«Сделать приложение» превращается в 8 понятных шагов на доске.",
      blockers: "«Опубликовать в сторах» ждёт тестов на разных телефонах.",
      risk: "Уведомления тянут за собой вход и главный экран.",
      release: "После запуска диспетчер собирает список изменений для пользователей.",
    },
  },
  {
    id: "saas",
    label: "Онлайн-сервис",
    blurb: "Веб-сервис с аккаунтами, тарифами и подпиской.",
    key: "SRV",
    keywords: [
      "сервис", "платформ", "подписк", "саас", "saas", "b2b", "личный кабинет",
      "веб-сервис", "аккаунт", "тариф", "dashboard", "панель",
    ],
    tasks: [
      { title: "Определить, какую проблему решаем", summary: "Одним предложением: что человек получает.", stage: "done", tags: ["позиционирование"] },
      { title: "Описать главные сценарии", summary: "Что человек делает от входа до результата.", stage: "done", tags: ["сценарии"] },
      { title: "Сделать регистрацию и вход", summary: "Простой вход без лишних шагов.", stage: "in_progress", tags: ["аккаунт"], blockedBy: [1] },
      { title: "Собрать рабочее место пользователя", summary: "Экран, где человек делает основную работу.", stage: "todo", tags: ["интерфейс"], blockedBy: [1] },
      { title: "Настроить тарифы и подписку", summary: "Бесплатно, про-версия и оплата.", stage: "todo", tags: ["оплата"], blockedBy: [2] },
      { title: "Админ-панель для команды", summary: "Экран, чтобы видеть и управлять пользователями.", stage: "backlog", tags: ["админ"] },
      { title: "Письма и уведомления", summary: "Подтверждения и напоминания на почту.", stage: "backlog", tags: ["рассылки"] },
      { title: "Пройти путь от регистрации до оплаты", summary: "Проверить, что всё связано и работает.", stage: "review", tags: ["тест"], blockedBy: [2, 4] },
      { title: "Запустить закрытую бету", summary: "Позвать первых пользователей и собрать отзывы.", stage: "todo", tags: ["запуск"], blockedBy: [7] },
    ],
    relates: [[3, 6], [5, 4]],
    dispatchers: ["blockers", "context", "acceptance", "risk"],
    samples: {
      blockers: "«Закрытая бета» не стартует, пока не пройден путь до оплаты.",
      context: "Для задачи про тарифы диспетчер подтянет сценарии и прошлые решения.",
      acceptance: "Регистрация считается готовой только после входа реального пользователя.",
      risk: "Оплата и бета на одном пути — это главный риск запуска.",
    },
  },
  {
    id: "content",
    label: "Сайт и контент",
    blurb: "Сайт, лендинг или блог: структура, тексты, дизайн и запуск.",
    key: "SITE",
    keywords: [
      "сайт", "лендинг", "блог", "контент", "маркетинг", "бренд", "аудитор",
      "публикац", "website", "landing", "blog", "seo",
    ],
    tasks: [
      { title: "Понять, для кого сайт", summary: "Кто придёт и что должен сделать.", stage: "done", tags: ["аудитория"] },
      { title: "Собрать структуру страниц", summary: "Какие страницы нужны и как они связаны.", stage: "in_progress", tags: ["структура"], blockedBy: [0] },
      { title: "Написать текст главной", summary: "Понятно объяснить, чем мы полезны.", stage: "todo", tags: ["текст"], blockedBy: [0] },
      { title: "Сделать дизайн", summary: "Внешний вид, в котором приятно ориентироваться.", stage: "todo", tags: ["дизайн"], blockedBy: [1] },
      { title: "Наполнить разделы", summary: "Добавить материалы на все страницы.", stage: "backlog", tags: ["контент"], blockedBy: [2, 3] },
      { title: "Настроить формы заявок", summary: "Чтобы заявки приходили и не терялись.", stage: "backlog", tags: ["заявки"] },
      { title: "Проверить на телефоне и компьютере", summary: "Везде должно быть удобно читать.", stage: "review", tags: ["тест"], blockedBy: [3] },
      { title: "Опубликовать сайт", summary: "Открыть для посетителей.", stage: "todo", tags: ["запуск"], blockedBy: [4, 6] },
    ],
    relates: [[2, 5]],
    dispatchers: ["acceptance", "blockers", "decompose", "release"],
    samples: {
      acceptance: "«Дизайн готов» — только когда макет проверен на телефоне.",
      blockers: "Публикация ждёт наполненных разделов и проверки на устройствах.",
      decompose: "«Сделать сайт» раскладывается на структуру, тексты, дизайн и наполнение.",
      release: "После запуска диспетчер соберёт понятный итог для команды.",
    },
  },
  {
    id: "generic",
    label: "Новый проект",
    blurb: "Универсальный план: разобрать идею на части и довести до запуска.",
    key: "IDEA",
    keywords: [],
    tasks: [
      { title: "Разобрать идею на части", summary: "Понять, из чего состоит задумка.", stage: "done", tags: ["разбор"] },
      { title: "Определить главный результат", summary: "Что должно получиться в итоге.", stage: "in_progress", tags: ["цель"], blockedBy: [0] },
      { title: "Спланировать первый шаг", summary: "С чего начать прямо завтра.", stage: "todo", tags: ["план"], blockedBy: [1] },
      { title: "Сделать основную часть", summary: "Главная работа, ради которой всё затевается.", stage: "todo", tags: ["работа"], blockedBy: [2] },
      { title: "Проверить и улучшить", summary: "Посмотреть на результат свежим взглядом.", stage: "review", tags: ["проверка"], blockedBy: [3] },
      { title: "Подготовить запуск", summary: "Чтобы результат увидели другие.", stage: "backlog", tags: ["запуск"], blockedBy: [4] },
      { title: "План следующих улучшений", summary: "Что делать после первой версии.", stage: "backlog", tags: ["план"] },
    ],
    relates: [[2, 6]],
    dispatchers: ["blockers", "context", "acceptance", "decompose"],
    samples: {
      blockers: "Проверка не начнётся, пока не готова основная часть.",
      decompose: "Крупную задачу диспетчер разделит на понятные шаги.",
    },
  },
];

function scoreDomain(idea: string, domain: DomainDef) {
  const text = idea.toLowerCase();
  return domain.keywords.reduce(
    (score, keyword) => (text.includes(keyword) ? score + 1 : score),
    0,
  );
}

function detectDomain(idea: string): DomainDef {
  let best = domains[domains.length - 1];
  let bestScore = 0;

  for (const domain of domains) {
    const score = scoreDomain(idea, domain);
    if (score > bestScore) {
      bestScore = score;
      best = domain;
    }
  }

  return best;
}

const priorityForStage: Record<DemoStatus, DemoPriority> = {
  backlog: "low",
  todo: "medium",
  in_progress: "high",
  review: "high",
  done: "medium",
};

const progressForStage: Record<DemoStatus, number> = {
  backlog: 0,
  todo: 0,
  in_progress: 55,
  review: 85,
  done: 100,
};

const assigneeCycle = [demoPeople.alex, demoPeople.mira, demoPeople.oleg];

function buildDispatchers(domain: DomainDef): Dispatcher[] {
  return domain.dispatchers.map((kind) => {
    const base = dispatcherCatalog[kind];
    return {
      ...base,
      id: `${domain.id}-${kind}`,
      sample:
        domain.samples[kind] ??
        "Диспетчер применит это правило к задачам вашего проекта.",
    };
  });
}

/** Полный каталог диспетчеров — для страницы-объяснения. */
export function getDispatcherCatalog(): Dispatcher[] {
  return (Object.keys(dispatcherCatalog) as DispatcherKind[]).map((kind) => ({
    ...dispatcherCatalog[kind],
    id: `catalog-${kind}`,
    sample:
      "Диспетчер включится автоматически после того, как вы опишете идею.",
  }));
}

export function generatePlan(ideaInput: string): GeneratedPlan {
  const idea = ideaInput.trim();
  const domain = detectDomain(idea);
  return buildPlan(idea, domain, {
    name: domain.label,
    key: domain.key,
    description: idea || domain.blurb,
    sprint: "Спринт 1 · Первые шаги",
  });
}

export type RepoProfile = {
  key: string;
  name: string;
  idea: string;
  description: string;
  areas: { kind: string; label: string; summary: string }[];
  dispatchers: DispatcherKind[];
};

export function generatePlanFromRepo(profile: RepoProfile): GeneratedPlan {
  const tasks: TaskSeed[] = [
    { title: "Подключить репозиторий", summary: profile.idea, stage: "done", tags: ["git"] },
    { title: "Собрать карту проекта", summary: profile.description, stage: "done", tags: ["карта"], blockedBy: [0] },
  ];
  const firstArea = tasks.length;
  const frontend = profile.areas.findIndex(({ kind }) => kind === "frontend");
  const relates: DomainDef["relates"] = [];
  profile.areas.forEach(({ kind, label, summary }, index) => {
    if (frontend >= 0 && (kind === "docs" || kind === "tests")) {
      relates.push([firstArea + frontend, tasks.length]);
    }
    tasks.push({
      title: `Взять под контроль: ${label}`,
      summary,
      stage: index === 0 ? "in_progress" : "todo",
      tags: [kind],
      blockedBy: [tasks.length - 1],
    });
  });
  tasks.push(
    { title: "Прогнать проверки (CI)", summary: "Убедиться, что сборка и тесты проходят перед релизом.", stage: "review", tags: ["CI", "релиз"], blockedBy: [tasks.length - 1] },
    { title: "Настроить авто-синхронизацию", summary: "Обновлять задачи при открытии и слиянии запросов на изменения.", stage: "backlog", tags: ["git"] },
    { title: "Подключить AI-диспетчеров", summary: "Следить за блокерами, контекстом и готовностью к релизу.", stage: "backlog", tags: ["AI"] },
  );
  return buildPlan(profile.idea, {
    id: "repo", label: "Импорт из репозитория", blurb: profile.description,
    key: profile.key, keywords: [], tasks, relates, dispatchers: profile.dispatchers, samples: {},
  }, {
    name: profile.name, key: profile.key, description: profile.description, sprint: "Sprint 1 · Импорт",
  });
}

function buildPlan(idea: string, domain: DomainDef, project: GeneratedPlan["project"]): GeneratedPlan {
  const dispatchers = buildDispatchers(domain);

  const tasks: DemoNode[] = domain.tasks.map((seed, index) => {
    const number = index + 1;
    return {
      id: `gen-${domain.id}-${number}`,
      key: `${domain.key}-${number}`,
      number,
      type: (seed.stage === "backlog"
        ? "story"
        : "task") as DemoNodeType,
      title: seed.title,
      summary: seed.summary,
      status: seed.stage,
      priority: priorityForStage[seed.stage],
      assignee: seed.stage === "backlog" ? null : assigneeCycle[index % assigneeCycle.length],
      tags: seed.tags,
      progress: progressForStage[seed.stage],
      comments: 0,
      updatedAt: "только что",
      aiGenerated: true,
      content: seed.summary,
      position: domain.tasks
        .slice(0, index)
        .filter((item) => item.stage === seed.stage).length,
    };
  });

  const edges: DemoEdge[] = [];
  let edgeId = 0;

  domain.tasks.forEach((seed, index) => {
    for (const blockerIndex of seed.blockedBy ?? []) {
      edges.push({
        id: `gen-e${edgeId++}`,
        sourceId: tasks[blockerIndex].id,
        targetId: tasks[index].id,
        relation: "blocks",
      });
    }
  });

  domain.relates.forEach(([a, b]) => {
    edges.push({
      id: `gen-e${edgeId++}`,
      sourceId: tasks[a].id,
      targetId: tasks[b].id,
      relation: "relates_to" as DemoEdgeRelation,
    });
  });

  // Раскладываем задачи по сетке: колонка = стадия, ряд = порядок в колонке.
  const positions: Record<string, { x: number; y: number }> = {};
  for (const parent of tasks.filter(t => t.status !== "done").slice(0, 2)) {
    ["Согласовать критерии готовности", "Проверить основной сценарий"].forEach((title, i) => {
      const id = `${parent.id}.${i + 1}`;
      const completed = i === 0 && ["in_progress", "review"].includes(parent.status);
      tasks.push({ ...parent, id, title, type: "task", parentId: parent.id, number: tasks.length + 1,
        key: `${parent.key}.${i + 1}`, status: completed ? "done" : parent.status,
        progress: completed ? 100 : 0, position: i });
      edges.push({ id: `child-${id}`, sourceId: parent.id, targetId: id, relation: "relates_to" });
    });
  }
  const columnIndex = new Map(stages.map((stage, index) => [stage.key, index]));
  const rowCounters = new Map<DemoStatus, number>();

  for (const task of tasks) {
    const col = columnIndex.get(task.status) ?? 0;
    const row = rowCounters.get(task.status) ?? 0;
    rowCounters.set(task.status, row + 1);
    positions[task.id] = {
      x: 130 + col * 210,
      y: 100 + row * 130,
    };
  }

  return {
    version: 2,
    idea,
    createdAt: Date.now(),
    domain: { id: domain.id, label: domain.label, blurb: domain.blurb },
    project,
    stages,
    tasks,
    edges,
    positions,
    dispatchers,
  };
}

export type GenerationStep = {
  title: string;
  detail: string;
};

export function buildGenerationSteps(plan: GeneratedPlan): GenerationStep[] {
  const stageChain = plan.stages.map((stage) => stage.label).join(" → ");
  return [
    {
      title: "Читаю вашу идею",
      detail: plan.idea
        ? `«${plan.idea.length > 80 ? `${plan.idea.slice(0, 78)}…` : plan.idea}»`
        : "Описание пока пустое — беру универсальный план.",
    },
    {
      title: "Определяю направление",
      detail: `${plan.domain.label} — ${plan.domain.blurb}`,
    },
    {
      title: "Проектирую стадии работы",
      detail: stageChain,
    },
    {
      title: "Создаю задачи и расставляю по стадиям",
      detail: `${plan.tasks.length} задач, разложенных по 5 стадиям`,
    },
    {
      title: "Строю связи между задачами",
      detail: `${plan.edges.length} связей: зависимости и соседние задачи`,
    },
    {
      title: "Запускаю AI-диспетчеров",
      detail: `${plan.dispatchers.length} диспетчеров: ${plan.dispatchers
        .map((dispatcher) => dispatcher.name.replace("Диспетчер ", ""))
        .join(", ")}`,
    },
    {
      title: "Синхронизирую доску и граф",
      detail: "Одна и та же работа видна и как канбан, и как граф",
    },
  ];
}

export const ideaExamples = [
  "Хочу сделать интернет-магазин кофе с доставкой по городу",
  "Мобильное приложение для привычек с напоминаниями",
  "Онлайн-сервис для учёта расходов небольшой команды",
  "Лендинг и блог про путешествия, чтобы собирать заявки",
];
