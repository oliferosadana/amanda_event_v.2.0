const fs = require('fs');
const http = require('http');

const boundary = '----WebKitFormBoundary' + Math.random().toString(16);
const fileContent = fs.readFileSync('client/public/amanda_oval_logo.png');

let body = '';
body += '--' + boundary + '\r\n';
body += 'Content-Disposition: form-data; name="caption"\r\n\r\nTest Upload Caption\r\n';
body += '--' + boundary + '\r\n';
body += 'Content-Disposition: form-data; name="photo"; filename="test_logo.png"\r\n';
body += 'Content-Type: image/png\r\n\r\n';

const payload = Buffer.concat([
  Buffer.from(body, 'utf8'),
  fileContent,
  Buffer.from('\r\n--' + boundary + '--\r\n', 'utf8')
]);

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/upload',
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data; boundary=' + boundary,
    'Content-Length': payload.length
  }
}, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('UPLOAD STATUS:', res.statusCode);
    console.log('UPLOAD RESPONSE:', data);
    process.exit(0);
  });
});

req.on('error', err => {
  console.error('REQUEST ERROR:', err.message);
  process.exit(1);
});
req.write(payload);
req.end();
