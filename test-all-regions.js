import pg from 'pg';

const { Client } = pg;
const dbPassword = 'Dinesh@20032005';
const projectRef = 'bfwvyqddghujlyekmeqs';

const regions = [
  'ap-south-1',       // Mumbai
  'ap-southeast-1',   // Singapore
  'ap-northeast-1',   // Tokyo
  'ap-northeast-2',   // Seoul
  'ap-southeast-2',   // Sydney
  'us-east-1',        // N. Virginia
  'us-east-2',        // Ohio
  'us-west-1',        // N. California
  'us-west-2',        // Oregon
  'eu-west-1',        // Ireland
  'eu-central-1',     // Frankfurt
  'eu-west-2',        // London
  'eu-west-3',        // Paris
  'sa-east-1',        // São Paulo
  'ca-central-1'      // Canada Central
];

async function scan() {
  console.log("Scanning Supabase database regions...");
  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(dbPassword)}@${host}:5432/postgres`;
    
    console.log(`Trying region ${region} (${host})...`);
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 3000,
      ssl: { rejectUnauthorized: false }
    });

    try {
      await client.connect();
      console.log(`\n🎉 SUCCESS! Connected to database in region: ${region}`);
      console.log(`ConnectionString: postgresql://postgres.${projectRef}:***@${host}:5432/postgres\n`);
      await client.end();
      process.exit(0);
    } catch (err) {
      if (err.message.includes('tenant/user') && err.message.includes('not found')) {
        // Expected if project is not in this region
        console.log(`❌ Region ${region}: Tenant not found.`);
      } else if (err.message.includes('timeout') || err.message.includes('ENOTFOUND')) {
        console.log(`❌ Region ${region}: Connection timeout or host not found.`);
      } else {
        console.log(`❓ Region ${region}: Other error: ${err.message}`);
        // If password is correct, we might get auth failure or similar, which still indicates this is the right region!
        if (err.message.includes('password authentication failed')) {
          console.log(`⚠️ Password authentication failed but the tenant exists in region ${region}!`);
          process.exit(1);
        }
      }
    }
  }
  console.log("❌ Finished scanning. No successful connection found.");
  process.exit(1);
}

scan();
