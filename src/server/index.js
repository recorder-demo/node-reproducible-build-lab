import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 3000);

const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/api/status') {
    res.writeHead(200);
    res.end(JSON.stringify({
      application: 'Fieldbook',
      status: 'healthy'
    }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`Fieldbook API listening on port ${PORT}`);
});
