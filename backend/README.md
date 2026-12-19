# STARMED CRM Backend

REST API на Node.js, Express, TypeScript и MongoDB Atlas. Все операции с клиентами сохраняются в коллекции `clients` базы данных MongoDB и не пропадают после перезапуска сервера.

## Настройка

1. Установите зависимости:

```powershell
npm.cmd install
```

2. Скопируйте `.env.example` в `.env` и заполните параметры:

```dotenv
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/
MONGODB_DB=starmed_crm
PORT=3000
```

Файл `.env` добавлен в `.gitignore`, поэтому строка подключения не попадёт в Git. В репозиторий можно добавлять только безопасный шаблон `.env.example`.

## Запуск

Режим разработки с автоматическим перезапуском:

```powershell
npm.cmd run dev
```

Проверка типов и production-сборка:

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```

Сервер по умолчанию доступен на `http://localhost:3000`. Vite-приложение проксирует запросы `/api` на этот адрес.

## Эндпойнты

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/health` | Проверить сервер и подключение к MongoDB |
| `GET` | `/api/clients` | Получить всех клиентов |
| `GET` | `/api/clients/:id` | Получить клиента по ID |
| `POST` | `/api/clients` | Создать клиента |
| `PUT` | `/api/clients/:id` | Полностью обновить клиента |
| `PATCH` | `/api/clients/:id` | Частично обновить клиента |
| `DELETE` | `/api/clients/:id` | Удалить клиента |

Тело запросов `POST`, `PUT` и `PATCH`:

```json
{
  "name": "Данияр"
}
```

API сохраняет совместимый с фронтендом числовой `id`. Следующий ID выдаётся атомарно через служебную коллекцию `counters`, а уникальный индекс `clients.id` защищает от дублей.

## Структура MongoDB

- база данных: значение `MONGODB_DB` (по умолчанию `starmed_crm`);
- коллекция `clients`: документы клиентов `{ id, name }`;
- коллекция `counters`: служебный счётчик числовых ID.

MongoDB создаст базу и коллекции автоматически при первой записи.

## Сайт и CRM

На Vercel задайте секреты MONGODB_URI и CRM_ADMIN_KEY (случайный ключ от 32 символов), MONGODB_DB и FRONTEND_ORIGIN (точный origin GitHub Pages, без пути). Ключ вводится в форме входа, хранится в памяти вкладки и передаётся как Bearer. Выход и перезагрузка очищают ключ. В локальном режиме без CRM_ADMIN_KEY сервер слушает только 127.0.0.1. Для облачного запуска вне Vercel установите NODE_ENV=production.

- GET /api/public/services и GET /api/public/availability?date=YYYY-MM-DD&serviceId=srv-1 возвращают услуги и свободное время клиники (UTC+5).
- POST /api/public/bookings принимает name, phone, serviceId, date, time, consent и необязательный comment. Требуется поддержка транзакций MongoDB. Повторное занятие интервала возвращает 409.
- GET /api/crm возвращает рабочие данные. POST /api/crm/{patients,requests,appointments,tasks} создаёт записи, PUT и DELETE по /:id обновляют и удаляют их. Для пациентов DELETE означает архивирование.
- PATCH /api/crm/services/:id меняет isActive. В облаке все методы /api/crm и /api/clients требуют авторизации.

Из папки backend при запущенном Vite и API выполните `node test/integration.cjs`. Флаг `--hosted` проверяет production STARMED с ключом VERCEL_CRM_ADMIN_KEY в локальном backend/.env. Тест создаёт и удаляет временную запись в той же БД. Выполняйте только в тестовом окружении с правом записи.
