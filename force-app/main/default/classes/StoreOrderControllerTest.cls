
@IsTest
private class StoreOrderControllerTest {

    private static String createTestOrder() {
        Store_Product__c product = new Store_Product__c(
            Name = 'Test Keyboard',
            SKU__c = 'KEY-001',
            Category__c = 'Electronics',
            Price__c = 1000,
            Stock_Quantity__c = 10,
            Active__c = true
        );
        insert product;

        String cartJson = JSON.serialize(
            new List<Object>{
                new Map<String, Object>{
                    'productId' => product.Id,
                    'quantity' => 2
                }
            }
        );

        return StoreOrderController.placeOrder(
            'Altaf',
            'altaf@example.com',
            cartJson
        );
    }

    @IsTest
    static void testPlaceOrder() {
        String orderNumber = createTestOrder();

        Store_Order__c savedOrder = [
            SELECT Id, Name, Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            WHERE Name = :orderNumber
        ];

        Store_Product__c updatedProduct = [
            SELECT Stock_Quantity__c
            FROM Store_Product__c
            WHERE SKU__c = 'KEY-001'
            LIMIT 1
        ];

        System.assertEquals(orderNumber, savedOrder.Name);
        System.assertEquals(2000, savedOrder.Total_Amount__c);
        System.assertEquals('Pending', savedOrder.Order_Status__c);
        System.assertEquals(8, updatedProduct.Stock_Quantity__c);

        System.assertEquals(
            1,
            [SELECT COUNT()
             FROM Store_Order_Item__c
             WHERE Order__c = :savedOrder.Id]
        );
    }

    @IsTest
    static void testRejectInvalidOrder() {
        try {
            StoreOrderController.placeOrder('', '', '');
            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }
    }

    @IsTest
    static void testTrackOrder() {
        String orderNumber = createTestOrder();

        Test.startTest();

        Store_Order__c trackedOrder = StoreOrderController.trackOrder(
            orderNumber,
            'altaf@example.com'
        );

        Test.stopTest();

        System.assertEquals(orderNumber, trackedOrder.Name);
        System.assertEquals('Pending', trackedOrder.Order_Status__c);
        System.assertEquals('Altaf', trackedOrder.Customer_Name__c);
    }

    @IsTest
    static void testTrackOrderWrongEmail() {
        String orderNumber = createTestOrder();

        try {
            StoreOrderController.trackOrder(
                orderNumber,
                'wrong@example.com'
            );

            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }
    }

    @IsTest
    static void testCancelOrder() {
        String orderNumber = createTestOrder();

        Test.startTest();

        Store_Order__c cancelledOrder =
            StoreOrderController.cancelOrder(
                orderNumber,
                'altaf@example.com'
            );

        Test.stopTest();

        Store_Product__c updatedProduct = [
            SELECT Stock_Quantity__c
            FROM Store_Product__c
            WHERE SKU__c = 'KEY-001'
            LIMIT 1
        ];

        System.assertEquals('Cancelled', cancelledOrder.Order_Status__c);
        System.assertEquals(10, updatedProduct.Stock_Quantity__c);
    }

    @IsTest
    static void testCancelOrderWrongEmail() {
        String orderNumber = createTestOrder();

        try {
            StoreOrderController.cancelOrder(
                orderNumber,
                'wrong@example.com'
            );

            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }
    }

    @IsTest
    static void testCancelNonPendingOrder() {
        String orderNumber = createTestOrder();

        Store_Order__c orderRecord = [
            SELECT Id, Order_Status__c
            FROM Store_Order__c
            WHERE Name = :orderNumber
        ];

        orderRecord.Order_Status__c = 'Confirmed';
        update orderRecord;

        try {
            StoreOrderController.cancelOrder(
                orderNumber,
                'altaf@example.com'
            );

            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }

        Store_Product__c updatedProduct = [
            SELECT Stock_Quantity__c
            FROM Store_Product__c
            WHERE SKU__c = 'KEY-001'
            LIMIT 1
        ];

        System.assertEquals(8, updatedProduct.Stock_Quantity__c);
    }

    @IsTest
    static void testOrderLinksCustomer() {
        String orderNumber = createTestOrder();

        Store_Order__c savedOrder = [
            SELECT Customer__r.Email__c
            FROM Store_Order__c
            WHERE Name = :orderNumber
        ];

        System.assertEquals('altaf@example.com', savedOrder.Customer__r.Email__c);
    }

    @IsTest
    static void testRefundForDeliveredOrder() {
        String orderNumber = createTestOrder();
        Store_Order__c ord = [SELECT Id FROM Store_Order__c WHERE Name = :orderNumber];
        ord.Order_Status__c = 'Delivered';
        update ord;

        Store_Order__c result = StoreOrderController.requestRefund(orderNumber, 'altaf@example.com');

        System.assertEquals('Refund Requested', result.Order_Status__c);
    }

    @IsTest
    static void testRefundRejectedForPendingOrder() {
        String orderNumber = createTestOrder();
        try {
            StoreOrderController.requestRefund(orderNumber, 'altaf@example.com');
            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }
    }
}
