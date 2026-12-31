import { LightningElement } from 'lwc';
import getReport from '@salesforce/apex/ReportController.getReport';

export default class SalesReport extends LightningElement {
    charts = [];

    connectedCallback() {
        this.load();
    }

    async load() {
        const data = await getReport();
        this.charts = [
            { title: 'Orders by Status', rows: this.toRows(data.status) },
            { title: 'Sales by Category (INR)', rows: this.toRows(data.category) }
        ];
    }

    toRows(list) {
        const max = Math.max(...list.map(item => item.amt), 1);
        return list.map(item => ({
            name: item.grp || 'Other',
            value: item.amt,
            style: `width: ${(item.amt / max) * 100}%`
        }));
    }
}
