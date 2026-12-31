# Архитектура и схема БД — Премия SALAM

Документ фиксирует техническую архитектуру, схему базы данных, карту маршрутов, API-контракты и модель безопасности проекта `b:\f\freeclodecode\project\salam\`.

---

## 1. Стек и ключевые решения

| Слой | Технология | Обоснование |
| --- | --- | --- |
| Фреймворк | **Next.js 15 (App Router)** + React 19 + TypeScript (`strict: true`, без `any`) | SSR/RSC для публичных страниц, Route Handlers для API, деплой-ready на Vercel |
| Стили | **Tailwind CSS** + CSS-токены из `research/design-spec.md` (`tokens.css`) | Полное совпадение с цветами, радиальными 2px-линиями, градиентами и `1rem = 12px` (1440px) / `16px` (mobile) |
| Шрифты | **Forum** (display, кириллица, ближайший аналог `Old King`) + **Roboto** (UI/текст) через `next/font/google` | Нулевые сдвиги верстки (CLS = 0), лицензионно чисто, легко заменить на кастомный шрифт |
| Анимации | **GSAP + ScrollTrigger**, **Lenis** (плавный скролл), **Canvas 2D** (частицы в `/admin/show`) | 60 fps на `transform`/`opacity`, поддержка `prefers-reduced-motion` |
| БД | **PostgreSQL + Prisma ORM** | Жёсткий `UNIQUE (voterId, nominationId)` на уровне СУБД, транзакции, локально через Docker Compose, прод — Neon / Supabase |
| Медиа | Абстракция `lib/storage.ts`: `local` (`/public/uploads`) в dev, `s3` (Supabase Storage / S3) в prod | Переключается через `STORAGE_DRIVER=local|s3`, встроенный клиентский кроп 1:1 / 4:5 перед загрузкой |
| Авторизация голосующих | Модульные **Telegram Login Widget** и **VK ID** (`AUTH_PROVIDERS=telegram,vk`) | Криптографическая проверка подписи на сервере, `httpOnly` JWT-сессия |
| Админка | Единый админ из `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` bcrypt) | Без таблицы админов и регистрации, `httpOnly` cookie + rate limit на логин |
| Тесты | **Vitest** (unit + integration тесты БД/API) + **Playwright / Browser QA** | Проверка уникальности голоса, закрытого голосования, изоляции результатов и side-by-side скриншотов |

---

## 2. Структура проекта (`b:\f\freeclodecode\project\salam\`)

```text
salam/
├── prisma/
│   ├── schema.prisma          # Схема PostgreSQL
│   ├── seed.ts                # Сид с тестовыми номинациями (пометка [TEST])
│   └── unseed.ts              # Удаление тестовых данных одной командой (npm run db:unseed)
├── public/
│   ├── brand/                 # Слот под кастомный логотип/иконки SALAM (легко подменить)
│   └── uploads/               # Локальное хранилище фото номинантов (dev)
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx                     # Главная (Hero, О премии, Таймер, Номинации 2+3 + карусель, FAQ, Футер)
│   │   │   ├── nominations/[slug]/page.tsx  # Страница номинации с голосованием
│   │   │   └── privacy/page.tsx             # Правовая информация / правила
│   │   ├── admin/
│   │   │   ├── login/page.tsx               # Вход в админку
│   │   │   ├── layout.tsx                   # Защищённый layout админки (проверка admin_session)
│   │   │   ├── page.tsx                     # Дашборд результатов + график по времени + CSV
│   │   │   ├── nominations/page.tsx         # CRUD номинаций и номинантов + DnD + загрузка/кроп фото
│   │   │   ├── suspicious/page.tsx          # Подозрительная активность (всплески, ipHash) + аннулирование
│   │   │   ├── settings/page.tsx            # Открыть/закрыть голосование, таймер, настройки шоу
│   │   │   └── show/page.tsx                # Полноэкранный режим церемонии 1920×1080
│   │   ├── api/
│   │   │   ├── settings/route.ts            # GET публичных настроек (votingOpen, votingEndsAt)
│   │   │   ├── nominations/route.ts         # GET списка номинаций (БЕЗ голосов!)
│   │   │   ├── nominations/[slug]/route.ts  # GET номинации и номинантов (БЕЗ голосов!)
│   │   │   ├── auth/
│   │   │   │   ├── providers/route.ts       # GET активных провайдеров (telegram/vk)
│   │   │   │   ├── telegram/route.ts        # POST проверка HMAC-SHA256 подписи Telegram Login
│   │   │   │   ├── vk/route.ts              # POST проверка VK ID токена на сервере
│   │   │   │   ├── me/route.ts              # GET текущего голосующего + его голоса (только свои)
│   │   │   │   └── logout/route.ts          # POST выход
│   │   │   ├── votes/route.ts               # POST отдать голос (транзакция, rate limit, CSRF)
│   │   │   └── admin/
│   │   │       ├── login/route.ts           # POST логин админа (bcrypt + rate limit)
│   │   │       ├── logout/route.ts          # POST выход админа
│   │   │       ├── nominations/route.ts     # GET/POST номинаций
│   │   │       ├── nominations/[id]/route.ts# PATCH/DELETE номинации
│   │   │       ├── nominations/reorder/route.ts # PATCH DnD порядок
│   │   │       ├── nominees/route.ts        # POST номинанта
│   │   │       ├── nominees/[id]/route.ts   # PATCH/DELETE номинанта
│   │   │       ├── nominees/reorder/route.ts# PATCH DnD порядок
│   │   │       ├── upload/route.ts          # POST загрузка фото (local / S3)
│   │   │       ├── results/route.ts         # GET результатов, процентов, графика по времени
│   │   │       ├── results/export/route.ts  # GET экспорт CSV
│   │   │       ├── suspicious/route.ts      # GET аномалий (ipHash / всплески)
│   │   │       ├── votes/[id]/route.ts      # DELETE аннулировать голос (или группу по ipHash)
│   │   │       ├── settings/route.ts        # GET/PATCH глобальных настроек
│   │   │       └── show/route.ts            # GET полных данных для церемонии (с победителями)
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── brand/             # SalamLogo (сменный вордмарк), CrystalBackdrop
│   │   ├── ui/                # GemButton, RadialDivider, ModalFrame, NomineePortrait
│   │   ├── sections/          # Header, Hero, AboutSlider, CountdownBanner, NominationsGrid, NominationsCarousel, FaqSection, Footer
│   │   ├── voting/            # AuthModal, NominationModal, VoteProgressBar
│   │   ├── motion/            # SmoothScrollProvider (Lenis), ScrollReveal, ParallaxLayer
│   │   ├── admin/             # AdminNav, ImageCropUploader, ResultsChart, NominationSortableList
│   │   └── show/              # CeremonyStage, ParticleCanvas, SlideExporter (PNG/PDF)
│   └── lib/
│       ├── db.ts              # Prisma singleton
│       ├── auth-voter.ts      # Telegram HMAC, VK ID verify, JWT voter_session
│       ├── auth-admin.ts      # bcrypt verify, JWT admin_session, requireAdmin()
│       ├── security.ts        # ipHash/uaHash (SHA256 + salt), rate limiter, CSRF check
│       ├── storage.ts         # local / S3 upload adapter
│       └── validation.ts      # Zod схемы валидации всех входящих данных
├── tests/
│   └── voting-security.test.ts # Тесты: дубликат голоса, изоляция результатов, закрытое голосование
├── docker-compose.yml         # Локальный PostgreSQL 16
├── .env.example
└── README.md                  # Запуск в 3 команды
```

---

## 3. Схема базы данных (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum AuthProvider {
  TELEGRAM
  VK
}

model Nomination {
  id          String    @id @default(cuid())
  title       String
  slug        String    @unique
  description String    @default("")
  order       Int       @default(0)
  isActive    Boolean   @default(true)
  isFeatured  Boolean   @default(false) // Первые 5 (2+3) в главной сетке
  coverImage  String?
  isTest      Boolean   @default(false) // Для удаления тестового сида одной командой
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  nominees    Nominee[]
  votes       Vote[]

  @@index([order])
}

model Nominee {
  id           String     @id @default(cuid())
  nominationId String
  name         String
  description  String     @default("")
  image        String
  link         String?
  order        Int        @default(0)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  nomination   Nomination @relation(fields: [nominationId], references: [id], onDelete: Cascade)
  votes        Vote[]

  @@index([nominationId, order])
}

model Voter {
  id             String       @id @default(cuid())
  provider       AuthProvider
  providerUserId String
  displayName    String?
  username       String?
  avatarUrl      String?
  createdAt      DateTime     @default(now())

  votes          Vote[]

  @@unique([provider, providerUserId])
}

model Vote {
  id            String     @id @default(cuid())
  voterId       String
  nominationId  String
  nomineeId     String
  ipHash        String
  userAgentHash String
  createdAt     DateTime   @default(now())

  voter         Voter      @relation(fields: [voterId], references: [id], onDelete: Cascade)
  nomination    Nomination @relation(fields: [nominationId], references: [id], onDelete: Cascade)
  nominee       Nominee    @relation(fields: [nomineeId], references: [id], onDelete: Cascade)

  @@unique([voterId, nominationId]) // Жёсткий запрет двойного голосования на уровне БД
  @@index([nominationId])
  @@index([nomineeId])
  @@index([ipHash])
  @@index([createdAt])
}

model Settings {
  id                        Int       @id @default(1)
  votingOpen                Boolean   @default(true)
  votingEndsAt              DateTime?
  showPercentagesInCeremony Boolean   @default(false)
  updatedAt                 DateTime  @updatedAt
}
```

---

## 4. Модель безопасности и изоляции результатов

1. **Нулевая утечка результатов в публичную часть:**
   - Публичные запросы (`page.tsx`, `/nominations/[slug]`, `/api/nominations/**`) используют явный `select` Prisma без `votes` и `_count`.
   - В `/api/auth/me` возвращаются только `nominationId` и `nomineeId` **текущего** пользователя (чтобы подсветить «Вы проголосовали за X» и прогресс `N из M`).
   - Любой запрос к `/api/admin/**` без валидной подписанной `admin_session` возвращает `401 Unauthorized`.
2. **Защита голосования (`POST /api/votes`):**
   - Проверка `Origin` / `Referer` + `X-Requested-With` (CSRF) + `httpOnly; SameSite=Lax; Secure` cookie.
   - Sliding-window rate limit по `ipHash` и `voterId`.
   - Вся логика внутри `prisma.$transaction`:
     1. Проверка `Settings.votingOpen === true` и `(votingEndsAt == null || votingEndsAt > now)`.
     2. Проверка `Nomination.isActive === true`.
     3. Проверка принадлежности `Nominee.nominationId === nominationId`.
     4. `vote.create(...)` с перехватом `P2002` → `409 Conflict` («Вы уже голосовали в этой номинации»).
3. **Приватность IP:**
   - Сырой IP нигде не сохраняется; вычисляется `SHA256(ip + ":" + IP_HASH_SALT)` и `SHA256(userAgent + ":" + IP_HASH_SALT)`.
4. **Детекция накрутки (`/admin/suspicious`):**
   - Группировка голосов по `ipHash` (флаг при `>= N` голосов с одного хеша в одной номинации или всего).
   - Поиск минутных/5-минутных всплесков (аномальный прирост голосов за короткий интервал).
   - Аннулирование отдельного голоса или всех голосов по выбранному `ipHash` с мгновенным пересчётом статистики.

---

## 5. План реализации по этапам

- **Этап 3 (следующий):** Инициализация Next.js в `salam/`, дизайн-система (`tokens.css`, `Forum` + `Roboto`, `GemButton`, `RadialDivider`, `SalamLogo`), статичные страницы (главная + страница номинации + модалка + мобильная версия) → **QA side-by-side сравнение со скриншотами SLAY**.
- **Этап 4:** Анимации (GSAP + ScrollTrigger, Lenis, вход Hero, ролл-таймер, магнитные ховеры, подтверждение голоса, `prefers-reduced-motion`).
- **Этап 5:** Prisma + PostgreSQL, авторизация Telegram/VK, транзакционное голосование, rate limit, CSRF, автотесты.
- **Этап 6:** Админка `/admin` (логин, CRUD номинаций/номинантов, DnD-сортировка, кроп/загрузка фото, результаты + график + CSV, антифрод, настройки).
- **Этап 7:** Режим презентации `/admin/show` (1920×1080, предзагрузка картинок, кликер `→ / ← / F / B`, драмрол, reveal с частицами, экспорт PNG/PDF).
- **Этап 8:** Финальный QA (build, lint, typecheck, тесты голосования, side-by-side десктоп+мобилка), сид/ансид, `.env.example`, `README.md`.
