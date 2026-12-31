export interface PublicNominee {
  id: string;
  nominationId: string;
  name: string;
  description: string;
  image: string;
  link: string | null;
  order: number;
}

export interface PublicNomination {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  isActive: boolean;
  isFeatured: boolean;
  coverImage: string | null;
  nominees: PublicNominee[];
}

export interface PublicSettings {
  votingOpen: boolean;
  votingEndsAt: string | null;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AboutSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
}

/**
 * Temporary static preview data for Stage 3 (Design System & Static Pages).
 * All placeholder texts are explicitly marked with TODO: текст per spec.
 * Replaced by live PostgreSQL / Prisma queries in Stage 5.
 */
export const PREVIEW_SETTINGS: PublicSettings = {
  votingOpen: true,
  votingEndsAt: "2026-12-31T23:00:00+03:00",
};

export const PREVIEW_ABOUT_SLIDES: AboutSlide[] = [
  {
    id: "about-1",
    eyebrow: "О ПРЕМИИ SALAM",
    title: "ГЛАВНОЕ СОБЫТИЕ ГОДА",
    description: "TODO: текст — краткое описание концепции премии SALAM и того, как проходит отбор.",
  },
  {
    id: "about-2",
    eyebrow: "НАРОДНОЕ ГОЛОСОВАНИЕ",
    title: "ОДИН ГОЛОС В КАЖДОЙ НОМИНАЦИИ",
    description: "TODO: текст — описание честного голосования через Telegram или VK ID.",
  },
  {
    id: "about-3",
    eyebrow: "ЦЕРЕМОНИЯ НАГРАЖДЕНИЯ",
    title: "ОБЪЯВЛЕНИЕ ПОБЕДИТЕЛЕЙ В ПРЯМОМ ЭФИРЕ",
    description: "TODO: текст — дата, формат церемонии и трансляция.",
  },
];

export const PREVIEW_FAQ: FaqItem[] = [
  {
    id: "faq-1",
    question: "КАК ПРОГОЛОСОВАТЬ В ПРЕМИИ SALAM?",
    answer: "TODO: текст — выберите номинацию, авторизуйтесь через Telegram или VK ID и отдайте голос за одного номинанта в каждой категории.",
  },
  {
    id: "faq-2",
    question: "МОЖНО ЛИ ИЗМЕНИТЬ СВОЙ ГОЛОС ПОСЛЕ ОТПРАВКИ?",
    answer: "TODO: текст — в каждой номинации учитывается один голос с одного аккаунта.",
  },
  {
    id: "faq-3",
    question: "КОГДА СТАНУТ ИЗВЕСТНЫ ПОБЕДИТЕЛИ?",
    answer: "TODO: текст — результаты голосования скрыты до официальной церемонии награждения.",
  },
  {
    id: "faq-4",
    question: "КАК ЗАЩИЩЕНО ГОЛОСОВАНИЕ ОТ НАКРУТОК?",
    answer: "TODO: текст — авторизация через проверенные провайдеры, уникальность голоса на уровне базы данных и мониторинг аномальной активности.",
  },
];

export const PREVIEW_NOMINATIONS: PublicNomination[] = [
  {
    id: "nom-1",
    title: "SALAM KING",
    slug: "salam-king",
    description: "TODO: текст — описание критериев главной мужской номинации [TEST]",
    order: 1,
    isActive: true,
    isFeatured: true,
    coverImage: null,
    nominees: [
      { id: "n-1-1", nominationId: "nom-1", name: "НОМИНАНТ 01", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 1 },
      { id: "n-1-2", nominationId: "nom-1", name: "НОМИНАНТ 02", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 2 },
      { id: "n-1-3", nominationId: "nom-1", name: "НОМИНАНТ 03", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 3 },
      { id: "n-1-4", nominationId: "nom-1", name: "НОМИНАНТ 04", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 4 },
      { id: "n-1-5", nominationId: "nom-1", name: "НОМИНАНТ 05", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 5 },
      { id: "n-1-6", nominationId: "nom-1", name: "НОМИНАНТ 06", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 6 },
      { id: "n-1-7", nominationId: "nom-1", name: "НОМИНАНТ 07", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 7 },
      { id: "n-1-8", nominationId: "nom-1", name: "НОМИНАНТ 08", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 8 },
    ],
  },
  {
    id: "nom-2",
    title: "SALAM QUEEN",
    slug: "salam-queen",
    description: "TODO: текст — описание критериев главной женской номинации [TEST]",
    order: 2,
    isActive: true,
    isFeatured: true,
    coverImage: null,
    nominees: [
      { id: "n-2-1", nominationId: "nom-2", name: "НОМИНАНТКА 01", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 1 },
      { id: "n-2-2", nominationId: "nom-2", name: "НОМИНАНТКА 02", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 2 },
      { id: "n-2-3", nominationId: "nom-2", name: "НОМИНАНТКА 03", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 3 },
      { id: "n-2-4", nominationId: "nom-2", name: "НОМИНАНТКА 04", description: "TODO: подпись [TEST]", image: "", link: "https://example.com", order: 4 },
    ],
  },
  {
    id: "nom-3",
    title: "ПРОРЫВ ГОДА",
    slug: "breakthrough",
    description: "TODO: текст — описание номинации «Прорыв года» [TEST]",
    order: 3,
    isActive: true,
    isFeatured: true,
    coverImage: null,
    nominees: [
      { id: "n-3-1", nominationId: "nom-3", name: "УЧАСТНИК A", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-3-2", nominationId: "nom-3", name: "УЧАСТНИК B", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-3-3", nominationId: "nom-3", name: "УЧАСТНИК C", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-3-4", nominationId: "nom-3", name: "УЧАСТНИК D", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
  {
    id: "nom-4",
    title: "ПРОЕКТ ГОДА",
    slug: "project-of-the-year",
    description: "TODO: текст — описание номинации «Проект года» [TEST]",
    order: 4,
    isActive: true,
    isFeatured: true,
    coverImage: null,
    nominees: [
      { id: "n-4-1", nominationId: "nom-4", name: "ПРОЕКТ 01", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-4-2", nominationId: "nom-4", name: "ПРОЕКТ 02", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-4-3", nominationId: "nom-4", name: "ПРОЕКТ 03", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-4-4", nominationId: "nom-4", name: "ПРОЕКТ 04", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
  {
    id: "nom-5",
    title: "ЧЕЛОВЕК-МЕМ ГОДА",
    slug: "meme-of-the-year",
    description: "TODO: текст — описание номинации «Человек-мем года» [TEST]",
    order: 5,
    isActive: true,
    isFeatured: true,
    coverImage: null,
    nominees: [
      { id: "n-5-1", nominationId: "nom-5", name: "МЕМ 01", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-5-2", nominationId: "nom-5", name: "МЕМ 02", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-5-3", nominationId: "nom-5", name: "МЕМ 03", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-5-4", nominationId: "nom-5", name: "МЕМ 04", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
  {
    id: "nom-6",
    title: "ЗАВОЗ ГОДА",
    slug: "zavoz-of-the-year",
    description: "TODO: текст — описание номинации «Завоз года» [TEST]",
    order: 6,
    isActive: true,
    isFeatured: false,
    coverImage: null,
    nominees: [
      { id: "n-6-1", nominationId: "nom-6", name: "МОМЕНТ 01", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-6-2", nominationId: "nom-6", name: "МОМЕНТ 02", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-6-3", nominationId: "nom-6", name: "МОМЕНТ 03", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-6-4", nominationId: "nom-6", name: "МОМЕНТ 04", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
  {
    id: "nom-7",
    title: "ПАРА ГОДА",
    slug: "couple-of-the-year",
    description: "TODO: текст — описание номинации «Пара года» [TEST]",
    order: 7,
    isActive: true,
    isFeatured: false,
    coverImage: null,
    nominees: [
      { id: "n-7-1", nominationId: "nom-7", name: "ДУЭТ 01", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-7-2", nominationId: "nom-7", name: "ДУЭТ 02", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-7-3", nominationId: "nom-7", name: "ДУЭТ 03", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-7-4", nominationId: "nom-7", name: "ДУЭТ 04", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
  {
    id: "nom-8",
    title: "ТРЕК ГОДА",
    slug: "track-of-the-year",
    description: "TODO: текст — описание номинации «Трек года» [TEST]",
    order: 8,
    isActive: true,
    isFeatured: false,
    coverImage: null,
    nominees: [
      { id: "n-8-1", nominationId: "nom-8", name: "ТРЕК 01", description: "TODO: подпись [TEST]", image: "", link: null, order: 1 },
      { id: "n-8-2", nominationId: "nom-8", name: "ТРЕК 02", description: "TODO: подпись [TEST]", image: "", link: null, order: 2 },
      { id: "n-8-3", nominationId: "nom-8", name: "ТРЕК 03", description: "TODO: подпись [TEST]", image: "", link: null, order: 3 },
      { id: "n-8-4", nominationId: "nom-8", name: "ТРЕК 04", description: "TODO: подпись [TEST]", image: "", link: null, order: 4 },
    ],
  },
];
