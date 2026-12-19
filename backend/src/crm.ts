import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { Db, Document } from 'mongodb';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';

const id = z.string().regex(/^[a-z0-9-]{1,80}$/i);
const name = z.string().trim().min(2).max(120);
const phone = z.string().trim().max(30).regex(/^\+?[\d\s().-]+$/)
  .refine(value => /^\d{10,15}$/.test(value.replace(/\D/g, '')));
const note = z.string().trim().max(1000);
const dateTime = z.iso.datetime({ offset: true });
const serviceId = z.string().regex(/^srv-[1-6]$/);
const times = ['09:00', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30'];
const services = [
  ['Консультация ЛОР-врача', 30], ['Детский приём', 30], ['Эндоскопическая диагностика', 40],
  ['Проверка слуха', 30], ['Промывание носа и пазух', 20], ['Удаление серной пробки', 20],
] as const;
const publicBooking = z.object({
  name, phone, serviceId, date: z.iso.date(), time: z.enum(times as [string, ...string[]]),
  consent: z.literal(true), comment: note.default(''),
});
const schemas = {
  patients: z.object({
    fullName: name, phone, email: z.union([z.email().max(254), z.literal('')]).optional(),
    birthDate: z.iso.date().optional(), preferredChannel: z.enum(['phone','whatsapp','sms','email']),
    consentGiven: z.boolean(), responsibleUserId: id, note: note.optional(), isArchived: z.boolean(),
  }),
  requests: z.object({
    patientId: id, serviceId: serviceId.optional(), source: z.enum(['website','phone','whatsapp','instagram','recommendation']),
    status: z.enum(['new','contacted','selecting-time','booked','confirmed','arrived','completed','declined','no-contact','cancelled','no-show','archived']),
    responsibleUserId: id, description: note, nextActionAt: dateTime.optional(), lossReason: note.optional(),
  }),
  appointments: z.object({
    patientId: id, requestId: id.optional(), serviceId, doctorId: z.literal('usr-2'), startAt: dateTime,
    status: z.enum(['scheduled','confirmed','completed','cancelled','no-show']),
    confirmationStatus: z.enum(['pending','confirmed','declined']), cancellationReason: note.optional(),
    note: note.optional(), createdBy: id,
  }),
  tasks: z.object({
    title: z.string().trim().min(1).max(200), description: note.optional(),
    type: z.enum(['call','confirmation','follow-up','appointment','other']),
    patientId: id.optional(), requestId: id.optional(), appointmentId: id.optional(),
    assignedTo: id, dueAt: dateTime, priority: z.enum(['normal','high']),
    status: z.enum(['new','in-progress','completed','cancelled']), completedAt: dateTime.optional(), createdBy: id,
  }),
};
type Kind = keyof typeof schemas;
const kinds = Object.keys(schemas) as Kind[];
const projection = { _id: 0, slots: 0, phoneKey: 0 };
const phoneKey = (value: string) => value.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7');
const metadata = () => {
  const now = new Date().toISOString();
  return { id: randomUUID(), createdAt: now, updatedAt: now };
};
export class CrmError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function prepareCrm(db: Db) {
  await Promise.all(kinds.map(kind => db.collection(kind).createIndex({ id: 1 }, { unique: true })));
  await db.collection('patients').createIndex({ phoneKey: 1, fullName: 1 });
  // Each occupied minute is a unique multikey entry. Concurrent inserts cannot overlap.
  await db.collection('appointments').createIndex({ slots: 1 }, { unique: true, sparse: true });
  await db.collection('services').createIndex({ id: 1 }, { unique: true });
  await db.collection('services').bulkWrite(services.map(([title, durationMinutes], i) => ({
    updateOne: { filter: { id: 'srv-' + (i + 1) }, upsert: true, update: { $setOnInsert: {
      name: title, durationMinutes, doctorIds: ['usr-2'], isActive: true,
      category: i < 2 ? 'consultation' : i < 4 ? 'diagnostics' : 'procedure', description: '',
    } } },
  })));
}

function schedule(start: Date, duration: number, active = true) {
  if (start.getTime() % 60000) throw new CrmError(400, 'Выберите время с точностью до минуты');
  const endAt = new Date(start.getTime() + duration * 60000).toISOString();
  const slots = Array.from({ length: duration }, (_, i) => 'usr-2:' + (start.getTime() / 60000 + i));
  return { startAt: start.toISOString(), endAt, ...(active ? { slots } : {}) };
}

async function getService(db: Db, value: string, requireActive = true) {
  const service = await db.collection('services').findOne({ id: value });
  if (!service || (requireActive && !service.isActive)) throw new CrmError(409, 'Услуга сейчас недоступна');
  return service;
}

function startTime(date: string, time: string) {
  const start = new Date(date + 'T' + time + ':00+05:00');
  if (start.getUTCDay() === 0 || start.getTime() <= Date.now()) return null;
  return start;
}

export function bookingRoutes(db: Db) {
  const router = Router();
  router.get('/services', async (_req, res) => {
    res.json(await db.collection('services').find({ isActive: true }, {
      projection: { _id: 0, id: 1, name: 1, durationMinutes: 1 },
    }).sort({ id: 1 }).toArray());
  });
  router.get('/availability', async (req, res) => {
    const query = z.object({ date: z.iso.date(), serviceId }).parse(req.query);
    const service = await getService(db, query.serviceId);
    const options = times.flatMap(time => {
      const start = startTime(query.date, time);
      return start ? [{ time, ...schedule(start, service.durationMinutes) }] : [];
    });
    const busy = new Set(await db.collection('appointments').distinct('slots', {
      slots: { $in: options.flatMap(option => option.slots ?? []) },
    }));
    res.json(options.filter(option => !option.slots?.some(slot => busy.has(slot))).map(option => option.time));
  });
  router.post('/bookings', rateLimit({ windowMs: 60000, limit: 10, message: { error: 'Слишком много заявок. Подождите минуту.' } }), async (req, res) => {
    const data = publicBooking.parse(req.body);
    const start = startTime(data.date, data.time);
    if (!start) throw new CrmError(409, 'Это время недоступно. Выберите другое.');
    const service = await getService(db, data.serviceId);
    const interval = schedule(start, service.durationMinutes);
    const key = { phoneKey: phoneKey(data.phone), fullName: data.name, isArchived: false };
    const request = metadata();
    await db.client.withSession(session => session.withTransaction(async () => {
      const patient = await db.collection('patients').findOneAndUpdate(key, { $setOnInsert: {
        ...metadata(), phone: data.phone, preferredChannel: 'phone', consentGiven: true, responsibleUserId: 'usr-1',
      } }, { upsert: true, returnDocument: 'after', session });
      if (!patient) throw new Error('No patient');
      const relation = { patientId: patient.id, serviceId: data.serviceId };
      await db.collection('requests').insertOne({
        ...request, ...relation, source: 'website', status: 'new', responsibleUserId: 'usr-1',
        description: data.comment, nextActionAt: interval.startAt,
      }, { session });
      await db.collection('appointments').insertOne({
        ...metadata(), ...relation, ...interval, requestId: request.id, doctorId: 'usr-2',
        status: 'scheduled', confirmationStatus: 'pending', createdBy: 'website',
      }, { session });
    }));
    res.status(201).json({ status: 'pending', startAt: interval.startAt });
  });
  return router;
}

export function crmRoutes(db: Db) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const entries = await Promise.all([...kinds, 'services'].map(async key => [
      key, await db.collection(key).find({}, { projection }).sort(key === 'services' ? { id: 1 } : { createdAt: -1 }).toArray(),
    ]));
    res.json(Object.fromEntries(entries));
  });
  router.patch('/services/:id', async (req, res) => {
    const changes = z.object({ isActive: z.boolean() }).parse(req.body);
    const result = await db.collection('services').updateOne({ id: serviceId.parse(req.params.id) }, { $set: changes });
    if (!result.matchedCount) throw new CrmError(404, 'Услуга не найдена');
    res.sendStatus(204);
  });
  for (const kind of kinds) {
    const collection = db.collection(kind);
    async function validate(body: unknown, previous?: Document) {
      const item: Document = schemas[kind].parse(body);
      if (kind === 'patients') item.phoneKey = phoneKey(item.phone);
      if (item.patientId && !await db.collection('patients').findOne({ id: item.patientId })) {
        throw new CrmError(400, 'Пациент не найден');
      }
      if (item.serviceId) {
        const service = await getService(db, item.serviceId, previous?.serviceId !== item.serviceId);
        if (kind === 'appointments') {
          Object.assign(item, schedule(new Date(item.startAt), service.durationMinutes,
            !['cancelled', 'no-show'].includes(item.status)));
        }
      }
      return item;
    }
    router.post('/' + kind, async (req, res) => {
      const item = { ...await validate(req.body), ...metadata() };
      await collection.insertOne(item);
      res.status(201).json({ id: item.id });
    });
    router.put('/' + kind + '/:id', async (req, res) => {
      const filter = { id: id.parse(req.params.id) };
      const previous = await collection.findOne(filter);
      if (!previous) throw new CrmError(404, 'Запись не найдена');
      const item = await validate(req.body, previous);
      const result = await collection.replaceOne({ ...filter, updatedAt: previous.updatedAt }, {
        ...item, ...filter, createdAt: previous.createdAt, updatedAt: new Date().toISOString(),
      });
      if (!result.matchedCount) throw new CrmError(409, 'Запись изменилась. Обновите страницу.');
      res.sendStatus(204);
    });
    router.delete('/' + kind + '/:id', async (req, res) => {
      const filter = { id: id.parse(req.params.id) };
      if (kind === 'patients') {
        await collection.updateOne(filter, { $set: { isArchived: true, updatedAt: new Date().toISOString() } });
      } else {
        await collection.deleteOne(filter);
      }
      res.sendStatus(204);
    });
  }
  return router;
}
