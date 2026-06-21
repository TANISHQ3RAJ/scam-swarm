const http = require('http');

const postData = JSON.stringify({
  text: "URGENT: Your account at Secure Bank will be blocked in 24 hours. Please verify your details immediately at http://secure-update-banking.com or call +1-800-555-0199. Failure to do so will result in legal action."
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/investigate',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

console.log("Starting test request to /api/investigate...");

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  
  res.on('data', (chunk) => {
    const lines = chunk.toString().split('\n');
    lines.forEach(line => {
      if (line.trim().length > 0) {
        console.log(`[SSE] ${line.trim()}`);
      }
    });
  });

  res.on('end', () => {
    console.log('No more data in response.');
    process.exit(0);
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
  process.exit(1);
});

req.write(postData);
req.end();
