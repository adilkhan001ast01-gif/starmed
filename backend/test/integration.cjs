// Run explicitly against the local Vite proxy and Atlas. Only synthetic records are removed.
require('dotenv/config');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const { MongoClient } = require('mongodb');
const mongo = new MongoClient(process.env.MONGODB_URI);
const db = mongo.db(process.env.MONGODB_DB || 'starmed_crm');
const name = 'STARMED-TEST-' + randomUUID();
const hosted = process.argv.includes('--hosted');
const admin = hosted ? process.env.VERCEL_CRM_ADMIN_KEY : process.env.CRM_ADMIN_KEY;
const base = hosted ? 'https://starmed-ecru.vercel.app/api' : 'http://127.0.0.1:5173/api';
const origin = hosted ? 'https://adilkhan001ast01-gif.github.io' : 'http://127.0.0.1:5173';
async function api(path, method = 'GET', data, status = 200) {
  const res = await fetch(base + path, {
    method, body: JSON.stringify(data), signal: AbortSignal.timeout(18000),
    headers: { 'Content-Type': 'application/json', Origin: origin,
      ...(admin && !path.startsWith('/public/') ? {Authorization: 'Bearer ' + admin} : {}) },
  });
  if (hosted) assert.equal(res.headers.get('access-control-allow-origin'), origin);
  assert.equal(res.status, status, method + ' ' + path + ' returned ' + res.status);
  return status === 204 ? null : res.json();
}
async function test() {
  if (hosted) {
    assert.ok(admin);
    for (const path of ['/clients', '/crm']) {
      const res = await fetch(base + path);
      assert.equal(res.status, 401);
    }
    const check = await fetch(base + '/crm', {method:'OPTIONS', headers:{Origin:origin,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'}});
    assert.equal(check.status, 204);
    assert.equal(check.headers.get('access-control-allow-origin'), origin);
    console.log('Unauthenticated access denied, Pages preflight OK');
  }
  assert.equal((await api('/health')).database, 'connected');
  const clients = await api('/clients');
  console.log('Existing clients:', clients.length);
  const [service] = await api('/public/services');
  const day = new Date(Date.now() + 50 * 86400000);
  if (day.getUTCDay() === 0) day.setUTCDate(day.getUTCDate() + 1);
  const date = day.toISOString().slice(0,10);
  const path = '/public/availability?date=' + date + '&serviceId=' + service.id;
  const [time] = await api(path);
  assert.ok(time);
  const booking = {name, phone:'+70000000000', date, time, serviceId:service.id, consent:true};
  await api('/public/bookings', 'POST', {...booking, consent:false}, 400);
  await api('/public/bookings', 'POST', booking, 201);
  await api('/public/bookings', 'POST', booking, 409);
  assert.ok(!(await api(path)).includes(time));
  const crm = await api('/crm');
  const patient = crm.patients.find(p => p.fullName === name);
  assert.ok(patient);
  const requests = crm.requests.filter(r => r.patientId === patient.id);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].source, 'website');
  const appointment = crm.appointments.find(a => a.requestId === requests[0].id);
  assert.equal(appointment.patientId, patient.id);
  console.log('Booking, patient, request, schedule, duplicate and consent checks OK');
  await api('/crm/requests/' + requests[0].id,'PUT',{...requests[0],status:'contacted'},204);
  await api('/crm/appointments/' + appointment.id,'PUT',{...appointment,status:'cancelled'},204);
  assert.ok((await api(path)).includes(time));
  const task = await api('/crm/tasks','POST',{title:name,type:'call',assignedTo:'usr-1',createdBy:'usr-1',dueAt:appointment.startAt,priority:'normal',status:'new',patientId:patient.id},201);
  const result = await api('/crm');
  assert.ok(result.tasks.some(t => t.id === task.id));
  assert.ok(result.requests.some(r => r.id === requests[0].id && r.status === 'contacted'));
  await api('/crm/tasks/' + task.id,'DELETE',undefined,204);
  await api('/crm/patients/' + patient.id,'DELETE',undefined,204);
  assert.ok((await api('/crm')).patients.some(p => p.id === patient.id && p.isArchived));
  console.log('Edit, cancel, release time, tasks and archive OK');
}
async function cleanup() {
  const filter = {fullName:name,phone:'+70000000000'};
  for (const patient of await db.collection('patients').find(filter).toArray()) {
    for (const key of ['tasks','appointments','requests']) {
      await db.collection(key).deleteMany({patientId:patient.id});
    }
    await db.collection('patients').deleteOne({...filter,id:patient.id});
  }
  console.log('Test fixtures cleaned');
}
test().finally(cleanup).finally(() => mongo.close()).catch(error => {
  console.error(error.name, error.code, error.name === 'AssertionError' ? error.message : '');
  process.exitCode = 1;
});
