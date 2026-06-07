import https from 'https';

const url = 'https://bfwvyqddghujlyekmeqs.supabase.co/rest/v1/';

console.log("Fetching headers from:", url);
const req = https.get(url, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log("Headers:");
  console.log(JSON.stringify(res.headers, null, 2));
  process.exit(0);
});

req.on('error', (err) => {
  console.error("Error fetching headers:", err);
  process.exit(1);
});
