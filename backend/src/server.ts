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
    response.status(400).json({
      error: "Поле name должно быть непустой строкой",
    });
    return;
  }

  const clientIndex = clients.findIndex((client) => client.id === clientId);

  if (clientIndex === -1) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  const replacedClient: Client = {
    id: clientId,
    name: name.trim(),
  };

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
    response.status(400).json({
      error: "Поле name должно быть непустой строкой",
    });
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

  response.status(200).json({
    message: "Клиент удалён",
    client: deletedClient,
  });
});

app.listen(PORT, () => {
  console.log(`STARMED CRM API запущен: http://localhost:${PORT}`);
});
