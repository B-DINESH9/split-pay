import pg from 'pg';

const { Client } = pg;
const dbPassword = 'Dinesh@20032005';
const projectRef = 'bfwvyqddghujlyekmeqs';

async function test() {
  console.log("Testing config object connection...");
  const client = new Client({
    host: 'aws-0-ap-northeast-1.pooler.supabase.com',
    port: 5432,
    user: `postgres.${projectRef}`,
    password: dbPassword,
    database: 'postgres',
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log("✅ SUCCESS! Connected via config object.");
    await client.end();
  } catch (err) {
    console.error("❌ Failed:", err.message);
    console.error(err);
  }
}

test();
