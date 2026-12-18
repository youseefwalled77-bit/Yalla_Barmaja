import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { deflateSync } from 'node:zlib';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator || !/^(localhost|127\.0\.0\.1):\d+$/.test(emulator)) {
  throw new Error('This smoke test must use a local Firestore emulator.');
}
const project = 'demo-yalla';
const pin = randomBytes(24).toString('hex');
const base = 'http://127.0.0.1:3196';
const admin = { 'x-admin-pin': pin };
const json = { 'Content-Type': 'application/json' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3196'], {
  env: { ...process.env, DATA_BACKEND: 'firestore', FIREBASE_PROJECT_ID: project, ADMIN_PIN: pin, NEXT_TELEMETRY_DISABLED: '1' },
  stdio: ['ignore', 'inherit', 'inherit'],
});
const serverExited = new Promise((resolve) => server.once('exit', resolve));

async function request(path, expected = 200, { method = 'GET', headers, body } = {}) {
  const response = await fetch(base + path, {
    method, redirect: 'manual',
    headers: body === undefined ? headers : { ...json, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  assert.equal(response.status, expected, `${method} ${path.split('?')[0]} returned ${response.status}`);
  const result = response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text();
  return { result, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}

// A real, moderately large PNG verifies that receipts survive Firestore's 1 MiB document limit.
function uploadFixture() {
  const width = 640;
  const height = 640;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = width * 3 + 1;
  const pixels = randomBytes(stride * height);
  for (let y = 0; y < height; y++) pixels[y * stride] = 0;
  function chunk(kind, bytes) {
    const typeAndBytes = Buffer.concat([Buffer.from(kind, 'ascii'), bytes]);
    let crc = 0xffffffff;
    for (const byte of typeAndBytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const length = Buffer.alloc(4);
    const checksum = Buffer.alloc(4);
    length.writeUInt32BE(bytes.length);
    checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, typeAndBytes, checksum]);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0)),
  ]).toString('base64');
}

async function main() {
  let ready = false;
  for (let attempt = 0; attempt < 70 && server.exitCode === null; attempt++) {
    try {
      if ((await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2_000) })).ok) { ready = true; break; }
    } catch {}
    await wait(300);
  }
  assert(ready, 'Next.js or Firestore did not start');

  for (const page of ['/', '/store', '/store/checkout', '/admin', '/login', '/register', '/account', '/courses/python-from-zero']) await request(page);
  const [{ result: { courses } }, { result: { products } }] = await Promise.all([
    request('/api/courses'), request('/api/products'),
  ]);
  const course = courses.find((c) => c.slug === 'python-from-zero');
  const product = products.find((p) => p.slug === 'scratch-notes');
  assert(course && product, 'Initial catalogues were not loaded');
  await request('/api/admin/courses', 401);

  const profile = { fullName: 'اختبار Firebase', studentPhone: '01011123456', parentPhone: '01022223456', age: 13, password: randomBytes(12).toString('hex') };
  const { result: { student }, cookie } = await request('/api/auth/register', 201, { method: 'POST', body: profile });
  assert(cookie);
  assert.equal(student.passwordHash, undefined);
  await request('/api/auth/register', 409, { method: 'POST', body: { ...profile, studentPhone: '+201011123456' } });
  await request('/api/auth/login', 200, { method: 'POST', body: { studentPhone: profile.studentPhone, password: profile.password } });
  const authenticated = { Cookie: cookie };
  await request('/api/auth/me', 200, { headers: authenticated });

  const { result: { enrollment } } = await request('/api/enrollments', 201, {
    method: 'POST', headers: authenticated, body: { courseSlug: course.slug, bookingType: 'course', preferredDate: 'السبت', preferredTime: '6 مساءً' },
  });
  assert.equal(enrollment.price, course.price);
  const progressApi = `/api/progress/${course.slug}`;
  assert.equal((await request(progressApi, 200, { headers: authenticated })).result.access.canTrack, false);
  const data = uploadFixture();
  assert(data.length > 1_100_000);
  const proof = { senderNumber: '01099923456', mime: 'image/png', data };
  const coursePayment = `/api/enrollments/${enrollment.id}/payment`;
  await request(coursePayment, 201, { method: 'POST', headers: authenticated, body: proof });
  assert.equal((await request(coursePayment, 200, { headers: admin })).result.proof.data.length, data.length);
  assert.equal((await request(progressApi, 200, { headers: authenticated })).result.access.canTrack, true);
  const lesson = await request(progressApi, 200, { method: 'POST', headers: authenticated, body: { lessonNumber: 1, completed: true } });
  assert.equal(lesson.result.summary.completedLessons, 1);
  await request(`/api/enrollments/${enrollment.id}`, 200, { method: 'PATCH', headers: admin, body: { paymentStatus: 'confirmed' } });
  const invoice = await request(`/api/invoices/enrollment/${enrollment.id}`, 200, { headers: authenticated });
  assert.equal(invoice.result.invoice.paymentStatus, 'confirmed');
  assert.equal(invoice.result.invoice.paymentRecipient, '01037708275');

  const checkout = { customerName: profile.fullName, phone: profile.parentPhone, city: 'دهب', address: 'عنوان تجريبي للاختبار', items: [{ slug: product.slug, quantity: 2 }] };
  await request('/api/orders', 400, { method: 'POST', headers: authenticated, body: { ...checkout, city: 'القاهرة' } });
  const { result: { order } } = await request('/api/orders', 201, { method: 'POST', headers: authenticated, body: checkout });
  assert.equal(order.subtotal, product.price * 2);
  assert.equal(order.total, order.subtotal + 60);
  assert.equal(order.paymentRecipientNumber, '01037708275');
  const orderPayment = `/api/orders/${order.id}/payment`;
  await request(orderPayment, 201, { method: 'POST', headers: authenticated, body: proof });
  await request(orderPayment, 401, { headers: authenticated });
  assert.equal((await request(orderPayment, 200, { headers: admin })).result.proof.data === data, true);
  await request(`/api/orders/${order.id}`, 200, { method: 'PATCH', headers: admin, body: { paymentStatus: 'confirmed' } });
  await request(`/api/orders/${order.id}`, 200, { method: 'PATCH', headers: admin, body: { status: 'delivered' } });
  assert.equal((await request('/api/orders/mine', 200, { headers: authenticated })).result.orders[0].status, 'delivered');
  await request(`/api/invoices/order/${order.id}`, 401);
  const orderInvoice = await request(`/api/invoices/order/${order.id}`, 200, { headers: authenticated });
  assert.equal(orderInvoice.result.invoice.items[0].quantity, 2);
  const updatedProducts = await request('/api/products');
  assert.equal(updatedProducts.result.products.find((p) => p.slug === product.slug)?.stock, product.stock - 2);

  await request('/api/admin/courses/python-from-zero', 200, { method: 'PATCH', headers: admin, body: { price: 3210 } });
  assert.equal((await request('/api/courses')).result.courses.find((c) => c.slug === course.slug)?.price, 3210);
  assert((await request('/api/admin/students', 200, { headers: admin })).result.students.some((s) => s.id === student.id));
  await request(`/api/admin/students/${student.id}`, 200, { method: 'PATCH', headers: admin, body: { action: 'ban' } });
  await request('/api/auth/me', 401, { headers: authenticated });
  await request('/api/auth/login', 403, { method: 'POST', body: profile });
  await request('/api/auth/register', 403, { method: 'POST', body: profile });
  await request(`/api/admin/students/${student.id}`, 200, { method: 'PATCH', headers: admin, body: { action: 'unban' } });
  await request('/api/auth/login', 200, { method: 'POST', body: profile });
  await request('/api/messages', 201, { method: 'POST', body: { name: profile.fullName, phone: profile.parentPhone, message: 'رسالة اختبار' } });
  assert((await request('/api/messages', 200, { headers: admin })).result.messages.length);
  console.log('Firestore smoke test passed: pages, catalogues, account, bans, orders, both payment proofs and invoices, progress, messages.');
}

try {
  // A demo project on a loopback-only emulator can be reset safely for a repeatable smoke test.
  const reset = await fetch(`http://${emulator}/emulator/v1/projects/${project}/databases/(default)/documents`, { method: 'DELETE' });
  assert(reset.ok, 'Unable to reset the Firestore emulator');
  await main();
} finally {
  server.kill();
  await Promise.race([serverExited, wait(3000, undefined, { ref: false })]);
}
