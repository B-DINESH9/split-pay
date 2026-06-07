import pg from 'pg';

const { Client } = pg;
const dbPassword = 'Dinesh@20032005';
const projectRef = 'bfwvyqddghujlyekmeqs';
const region = 'ap-northeast-1';

async function scan() {
  console.log(`Scanning Supabase pooler clusters for region ${region}...`);
  for (let n = 0; n <= 10; n++) {
    const host = `aws-${n}-${region}.pooler.supabase.com`;
    const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(dbPassword)}@${host}:5432/postgres`;
    
    console.log(`Trying cluster: ${host}...`);
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 3000,
      ssl: { rejectUnauthorized: false }
    });

    try {
      await client.connect();
      console.log(`\n🎉 SUCCESS! Connected to database via: ${host}`);
      console.log(`ConnectionString: postgresql://postgres.${projectRef}:***@${host}:5432/postgres\n`);
      await client.end();
      process.exit(0);
    } catch (err) {
      if (err.message.includes('tenant/user') && err.message.includes('not found')) {
        console.log(`❌ ${host}: Tenant not found.`);
      } else if (err.message.includes('timeout') || err.message.includes('ENOTFOUND')) {
        console.log(`❌ ${host}: Connection timeout or host not found.`);
      } else {
        console.log(`❓ ${host}: Other error: ${err.message}`);
        if (err.message.includes('password authentication failed')) {
          console.log(`⚠️ Password authentication failed but the tenant exists on ${host}!`);
          process.exit(1);
        }
      }
    }
  }
  console.log("❌ Finished scanning. No successful connection found.");
  process.exit(1);
}

scan();
