// Starts the real Express API (app/lib/chef-api.ts) against a throwaway in-memory PostgreSQL (PGlite),
// built from dokumentacio/database/sqlDump.sql + seed.sql. Nothing touches a real database.
// PGlite is a devDependency of the repository root (npm install in the root folder).

/*
import { readFileSync } from 'node:fs';
import { createServer, type AddressInfo, type Server } from 'node:net';
import type { Server as HttpServer } from 'node:http';
import { join } from 'node:path';

const databaseDir = join(__dirname, '../../../dokumentacio/database');

export type ApiResponse = { status: number; body: any; setCookie: string[] };
export type TestApi = {
  call(path: string, options?: { method?: string; body?: unknown; cookie?: string; origin?: string }): Promise<ApiResponse>;
  query(sql: string, params?: unknown[]): Promise<any[]>;
  close(): Promise<void>;
};

async function freePort() {
  const probe: Server = createServer();
  await new Promise<void>(resolve => probe.listen(0, '127.0.0.1', resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise(resolve => probe.close(resolve));
  return port;
}

/** null when PGlite is not installed, so the caller can skip with a clear message. */
/*
export async function startTestApi(): Promise<TestApi | null> {
  let pglite: typeof import('@electric-sql/pglite');
  let socket: typeof import('@electric-sql/pglite-socket');
  try {
    pglite = await import('@electric-sql/pglite');
    socket = await import('@electric-sql/pglite-socket');
  } catch {
    return null;
  }

  const db = await pglite.PGlite.create();
  await db.exec(readFileSync(join(databaseDir, 'sqlDump.sql'), 'utf8'));
  await db.exec(readFileSync(join(databaseDir, 'seed.sql'), 'utf8'));
  const dbPort = await freePort();
  const dbServer = new socket.PGLiteSocketServer({ db, port: dbPort, host: '127.0.0.1', maxConnections: 20 });
  await dbServer.start();

  // chef-api reads these when it first touches the database, so they are set before it is imported.
  process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${dbPort}/postgres?sslmode=disable`;
  process.env.TEST_USER_ID = '1';
  process.env.SESSION_SECRET = 'integration-test-secret-'.padEnd(48, 'x');
  const { default: chefApi } = await import('../../app/lib/chef-api');
  const { prisma } = await import('../../app/lib/prisma');
  const http: HttpServer = await new Promise(resolve => {
    const server = chefApi.listen(0, '127.0.0.1', () => resolve(server));
  });
  const base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;

  return {
    async call(path, { method = 'GET', body, cookie, origin } = {}) {
      const headers: Record<string, string> = {};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (cookie) headers.Cookie = cookie;
      if (origin) headers.Origin = origin;
      const response = await fetch(base + path, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null, setCookie: response.headers.getSetCookie() };
    },
    async query(sql, params) {
      return (await db.query(sql, params)).rows as any[];
    },
    async close() {
      await new Promise(resolve => http.close(resolve));
      await prisma.$disconnect();
      await dbServer.stop();
      await db.close();
    },
  };
}

/** "sc_session=…" from a Set-Cookie list, ready to send back as a Cookie header. */
/*
export function sessionFrom(setCookie: string[]) {
  const header = setCookie.find(value => value.startsWith('sc_session='));
  return header?.split(';')[0];
}
*/