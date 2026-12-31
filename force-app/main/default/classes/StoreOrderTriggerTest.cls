@IsTest
private class StoreOrderTriggerTest {
    private static Store_Order__c newOrder(String status, Decimal total) {
        return new Store_Order__c(
            Customer_Name__c = 'Test', Customer_Email__c = 'test@example.com',
            Order_Date__c = Date.today(), Order_Status__c = status, Total_Amount__c = total
        );
    }

    @IsTest
    static void cancelledOrdersCannotReopenInBulk() {
        List<Store_Order__c> orders = new List<Store_Order__c>();
        for (Integer i = 0; i < 200; i++) {
            orders.add(newOrder('Cancelled', 100));
        }
        insert orders;
        for (Store_Order__c ord : orders) {
            ord.Order_Status__c = 'Pending';
        }
        for (Database.SaveResult result : Database.update(orders, false)) {
            Assert.isFalse(result.isSuccess());
        }
    }

    @IsTest
    static void negativeTotalIsRejected() {
        Database.SaveResult result = Database.insert(newOrder('Pending', -1), false);
        Assert.isFalse(result.isSuccess());
    }

    @IsTest
    static void pendingOrderCanBeUpdated() {
        Store_Order__c ord = newOrder('Pending', 100);
        insert ord;
        ord.Order_Status__c = 'Confirmed';
        Assert.isTrue(Database.update(ord, false).isSuccess());
    }
}
