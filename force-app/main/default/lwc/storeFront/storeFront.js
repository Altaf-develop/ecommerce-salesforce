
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

const PHOTO_VERSION = '20270102';

export default class StoreFront extends LightningElement {

    products = [];
    cart = [];
    favoriteIds = [];
    showWishlist = false;
    error;

    searchKey = '';
    selectedCategory = '';
    selectedBrand = '';
    selectedGender = '';
    selectedColor = '';
    minPrice = '';
    maxPrice = '';
    sortBy = 'name';
    currentPage = 1;
    pageSize = 12;
    currentSlideIndex = 0;

    carouselSlides = [
        {
            title: 'Everyday style, made yours',
            subtitle: 'Fresh fashion picks for the moments that matter.',
            category: 'Fashion',
            cssClass: 'hero-slide fashion-slide', image: 'PH1-FAS-001.jpg'
        },
        {
            title: 'Small upgrades, big difference',
            subtitle: 'Thoughtful electronics for work, travel and home.',
            category: 'Electronics',
            cssClass: 'hero-slide electronics-slide', image: 'PH1-ELE-001.jpg'
        },
        {
            title: 'Make room for comfort',
            subtitle: 'Useful home finds for slower, happier days.',
            category: 'Home',
            cssClass: 'hero-slide home-slide', image: 'PH1-HOM-001.jpg'
        }
    ];

    categoryTiles = [
        { name: 'Women', description: 'Fashion, shoes and daily essentials', cssClass: 'category-tile women-tile', gender: 'Women' },
        { name: 'Men', description: 'Modern fashion and footwear', cssClass: 'category-tile men-tile', gender: 'Men' },
        { name: 'Shoes', description: 'Find a fit for every day', cssClass: 'category-tile shoes-tile', category: 'Fashion' },
        { name: 'Electronics', description: 'Useful tech, picked well', cssClass: 'category-tile electronics-tile', category: 'Electronics' }
    ];

    customerName = '';
    customerEmail = '';
    isLoading = false;

    orderNumber = '';
    trackingEmail = '';
    trackedOrder;
    trackingError = '';
    isTracking = false;
    isCancelling = false;

    connectedCallback() {
        try {
            const savedFavorites = window.localStorage.getItem('shopease-favorites');
            const parsedFavorites = savedFavorites ? JSON.parse(savedFavorites) : [];
            this.favoriteIds = Array.isArray(parsedFavorites) ? parsedFavorites : [];
        } catch {
            this.favoriteIds = [];
        }
    }

    categoryOptions = [
        { label: 'All Categories', value: '' },
        { label: 'Electronics', value: 'Electronics' },
        { label: 'Fashion', value: 'Fashion' },
        { label: 'Home', value: 'Home' },
        { label: 'Books', value: 'Books' },
        { label: 'Beauty', value: 'Beauty' },
        { label: 'Sports', value: 'Sports' }
    ];

    sortOptions = [
        { label: 'Name', value: 'name' },
        { label: 'Price: low to high', value: 'price-low' },
        { label: 'Price: high to low', value: 'price-high' },
        { label: 'Discount: high to low', value: 'discount-high' }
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
                Image_URL__c: this.resolveProductImage(product),
                fallbackImage: this.categoryPlaceholder(product.Category__c),
                isFavorite: this.favoriteIds.includes(product.Id),
                favoriteIcon: this.favoriteIds.includes(product.Id) ? 'utility:favorite' : 'utility:favorite_alt',
                favoriteLabel: this.favoriteIds.includes(product.Id) ? 'Remove from wishlist' : 'Add to wishlist',
                discountPercent: product.MRP__c > 0 && product.MRP__c > product.Price__c
                    ? Math.round(((product.MRP__c - product.Price__c) / product.MRP__c) * 100)
                    : 0,
                hasDiscount: product.MRP__c > 0 && product.MRP__c > product.Price__c,
                outOfStock: product.Stock_Quantity__c <= 0,
                low: product.Stock_Quantity__c > 0 && product.Stock_Quantity__c <= 10
            }));
            this.currentPage = 1;
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.products = [];
            this.currentPage = 1;
        }
    }

    categoryPlaceholder(category) {
        const photoByCategory = {
            Fashion: 'tshirt.jpg',
            Electronics: 'headphones.jpg',
            Home: 'mug.jpg',
            Books: 'book.jpg',
            Beauty: 'facewash.jpg',
            Sports: 'football.jpg'
        };
        const photoName = photoByCategory[category] || 'mug.jpg';
        return `${PHOTOS}/${photoName}?v=${PHOTO_VERSION}`;
    }

    resolveProductImage(product) {
        const imageUrl = (product.Image_URL__c || '').trim();
        if (!imageUrl || /placehold\.co|placeholder|example\.com/i.test(imageUrl)) return this.categoryPlaceholder(product.Category__c);
        if (imageUrl.includes('/resource/ProductPhotos')) {
            return `${PHOTOS}/${imageUrl.split('/').pop().split('?')[0]}?v=${PHOTO_VERSION}`;
        }
        if (imageUrl.startsWith('/')) return this.categoryPlaceholder(product.Category__c);
        return imageUrl;
    }

    handleImageError(event) {
        const image = event.currentTarget;
        const fallbackImage = image.dataset.fallback;
        if (fallbackImage && image.getAttribute('src') !== fallbackImage) {
            image.src = fallbackImage;
        }
    }

    handleSearch(event) {
        this.searchKey = event.target.value;
        this.currentPage = 1;
    }

    handleCategory(event) {
        this.selectedCategory = event.detail.value;
        this.currentPage = 1;
    }

    get brandOptions() {
        return this.filterOptions('Brand__c', 'All brands');
    }

    get genderOptions() {
        return [
            { label: 'All genders', value: '' }, { label: 'Women', value: 'Women' }, { label: 'Men', value: 'Men' },
            ...this.filterOptions('Gender__c', 'All genders').slice(1).filter(option => !['Women', 'Men'].includes(option.value))
        ];
    }

    get colorOptions() {
        return this.filterOptions('Color__c', 'All colors');
    }

    filterOptions(fieldName, allLabel) {
        const values = [...new Set(this.products
            .map(product => product[fieldName])
            .filter(value => Boolean(value)))].sort((a, b) => a.localeCompare(b));
        return [{ label: allLabel, value: '' }, ...values.map(value => ({ label: value, value }))];
    }

    get filteredProducts() {
        let results = this.products.filter(product => {
            if (this.showWishlist && !this.favoriteIds.includes(product.Id)) return false;
            if (this.selectedBrand && product.Brand__c !== this.selectedBrand) return false;
            if (this.selectedGender && product.Gender__c !== this.selectedGender && product.Gender__c !== 'Unisex') return false;
            if (this.selectedColor && product.Color__c !== this.selectedColor) return false;
            if (this.minPrice !== '' && product.Price__c < Number(this.minPrice)) return false;
            if (this.maxPrice !== '' && product.Price__c > Number(this.maxPrice)) return false;
            return true;
        });

        results = [...results];
        if (this.sortBy === 'price-low') {
            results.sort((a, b) => a.Price__c - b.Price__c);
        } else if (this.sortBy === 'price-high') {
            results.sort((a, b) => b.Price__c - a.Price__c);
        } else if (this.sortBy === 'discount-high') {
            results.sort((a, b) => b.discountPercent - a.discountPercent || a.Name.localeCompare(b.Name));
        } else {
            results.sort((a, b) => a.Name.localeCompare(b.Name));
        }
        return results;
    }

    get visibleProducts() {
        const start = (this.currentPage - 1) * this.pageSize;
        return this.filteredProducts.slice(start, start + this.pageSize);
    }

    get resultCount() {
        return this.filteredProducts.length;
    }

    get hasProducts() {
        return this.resultCount > 0;
    }

    get pageCount() {
        return Math.max(1, Math.ceil(this.resultCount / this.pageSize));
    }

    get pageSummary() {
        return `Page ${this.currentPage} of ${this.pageCount}`;
    }

    get canGoPrevious() {
        return this.currentPage > 1;
    }

    get canGoNext() {
        return this.currentPage < this.pageCount;
    }

    get disablePrevious() {
        return !this.canGoPrevious;
    }

    get disableNext() {
        return !this.canGoNext;
    }

    get showPagination() {
        return this.resultCount > this.pageSize;
    }

    handleCatalogFilterChange(event) {
        this[event.target.name] = event.target.value;
        this.currentPage = 1;
    }

    handleSortChange(event) {
        this.sortBy = event.detail.value;
        this.currentPage = 1;
    }

    handleResetFilters() {
        this.searchKey = '';
        this.selectedCategory = '';
        this.selectedBrand = '';
        this.selectedGender = '';
        this.selectedColor = '';
        this.minPrice = '';
        this.maxPrice = '';
        this.sortBy = 'name';
        this.currentPage = 1;
    }

    handlePreviousPage() {
        if (this.canGoPrevious) this.currentPage -= 1;
    }

    handleNextPage() {
        if (this.canGoNext) this.currentPage += 1;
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
            this.cart = this.cart.map(item => {
                if (item.Id === productId) {
                    return { ...item, quantity: item.quantity + 1 };
                }
                return item;
            });
        } else {
            this.cart = [
                ...this.cart,
                { ...product, quantity: 1 }
            ];
        }
    }

    handleToggleFavorite(event) {
        const productId = event.currentTarget.dataset.id;
        const isFavorite = this.favoriteIds.includes(productId);
        this.favoriteIds = isFavorite
            ? this.favoriteIds.filter(id => id !== productId)
            : [...this.favoriteIds, productId];
        this.products = this.products.map(product => ({
            ...product,
            isFavorite: this.favoriteIds.includes(product.Id),
            favoriteIcon: this.favoriteIds.includes(product.Id) ? 'utility:favorite' : 'utility:favorite_alt',
            favoriteLabel: this.favoriteIds.includes(product.Id) ? 'Remove from wishlist' : 'Add to wishlist'
        }));
        try {
            window.localStorage.setItem('shopease-favorites', JSON.stringify(this.favoriteIds));
        } catch {
            this.showMessage('Wishlist not saved', 'Browser storage is unavailable.', 'warning');
        }
        this.currentPage = 1;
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
        const sectionName = event.currentTarget.dataset.target;
        if (sectionName === 'wishlist') {
            this.showWishlist = true;
            this.currentPage = 1;
            this.template.querySelector('[data-section="products"]').scrollIntoView({ behavior: 'smooth' });
            return;
        }
        if (sectionName === 'products') this.showWishlist = false;
        const target = this.template.querySelector(`[data-section="${sectionName}"]`);
        target.scrollIntoView({ behavior: 'smooth' });
    }

    get wishlistCount() {
        return this.favoriteIds.length;
    }

    get wishlistHeading() {
        return this.showWishlist ? 'Your wishlist' : 'Products';
    }

    get emptyResultsMessage() {
        return this.showWishlist ? 'Your wishlist is empty. Save a product with the heart button.' : 'No products match these filters.';
    }

    get currentSlide() {
        return this.carouselSlides[this.currentSlideIndex];
    }

    get carouselIndicators() {
        return this.carouselSlides.map((slide, index) => ({
            ...slide,
            index,
            label: `Show banner ${index + 1}`,
            cssClass: index === this.currentSlideIndex ? 'carousel-dot active' : 'carousel-dot'
        }));
    }

    handlePreviousSlide() {
        this.currentSlideIndex = (this.currentSlideIndex - 1 + this.carouselSlides.length) % this.carouselSlides.length;
    }

    handleNextSlide() {
        this.currentSlideIndex = (this.currentSlideIndex + 1) % this.carouselSlides.length;
    }

    handleSelectSlide(event) {
        this.currentSlideIndex = Number(event.currentTarget.dataset.index);
    }

    handleCategoryTile(event) {
        const { category, gender, name } = event.currentTarget.dataset;
        this.selectedCategory = category || (gender ? 'Fashion' : name);
        this.selectedGender = gender || '';
        this.selectedBrand = '';
        this.selectedColor = '';
        this.showWishlist = false;
        this.currentPage = 1;
        this.template.querySelector('[data-section="products"]').scrollIntoView({ behavior: 'smooth' });
    }

    get heroStyle() {
        return `--hero-image: url("${PHOTOS}/${this.currentSlide.image}?v=${PHOTO_VERSION}")`;
    }

    handleGenderQuickFilter(event) {
        this.selectedCategory = 'Fashion';
        this.selectedGender = event.currentTarget.dataset.gender;
        this.showWishlist = false;
        this.currentPage = 1;
        this.template.querySelector('[data-section="products"]').scrollIntoView({ behavior: 'smooth' });
    }

    handleQty(event) {
        const { id, delta } = event.currentTarget.dataset;
        this.cart = this.cart
            .map(i => {
                if (i.Id !== id) return i;
                return { ...i, quantity: Math.min(i.quantity + Number(delta), i.Stock_Quantity__c) };
            })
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
