import { createElement } from '@lwc/engine-dom';
import { registerApexTestWireAdapter } from '@salesforce/wire-service-jest-util';
import getProducts from '@salesforce/apex/StoreProductController.getProducts';
import StoreFront from 'c/storeFront';

const getProductsAdapter = registerApexTestWireAdapter(getProducts);

const flushPromises = async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
};

describe('c-store-front', () => {
    afterEach(() => {
        window.localStorage.clear();
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('renders the catalog side filters and sort control', () => {
        const element = createElement('c-store-front', { is: StoreFront });
        document.body.appendChild(element);

        expect(element.shadowRoot.querySelectorAll('.filter-panel lightning-combobox')).toHaveLength(4);
        expect(element.shadowRoot.querySelectorAll('.results-toolbar lightning-combobox')).toHaveLength(1);
    });

    it('shows a working banner slider and three category tiles', async () => {
        const element = createElement('c-store-front', { is: StoreFront });
        document.body.appendChild(element);

        expect(element.shadowRoot.querySelector('.hero-slide h1').textContent).toBe('Everyday style, made yours');
        expect(element.shadowRoot.querySelectorAll('.category-tile')).toHaveLength(4);

        element.shadowRoot.querySelector('.carousel-arrow.next').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.hero-slide h1').textContent).toBe('Small upgrades, big difference');
    });

    it('shows the calculated discount and paginates products', async () => {
        const element = createElement('c-store-front', { is: StoreFront });
        document.body.appendChild(element);

        const products = Array.from({ length: 13 }, (_, index) => ({
            Id: `product-${index + 1}`,
            Name: `Product ${String(index + 1).padStart(2, '0')}`,
            SKU__c: `SKU-${index + 1}`,
            Category__c: 'Fashion',
            Brand__c: 'Field Studio',
            Gender__c: 'Unisex',
            Color__c: 'Ink',
            MRP__c: 200,
            Price__c: 100,
            Stock_Quantity__c: 5,
            Image_URL__c: '/resource/ProductPhotos/tshirt.jpg'
        }));
        getProductsAdapter.emit(products);
        await flushPromises();

        expect(element.shadowRoot.querySelectorAll('.card')).toHaveLength(12);
        expect(element.shadowRoot.querySelector('.discount-tag').textContent).toBe('50% off');
        expect(element.shadowRoot.querySelector('.mrp').textContent).toBe('\u20B9200');

        const paginationButtons = element.shadowRoot.querySelectorAll('.pagination lightning-button');
        const nextButton = paginationButtons[1];
        nextButton.dispatchEvent(new CustomEvent('click', { bubbles: true, composed: true }));
        await flushPromises();

        expect(element.shadowRoot.querySelectorAll('.card')).toHaveLength(1);
        expect(element.shadowRoot.querySelector('.pagination span').textContent).toBe('Page 2 of 2');
    });

    it('includes unisex fashion in the men and women collections', async () => {
        const element = createElement('c-store-front', { is: StoreFront });
        document.body.appendChild(element);
        getProductsAdapter.emit([
            { Id: 'men', Name: 'Men Shirt', Category__c: 'Fashion', Gender__c: 'Men', Price__c: 10, Stock_Quantity__c: 2 },
            { Id: 'women', Name: 'Women Shirt', Category__c: 'Fashion', Gender__c: 'Women', Price__c: 10, Stock_Quantity__c: 2 },
            { Id: 'shared', Name: 'Unisex Shoes', Category__c: 'Fashion', Gender__c: 'Unisex', Price__c: 10, Stock_Quantity__c: 2 }
        ]);
        await flushPromises();

        const genderFilter = element.shadowRoot.querySelectorAll('.filter-panel lightning-combobox')[2];
        genderFilter.value = 'Men';
        genderFilter.dispatchEvent(new CustomEvent('change'));
        await flushPromises();

        expect(Array.from(element.shadowRoot.querySelectorAll('.card h3')).map(node => node.textContent))
            .toEqual(['Men Shirt', 'Unisex Shoes']);
    });

    it('saves favorites and shows the wishlist view', async () => {
        const element = createElement('c-store-front', { is: StoreFront });
        document.body.appendChild(element);
        getProductsAdapter.emit([
            {
                Id: 'product-1', Name: 'Saved Tee', Category__c: 'Fashion', Brand__c: 'Field Studio',
                Gender__c: 'Unisex', Color__c: 'Ink', MRP__c: 200, Price__c: 100,
                Stock_Quantity__c: 5, Image_URL__c: ''
            },
            {
                Id: 'product-2', Name: 'Other Tee', Category__c: 'Fashion', Brand__c: 'Field Studio',
                Gender__c: 'Unisex', Color__c: 'Ink', MRP__c: 200, Price__c: 100,
                Stock_Quantity__c: 5, Image_URL__c: ''
            }
        ]);
        await flushPromises();

        const favoriteButton = Array.from(element.shadowRoot.querySelectorAll('.favorite-button'))
            .find(button => button.dataset.id === 'product-1');
        favoriteButton.dispatchEvent(new CustomEvent('click', { bubbles: true, composed: true }));
        await flushPromises();

        expect(window.localStorage.getItem('shopease-favorites')).toBe('["product-1"]');
        element.shadowRoot.querySelector('[data-section="products"]').scrollIntoView = jest.fn();
        element.shadowRoot.querySelector('.nav [data-target="wishlist"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelectorAll('.card')).toHaveLength(1);
        expect(element.shadowRoot.querySelector('.catalog-heading h2').textContent).toBe('Your wishlist');

        element.shadowRoot.querySelector('.catalog-heading [data-target="products"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelectorAll('.card')).toHaveLength(2);
    });
});
