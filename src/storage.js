// Storage layer: reads and writes data/movies.json with fs/promises.
const fs = require('fs/promises');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'movies.json');

// Creates the data file with an empty array if it does not exist yet.
async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
  }
}

async function readAll() {
  await ensureDataFile();
  const text = await fs.readFile(DATA_FILE, 'utf8');
  const movies = JSON.parse(text);
  if (!Array.isArray(movies)) {
    throw new Error('movies.json must contain a JSON array');
  }
  return movies;
}

async function writeAll(movies) {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(movies, null, 2) + '\n', 'utf8');
}

module.exports = { readAll, writeAll };
