import { prisma } from './prisma';
import * as fs from "node:fs";
import { resolve } from "node:path";
import { loadChefData } from './chef-service';

// Egy teljes SQL-fájl futtatása a dokumentacio/database mappából. A Prisma $queryRaw egyszerre csak egy
// utasítást fogad el, ezért itt közvetlenül a pg kliens fut (az egyszerű lekérdezési protokoll több utasítást is enged).
// Biztonságosabb, ellenőrzött változat: npm run db:setup (scripts/setup-db.cjs).
async function runSqlFile(fileName: string) {
  const { Client } = await import("pg");
  const sql = fs.readFileSync(resolve(process.cwd(), "../dokumentacio/database", fileName), "utf-8");
  const client = new Client({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

/** Üres adatbázisban létrehozza a táblákat (sqlDump.sql). */
export async function createDatabase() {
  await runSqlFile("sqlDump.sql");
}

/** Betölti a demóadatokat (seed.sql). Figyelem: előtte MINDEN táblát kiürít. */
export async function seed() {
  await runSqlFile("seed.sql");
}


export async function getAllUsers() {
    try {
        return await prisma.fiok.findMany();
    } catch (error) {
        console.error(error);
        throw error;
    }
}

export async function addUser(userData: any) {
    try {
        return await prisma.fiok.create({ data: userData });
    } catch (error) {
        console.error(error);
        throw error;
    }
}

export async function userCount() {
    try {
        return await prisma.fiok.count();
    } catch (error) {
        console.error(error);
        throw error;
    }
}

export async function previewFoods() {
    try {
        const total = await prisma.recept.count();

        const randomIndex = Math.floor(Math.random() * Math.max(1, total - 10 + 1)); // Első, és utolsó is kerülhet kiválasztásra.

        return await prisma.recept.findMany({
            orderBy: { id: 'asc' },
            skip: randomIndex,
            take: 10
        });
    } catch (error) {
        console.error(error);
        throw error;
    }
}

// A felülethez szükséges receptek, ajánlási csoportok és profiladatok.
export async function personalizedFoods(id: number) {
    return loadChefData(id);
}

export async function hutoTest(id: number) {
    const userFridge = await prisma.huto.findMany({
            where: { profil_id: id },
            select: { alapanyag: true }
        });

    return userFridge;
}

export async function hutoAlapanyagAdas(id: number, alapanyagId: number) {
    const userFridge = await prisma.huto.create({
            data: { profil_id: id, alapanyag_id: alapanyagId }
        });

    return userFridge;
}