
import { LightningElement, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import getProducts from '@salesforce/apex/StoreProductController.getProducts';
import placeOrder from '@salesforce/apex/StoreOrderController.placeOrder';

export default class StoreFront extends LightningElement {

    products = [];
    cart = [];
    error;

    searchKey = '';
    selectedCategory = '';

    customerName = '';
    customerEmail = '';
    isLoading = false;

    categoryOptions = [
        { label: 'All Categories', value: '' },
        { label: 'Electronics', value: 'Electronics' },
        { label: 'Fashion', value: 'Fashion' },
        { label: 'Home', value: 'Home' },
        { label: 'Books', value: 'Books' },
        { label: 'Beauty', value: 'Beauty' },
        { label: 'Sports', value: 'Sports' }
    ];

    @wire(getProducts, {
        searchKey: '$searchKey',
        category: '$selectedCategory'
    })
    wiredProducts({ data, error }) {
        if (data) {
            this.products = data.map(product => ({
                ...product,
                outOfStock: product.Stock_Quantity__c <= 0
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.products = [];
        }
    }

    handleSearch(event) {
        this.searchKey = event.target.value;
    }

    handleCategory(event) {
        this.selectedCategory = event.detail.value;
    }

    handleAddToCart(event) {
        const productId = event.currentTarget.dataset.id;
        const product = this.products.find(
            item => item.Id === productId
        );

        if (!product || product.Stock_Quantity__c <= 0) {
            return;
        }

        const existingItem = this.cart.find(
            item => item.Id === productId
        );

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        if (currentQuantity >= product.Stock_Quantity__c) {
            this.showMessage(
                'Stock limit reached',
                'No more stock available.',
                'warning'
            );
            return;
        }

        if (existingItem) {
            this.cart = this.cart.map(item =>
                item.Id === productId
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            );
        } else {
            this.cart = [
                ...this.cart,
                { ...product, quantity: 1 }
            ];
        }
    }

    handleCustomerInput(event) {
        if (event.target.name === 'customerName') {
            this.customerName = event.target.value;
        } else if (event.target.name === 'customerEmail') {
            this.customerEmail = event.target.value;
        }
    }

    get cartCount() {
        return this.cart.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }

    get cartTotal() {
        return this.cart.reduce(
            (total, item) =>
                total + (item.Price__c * item.quantity),
            0
        );
    }

    get isCartEmpty() {
        return this.cart.length === 0 || this.isLoading;
    }

    async handleCheckout() {
        const inputs = this.template.querySelectorAll(
            'lightning-input'
        );

        let isValid = true;

        inputs.forEach(input => {
            if (!input.reportValidity()) {
                isValid = false;
            }
        });

        if (!isValid || this.cart.length === 0) {
            return;
        }

        this.isLoading = true;

        const cartItemsJson = JSON.stringify(
            this.cart.map(item => ({
                productId: item.Id,
                quantity: item.quantity
            }))
        );

        try {
            const orderId = await placeOrder({
                customerName: this.customerName,
                customerEmail: this.customerEmail,
                cartItemsJson: cartItemsJson
            });

            this.showMessage(
                'Order placed successfully!',
                'Your order ID: ' + orderId,
                'success'
            );

            this.cart = [];
            this.customerName = '';
            this.customerEmail = '';

        } catch (error) {
            this.showMessage(
                'Order failed',
                error.body?.message || 'Something went wrong.',
                'error'
            );
        } finally {
            this.isLoading = false;
        }
    }

    showMessage(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title,
                message,
                variant
            })
        );
    }
}
