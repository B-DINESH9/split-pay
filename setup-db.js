import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dbPassword = process.argv[2] || process.env.DB_PASSWORD;

if (!dbPassword) {
  console.error("❌ Error: Please provide your Supabase database password.");
  console.log("Usage: node setup-db.js <your-db-password>");
  process.exit(1);
}

const connectionString = `postgresql://postgres.bfwvyqddghujlyekmeqs:${encodeURIComponent(dbPassword)}@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres`;

async function setup() {
  console.log("Connecting to Supabase PostgreSQL database...");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false } // Required for Supabase SSL connections
  });

  try {
    await client.connect();
    console.log("✅ Connected to Postgres database successfully!");

    const sqlPath = path.join(__dirname, 'schema.sql');
    console.log(`Reading SQL schema file from ${sqlPath}...`);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log("Executing DDL commands...");
    await client.query(sql);
    console.log("🎉 Database schema initialized successfully! All tables, RLS policies, triggers, and storage buckets are configured.");
  } catch (err) {
    console.error("❌ Database setup failed:", err.message);
    console.error(err);
  } finally {
    await client.end();
  }
}

setup();
