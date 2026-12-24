// functions/product.js
//
// Runs on Cloudflare for every visit to /product?id=...
// Puts the real product into product.html before it is sent, and answers with a real 404
// when the product does not exist. js/product.js then adds the photos, cart button, etc.

import { SITE_URL, formatPrice, productMetaDescription, productTitle, styleDescription } from '../js/seo.js';
import { escapeHtml, fillPage, isPageView, loadList, loadPage, notFound } from './_lib/page.js';

export async function onRequest(context) {
    if (!isPageView(context.request)) return context.next();

    try {
        const id = new URL(context.request.url).searchParams.get('id');
        const products = await loadList(context, '/public/products.json');
        const product = products.find(p => p.id === id);

        if (!product) return await notFound(context);

        return renderProduct(await loadPage(context, '/product'), product);
    } catch (error) {
        // Never lose a sale because of this Function: send the plain page and let the browser fill it.
        console.error('Product page could not be prepared:', error);
        return context.next();
    }
}

function renderProduct(page, product) {
    const image = product.imageUrls?.[0];

    return fillPage({
        title: productTitle(product),
        description: productMetaDescription(product),
        canonical: `${SITE_URL}/product?id=${encodeURIComponent(product.id)}`,
    })
        .on('.page-listing li.active a', { element: el => { el.setInnerContent(product.name); } })
        .on('.productDetailName', { element: el => { el.setInnerContent(product.name); } })
        .on('#productPrice', { element: el => { el.setInnerContent(formatPrice(product.price)); } })
        .on('#productCategory', { element: el => { el.setInnerContent(`Category: ${product.category}`); } })
        .on('#productDescription', {
            element: el => { el.setInnerContent(styleDescription(product.description), { html: true }); }
        })
        .on('#productMainImage', {
            element: el => {
                if (image) el.setAttribute('src', escapeHtml(image));
                el.setAttribute('alt', escapeHtml(product.name));
            }
        })
        .on('#productDetailContainer', { element: el => { el.setAttribute('style', 'display: flex;'); } })
        .transform(page);
}
