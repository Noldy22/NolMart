// functions/_lib/page.js
//
// Helpers shared by functions/product.js and functions/guide.js.
// This file has no onRequest handler, so Cloudflare does not turn it into a public address.

export function isPageView(request) {
    return request.method === 'GET' || request.method === 'HEAD';
}

export function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Reads a file of this same deployment. The visitor's own headers are deliberately not passed on:
// an "If-None-Match" header would make Cloudflare answer "304, nothing changed" with no HTML in it.
async function fetchAsset(context, path) {
    const response = await context.env.ASSETS.fetch(new URL(path, context.request.url));
    if (!response.ok) throw new Error(`Could not read ${path}: status ${response.status}`);
    return response;
}

// Loads a list built by "npm run build". An empty list means something went wrong with the build,
// so it is an error. Otherwise every single product would be reported to Google as deleted.
export async function loadList(context, path) {
    const list = await (await fetchAsset(context, path)).json();
    if (!Array.isArray(list) || list.length === 0) throw new Error(`${path} is empty`);
    return list;
}

export async function loadPage(context, path, status = 200) {
    const page = await fetchAsset(context, path);
    const headers = new Headers(page.headers);

    // These describe the empty template, not the finished page. Leaving them in would let
    // browsers keep showing an old price.
    headers.delete('ETag');
    headers.delete('Last-Modified');
    headers.delete('Content-Length');
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');

    return new Response(page.body, { status, headers });
}

export function notFound(context) {
    return loadPage(context, '/404', 404);
}

// Changes every page needs: title, description and canonical tags, and showing the content
// straight away instead of the loading circle.
export function fillPage({ title, description, canonical }) {
    return new HTMLRewriter()
        .on('head > title', { element: el => { el.setInnerContent(title); } })
        .on('head', {
            element: el => {
                el.append(
                    `<meta name="description" content="${escapeHtml(description)}">\n` +
                    `    <link rel="canonical" href="${escapeHtml(canonical)}">\n`,
                    { html: true }
                );
            }
        })
        .on('.no-content-message', { element: el => { el.setAttribute('style', 'display: none;'); } })
        .on('main', { element: el => { el.setAttribute('class', 'active'); } });
}
