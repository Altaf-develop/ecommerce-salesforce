
import { LightningElement, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import LightningConfirm from 'lightning/confirm';
import PHOTOS from '@salesforce/resourceUrl/ProductPhotos';
import requestRefund from '@salesforce/apex/StoreOrderController.requestRefund';

import getProducts from '@salesforce/apex/StoreProductController.getProducts';
import placeOrder from '@salesforce/apex/StoreOrderController.placeOrder';
import trackOrder from '@salesforce/apex/StoreOrderController.trackOrder';
import cancelOrder from '@salesforce/apex/StoreOrderController.cancelOrder';

export default class StoreFront extends LightningElement {

    products = [];
    cart = [];
    error;

    searchKey = '';
    selectedCategory = '';

    customerName = '';
    customerEmail = '';
    isLoading = false;

    orderNumber = '';
    trackingEmail = '';
    trackedOrder;
    trackingError = '';
    isTracking = false;
    isCancelling = false;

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
    wiredProducts(result) {
        this.productResult = result;
        const { data, error } = result;
        if (data) {
            this.products = data.map(product => ({
                ...product,
                Image_URL__c: (product.Image_URL__c || '').replace('/resource/ProductPhotos', PHOTOS),
                outOfStock: product.Stock_Quantity__c <= 0,
                low: product.Stock_Quantity__c > 0 && product.Stock_Quantity__c <= 10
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

    handleTrackingInput(event) {
        if (event.target.name === 'orderNumber') {
            this.orderNumber = event.target.value;
        } else if (event.target.name === 'trackingEmail') {
            this.trackingEmail = event.target.value;
        }

        this.trackedOrder = undefined;
        this.trackingError = '';
    }

    get chips() {
        return this.categoryOptions.map(o => ({ ...o, css: o.value === this.selectedCategory ? 'chip active' : 'chip' }));
    }

    get cartLines() {
        return this.cart.map(i => ({ ...i, total: i.Price__c * i.quantity }));
    }

    handleChip(event) {
        this.selectedCategory = event.currentTarget.dataset.value || '';
    }

    handleNav(event) {
        const target = this.template.querySelector(`[data-section="${event.currentTarget.dataset.target}"]`);
        target.scrollIntoView({ behavior: 'smooth' });
    }

    handleQty(event) {
        const { id, delta } = event.currentTarget.dataset;
        this.cart = this.cart
            .map(i => i.Id === id ? { ...i, quantity: Math.min(i.quantity + Number(delta), i.Stock_Quantity__c) } : i)
            .filter(i => i.quantity > 0);
    }

    handleRemove(event) {
        const id = event.currentTarget.dataset.id;
        this.cart = this.cart.filter(i => i.Id !== id);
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

    get canRequestRefund() {
        return this.trackedOrder &&
            this.trackedOrder.Order_Status__c === 'Delivered';
    }

    async handleRequestRefund() {
        try {
            this.trackedOrder = await requestRefund({
                orderNumber: this.orderNumber.trim(),
                customerEmail: this.trackingEmail.trim()
            });
            this.showMessage('Refund Requested', 'Your request has been submitted.', 'success');
        } catch (error) {
            this.trackingError = error.body?.message || 'Unable to request refund.';
        }
    }

    get canCancelOrder() {
        return this.trackedOrder &&
            this.trackedOrder.Order_Status__c === 'Pending';
    }

    async handleCheckout() {
        const inputs = this.template.querySelectorAll(
            '.checkout-section lightning-input'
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
            const orderNumber = await placeOrder({
                customerName: this.customerName,
                customerEmail: this.customerEmail,
                cartItemsJson: cartItemsJson
            });

            this.showMessage(
                'Order placed successfully!',
                'Your Order Number: ' + orderNumber +
                '. Please save it for tracking.',
                'success'
            );

            this.orderNumber = orderNumber;
            this.trackingEmail = this.customerEmail;

            this.trackedOrder = undefined;
            this.trackingError = '';

            this.cart = [];
            refreshApex(this.productResult);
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

    async handleTrackOrder() {
        const inputs = this.template.querySelectorAll(
            '.tracking-section lightning-input'
        );

        let isValid = true;

        inputs.forEach(input => {
            if (!input.reportValidity()) {
                isValid = false;
            }
        });

        if (!isValid) {
            return;
        }

        this.isTracking = true;
        this.trackedOrder = undefined;
        this.trackingError = '';

        try {
            this.trackedOrder = await trackOrder({
                orderNumber: this.orderNumber.trim(),
                customerEmail: this.trackingEmail.trim()
            });
        } catch (error) {
            this.trackingError =
                error.body?.message || 'Unable to find your order.';
        } finally {
            this.isTracking = false;
        }
    }

    async handleCancelOrder() {
        const confirmed = await LightningConfirm.open({
            message: 'Are you sure you want to cancel this order?',
            label: 'Confirm Order Cancellation',
            theme: 'warning'
        });

        if (!confirmed) {
            return;
        }

        this.isCancelling = true;
        this.trackingError = '';

        try {
            this.trackedOrder = await cancelOrder({
                orderNumber: this.orderNumber.trim(),
                customerEmail: this.trackingEmail.trim()
            });

            this.showMessage(
                'Order Cancelled',
                'Your order has been cancelled and product stock restored.',
                'success'
            );

        } catch (error) {
            this.trackingError =
                error.body?.message || 'Unable to cancel this order.';
        } finally {
            this.isCancelling = false;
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
