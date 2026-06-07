import https from 'https';

const ipAddress = '2406:da14:1d62:b400:1b24:3752:1b64:2ac5';

// Minimal IPv6 matching logic
function ip6ToBigInt(ip) {
  const parts = ip.split(':');
  // Expand ::
  const doubleColonIdx = parts.indexOf('');
  if (doubleColonIdx !== -1) {
    const missingCount = 8 - (parts.length - 1);
    const expanded = Array(missingCount).fill('0');
    parts.splice(doubleColonIdx, 1, ...expanded);
  }
  
  // Pad each part with 4 chars
  const hexStr = parts.map(p => p.padStart(4, '0')).join('');
  return BigInt('0x' + hexStr);
}

function matchIp6(ip, cidr) {
  const [prefix, maskStr] = cidr.split('/');
  const mask = parseInt(maskStr, 10);
  
  const ipInt = ip6ToBigInt(ip);
  const prefixInt = ip6ToBigInt(prefix);
  
  const shift = 128n - BigInt(mask);
  const ipNetwork = ipInt >> shift;
  const prefixNetwork = prefixInt >> shift;
  
  return ipNetwork === prefixNetwork;
}

console.log("Fetching AWS IP ranges...");
https.get('https://ip-ranges.amazonaws.com/ip-ranges.json', (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    try {
      const data = JSON.parse(body);
      console.log(`Searching through ${data.ipv6_prefixes.length} IPv6 prefixes...`);
      
      let found = null;
      for (const entry of data.ipv6_prefixes) {
        if (matchIp6(ipAddress, entry.ipv6_prefix)) {
          console.log(`✅ Found match: ${entry.ipv6_prefix} is in region: ${entry.region} (service: ${entry.service})`);
          found = entry;
        }
      }
      
      if (!found) {
        console.error("❌ Could not find a matching AWS region for the IP address.");
      }
      process.exit(0);
    } catch (err) {
      console.error("❌ Failed to parse JSON:", err);
      process.exit(1);
    }
  });
}).on('error', (err) => {
  console.error("❌ Request failed:", err);
  process.exit(1);
});
