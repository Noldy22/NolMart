// Generates sitemap.xml from the content folder. Runs on every "npm run build".
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const SITE_URL = 'https://nolmart.com';
const CONTENT_DIR = path.join(__dirname, '../content');
const OUTPUT_FILE = path.join(__dirname, '../sitemap.xml');

const MAIN_PAGES = [
  '/',
  '/products',
  '/about',
  '/contact',
  '/guides',
  '/privacy-policy',
  '/terms-and-conditions',
];

// Every markdown file in a content folder, as { id, data }, in alphabetical order
function readContent(folder) {
  const dir = path.join(CONTENT_DIR, folder);

  return fs.readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => ({
      id: path.basename(file, '.md'),
      data: matter(fs.readFileSync(path.join(dir, file), 'utf8')).data,
    }));
}

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSitemap() {
  const products = readContent('products');
  const guides = readContent('guides');

  // A category without products shows "No products found.", which Google reports as a Soft 404,
  // so it only joins the sitemap once it has a product.
  const usedCategories = new Set(products.map((product) => product.data.category));
  const categories = readContent('categories')
    .map((category) => category.data.title)
    .filter((title) => {
      if (usedCategories.has(title)) return true;
      console.log(`⚠️  Category "${title}" has no products, left out of sitemap.xml`);
      return false;
    });

  const addresses = [
    ...MAIN_PAGES,
    ...categories.map((title) => `/products?category=${encodeURIComponent(title)}`),
    ...products.map((product) => `/product?id=${encodeURIComponent(product.id)}`),
    ...guides.map((guide) => `/guide?title=${encodeURIComponent(guide.id)}`),
  ];

  const urls = addresses
    .map((address) => `  <url>\n    <loc>${escapeXml(SITE_URL + address)}</loc>\n  </url>`)
    .join('\n');

  fs.writeFileSync(
    OUTPUT_FILE,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );

  console.log(
    `✅ Built sitemap.xml with ${addresses.length} addresses ` +
    `(${MAIN_PAGES.length} main pages, ${categories.length} categories, ${products.length} products, ${guides.length} guides)`
  );
}

try {
  buildSitemap();
} catch (error) {
  console.error('❌ Error building sitemap:', error);
  process.exit(1);
}
