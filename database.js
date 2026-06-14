const { createClient } = require('@libsql/client');

let db;

async function initDatabase() {
  const url = process.env.TURSO_DB_URL;
  const authToken = process.env.TURSO_DB_TOKEN;

  if (!url) throw new Error('Missing TURSO_DB_URL environment variable');
  if (!authToken) throw new Error('Missing TURSO_DB_TOKEN environment variable');

  db = createClient({ url, authToken });
  await createTables();
  await seedData();
}

async function createTables() {
  await db.execute(`CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    gender TEXT NOT NULL CHECK(gender IN ('male', 'female'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS tournaments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('singles', 'mens_doubles', 'mixed_doubles')),
    level INTEGER NOT NULL DEFAULT 1000
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS rounds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tournament_id INTEGER NOT NULL,
    edition INTEGER NOT NULL DEFAULT 1,
    round_number INTEGER NOT NULL,
    date TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1000,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    round_id INTEGER NOT NULL,
    player1_id INTEGER NOT NULL,
    player2_id INTEGER,
    FOREIGN KEY (round_id) REFERENCES rounds(id),
    FOREIGN KEY (player1_id) REFERENCES players(id),
    FOREIGN KEY (player2_id) REFERENCES players(id)
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    round_id INTEGER NOT NULL,
    team1_id INTEGER NOT NULL,
    team2_id INTEGER NOT NULL,
    team1_score INTEGER NOT NULL,
    team2_score INTEGER NOT NULL,
    FOREIGN KEY (round_id) REFERENCES rounds(id),
    FOREIGN KEY (team1_id) REFERENCES teams(id),
    FOREIGN KEY (team2_id) REFERENCES teams(id)
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`);

  for (const sql of [
    `ALTER TABLE rounds ADD COLUMN edition INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE players ADD COLUMN bio TEXT DEFAULT ''`,
    `ALTER TABLE players ADD COLUMN avatar TEXT DEFAULT ''`,
    `ALTER TABLE players ADD COLUMN real_name TEXT DEFAULT ''`,
    `ALTER TABLE tournaments ADD COLUMN level INTEGER NOT NULL DEFAULT 1000`,
    `ALTER TABLE rounds ADD COLUMN level INTEGER NOT NULL DEFAULT 1000`,
    `ALTER TABLE players ADD COLUMN partner1_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN partner2_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN partner3_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN rival1_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN rival2_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN rival3_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN rival4_id INTEGER DEFAULT NULL`,
    `ALTER TABLE players ADD COLUMN rival5_id INTEGER DEFAULT NULL`,
  ]) {
    try { await db.execute(sql); } catch (e) {}
  }
}

async function seedData() {
  const result = await db.execute('SELECT COUNT(*) as cnt FROM tournaments');
  if (result.rows[0].cnt === 0) {
    await db.execute(`INSERT INTO tournaments (name, type, level) VALUES ('集帅杯', 'singles', 1000)`);
    await db.execute(`INSERT INTO tournaments (name, type, level) VALUES ('国王杯', 'mixed_doubles', 1000)`);
    await db.execute(`INSERT INTO tournaments (name, type, level) VALUES ('龙王杯', 'mens_doubles', 1000)`);
    await db.execute(`INSERT INTO tournaments (name, type, level) VALUES ('狗王杯', 'mixed_doubles', 1000)`);
  }

  const settingsResult = await db.execute('SELECT COUNT(*) as cnt FROM settings');
  if (settingsResult.rows[0].cnt === 0) {
    await db.execute(`INSERT INTO settings (key, value) VALUES ('password', '202606')`);
    await db.execute(`INSERT INTO settings (key, value) VALUES ('security_question', '林瑞和生日的年份是？')`);
    await db.execute(`INSERT INTO settings (key, value) VALUES ('security_answer', '2003')`);
  }
}

function getDb() { return db; }

module.exports = { initDatabase, getDb };
