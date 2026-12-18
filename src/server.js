
const http = require('http');
const { route } = require('./router');
const { HttpError, sendError } = require('./utils');

const PORT = process.env.PORT || 3000;

function handleError(res, err) {
  if (res.headersSent) {
    res.end();
    return;
  }
  if (err instanceof HttpError) {
    sendError(res, err.status, err.message, err.details);
    return;
  }
  
  console.error(err);
  sendError(res, 500, 'Internal server error');
}

const server = http.createServer(async (req, res) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
  });

  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    await route(req, res, url);
  } catch (err) {
    handleError(res, err);
  }
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
