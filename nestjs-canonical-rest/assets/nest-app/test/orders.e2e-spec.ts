import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const PROBLEM = /^application\/problem\+json/;
const PROBLEMS = 'https://api.example.com/problems/';

describe('orders', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const draft = () => ({ customerId: randomUUID(), total: 1999, currency: 'EUR' });
  const create = async () => (await http().post('/v1/orders').send(draft()).expect(201)).body;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.listen(0);
  });
  afterAll(() => app.close());

  it('creates with 201, a Location that resolves, and a strong ETag', async () => {
    const created = await http().post('/v1/orders').send(draft()).expect(201);
    expect(created.headers.location).toBe(`/v1/orders/${created.body.id}`);
    expect(created.headers.etag).toBe('"1"');
    await http().get(created.headers.location!).expect(200, created.body);
  });

  it('answers 304 without a body to a matching If-None-Match', async () => {
    const { id } = await create();
    for (const tag of ['"1"', 'W/"1"', '"0", "1"', '*']) {
      const response = await http().get(`/v1/orders/${id}`).set('If-None-Match', tag).expect(304);
      expect(response.text).toBe('');
      expect(response.headers.etag).toBe('"1"');
    }
    await http().get(`/v1/orders/${id}`).set('If-None-Match', '"2"').expect(200);
  });

  it('reports every invalid field as problem+json with pointers', async () => {
    const { body } = await http().post('/v1/orders').send({ customerId: 'x', total: -1, currency: 'EUR', 'a/b': 1 }).expect(400).expect('Content-Type', PROBLEM);
    expect(body).toMatchObject({ type: `${PROBLEMS}validation-failed`, title: 'Validation failed', status: 400, errorCode: 'VALIDATION_FAILED' });
    expect(body.errors.map((e: { pointer: string }) => e.pointer)).toEqual(expect.arrayContaining(['#/customerId', '#/total', '#/a~1b']));
  });

  it('names the invalid parameter', async () => {
    const query = await http().get('/v1/orders?limit=500&stauts=paid').expect(400).expect('Content-Type', PROBLEM);
    expect(query.body.errors).toContainEqual(expect.objectContaining({ parameter: 'limit' }));
    expect(query.body.errors).toContainEqual({ detail: 'Unknown field', parameter: 'stauts' });
    const path = await http().get('/v1/orders/not-a-uuid').expect(400);
    expect(path.body.errors).toEqual([expect.objectContaining({ parameter: 'id' })]);
  });

  it('answers problem+json for what never reaches a handler', async () => {
    await http().get('/v1/nope').expect(404).expect('Content-Type', PROBLEM);
    await http().post('/v1/orders').type('json').send('{bad').expect(400).expect('Content-Type', PROBLEM);
    const large = await http().post('/v1/orders').send({ note: 'x'.repeat(150_000) }).expect('Content-Type', PROBLEM);
    expect(large.body).toMatchObject({ type: 'about:blank', status: 413 });
  });

  it('patches only the fields sent, and refuses a status change', async () => {
    const order = await create();
    const merge = http().patch(`/v1/orders/${order.id}`).type('application/merge-patch+json');
    const { body } = await merge.send(JSON.stringify({ note: 'gift', version: 1 })).expect(200);
    expect(body).toMatchObject({ note: 'gift', total: 1999, version: 2 });
    await http().patch(`/v1/orders/${order.id}`).send({ status: 'paid', version: 2 }).expect(400);
  });

  it('applies exactly one of ten updates made from the same version', async () => {
    const { id } = await create();
    const responses = await Promise.all(Array.from({ length: 10 }, (_, i) => http().patch(`/v1/orders/${id}`).send({ total: 100 + i, version: 1 })));
    expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
    const conflicts = responses.filter((r) => r.status === 409);
    expect(conflicts).toHaveLength(9);
    expect(conflicts[0]!.body).toMatchObject({ type: `${PROBLEMS}version-conflict`, errorCode: 'VERSION_CONFLICT' });
  });

  it('answers 412 to a stale or weak If-Match, before writing', async () => {
    const { id } = await create();
    await http().patch(`/v1/orders/${id}`).send({ total: 5, version: 1 }).expect(200);
    for (const tag of ['"1"', 'W/"2"']) {
      await http().patch(`/v1/orders/${id}`).set('If-Match', tag).send({ total: 6, version: 2 }).expect(412).expect('Content-Type', PROBLEM);
      await http().delete(`/v1/orders/${id}`).set('If-Match', tag).expect(412);
    }
    await http().delete(`/v1/orders/${id}`).set('If-Match', '"2"').expect(204);
    await http().delete(`/v1/orders/${id}`).expect(404);
  });

  it('cancels idempotently', async () => {
    const { id } = await create();
    const first = await http().post(`/v1/orders/${id}/cancel`).expect(200);
    expect(first.body).toMatchObject({ status: 'cancelled', version: 2 });
    await http().post(`/v1/orders/${id}/cancel`).expect(200, first.body);
  });

  it('pages through every order once, and refuses a tampered cursor', async () => {
    const mine = new Set<string>();
    for (let i = 0; i < 5; i++) mine.add((await create()).id);
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const query: string = cursor ? `&cursor=${cursor}` : '';
      const { body } = await http().get(`/v1/orders?limit=2${query}`).expect(200);
      seen.push(...body.items.map((o: { id: string }) => o.id));
      cursor = body.nextCursor;
      if (cursor) await http().get(`/v1/orders?sort=createdAt&cursor=${cursor}`).expect(400);
    } while (cursor);
    expect(new Set(seen).size).toBe(seen.length);
    expect([...mine].every((id) => seen.includes(id))).toBe(true);
    await http().get('/v1/orders?cursor=bm9wZQ').expect(400);
  });

  it('documents what it does', () => {
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const create = document.paths['/v1/orders']!.post!;
    expect(create.responses['201']).toMatchObject({ headers: { Location: expect.anything() } });
    expect(create.responses['400']).toMatchObject({ content: { 'application/problem+json': expect.anything() } });
    expect(document.paths['/v1/orders/{id}']!.get!.responses['200']).toMatchObject({ content: { 'application/json': { schema: expect.anything() } } });
  });
});
