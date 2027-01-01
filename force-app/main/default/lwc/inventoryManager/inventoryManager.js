import { LightningElement, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { updateRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getInventory from '@salesforce/apex/InventoryController.getInventory';

export default class InventoryManager extends LightningElement {
    products = [];
    defaultActive = true;
    draftValues = [];
    result;
    columns = [
        { label: 'Product', fieldName: 'Name' },
        { label: 'Brand', fieldName: 'Brand__c' },
        { label: 'Gender', fieldName: 'Gender__c' },
        { label: 'Color', fieldName: 'Color__c' },
        { label: 'MRP', fieldName: 'MRP__c', type: 'currency', typeAttributes: { currencyCode: 'INR' } },
        { label: 'Price', fieldName: 'Price__c', type: 'currency', typeAttributes: { currencyCode: 'INR' }, editable: true },
        { label: 'Stock', fieldName: 'Stock_Quantity__c', type: 'number', editable: true },
        { label: 'Active', fieldName: 'Active__c', type: 'boolean', editable: true }
    ];

    @wire(getInventory)
    wiredProducts(result) {
        this.result = result;
        if (result.data) {
            this.products = result.data;
        }
    }

    async handleSave(event) {
        const drafts = event.detail.draftValues;
        if (drafts.some(d => Number(d.Price__c) < 0 || Number(d.Stock_Quantity__c) < 0)) {
            this.toast('Price and stock cannot be negative.', 'error');
            return;
        }
        try {
            await Promise.all(drafts.map(fields => updateRecord({ fields: { ...fields } })));
            this.draftValues = [];
            await refreshApex(this.result);
            this.toast('Products updated.', 'success');
        } catch (error) {
            this.toast(error.body?.message || 'Update failed.', 'error');
        }
    }

    async handleAdded(event) {
        event.target.querySelectorAll('lightning-input-field').forEach(field => field.reset());
        await refreshApex(this.result);
        this.toast('Product added.', 'success');
    }

    toast(message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title: message, variant }));
    }
}
