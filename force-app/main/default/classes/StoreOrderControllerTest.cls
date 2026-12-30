
@IsTest
private class StoreOrderControllerTest {

    @IsTest
    static void testPlaceOrder() {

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

        Test.startTest();

        Id orderId = StoreOrderController.placeOrder(
            'Altaf',
            'altaf@example.com',
            cartJson
        );

        Test.stopTest();

        Store_Order__c savedOrder = [
            SELECT Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            WHERE Id = :orderId
        ];

        Store_Product__c updatedProduct = [
            SELECT Stock_Quantity__c
            FROM Store_Product__c
            WHERE Id = :product.Id
        ];

        System.assertEquals(2000, savedOrder.Total_Amount__c);
        System.assertEquals('Pending', savedOrder.Order_Status__c);
        System.assertEquals(8, updatedProduct.Stock_Quantity__c);

        System.assertEquals(
            1,
            [SELECT COUNT() FROM Store_Order_Item__c WHERE Order__c = :orderId]
        );
    }

    @IsTest
    static void testRejectInvalidOrder() {

        Test.startTest();

        try {
            StoreOrderController.placeOrder('', '', '');
            System.assert(false, 'Expected an exception.');
        } catch (AuraHandledException ex) {
            System.assert(true);
        }

        Test.stopTest();
    }
}
