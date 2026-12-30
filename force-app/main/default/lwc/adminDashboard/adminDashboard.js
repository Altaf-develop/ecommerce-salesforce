import { LightningElement, wire } from 'lwc';

import getDashboardStats
    from '@salesforce/apex/StoreDashboardController.getDashboardStats';

import getRecentOrders
    from '@salesforce/apex/StoreDashboardController.getRecentOrders';

export default class AdminDashboard extends LightningElement {

    totalProducts = 0;
    totalOrders = 0;
    totalSales = 0;
    pendingOrders = 0;
    lowStockProducts = 0;

    recentOrders = [];
    error;

    get hasRecentOrders() {
        return this.recentOrders.length > 0;
    }

    @wire(getDashboardStats)
    wiredStats({ data, error }) {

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
    wiredOrders({ data, error }) {

        if (data) {
            this.recentOrders = data;
        } else if (error) {
            this.error = error;
        }
    }
}