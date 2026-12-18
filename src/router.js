const handlers = require('./handlers');
const { HttpError } = require('./utils');
function findRoute(pathname) {
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return { methods: { GET: handlers.getInfo } };
  }

  if (segments[0] === 'api' && segments[1] === 'movies') {
    if (segments.length === 2) {
      return { methods: { GET: handlers.listMovies, POST: handlers.createMovie } };
    }
    if (segments.length === 3) {
      return {
        id: segments[2], // the :id parameter
        methods: {
          GET: handlers.getMovie,
          PUT: handlers.replaceMovie,
          PATCH: handlers.updateMovie,
          DELETE: handlers.deleteMovie,
        },
      };
    }
  }

  return null;
}

async function route(req, res, url) {
  const match = findRoute(url.pathname);
  if (!match) {
    throw new HttpError(404, 'Route not found');
  }

  const handler = match.methods[req.method];
  if (!handler) {
    res.setHeader('Allow', Object.keys(match.methods).join(', '));
    throw new HttpError(405, 'Method not allowed');
  }

  await handler(req, res, { url, id: match.id });
}

module.exports = { route };
