// Runs on Netlify before every publish (see netlify.toml).
// Combines the one-file-per-item folders that the admin panel edits
// into the two list files the website reads:
//   content/companies/*.json  ->  content/companies.json
//   content/posts/*.json      ->  content/posts.json
// A file's name (without .json) becomes its page address, e.g. sky-infinit.
const fs = require('fs');
const path = require('path');

function readFolder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(function (f) { return f.endsWith('.json'); })
    .map(function (f) {
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      data.slug = f.replace(/\.json$/, '');
      return data;
    });
}

const companies = readFolder('content/companies').sort(function (a, b) {
  const ao = typeof a.order === 'number' ? a.order : 9999;
  const bo = typeof b.order === 'number' ? b.order : 9999;
  return ao - bo || String(a.name).localeCompare(String(b.name));
});
fs.writeFileSync('content/companies.json', JSON.stringify({ companies: companies }, null, 2));

const posts = readFolder('content/posts').sort(function (a, b) {
  return String(b.date).localeCompare(String(a.date));
});
fs.writeFileSync('content/posts.json', JSON.stringify({ posts: posts }, null, 2));

console.log('Built ' + companies.length + ' companies and ' + posts.length + ' articles.');
