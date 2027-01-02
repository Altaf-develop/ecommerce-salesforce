# E-Commerce Order Management System (Salesforce)

A customer Store Front and an internal Admin Dashboard, built with Apex, Lightning Web Components and Flow.

## Features
- **Store Front:** product catalogue, search, category filter, cart, checkout, order tracking, cancellation with stock restore, refund requests
- **Admin Dashboard:** KPIs, order status updates, refund approval (does not restock), product, stock and customer management, reports
- **Automation:** an order trigger with handler rejects negative totals and reopening cancelled orders; a Flow creates a Task for refund requests

## Architecture

```mermaid
flowchart LR
    Customer --> SF[storeFront LWC]
    Admin --> AD[adminDashboard LWC]
    SF --> PC[StoreProductController]
    SF --> OC[StoreOrderController]
    AD --> AC[Dashboard, Inventory, Customer and Report controllers]
    PC --> DB[(Custom objects)]
    OC --> DB
    AC --> DB
    DB --> TR[Order trigger: validation]
    DB --> FL[Refund Flow] --> Task
```

## Data model

| Object | Purpose | Relationship |
|---|---|---|
| `Customer__c` | Customers | |
| `Store_Product__c` | Catalogue and stock | |
| `Store_Order__c` | Orders | Lookup to `Customer__c` |
| `Store_Order_Item__c` | Order lines | Master-detail to order, lookup to product |

## Setup

```bash
sf project deploy start --source-dir force-app --target-org <alias>
sf org assign permset --name Ecommerce_Admin --target-org <alias>
sf data import bulk --sobject Store_Product__c --file sample-products.csv --target-org <alias> --wait 10
```

If the import reports a line-ending error, add `--line-ending LF` or `--line-ending CRLF` to match the file.
The sample import contains 10 products with matching images from the `ProductPhotos` static resource. For the 40-product catalog, use `scripts/catalog/phase1-products-with-images.csv` instead of `sample-products.csv` in the import command. Import only one catalog file because the two files contain separate sample datasets.

## Tests and CI/CD

7 Apex test classes with 28 test methods. Every push to `main` (Markdown-only changes excluded)
deploys `force-app` and runs them. It needs the `SF_AUTH_URL` repository secret.

## Public store and limitations

The Store Front can run on a public Experience Cloud site; assign `Store_Guest` to the guest user.
The site configuration is not in this repository.

This is a demo project: no payment gateway or email verification, no limits on guest orders,
and an order number plus email is enough to track or cancel. Do not use real customer data.
