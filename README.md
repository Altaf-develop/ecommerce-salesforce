E-Commerce Order Management System (Salesforce)
A Salesforce-based e-commerce application with a customer-facing Store Front and an internal Admin Dashboard. Built using Apex, Lightning Web Components (LWC), Salesforce Flow, and custom objects.
Features
Customer Store Front
Browse a product catalogue with product images, prices, and stock availability.
Search products and filter by category.
Add products to a shopping cart and update quantities.
Place orders through the checkout experience.
Track orders using the order number and customer email.
Cancel eligible orders, with product stock restored.
Request refunds for eligible delivered orders.
Admin Dashboard
View store KPIs, including products, orders, sales, pending orders, and low-stock products.
Review recent orders and update order statuses.
Manage products, prices, and inventory.
Add and manage customer records.
View sales reports by order status and product category.
Automation
An order trigger and handler support order-related automation, including stock restoration on cancellation.
A record-triggered Flow creates a review Task when a refund is requested.
System Architecture
The diagram below shows the main customer journey, Salesforce application layer, data storage, and administrative automation.
flowchart TB

    subgraph CUSTOMER["1. CUSTOMER EXPERIENCE"]
        direction TB
        C["Customer"]
        SF["Store Front<br/>Lightning Web Component"]
        BROWSE["Browse Products<br/>Search and Category Filter"]
        CART["Shopping Cart"]
        CHECKOUT["Checkout"]
        TRACK["Track Order"]
        CANCEL["Cancel Eligible Order"]
        REFUND["Request Refund"]

        C --> SF
        SF --> BROWSE
        BROWSE --> CART
        CART --> CHECKOUT
        SF --> TRACK
        SF --> CANCEL
        SF --> REFUND
    end

    subgraph APP["2. SALESFORCE APPLICATION LAYER"]
        direction LR
        PRODUCT_CTRL["StoreProductController"]
        ORDER_CTRL["StoreOrderController"]
        CUSTOMER_CTRL["CustomerController"]
        DASH_CTRL["StoreDashboardController"]
        INVENTORY_CTRL["InventoryController"]
        REPORT_CTRL["ReportController"]
    end

    subgraph DATA["3. SALESFORCE DATA LAYER"]
        direction LR
        PRODUCT_DB[("Store_Product__c")]
        ORDER_DB[("Store_Order__c")]
        ITEM_DB[("Store_Order_Item__c")]
        CUSTOMER_DB[("Customer__c")]
    end

    subgraph ADMIN_AUTO["4. ADMINISTRATION AND AUTOMATION"]
        direction TB
        ADMIN["Admin Dashboard<br/>Lightning Web Component"]
        ORDER_AUTO["Order Trigger and Handler"]
        REFUND_FLOW["Record-Triggered Refund Flow"]
        REVIEW_TASK["Refund Review Task"]
        REPORTS["Sales Reports and Analytics"]
    end

    BROWSE --> PRODUCT_CTRL
    PRODUCT_CTRL --> PRODUCT_DB

    CHECKOUT --> ORDER_CTRL
    TRACK --> ORDER_CTRL
    CANCEL --> ORDER_CTRL
    REFUND --> ORDER_CTRL

    ORDER_CTRL --> ORDER_DB
    ORDER_CTRL --> ITEM_DB
    ORDER_CTRL --> CUSTOMER_DB

    ADMIN --> DASH_CTRL
    ADMIN --> INVENTORY_CTRL
    ADMIN --> CUSTOMER_CTRL
    ADMIN --> REPORT_CTRL

    DASH_CTRL --> ORDER_DB
    INVENTORY_CTRL --> PRODUCT_DB
    CUSTOMER_CTRL --> CUSTOMER_DB
    REPORT_CTRL --> ORDER_DB

    ORDER_DB --> ORDER_AUTO
    ORDER_AUTO --> PRODUCT_DB

    ORDER_CTRL --> REFUND_FLOW
    REFUND_FLOW --> REVIEW_TASK

    classDef customer fill:#EAF3FF,stroke:#2878C8,color:#17365D,stroke-width:1.5px;
    classDef app fill:#F0F5FF,stroke:#4169A1,color:#17365D,stroke-width:1.5px;
    classDef data fill:#EAF7F0,stroke:#26945B,color:#174D32,stroke-width:1.5px;
    classDef admin fill:#FFF4E5,stroke:#D58A24,color:#70420B,stroke-width:1.5px;

    class C,SF,BROWSE,CART,CHECKOUT,TRACK,CANCEL,REFUND customer;
    class PRODUCT_CTRL,ORDER_CTRL,CUSTOMER_CTRL,DASH_CTRL,INVENTORY_CTRL,REPORT_CTRL app;
    class PRODUCT_DB,ORDER_DB,ITEM_DB,CUSTOMER_DB data;
    class ADMIN,ORDER_AUTO,REFUND_FLOW,REVIEW_TASK,REPORTS admin;
Main Flow Summary
Flow                                What happens
Product browsing                    The Store Front retrieves products through StoreProductController.
Checkout                            The customer submits cart and contact details; StoreOrderController processes the order.
Order tracking                      The customer provides the order number and email to look up the order.
Cancellation                        An eligible order can be cancelled; the order automation restores product stock.
Refund request                      A refund request starts the record-triggered Flow, which creates a review Task.
Admin operations                    The Admin Dashboard uses Apex controllers to manage orders, products, inventory, customers, and reports.
Tech Stack
Salesforce Platform: Developer Edition, Custom Objects, SOQL
Backend: Apex, Apex Trigger and Handler
Frontend: Lightning Web Components (LWC), JavaScript, HTML, CSS
Automation: Record-Triggered Flow
Security and Access: Permission Set, Salesforce sharing and access controls
Development Tools: Salesforce CLI, Visual Studio Code
Version Control and CI/CD: Git, GitHub, GitHub Actions
Data Model
Object                  Purpose                 Relationship
Customer__c           Stores customer         Related to customer information.            orders.
Store_Product__c      Stores product          Referenced by order catalogue and inventory items. information.
Store_Order__c        Stores customer order   Lookup to information and status. Customer__c.
Store_Order_Item__c   Stores the products and Master-detail to quantities belonging to Store_Order__c; an order.               lookup to Store_Product__c.
Setup
Authenticate your Salesforce org with Salesforce CLI.
Deploy the project metadata:
sf project deploy start --source-dir force-app --target-org <alias>
Assign the administrator permission set:
sf org assign permset --name Ecommerce_Admin --target-org <alias>
Open the Store Front and Admin Dashboard tabs in Salesforce.
Add or review products from the Admin Dashboard.
Replace <alias> with your Salesforce org alias.
CI/CD
The GitHub Actions workflow runs when changes are pushed to the main branch. It authenticates to the Salesforce org using the SF_AUTH_URL GitHub Actions secret, runs the configured Apex test suite, and deploys the force-app source.
The latest local full Apex test run completed successfully with 41 tests passed and 0 failures. GitHub Actions run #17 for commit a2a3d89 also completed successfully.
Scope and Future Improvements
The Store Front is also configured to run as a public Experience Cloud site with guest access limited to the required store Apex classes.
The Admin Dashboard is intended for internal administration.
The Experience Cloud site configuration is stored in the Salesforce org and is not included in this repository.
Possible future improvements: - Payment gateway integration. - Email notifications for order updates. - Stronger order-tracking security and customer verification. - Separate customer and administrator authentication experiences.
