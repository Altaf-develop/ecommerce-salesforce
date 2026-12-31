# E-Commerce Order Management System (Salesforce)

A store and admin application built with Apex, Lightning Web Components and Flow.

## Features
- Product catalogue with images, price, stock, search and category filter
- Shopping cart and checkout
- Order tracking, cancellation with stock restore, and refund requests
- Customer management, with orders linked by email
- Admin dashboard: sales summary, order status updates, refund approval,
  product and inventory management
- Flow that creates a review Task when a refund is requested

## Tech Stack
Apex, Trigger with handler, SOQL, LWC, Record-Triggered Flow, Custom Objects,
Permission Set, Salesforce CLI, GitHub Actions

## Data Model
- Customer__c
- Store_Product__c
- Store_Order__c (lookup to Customer__c)
- Store_Order_Item__c (master-detail to Store_Order__c, lookup to Store_Product__c)

## Setup
    sf project deploy start --source-dir force-app --target-org <alias>
    sf org assign permset --name Ecommerce_Admin --target-org <alias>

Then open the Store Front and Admin Dashboard tabs and add products.

## CI/CD
Every push to main deploys force-app and runs 7 Apex test classes (28 tests).
The org auth URL is stored in the GitHub secret SF_AUTH_URL.

## Scope and Future Improvements
The Store Front also runs as a public Experience Cloud site (guest access only to the store's Apex classes). The Admin Dashboard stays internal. The site is configured in the org and is not part of this repository. Possible next steps: payment gateway, email notifications and stronger order tracking security.

