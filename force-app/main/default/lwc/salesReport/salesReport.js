import { LightningElement } from 'lwc';
import getReport from '@salesforce/apex/ReportController.getReport';

export default class SalesReport extends LightningElement {
    reportData;
    selectedReport = 'category';
    displayMode = 'bars';
    error;
    isLoading = false;

    reportOptions = [
        { label: 'Sales by category', value: 'category' },
        { label: 'Orders by status', value: 'status' }
    ];

    displayOptions = [
        { label: 'Bar chart', value: 'bars' },
        { label: 'Data rows', value: 'rows' }
    ];

    connectedCallback() {
        this.load();
    }

    async load() {
        this.isLoading = true;
        this.error = undefined;
        try {
            this.reportData = await getReport();
        } catch (error) {
            this.error = error.body?.message || 'Reports could not be loaded. Try again.';
        } finally {
            this.isLoading = false;
        }
    }

    handleReportChange(event) {
        this.selectedReport = event.detail.value;
    }

    handleDisplayChange(event) {
        this.displayMode = event.detail.value;
    }

    get chartTitle() {
        return this.selectedReport === 'status' ? 'Orders by status' : 'Sales by category (INR)';
    }

    get rows() {
        const source = this.reportData?.[this.selectedReport] || [];
        const numeric = source.map(item => ({ grp: item.grp, amt: Number(item.amt) || 0 }));
        return this.toRows(numeric);
    }

    get hasRows() {
        return this.rows.length > 0;
    }

    get isBarMode() {
        return this.displayMode === 'bars';
    }

    toRows(list) {
        const max = Math.max(...list.map(item => item.amt), 1);
        return list.map(item => ({
            name: item.grp || 'Other',
            value: this.selectedReport === 'category'
                ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(item.amt)
                : item.amt,
            style: `width: ${(item.amt / max) * 100}%`
        }));
    }
}
