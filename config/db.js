import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const file = path.join(__dirname, "../data/db.json");
const adapter = new JSONFile(file);

// DEFAULT DATA
const db = new Low(adapter, {
  users: [],
  orders: []
});

// ⛔ JANGAN db.write() DI SINI
await db.read();

export default db;
