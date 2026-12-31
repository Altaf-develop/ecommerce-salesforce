@IsTest
private class StoreDashboardControllerTest {

    @TestSetup
    static void setupData() {

        insert new List<Store_Product__c>{
            new Store_Product__c(
                Name = 'Test Mouse',
                SKU__c = 'DASH-MOUSE-01',
                Category__c = 'Electronics',
                Price__c = 500,
                Stock_Quantity__c = 3,
                Active__c = true
            ),
            new Store_Product__c(
                Name = 'Test Keyboard',
                SKU__c = 'DASH-KEY-01',
                Category__c = 'Electronics',
                Price__c = 1000,
                Stock_Quantity__c = 20,
                Active__c = true
            )
        };

        insert new Store_Order__c(
            Customer_Name__c = 'Test Customer',
            Customer_Email__c = 'test@example.com',
            Order_Date__c = Date.today(),
            Total_Amount__c = 1500,
            Order_Status__c = 'Pending'
        );
    }

    @IsTest
    static void testDashboardStats() {

        Test.startTest();

        Map<String, Decimal> stats =
            StoreDashboardController.getDashboardStats();

        Test.stopTest();

        System.assertEquals(2, stats.get('totalProducts'));
        System.assertEquals(1, stats.get('totalOrders'));
        System.assertEquals(1500, stats.get('totalSales'));
        System.assertEquals(1, stats.get('pendingOrders'));
        System.assertEquals(1, stats.get('lowStockProducts'));
    }

    @IsTest
    static void testRecentOrders() {

        Test.startTest();

        List<Store_Order__c> orders =
            StoreDashboardController.getRecentOrders();

        Test.stopTest();

        System.assertEquals(1, orders.size());
        System.assertEquals(
            'Test Customer',
            orders[0].Customer_Name__c
        );
    }

    @IsTest
    static void testAdvanceStatus() {
        Store_Order__c ord = [SELECT Id FROM Store_Order__c LIMIT 1];
        Assert.areEqual('Confirmed', StoreDashboardController.advanceOrderStatus(ord.Id));
    }

    @IsTest
    static void testCancelledHasNoNextStep() {
        Store_Order__c ord = [SELECT Id FROM Store_Order__c LIMIT 1];
        ord.Order_Status__c = 'Cancelled';
        update ord;
        try {
            StoreDashboardController.advanceOrderStatus(ord.Id);
            Assert.fail('Expected an exception.');
        } catch (AuraHandledException ex) {
            Assert.isTrue(true);
        }
    }

    @IsTest
    static void testRefundedOrderLeavesSales() {
        Store_Order__c ord = [SELECT Id FROM Store_Order__c LIMIT 1];
        ord.Order_Status__c = 'Refund Requested';
        update ord;
        Assert.areEqual('Refunded', StoreDashboardController.advanceOrderStatus(ord.Id));
        Assert.areEqual(0, StoreDashboardController.getDashboardStats().get('totalSales'));
    }
}
