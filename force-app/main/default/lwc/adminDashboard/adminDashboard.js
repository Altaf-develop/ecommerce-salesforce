
import { LightningElement, wire } from 'lwc';
import LightningConfirm from 'lightning/confirm';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import advanceOrderStatus from '@salesforce/apex/StoreDashboardController.advanceOrderStatus';

import getDashboardStats
    from '@salesforce/apex/StoreDashboardController.getDashboardStats';

import getRecentOrders
    from '@salesforce/apex/StoreDashboardController.getRecentOrders';

import getCustomers
    from '@salesforce/apex/CustomerController.getCustomers';

import saveCustomer
    from '@salesforce/apex/CustomerController.saveCustomer';

import deleteCustomer
    from '@salesforce/apex/CustomerController.deleteCustomer';

export default class AdminDashboard extends LightningElement {

    totalProducts = 0;
    totalOrders = 0;
    totalSales = 0;
    pendingOrders = 0;
    lowStockProducts = 0;

    recentOrders = [];
    customers = [];

    error;
    customerError = '';
    customerSuccess = '';

    customerId;
    customerName = '';
    customerEmail = '';
    customerPhone = '';

    isSaving = false;
    currentSection = 'overview';

    wiredCustomersResult;

    get hasRecentOrders() {
        return this.recentOrders.length > 0;
    }

    get pageTitle() {
        const titles = {
            overview: 'Dashboard Overview',
            reports: 'Analytics & Reports',
            orders: 'Order Management',
            products: 'Products & Stock',
            customers: 'Customer Management'
        };
        return titles[this.currentSection] || titles.overview;
    }

    get isOverview() { return this.currentSection === 'overview'; }
    get isReports() { return this.currentSection === 'reports'; }
    get isOrders() { return this.currentSection === 'orders'; }
    get isProducts() { return this.currentSection === 'products'; }
    get isCustomers() { return this.currentSection === 'customers'; }

    get overviewNavClass() { return this.navClass('overview'); }
    get reportsNavClass() { return this.navClass('reports'); }
    get ordersNavClass() { return this.navClass('orders'); }
    get productsNavClass() { return this.navClass('products'); }
    get customersNavClass() { return this.navClass('customers'); }

    navClass(section) {
        return this.currentSection === section ? 'nav-item active' : 'nav-item';
    }

    get hasCustomers() {
        return this.customers.length > 0;
    }

    get isEditingCustomer() {
        return this.customerId !== undefined &&
            this.customerId !== null;
    }

    get customerFormTitle() {
        return this.isEditingCustomer
            ? 'Update Customer'
            : 'Add New Customer';
    }

    get saveButtonLabel() {
        return this.isSaving
            ? 'Saving...'
            : this.isEditingCustomer
                ? 'Update Customer'
                : 'Add Customer';
    }

    @wire(getDashboardStats)
    wiredStats(result) {
        this.statsResult = result;
        const { data, error } = result;
        if (data) {
            this.totalProducts = data.totalProducts;
            this.totalOrders = data.totalOrders;
            this.totalSales = data.totalSales;
            this.pendingOrders = data.pendingOrders;
            this.lowStockProducts = data.lowStockProducts;
            this.error = undefined;
        } else if (error) {
            this.error = error;
        }
    }

    @wire(getRecentOrders)
    wiredOrders(result) {
        this.ordersResult = result;
        const { data, error } = result;
        if (data) {
            const labels = {
                'Pending': 'Confirm',
                'Confirmed': 'Ship',
                'Shipped': 'Deliver',
                'Refund Requested': 'Approve Refund'
            };
            this.recentOrders = data.map(order => ({
                ...order,
                nextLabel: labels[order.Order_Status__c]
            }));
        } else if (error) {
            this.error = error;
        }
    }

    @wire(getCustomers)
    wiredCustomerRecords(result) {
        this.wiredCustomersResult = result;

        const { data, error } = result;

        if (data) {
            this.customers = data.map(customer => ({
                ...customer,
                orderCount: customer.Store_Orders__r
                    ? customer.Store_Orders__r.length
                    : 0
            }));

            this.customerError = '';
        } else if (error) {
            this.customerError =
                error.body?.message || 'Unable to load customers.';
        }
    }

    async handleAdvanceStatus(event) {
        try {
            await advanceOrderStatus({ orderId: event.target.dataset.id });
            await Promise.all([
                refreshApex(this.ordersResult),
                refreshApex(this.statsResult)
            ]);
        } catch (error) {
            this.dispatchEvent(new ShowToastEvent({
                title: 'Status not updated',
                message: error.body?.message || 'Please try again.',
                variant: 'error'
            }));
        }
    }

    handleNav(event) {
        this.currentSection = event.currentTarget.dataset.target;
    }

    handleCustomerInput(event) {
        const field = event.target.dataset.field;

        if (field === 'customerName') {
            this.customerName = event.target.value;
        } else if (field === 'customerEmail') {
            this.customerEmail = event.target.value;
        } else if (field === 'customerPhone') {
            this.customerPhone = event.target.value;
        }
    }

    async handleSaveCustomer() {
        const inputs = this.template.querySelectorAll(
            '.customer-form lightning-input'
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

        this.isSaving = true;
        this.customerError = '';
        this.customerSuccess = '';

        try {
            await saveCustomer({
                customerId: this.customerId || null,
                customerName: this.customerName,
                email: this.customerEmail,
                phone: this.customerPhone
            });

            this.customerSuccess = this.isEditingCustomer
                ? 'Customer updated successfully.'
                : 'Customer added successfully.';

            this.resetCustomerForm();

            await refreshApex(this.wiredCustomersResult);

        } catch (error) {
            this.customerError =
                error.body?.message || 'Unable to save customer.';
        } finally {
            this.isSaving = false;
        }
    }

    handleEditCustomer(event) {
        const selectedId = event.currentTarget.dataset.id;

        const customer = this.customers.find(
            record => record.Id === selectedId
        );

        if (customer) {
            this.customerId = customer.Id;
            this.customerName = customer.Name;
            this.customerEmail = customer.Email__c;
            this.customerPhone = customer.Phone__c || '';

            this.customerError = '';
            this.customerSuccess = '';
        }
    }

    async handleDeleteCustomer(event) {
        const selectedId = event.currentTarget.dataset.id;

        const confirmed = await LightningConfirm.open({
            message: 'Are you sure you want to delete this customer?',
            label: 'Confirm Customer Deletion',
            theme: 'warning'
        });

        if (!confirmed) {
            return;
        }

        this.customerError = '';
        this.customerSuccess = '';

        try {
            await deleteCustomer({
                customerId: selectedId
            });

            this.customerSuccess = 'Customer deleted successfully.';

            if (this.customerId === selectedId) {
                this.resetCustomerForm();
            }

            await refreshApex(this.wiredCustomersResult);

        } catch (error) {
            this.customerError =
                error.body?.message || 'Unable to delete customer.';
        }
    }

    handleCancelEdit() {
        this.resetCustomerForm();
        this.customerError = '';
        this.customerSuccess = '';
    }

    resetCustomerForm() {
        this.customerId = null;
        this.customerName = '';
        this.customerEmail = '';
        this.customerPhone = '';
    }
}
