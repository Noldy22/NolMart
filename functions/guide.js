// functions/guide.js
//
// Runs on Cloudflare for every visit to /guide?title=...
// Puts the real guide into guide.html before it is sent, answers with a real 404 when the guide
// does not exist, and sends /guide without a title to the list of guides.

import { DEFAULT_GUIDE_LANGUAGE, SITE_URL, guideMetaDescription, guideTitle } from '../js/seo.js';
import { escapeHtml, fillPage, isPageView, loadList, loadPage, notFound } from './_lib/page.js';

export async function onRequest(context) {
    if (!isPageView(context.request)) return context.next();

    const url = new URL(context.request.url);
    const id = url.searchParams.get('title');
    if (!id) return Response.redirect(new URL('/guides', url).href, 301);

    try {
        const guides = await loadList(context, `/public/guides/${DEFAULT_GUIDE_LANGUAGE}.json`);
        const guide = guides.find(g => g.id === id);

        if (!guide) return await notFound(context);

        return renderGuide(await loadPage(context, '/guide'), guide);
    } catch (error) {
        console.error('Guide page could not be prepared:', error);
        return context.next();
    }
}

function renderGuide(page, guide) {
    const date = new Date(guide.createdAt)
        .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    return fillPage({
        title: guideTitle(guide),
        description: guideMetaDescription(guide),
        canonical: `${SITE_URL}/guide?title=${encodeURIComponent(guide.id)}`,
    })
        .on('.page-listing li.active a', { element: el => { el.setInnerContent(guide.name); } })
        .on('#guideContentName', { element: el => { el.setInnerContent(guide.name); } })
        .on('#guideContentDate', { element: el => { el.setInnerContent(date); } })
        .on('#guideContentContainer .dynamic-data', {
            element: el => { el.setInnerContent(renderSections(guide.sections), { html: true }); }
        })
        .transform(page);
}

// The text of the guide, in the same order as createSections() in js/guides.js, which rebuilds
// this part in the browser and adds the pictures and videos.
function renderSections(sections) {
    return (sections || []).map(section => {
        let html = '';
        if (section.heading) html += `<h3 class="heading">${escapeHtml(section.heading)}</h3>`;
        if (section.paragraph) html += `<p>${escapeHtml(section.paragraph)}</p>`;
        if (section.list?.length) {
            const items = section.list.map(item => `<li><p>${escapeHtml(item)}</p></li>`).join('');
            html += `<ul class="list-container">${items}</ul>`;
        }
        return html + renderSections(section.sub_sections);
    }).join('\n');
}
