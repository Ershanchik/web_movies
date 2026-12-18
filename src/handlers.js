// One function per endpoint. Handlers throw HttpError; the server sends the response.
const crypto = require('crypto');
const storage = require('./storage');
const { HttpError, parseBody, sendJson, sendNoContent } = require('./utils');
const { validateMovie } = require('./validate');

const ENDPOINTS = [
  { method: 'GET', path: '/', description: 'API information' },
  { method: 'GET', path: '/api/movies', description: 'List all movies, optional filter ?genre=<value>' },
  { method: 'GET', path: '/api/movies/:id', description: 'Get one movie' },
  { method: 'POST', path: '/api/movies', description: 'Create a movie' },
  { method: 'PUT', path: '/api/movies/:id', description: 'Replace a movie' },
  { method: 'PATCH', path: '/api/movies/:id', description: 'Update only the fields sent' },
  { method: 'DELETE', path: '/api/movies/:id', description: 'Delete a movie' },
];

function findIndexById(movies, id) {
  const index = movies.findIndex((movie) => movie.id === id);
  if (index === -1) {
    throw new HttpError(404, 'Movie not found');
  }
  return index;
}

function checkBody(body, partial) {
  const { errors, data } = validateMovie(body, partial);
  if (errors.length > 0) {
    throw new HttpError(400, 'Validation failed', errors);
  }
  return data;
}

function getInfo(req, res) {
  sendJson(res, 200, {
    data: {
      fullName: 'Yerulan Baimbet',
      group: 'SE-2536',
      variant: 2,
      resource: 'Movies',
      endpoints: ENDPOINTS,
    },
  });
}

async function listMovies(req, res, { url }) {
  let movies = await storage.readAll();

  // Case-insensitive exact match on genre
  const genre = url.searchParams.get('genre');
  if (genre !== null) {
    movies = movies.filter((movie) => movie.genre.toLowerCase() === genre.toLowerCase());
  }

  sendJson(res, 200, { count: movies.length, data: movies });
}

async function getMovie(req, res, { id }) {
  const movies = await storage.readAll();
  const movie = movies[findIndexById(movies, id)];
  sendJson(res, 200, { data: movie });
}

async function createMovie(req, res) {
  const body = await parseBody(req);
  const data = checkBody(body, false);

  const now = new Date().toISOString();
  const movie = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now };

  const movies = await storage.readAll();
  movies.push(movie);
  await storage.writeAll(movies);

  sendJson(res, 201, { data: movie }, { Location: `/api/movies/${movie.id}` });
}

// PUT and PATCH: check that the movie exists first (404), then check the body (400).
async function replaceMovie(req, res, { id }) {
  const movies = await storage.readAll();
  const index = findIndexById(movies, id);

  const body = await parseBody(req);
  const data = checkBody(body, false);

  const old = movies[index];
  movies[index] = {
    id: old.id,
    ...data,
    createdAt: old.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await storage.writeAll(movies);

  sendJson(res, 200, { data: movies[index] });
}

async function updateMovie(req, res, { id }) {
  const movies = await storage.readAll();
  const index = findIndexById(movies, id);

  const body = await parseBody(req);
  const data = checkBody(body, true);

  movies[index] = { ...movies[index], ...data, updatedAt: new Date().toISOString() };
  await storage.writeAll(movies);

  sendJson(res, 200, { data: movies[index] });
}

async function deleteMovie(req, res, { id }) {
  const movies = await storage.readAll();
  const index = findIndexById(movies, id);

  movies.splice(index, 1);
  await storage.writeAll(movies);

  sendNoContent(res);
}

module.exports = { getInfo, listMovies, getMovie, createMovie, replaceMovie, updateMovie, deleteMovie };
