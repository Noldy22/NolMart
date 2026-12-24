// js/product-detail.js

import { addItemToCart } from './cart.js?v=9';
import { showNotification } from './notifications.js?v=9';
import { createProductCard } from './public-products.js?v=9'; // Import the shared function
import { showPageAfterLoad } from './loadPage.js?v=9';
import { formatPrice, productMetaDescription, productTitle, setNoindex, styleDescription } from './seo.js?v=9';

/**
 * Fetches all products from the static JSON file.
 * @returns {Promise<Array<Object>>} A promise that resolves to an array of products.
 */
async function fetchAllProducts() {
    try {
        const response = await fetch('/public/products.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error("Error fetching products:", error);
        return [];
    }
}

/**
 * Fetches and displays related products based on category.
 * @param {string} currentProductId - The ID of the product currently being viewed, to exclude it from the list.
 * @param {string} category - The category to fetch related products from.
 */
async function fetchAndDisplayRelatedProducts(currentProductId, category) {
    const container = document.getElementById('relatedProductsContainer');
    if (!container) return;

    container.innerHTML = `<p>Loading similar items...</p>`;

    try {
        const allProducts = await fetchAllProducts();

        // Filter products by category and exclude current product
        let relatedProducts = allProducts
            .filter(p => p.category === category && p.id !== currentProductId)
            .slice(0, 4);

        container.innerHTML = ''; // Clear loading message

        if (relatedProducts.length > 0) {
            relatedProducts.forEach(product => {
                const productCard = createProductCard(product);
                container.appendChild(productCard);
            });
        } else {
            container.innerHTML = `<p>No similar items found.</p>`;
        }
    } catch (error) {
        console.error("Error fetching related products:", error);
        container.innerHTML = `<p>Could not load related items.</p>`;
    }
}


// The product in the address does not exist
function showProductNotFound(errorMessage) {
    setNoindex(true);
    document.title = 'NolMart - Product not found';

    const relatedProducts = document.querySelector('.related-products-section');
    if (relatedProducts) relatedProducts.style.display = 'none';

    if (errorMessage) {
        errorMessage.innerHTML = 'Sorry, this product does not exist or is no longer available. <a href="/products">Browse all products</a>';
        errorMessage.style.display = 'block';
    }

    showPageAfterLoad();
}

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    const productDetailContainer = document.getElementById('productDetailContainer');
    const errorMessage = document.getElementById('errorMessage');

    const productMainImage = document.getElementById('productMainImage');
    const thumbnailGallery = document.getElementById('thumbnailGallery');
    const productName = document.querySelectorAll('.productDetailName'); //
    const pageListingName = document.querySelector('.product-detail-section .page-listing li.active a'); //
    const productPrice = document.getElementById('productPrice');
    const productCategory = document.getElementById('productCategory');
    const productDescription = document.getElementById('productDescription');
    const addToCartBtn = document.getElementById('addToCartBtn');

    let currentProduct = null;

    if (!productId) {
        showProductNotFound(errorMessage);
        return;
    }
    if (errorMessage) errorMessage.style.display = 'none';

    const productsRequest = fetchAllProducts();

    // The server already shows the button, so a tap can come before the products have loaded:
    // wait for them instead of ignoring it.
    addToCartBtn.addEventListener('click', async () => {
        const product = (await productsRequest).find(p => p.id === productId);
        if (product) {
            addItemToCart(product);
            showNotification(`${product.name} added to cart!`, 'success');
        }
    });

    try {
        // Fetch all products and find the one matching the ID
        const allProducts = await productsRequest;
        if (allProducts.length === 0) throw new Error('products could not be loaded');
        currentProduct = allProducts.find(p => p.id === productId);

        if (currentProduct) {
            // TODO: Select different container
            const breadcrumbContainer = document.getElementById('breadcrumb-container');
            if (breadcrumbContainer) {
                const category = currentProduct.category || '';
                const subcategory = currentProduct.subcategory || '';
                const productNameText = currentProduct.name || 'Product';

                const breadcrumbParts = [];

                if (category) {
                    breadcrumbParts.push(`<a href="products.html?category=${encodeURIComponent(category)}">${category}</a>`);
                }
                if (subcategory) {
                    // Assuming the link for a subcategory also needs the parent category
                    breadcrumbParts.push(`<a href="products.html?category=${encodeURIComponent(category)}&type=${encodeURIComponent(subcategory)}">${subcategory}</a>`);
                }
                breadcrumbParts.push(`<span>${productNameText}</span>`);

                breadcrumbContainer.innerHTML = breadcrumbParts.join(' / ');
            }
            
            productName.forEach(n => {
                n.textContent = currentProduct.name || 'N/A';

                const defaultProductNameFontSizeTxt = window.getComputedStyle(n).fontSize;
                const defaultProductNameFontSize = Number(defaultProductNameFontSizeTxt.substring(0,(defaultProductNameFontSizeTxt.length - 2)));

                // Dynamic font sizing for product name
                const nameLength = currentProduct.name ? currentProduct.name.length : 0;
                if (nameLength >= 15 && nameLength <= 25) {
                    n.style.fontSize = defaultProductNameFontSize - 4;
                } else if (nameLength > 25) {
                    n.style.fontSize = defaultProductNameFontSize - 8;
                }
            })
            //productName.textContent = currentProduct.name || 'N/A';
            pageListingName.textContent = currentProduct.name || 'N/A';

            productPrice.textContent = formatPrice(currentProduct.price);
            // The old productCategory text is now replaced by the breadcrumb
            productCategory.textContent = `Category: ${currentProduct.category || 'N/A'}`;
            productDescription.innerHTML = styleDescription(currentProduct.description);

            thumbnailGallery.innerHTML = '';

            if (currentProduct.imageUrls && Array.isArray(currentProduct.imageUrls) && currentProduct.imageUrls.length > 0) {
                productMainImage.src = currentProduct.imageUrls[0];

                currentProduct.imageUrls.forEach((imageUrl, index) => {
                    const thumbDiv = document.createElement('div');
                    const thumb = document.createElement('img');
                    thumb.src = imageUrl;
                    thumb.alt = `${currentProduct.name} thumbnail ${index + 1}`;
                    thumbDiv.classList.add('thumbnail');
                    if (index === 0) {
                        thumbDiv.classList.add('active');
                    }
                    thumbDiv.addEventListener('click', () => {
                        productMainImage.src = imageUrl;
                        document.querySelectorAll('.thumbnail-gallery .thumbnail').forEach(t => t.classList.remove('active'));
                        thumbDiv.classList.add('active');
                    });
                    thumbDiv.appendChild(thumb);
                    thumbnailGallery.appendChild(thumbDiv);
                });
            } else {
                productMainImage.src = 'img/placeholder-image.png';
            }

            productMainImage.alt = currentProduct.name || 'Product Image';
            addToCartBtn.setAttribute('data-product-id', productId);

            document.title = productTitle(currentProduct);
            const metaDescriptionContent = productMetaDescription(currentProduct);

            let metaTag = document.querySelector('meta[name="description"]');
            if (!metaTag) {
                metaTag = document.createElement('meta');
                metaTag.name = "description";
                document.head.appendChild(metaTag);
            }
            metaTag.setAttribute('content', metaDescriptionContent);

            // Fetch and display related products
            if (currentProduct.category) {
                await fetchAndDisplayRelatedProducts(productId, currentProduct.category);

                if (productDetailContainer) productDetailContainer.style.display = 'flex';
                showPageAfterLoad()
            }
        } else {
            showProductNotFound(errorMessage);
        }
    } catch (error) {
        console.error("Error fetching product details:", error);

        if (errorMessage) {
            errorMessage.textContent = `Error loading product details: ${error.message}. Please try again later.`;
            errorMessage.style.display = 'block';
        }
        showNotification(`Error loading product details: ${error.message}`, 'error');
        showPageAfterLoad(); // stop the loading circle, so the message can be seen
    }
});
