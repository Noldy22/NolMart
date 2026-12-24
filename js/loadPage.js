import { scrollToTop } from "./scrollToTop.js?v=9";

const mainSection = document.querySelector('main');
const noContentMessage = document.querySelector('.no-content-message');

export function showPageAfterLoad() {
    // Already visible (sent complete by the server): don't pull a reader back to the top
    if (mainSection && mainSection.classList.contains('active')) return;

    if (mainSection) mainSection.classList.add('active');
    if (noContentMessage) noContentMessage.style.display = 'none';

    scrollToTop();
}

export function hidePageDuringLoad() {
    if (mainSection) mainSection.classList.remove('active');
    if (noContentMessage) noContentMessage.style.display = 'flex';

    scrollToTop();
}