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
