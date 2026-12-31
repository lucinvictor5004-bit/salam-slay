# SALAM — Сайт ежегодной премии

Полнофункциональный сайт премии **SALAM** в стилистике SLAY: анимированный Hero-кристалл с частицами и GSAP/Lenis, регистрация и голосование (Email + модульные Telegram Login / VK ID), закрытая админ-панель с загрузкой фото и видео, антифрод-мониторинг и полноэкранный режим церемонии `1920×1080`.

---

## Быстрый запуск в 3 команды (локально)

```bash
npm install
npx prisma generate
npm run dev
```

Открыть в браузере:
- Сайт: **http://localhost:3000**
- Админ-панель: **http://localhost:3000/admin** (dev-логин по умолчанию, если не задан `ADMIN_PASSWORD_HASH`: `admin` / `salam2026`)
- Режим церемонии: **http://localhost:3000/admin/show** (клавиши `→` / `Space` дальше, `←` назад, `F` фуллскрин, `B` чёрный экран)

> Без `DATABASE_URL` в dev-режиме автоматически используется локальный JSON-файл `.local-dev-db.json` с полным функционалом (регистрация, голосование, админка, загрузка фото/видео в `/public/uploads`).

---

## Деплой на Vercel + Supabase (PostgreSQL + Storage)

1. Создай проект в **Supabase**, возьми `DATABASE_URL` (Connection Pooling) и `DIRECT_URL` (Direct Connection).
2. Создай публичный бакет в **Supabase Storage** (например, `salam-uploads`) для фото и видео номинантов.
3. Скопируй `.env.example` → `.env` (и добавь те же переменные в Vercel → Settings → Environment Variables):
   - `DATABASE_URL`, `DIRECT_URL`
   - `VOTER_SESSION_SECRET`, `ADMIN_SESSION_SECRET`, `IP_HASH_SALT` (сгенерируй через `openssl rand -hex 32`)
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (сгенерируй bcrypt-хеш: `node -e "console.log(require('bcryptjs').hashSync('ТВОЙ_ПАРОЛЬ', 12))"`)
   - `STORAGE_DRIVER="s3"`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET="salam-uploads"`
   - Опционально: `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` + `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_VK_APP_ID` + `VK_CLIENT_SECRET`
4. Примени схему и (при желании) загрузи тестовые номинации:

```bash
npx prisma db push
npm run db:seed
```

Удалить все тестовые номинации `[TEST]` одной командой:

```bash
npm run db:unseed
```

---

## Скрипты и проверки

```bash
npm run typecheck   # Проверка типов TypeScript
npm run lint        # ESLint
npm run test        # Vitest тесты голосования и безопасности
npm run build       # Production сборка Next.js
```
