# E-Commerce Order Management System (Salesforce)

A store and admin application built on Salesforce with Apex and Lightning Web Components.

## Features
- Product catalogue with images, price, stock, search and category filter
- Shopping cart and checkout
- Order tracking by order number and email
- Cancellation of pending orders, with stock restored
- Refund request for delivered orders
- Apex trigger with handler: blocks negative totals and reopening cancelled orders
- Customer management (add, edit, delete), with orders linked by email
- Admin dashboard: products, orders, sales, pending orders, low stock

## Tech Stack
Apex, SOQL, LWC, Custom Objects, Permission Set, Apex Tests,
Salesforce CLI, GitHub Actions

## Data Model
- Customer__c
- Store_Product__c
- Store_Order__c (lookup to Customer__c)
- Store_Order_Item__c (master-detail to Store_Order__c, lookup to Store_Product__c)

## Setup
    sf project deploy start --source-dir force-app --target-org <alias>
    sf org assign permset --name Ecommerce_Admin --target-org <alias>

Then open the Store Front and Admin Dashboard tabs. Add product records to see the catalogue.

## CI/CD
Every push to main deploys force-app and runs 5 Apex test classes (22 tests).
The org auth URL is stored in the GitHub secret SF_AUTH_URL.

## Future Improvements
Refund approval, Flow automation,
product and order management from the dashboard.
