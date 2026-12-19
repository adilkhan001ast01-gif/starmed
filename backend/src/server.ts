import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { MongoClient, MongoServerError } from "mongodb";
import { timingSafeEqual } from "node:crypto";
import { ZodError } from "zod";
import { bookingRoutes, crmRoutes, CrmError, prepareCrm } from "./crm";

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

const mongoClient = new MongoClient(mongoUri || "mongodb://127.0.0.1:27017", { serverSelectionTimeoutMS: 8000 });
const database = mongoClient.db(databaseName);
const clients = database.collection<ClientDocument>("clients");
const counters = database.collection<CounterDocument>("counters");
const app = express();
export default app;
const standalone = !process.env.VERCEL && require.main === module;
const isLocal = standalone && process.env.NODE_ENV !== "production" && !process.env.VERCEL;
const adminKey = process.env.CRM_ADMIN_KEY;
const allowedOrigin = process.env.FRONTEND_ORIGIN;
if (process.env.VERCEL) app.set("trust proxy", 1);
let ready: Promise<void> | undefined;

app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  const origin = req.get("origin");
  if (isLocal && !["localhost", "127.0.0.1"].includes(req.hostname)) {
    res.sendStatus(403);
    return;
  }
  if (origin && origin === allowedOrigin && !isLocal) {
    res.set("Access-Control-Allow-Origin", origin);
    res.vary("Origin");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    if (req.method === "OPTIONS") { res.sendStatus(204); return; }
  } else if (origin && !(isLocal && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
      && origin !== "https://" + req.get("host")) {
    res.sendStatus(403);
    return;
  }
  next();
});
app.use(express.json({ limit: "24kb" }));
app.use(async (_req, res, next) => {
  if (!mongoUri || (!isLocal && (!adminKey || adminKey.length < 32))) {
    res.status(503).json({ error: "На сервере не настроены переменные окружения" });
    return;
  }
  ready ??= initialize().catch(error => { ready = undefined; throw error; });
  await ready;
  next();
});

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

app.use("/api/public", bookingRoutes(database));
app.use("/api", (req, res, next) => {
  if (isLocal && !adminKey) return next();
  const token = Buffer.from(req.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + adminKey);
  if (!adminKey || token.length !== expected.length || !timingSafeEqual(token, expected)) {
    res.status(401).json({ error: "Введите ключ доступа к CRM" });
    return;
  }
  next();
});
app.use("/api/crm", crmRoutes(database));

app.get("/api/clients", async (_request: Request, response: Response) => {
  const result = await clients
    .find({}, { projection: { _id: 0, id: 1, name: 1 } })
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
    { projection: { _id: 0, id: 1, name: 1 } },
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

  await clients.insertOne({ ...newClient });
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
    { returnDocument: "after", projection: { _id: 0, id: 1, name: 1 } },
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
    { returnDocument: "after", projection: { _id: 0, id: 1, name: 1 } },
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
    { projection: { _id: 0, id: 1, name: 1 } },
  );

  if (!client) {
    response.status(404).json({ error: "Клиент не найден" });
    return;
  }

  response.status(200).json({ message: "Клиент удалён", client });
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof CrmError) {
    response.status(error.status).json({ error: error.message });
  } else if (error instanceof ZodError || error instanceof SyntaxError) {
    response.status(400).json({ error: "Проверьте заполнение полей формы" });
  } else if (error instanceof MongoServerError && error.code === 11000) {
    response.status(409).json({ error: "Время уже занято. Выберите другое время." });
  } else {
    console.error("Ошибка API", error instanceof Error ? error.name : "unknown");
    response.status(500).json({ error: "Сервер временно недоступен" });
  }
});

async function initialize(): Promise<void> {
  await mongoClient.connect();
  await prepareCrm(database);
  await clients.createIndex({ id: 1 }, { unique: true });

  const clientWithMaxId = await clients.find().sort({ id: -1 }).limit(1).next();
  await counters.updateOne(
    { _id: "clients" },
    { $max: { sequence: clientWithMaxId?.id ?? 0 } },
    { upsert: true },
  );

}

if (standalone) {
  if (!mongoUri || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Проверьте MONGODB_URI и PORT");
  ready = initialize();
  ready.then(() => {
    const server = app.listen(port, isLocal ? "127.0.0.1" : "0.0.0.0", () => {
      console.log("STARMED CRM API: MongoDB подключена, порт", port);
    });
    const shutdown = () => server.close(() => void mongoClient.close());
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
  }).catch(async error => {
    console.error("Ошибка подключения к БД:", error.name, error.code);
    await mongoClient.close();
    process.exitCode = 1;
  });
}
