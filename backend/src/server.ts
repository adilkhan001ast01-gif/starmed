import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { Collection, Db, MongoClient } from "mongodb";

interface ClientDocument {
  id: number;
  name: string;
}

interface CounterDocument {
  _id: string;
  sequence: number;
}

const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB ?? "starmed_crm";
const port = Number(process.env.PORT ?? 3000);

if (!mongoUri) {
  throw new Error("Переменная MONGODB_URI не задана в файле .env");
}

if (!Number.isInteger(port) || port <= 0) {
  throw new Error("Переменная PORT должна быть положительным целым числом");
}

const mongoClient = new MongoClient(mongoUri);
let database: Db;
let clients: Collection<ClientDocument>;
let counters: Collection<CounterDocument>;

const app = express();
app.use(express.json());

function parseClientId(rawId: string | string[]): number | null {
  if (Array.isArray(rawId)) {
    return null;
  }

  const clientId = Number(rawId);
  return Number.isInteger(clientId) && clientId > 0 ? clientId : null;
}

function readName(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("name" in body)) {
    return null;
  }

  const { name } = body as { name?: unknown };
  return typeof name === "string" && name.trim().length > 0 ? name.trim() : null;
}

async function getNextClientId(): Promise<number> {
  const counter = await counters.findOneAndUpdate(
    { _id: "clients" },
    { $inc: { sequence: 1 } },
    { upsert: true, returnDocument: "after" },
  );

  if (!counter) {
    throw new Error("Не удалось получить следующий ID клиента");
  }

  return counter.sequence;
}

app.get("/", (_request: Request, response: Response) => {
  response.status(200).json({
    message: "STARMED CRM API работает",
    database: databaseName,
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

app.get("/api/health", async (_request: Request, response: Response) => {
  await database.command({ ping: 1 });
  response.status(200).json({ status: "ok", database: "connected" });
});

app.get("/api/clients", async (_request: Request, response: Response) => {
  const result = await clients
    .find({}, { projection: { _id: 0 } })
    .sort({ id: 1 })
    .toArray();

  response.status(200).json(result);
});

app.get("/api/clients/:id", async (request: Request, response: Response) => {
  const clientId = parseClientId(request.params.id);

  if (!clientId) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  const client = await clients.findOne(
    { id: clientId },
    { projection: { _id: 0 } },
  );

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json(client);
});

app.post("/api/clients", async (request: Request, response: Response) => {
  const name = readName(request.body);

  if (!name) {
    response.status(400).json({ error: "Поле name должно быть непустой строкой" });
    return;
  }

  const newClient: ClientDocument = {
    id: await getNextClientId(),
    name,
  };

  await clients.insertOne(newClient);
  response.status(201).json(newClient);
});

app.put("/api/clients/:id", async (request: Request, response: Response) => {
  const clientId = parseClientId(request.params.id);
  const name = readName(request.body);

  if (!clientId) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  if (!name) {
    response.status(400).json({ error: "Поле name должно быть непустой строкой" });
    return;
  }

  const client = await clients.findOneAndUpdate(
    { id: clientId },
    { $set: { name } },
    { returnDocument: "after", projection: { _id: 0 } },
  );

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json(client);
});

app.patch("/api/clients/:id", async (request: Request, response: Response) => {
  const clientId = parseClientId(request.params.id);
  const name = readName(request.body);

  if (!clientId) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  if (!name) {
    response.status(400).json({ error: "Поле name должно быть непустой строкой" });
    return;
  }

  const client = await clients.findOneAndUpdate(
    { id: clientId },
    { $set: { name } },
    { returnDocument: "after", projection: { _id: 0 } },
  );

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json(client);
});

app.delete("/api/clients/:id", async (request: Request, response: Response) => {
  const clientId = parseClientId(request.params.id);

  if (!clientId) {
    response.status(400).json({ error: "ID должен быть положительным целым числом" });
    return;
  }

  const client = await clients.findOneAndDelete(
    { id: clientId },
    { projection: { _id: 0 } },
  );

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json({ message: "Клиент удалён", client });
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error("Ошибка API:", error);
  response.status(500).json({ error: "Внутренняя ошибка сервера" });
});

async function startServer(): Promise<void> {
  await mongoClient.connect();
  database = mongoClient.db(databaseName);
  clients = database.collection<ClientDocument>("clients");
  counters = database.collection<CounterDocument>("counters");

  await clients.createIndex({ id: 1 }, { unique: true });

  const clientWithMaxId = await clients.find().sort({ id: -1 }).limit(1).next();
  await counters.updateOne(
    { _id: "clients" },
    { $max: { sequence: clientWithMaxId?.id ?? 0 } },
    { upsert: true },
  );

  app.listen(port, () => {
    console.log(`STARMED CRM API запущен: http://localhost:${port}`);
    console.log(`MongoDB подключена, база: ${databaseName}`);
  });
}

async function shutdown(): Promise<void> {
  await mongoClient.close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

startServer().catch(async (error: unknown) => {
  console.error("Не удалось запустить STARMED CRM API:", error);
  await mongoClient.close();
  process.exit(1);
});
