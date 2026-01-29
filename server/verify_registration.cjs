
const http = require('http');

const data = JSON.stringify({
  username: 'verify_user_' + Date.now(),
  password: 'password123',
  displayName: 'Verify User',
  avatar: '😀'
});

const options = {
  hostname: '127.0.0.1',
  port: 9001,
  path: '/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  let body = '';
  res.on('data', (d) => { body += d; });
  res.on('end', () => {
    console.log('BODY:', body);
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
