const express = require('express');
const path = require('path');
const chokidar = require('chokidar');

const app = express();
const port = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Store connected clients for Server-Sent Events
let clients = [];

// Include API routes
require('./api/routes')(app);

// Server-Sent Events endpoint for live reload
app.get('/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });
  
  clients.push(res);
  
  req.on('close', () => {
    clients = clients.filter(client => client !== res);
  });
});

// Watch for file changes
const watcher = chokidar.watch('./public', {ignored: /^\./, persistent: true});

watcher.on('change', () => {
  console.log('File changed, reloading browser...');
  clients.forEach(client => {
    client.write('data: reload\n\n');
  });
});

// Only start server when not in test mode
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Calculator server running at http://localhost:${port}`);
    console.log('File watching enabled - browser will auto-reload on changes');
  });
}

module.exports = app;
