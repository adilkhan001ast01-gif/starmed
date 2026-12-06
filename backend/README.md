# STARMED CRM Backend

Простой REST API на Node.js, Express.js и TypeScript. Клиенты хранятся в обычном массиве в памяти сервера, без базы данных и авторизации.

## 1. Проверка Node.js на Windows

Откройте PowerShell: нажмите `Win`, введите `PowerShell` и нажмите Enter. Выполните:

```powershell
node --version
npm --version
```

Если обе команды показывают номера версий, Node.js уже установлен. Для этого проекта желательно использовать актуальную LTS-версию Node.js.

Если PowerShell пишет, что `node` не является именем команды:

1. Откройте https://nodejs.org/.
2. Скачайте версию с пометкой **LTS**.
3. Запустите установщик и оставьте стандартные настройки, включая добавление Node.js в `PATH`.
4. Закройте PowerShell и откройте его заново.
5. Повторите `node --version` и `npm --version`.

## 2. Создание проекта с нуля

Перейдите в папку, где хотите хранить проект. Пример для рабочего стола:

```powershell
cd $HOME\Desktop
mkdir starmed-crm-backend
cd starmed-crm-backend
```

Инициализируйте npm-проект:

```powershell
npm init -y
```

Установите Express:

```powershell
npm install express
```

Установите инструменты разработки:

```powershell
npm install --save-dev typescript tsx @types/node @types/express
```

- `express` создаёт HTTP-сервер и маршруты API.
- `typescript` проверяет типы и компилирует `.ts` в JavaScript.
- `tsx` запускает TypeScript во время разработки и автоматически перезапускает сервер.
- `@types/node` и `@types/express` добавляют TypeScript-типы для Node.js и Express.

Создайте папку исходного кода:

```powershell
mkdir src
```

Структура проекта должна выглядеть так:

```text
starmed-crm-backend/
├── src/
│   └── server.ts
├── .gitignore
├── package.json
├── README.md
└── tsconfig.json
```

После `npm install` также появятся папка `node_modules` и файл `package-lock.json`. Их создавать вручную не нужно.

## 3. Полный код файлов

### `package.json`

```json
{
  "name": "starmed-crm-backend",
  "version": "1.0.0",
  "private": true,
  "description": "Простой REST API для CRM STARMED",
  "main": "dist/server.js",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "express": "^5.1.0"
  },
  "devDependencies": {
    "@types/express": "^5.0.3",
    "@types/node": "^24.0.0",
    "tsx": "^4.20.0",
    "typescript": "^5.9.0"
  }
}
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

- `rootDir` указывает папку с TypeScript-кодом.
- `outDir` указывает папку для скомпилированного JavaScript.
- `strict` включает строгую проверку типов.
- `esModuleInterop` позволяет удобно импортировать Express.

### `src/server.ts`

```typescript
import express, { Request, Response } from "express";

interface Client {
  id: number;
  name: string;
}

const app = express();
const PORT = 3000;

// Позволяет Express читать JSON из тела POST, PUT и PATCH-запросов.
app.use(express.json());

// Данные хранятся только в памяти и сбрасываются после перезапуска сервера.
const clients: Client[] = [
  { id: 1, name: "Алия" },
];

let nextClientId = 2;

// Стартовый адрес для удобной проверки в обычном браузере.
app.get("/", (_request: Request, response: Response) => {
  response.status(200).json({
    message: "STARMED CRM API работает",
    endpoints: {
      health: "GET /api/health",
      listClients: "GET /api/clients",
      getClient: "GET /api/clients/:id",
      createClient: "POST /api/clients",
      replaceClient: "PUT /api/clients/:id",
      updateClient: "PATCH /api/clients/:id",
      deleteClient: "DELETE /api/clients/:id",
    },
  });
});

// Проверка работоспособности сервера.
app.get("/api/health", (_request: Request, response: Response) => {
  response.status(200).json({ status: "ok" });
});

// Получение списка всех клиентов.
app.get("/api/clients", (_request: Request, response: Response) => {
  response.status(200).json(clients);
});

// Получение одного клиента по ID.
app.get("/api/clients/:id", (request: Request, response: Response) => {
  const clientId = Number(request.params.id);

  if (!Number.isInteger(clientId) || clientId <= 0) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  const client = clients.find((item) => item.id === clientId);

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json(client);
});

// Добавление нового клиента.
app.post("/api/clients", (request: Request, response: Response) => {
  const { name } = request.body;

  if (typeof name !== "string" || name.trim().length === 0) {
    response.status(400).json({
      error: "Поле name должно быть непустой строкой",
    });
    return;
  }

  const newClient: Client = {
    id: nextClientId,
    name: name.trim(),
  };

  nextClientId += 1;
  clients.push(newClient);

  response.status(201).json(newClient);
});

// Полная замена данных клиента.
app.put("/api/clients/:id", (request: Request, response: Response) => {
  const clientId = Number(request.params.id);
  const { name } = request.body;

  if (!Number.isInteger(clientId) || clientId <= 0) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  if (typeof name !== "string" || name.trim().length === 0) {
    response.status(400).json({ error: "Поле name должно быть непустой строкой" });
    return;
  }

  const clientIndex = clients.findIndex((client) => client.id === clientId);

  if (clientIndex === -1) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  const replacedClient: Client = { id: clientId, name: name.trim() };
  clients[clientIndex] = replacedClient;
  response.status(200).json(replacedClient);
});

// Частичное изменение данных клиента.
app.patch("/api/clients/:id", (request: Request, response: Response) => {
  const clientId = Number(request.params.id);
  const { name } = request.body;

  if (!Number.isInteger(clientId) || clientId <= 0) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  if (typeof name !== "string" || name.trim().length === 0) {
    response.status(400).json({ error: "Поле name должно быть непустой строкой" });
    return;
  }

  const client = clients.find((item) => item.id === clientId);

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  client.name = name.trim();
  response.status(200).json(client);
});

// Удаление клиента.
app.delete("/api/clients/:id", (request: Request, response: Response) => {
  const clientId = Number(request.params.id);

  if (!Number.isInteger(clientId) || clientId <= 0) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  const clientIndex = clients.findIndex((client) => client.id === clientId);

  if (clientIndex === -1) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  const [deletedClient] = clients.splice(clientIndex, 1);
  response.status(200).json({ message: "Клиент удалён", client: deletedClient });
});

app.listen(PORT, () => {
  console.log(`STARMED CRM API запущен: http://localhost:${PORT}`);
});
```

Важные части кода:

- `Client` описывает обязательные поля клиента.
- `express.json()` читает JSON из POST, PUT и PATCH-запросов.
- `clients` — массив с тестовым клиентом Алией.
- `nextClientId` автоматически выдаёт следующий ID.
- `GET /api/clients/:id` находит одного клиента по его ID.
- `name.trim()` удаляет пробелы по краям.
- Проверка `typeof name !== "string" || name.trim().length === 0` не принимает отсутствующее имя, число, пустую строку и строку только из пробелов.
- `PUT` полностью заменяет данные клиента, сохраняя его ID.
- `PATCH` изменяет только переданные данные клиента.
- `DELETE` удаляет клиента из массива.
- Если клиента с указанным ID нет, сервер возвращает статус `404 Not Found`.

### `.gitignore`

```gitignore
node_modules/
dist/
.env
*.log
.DS_Store
Thumbs.db
.vscode/
.idea/
```

`node_modules` не загружается в GitHub: зависимости восстанавливаются командой `npm install`. Папка `dist` также создаётся автоматически командой сборки.

## 4. Запуск Backend на порту 3000

Если вы используете уже готовую папку из этого репозитория:

```powershell
cd "C:\Users\localadmin\Desktop\Адильхан\11.VibeCoding\STARMED\backend"
npm install
npm run dev
```

В терминале появится:

```text
STARMED CRM API запущен: http://localhost:3000
```

Не закрывайте это окно PowerShell, пока тестируете API. Остановить сервер можно сочетанием `Ctrl+C`.

Теперь откройте в браузере `http://localhost:3000/`. Вы увидите сообщение `STARMED CRM API работает` и список доступных маршрутов. Если закрыть окно PowerShell или нажать `Ctrl+C`, локальная ссылка перестанет открываться — это нормально, потому что сервер будет остановлен.

Для проверки типов и обычного запуска скомпилированного проекта:

```powershell
npm run typecheck
npm run build
npm start
```

## 5. Тестирование в Postman

Сначала запустите сервер командой `npm run dev`. В каждом запросе нажимайте кнопку **Send**.

### GET `/api/health`

1. Создайте новый HTTP Request.
2. Слева от URL выберите метод **GET**.
3. Вставьте URL `http://localhost:3000/api/health`.
4. Нажмите **Send**.

Статус должен быть `200 OK`, ответ:

```json
{
  "status": "ok"
}
```

### GET `/api/clients`

1. Выберите метод **GET**.
2. Вставьте URL `http://localhost:3000/api/clients`.
3. Нажмите **Send**.

Статус должен быть `200 OK`, начальный ответ:

```json
[
  {
    "id": 1,
    "name": "Алия"
  }
]
```

### GET `/api/clients/1`

Этот маршрут получает одного клиента по ID. Его можно открыть даже в обычном браузере:

```text
http://localhost:3000/api/clients/1
```

Ответ со статусом `200 OK`:

```json
{
  "id": 1,
  "name": "Алия"
}
```

Адрес `/api/clients/2` заработает после создания клиента с ID `2` через POST. Если такого клиента ещё нет, сервер вернёт `404 Not Found` и `{ "error": "Клиент не найден" }`.

### POST `/api/clients`

1. Выберите метод **POST**.
2. Вставьте URL `http://localhost:3000/api/clients`.
3. Откройте вкладку **Body**.
4. Выберите **raw**.
5. В выпадающем списке справа выберите **JSON**. Postman добавит заголовок `Content-Type: application/json`.
6. Вставьте:

```json
{
  "name": "Данияр"
}
```

7. Нажмите **Send**.

Статус должен быть `201 Created`, ответ:

```json
{
  "id": 2,
  "name": "Данияр"
}
```

После этого повторный GET `/api/clients` вернёт Алию и Данияра.

### PUT `/api/clients/2`

`PUT` полностью заменяет данные клиента. Сначала создайте Данияра через POST, чтобы появился клиент с ID `2`.

1. Выберите метод **PUT**.
2. Вставьте URL `http://localhost:3000/api/clients/2`.
3. Выберите **Body → raw → JSON**.
4. Вставьте:

```json
{
  "name": "Данияр Нурланов"
}
```

Статус: `200 OK`. Ответ:

```json
{
  "id": 2,
  "name": "Данияр Нурланов"
}
```

### PATCH `/api/clients/2`

`PATCH` изменяет отдельную часть данных клиента. В нашем простом клиенте изменяемым полем является только `name`.

1. Выберите метод **PATCH**.
2. Вставьте URL `http://localhost:3000/api/clients/2`.
3. Выберите **Body → raw → JSON**.
4. Вставьте:

```json
{
  "name": "Данияр"
}
```

Статус: `200 OK`. Ответ:

```json
{
  "id": 2,
  "name": "Данияр"
}
```

### DELETE `/api/clients/2`

1. Выберите метод **DELETE**.
2. Вставьте URL `http://localhost:3000/api/clients/2`.
3. Body для удаления не нужен.
4. Нажмите **Send**.

Статус: `200 OK`. Ответ:

```json
{
  "message": "Клиент удалён",
  "client": {
    "id": 2,
    "name": "Данияр"
  }
}
```

После удаления повторный GET `/api/clients` снова покажет только Алию.

### Проверка ошибки пустого имени

Оставьте метод **POST**, тот же URL и настройки **Body → raw → JSON**. Вставьте:

```json
{
  "name": ""
}
```

Нажмите **Send**. Статус должен быть `400 Bad Request`, ответ:

```json
{
  "error": "Поле name должно быть непустой строкой"
}
```

Строка только из пробелов, например `{ "name": "   " }`, даст такую же ошибку.

## 6. Загрузка проекта на GitHub

Папка `STARMED` в текущем рабочем пространстве уже является Git-репозиторием. Поэтому не запускайте `git init` внутри `backend`: вложенный репозиторий здесь не нужен.

1. Создайте на https://github.com новый пустой репозиторий, например `STARMED`. Не добавляйте через сайт README или `.gitignore`, потому что локальные файлы уже существуют.
2. В PowerShell перейдите в корень проекта:

```powershell
cd "C:\Users\localadmin\Desktop\Адильхан\11.VibeCoding\STARMED"
```

3. Добавьте только новую папку Backend и создайте коммит:

```powershell
git add backend
git commit -m "Создан REST API для CRM STARMED"
```

4. Проверьте, настроен ли удалённый репозиторий:

```powershell
git remote -v
```

Если команда ничего не показала, добавьте адрес, заменив `ВАШ_ЛОГИН` на имя пользователя GitHub:

```powershell
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/STARMED.git
git push -u origin main
```

Если `origin` уже показан командой `git remote -v`, повторно добавлять его не нужно. Выполните только:

```powershell
git push
```

GitHub может попросить войти в аккаунт через браузер. Пароль аккаунта в командную строку обычно вводить не нужно.

Если Git впервые просит указать автора коммита:

```powershell
git config --global user.name "Ваше имя"
git config --global user.email "ваша-почта@example.com"
```

После этого повторите `git commit` и `git push`.

## 7. Частые ошибки

### `node` или `npm` не найден

Node.js не установлен или не добавлен в `PATH`. Установите LTS-версию и заново откройте PowerShell.

### `npm.ps1 cannot be loaded because running scripts is disabled`

В PowerShell можно использовать `npm.cmd` вместо `npm`:

```powershell
npm.cmd install
npm.cmd run dev
```

### `EADDRINUSE: address already in use :::3000`

Порт 3000 уже занят другим процессом, часто вторым экземпляром сервера. Найдите процесс:

```powershell
Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
```

Затем остановите найденный процесс, подставив его номер вместо `12345`:

```powershell
Stop-Process -Id 12345
```

### Postman показывает `ECONNREFUSED`

Сервер не запущен или был остановлен. Вернитесь в папку Backend и выполните `npm run dev`.

### Сервер отвечает `400`, хотя имя заполнено

Проверьте, что в Postman выбрано **Body → raw → JSON**, JSON содержит двойные кавычки, а поле называется точно `name`.

### После перезапуска пропал Данияр

Это ожидаемо: массив хранится в оперативной памяти. После перезапуска снова остаётся только тестовый клиент Алия. База данных намеренно не используется.
