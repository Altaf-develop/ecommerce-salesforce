
public without sharing class StoreOrderController {

    @AuraEnabled
    public static String placeOrder(
        String customerName,
        String customerEmail,
        String cartItemsJson
    ) {
        if (String.isBlank(customerName) ||
            String.isBlank(customerEmail) ||
            String.isBlank(cartItemsJson)) {
            throw new AuraHandledException(
                'Please provide customer and product details.'
            );
        }

        List<Object> rawItems;

        try {
            rawItems = (List<Object>) JSON.deserializeUntyped(cartItemsJson);
        } catch (Exception ex) {
            throw new AuraHandledException('Invalid cart data.');
        }

        if (rawItems == null || rawItems.isEmpty()) {
            throw new AuraHandledException('Shopping cart is empty.');
        }

        Map<Id, Integer> quantities = new Map<Id, Integer>();

        for (Object rawItem : rawItems) {
            Map<String, Object> item = (Map<String, Object>) rawItem;

            if (item.get('productId') == null ||
                item.get('quantity') == null) {
                throw new AuraHandledException('Invalid product or quantity.');
            }

            Id productId;
            Integer qty;

            try {
                productId = (Id) String.valueOf(item.get('productId'));
                qty = Integer.valueOf(String.valueOf(item.get('quantity')));
            } catch (Exception ex) {
                throw new AuraHandledException('Invalid product or quantity.');
            }

            if (qty <= 0) {
                throw new AuraHandledException(
                    'Quantity must be greater than zero.'
                );
            }

            Integer existingQty = quantities.containsKey(productId)
                ? quantities.get(productId) : 0;

            quantities.put(productId, existingQty + qty);
        }

        List<Store_Product__c> products = [
            SELECT Id, Name, Price__c, Stock_Quantity__c, Active__c
            FROM Store_Product__c
            WHERE Id IN :quantities.keySet()
            WITH SYSTEM_MODE FOR UPDATE
        ];

        if (products.size() != quantities.size()) {
            throw new AuraHandledException(
                'One or more products were not found.'
            );
        }

        Decimal total = 0;
        List<Store_Order_Item__c> orderItems =
            new List<Store_Order_Item__c>();

        for (Store_Product__c product : products) {
            Integer qty = quantities.get(product.Id);

            if (product.Active__c != true ||
                product.Stock_Quantity__c == null ||
                product.Stock_Quantity__c < qty ||
                product.Price__c == null) {
                throw new AuraHandledException(
                    'Product unavailable or insufficient stock: ' +
                    product.Name
                );
            }

            Decimal lineTotal = product.Price__c * qty;
            total += lineTotal;

            orderItems.add(new Store_Order_Item__c(
                Product__c = product.Id,
                Quantity__c = qty,
                Unit_Price__c = product.Price__c,
                Line_Total__c = lineTotal
            ));

            product.Stock_Quantity__c -= qty;
        }

        Store_Order__c orderRecord = new Store_Order__c(
            Customer_Name__c = customerName.trim(),
            Customer_Email__c = customerEmail.trim(),
            Order_Date__c = Date.today(),
            Total_Amount__c = total,
            Order_Status__c = 'Pending'
        );

        List<Customer__c> matches = [
            SELECT Id FROM Customer__c
            WHERE Email__c = :customerEmail.trim()
            WITH SYSTEM_MODE LIMIT 1
        ];
        Customer__c customer;

        if (matches.isEmpty()) {
            customer = new Customer__c(
                Name = customerName.trim(),
                Email__c = customerEmail.trim()
            );
            insert as system customer;
        } else {
            customer = matches[0];
        }

        orderRecord.Customer__c = customer.Id;
        insert as system orderRecord;

        for (Store_Order_Item__c item : orderItems) {
            item.Order__c = orderRecord.Id;
        }

        insert as system orderItems;
        update as system products;

        Store_Order__c savedOrder = [
            SELECT Name
            FROM Store_Order__c
            WHERE Id = :orderRecord.Id
            WITH SYSTEM_MODE LIMIT 1
        ];

        return savedOrder.Name;
    }

    @AuraEnabled
    public static Store_Order__c trackOrder(
        String orderNumber,
        String customerEmail
    ) {
        if (String.isBlank(orderNumber) ||
            String.isBlank(customerEmail)) {
            throw new AuraHandledException(
                'Please enter Order Number and Email.'
            );
        }

        List<Store_Order__c> orders = [
            SELECT Name, Customer_Name__c, Order_Date__c,
                   Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            WHERE Name = :orderNumber.trim()
            AND Customer_Email__c = :customerEmail.trim()
            WITH SYSTEM_MODE LIMIT 1
        ];

        if (orders.isEmpty()) {
            throw new AuraHandledException(
                'Order not found. Please check your Order Number and Email.'
            );
        }

        return orders[0];
    }

    @AuraEnabled
    public static Store_Order__c cancelOrder(
        String orderNumber,
        String customerEmail
    ) {
        if (String.isBlank(orderNumber) ||
            String.isBlank(customerEmail)) {
            throw new AuraHandledException(
                'Please enter Order Number and Email.'
            );
        }

        List<Store_Order__c> orders = [
            SELECT Id, Name, Order_Status__c
            FROM Store_Order__c
            WHERE Name = :orderNumber.trim()
            AND Customer_Email__c = :customerEmail.trim()
            WITH SYSTEM_MODE LIMIT 1
            FOR UPDATE
        ];

        if (orders.isEmpty()) {
            throw new AuraHandledException('Order not found.');
        }

        Store_Order__c orderRecord = orders[0];

        if (orderRecord.Order_Status__c != 'Pending') {
            throw new AuraHandledException(
                'Only Pending orders can be cancelled.'
            );
        }

        List<Store_Order_Item__c> orderItems = [
            SELECT Product__c, Quantity__c
            FROM Store_Order_Item__c
            WHERE Order__c = :orderRecord.Id
        WITH SYSTEM_MODE ];

        Map<Id, Decimal> restoreQuantities = new Map<Id, Decimal>();

        for (Store_Order_Item__c item : orderItems) {
            if (item.Product__c != null &&
                item.Quantity__c != null) {

                Decimal existingQty =
                    restoreQuantities.containsKey(item.Product__c)
                    ? restoreQuantities.get(item.Product__c) : 0;

                restoreQuantities.put(
                    item.Product__c,
                    existingQty + item.Quantity__c
                );
            }
        }

        if (!restoreQuantities.isEmpty()) {
            List<Store_Product__c> products = [
                SELECT Id, Stock_Quantity__c
                FROM Store_Product__c
                WHERE Id IN :restoreQuantities.keySet()
                WITH SYSTEM_MODE FOR UPDATE
            ];

            for (Store_Product__c product : products) {
                Decimal currentStock = product.Stock_Quantity__c == null
                    ? 0 : product.Stock_Quantity__c;

                product.Stock_Quantity__c =
                    currentStock + restoreQuantities.get(product.Id);
            }

            update as system products;
        }

        orderRecord.Order_Status__c = 'Cancelled';
        update as system orderRecord;

        return [
            SELECT Name, Customer_Name__c, Order_Date__c,
                   Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            WHERE Id = :orderRecord.Id
        WITH SYSTEM_MODE ];
    }

    @AuraEnabled
    public static Store_Order__c requestRefund(String orderNumber, String customerEmail) {
        Store_Order__c found = trackOrder(orderNumber, customerEmail);
        Store_Order__c orderRecord = [
            SELECT Name, Customer_Name__c, Order_Date__c, Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            WHERE Id = :found.Id
            WITH SYSTEM_MODE FOR UPDATE
        ];
        if (orderRecord.Order_Status__c != 'Delivered') {
            throw new AuraHandledException('Refund can be requested only for Delivered orders.');
        }
        orderRecord.Order_Status__c = 'Refund Requested';
        update as system orderRecord;
        return orderRecord;
    }
}
