// js/seo.js
//
// Text and search-engine helpers shared by the browser pages (js/product.js, js/guides.js,
// js/public-products.js) and by the Cloudflare Functions (functions/product.js, functions/guide.js).
// Keeping them in one place means the HTML Google receives and the page visitors see always match.
// Nothing here may touch "document" while the file is loading, because Functions have no document.

export const SITE_URL = 'https://nolmart.com';

// Language a guide opens in, before the visitor picks another one.
export const DEFAULT_GUIDE_LANGUAGE = 'sw';

export function formatPrice(price) {
    return `Tzs ${parseFloat(price).toLocaleString('en-TZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Turns a description written in the CMS into HTML: a list when every line starts with "-", text otherwise.
export function styleDescription(description) {
    const trimmedDescription = (description || '').trim();
    const lines = trimmedDescription.split('\n').filter(line => line.trim().length > 0);

    if (lines.length === 0) {
        return 'No description available.';
    }

    if (lines.every(line => line.trim().startsWith('-'))) {
        const listItems = lines.map(line => `<li>${line.trim().substring(1).trim()}</li>`).join('');
        return `<ul>${listItems}</ul>`;
    }

    return trimmedDescription.replace(/\n/g, '<br>');
}

// First part of a text on a single line, without list dashes, cut at a whole word.
function summarize(text, maxLength) {
    const singleLine = (text || '')
        .split('\n')
        .map(line => line.trim().replace(/^-\s*/, ''))
        .filter(Boolean)
        .join(', ')
        .replace(/([.:;,!?]),/g, '$1');

    if (singleLine.length <= maxLength) return singleLine;
    return `${singleLine.slice(0, maxLength).replace(/\s+\S*$/, '')}...`;
}

export function productTitle(product) {
    return `NolMart - ${product.name}`;
}

export function productMetaDescription(product) {
    return `Discover ${product.name} at NolMart. ${summarize(product.description, 100)} Order now for easy delivery in Tanzania.`;
}

export function guideTitle(guide) {
    return `NolMart - ${guide.name}`;
}

export function guideMetaDescription(guide) {
    return summarize(guide.sections?.[0]?.paragraph || guide.name, 155);
}

// Browser only: adds (or removes) the tag that asks search engines not to list this page.
export function setNoindex(shouldHide) {
    let tag = document.getElementById('dynamicNoindex');

    if (shouldHide && !tag) {
        tag = document.createElement('meta');
        tag.id = 'dynamicNoindex';
        tag.name = 'robots';
        tag.content = 'noindex';
        document.head.appendChild(tag);
    } else if (!shouldHide && tag) {
        tag.remove();
    }
}
