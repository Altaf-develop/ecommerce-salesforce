
public with sharing class StoreOrderController {

    @AuraEnabled
    public static Id placeOrder(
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
                throw new AuraHandledException('Quantity must be greater than zero.');
            }

            Integer existingQty = quantities.containsKey(productId)
                ? quantities.get(productId) : 0;

            quantities.put(productId, existingQty + qty);
        }

        List<Store_Product__c> products = [
            SELECT Id, Name, Price__c, Stock_Quantity__c, Active__c
            FROM Store_Product__c
            WHERE Id IN :quantities.keySet()
            FOR UPDATE
        ];

        if (products.size() != quantities.size()) {
            throw new AuraHandledException('One or more products were not found.');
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
                    'Product unavailable or insufficient stock: ' + product.Name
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

        insert orderRecord;

        for (Store_Order_Item__c item : orderItems) {
            item.Order__c = orderRecord.Id;
        }

        insert orderItems;
        update products;

        return orderRecord.Id;
    }
}
