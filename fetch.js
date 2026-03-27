import https from 'https';

https.get('https://raw.githubusercontent.com/frmcc/Project-1/claude/cardio-tracker-pwa-eHk0d/index.html', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log(data);
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
