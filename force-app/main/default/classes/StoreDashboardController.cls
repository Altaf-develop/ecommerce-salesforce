public with sharing class StoreDashboardController {

    @AuraEnabled(cacheable=true)
    public static Map<String, Decimal> getDashboardStats() {

        Map<String, Decimal> stats = new Map<String, Decimal>();

        stats.put('totalProducts', [
            SELECT COUNT()
            FROM Store_Product__c
            WHERE Active__c = true
        ]);

        stats.put('totalOrders', [
            SELECT COUNT()
            FROM Store_Order__c
        ]);

        AggregateResult[] salesResult = [
            SELECT SUM(Total_Amount__c) totalSales
            FROM Store_Order__c
            WHERE Order_Status__c NOT IN ('Cancelled', 'Refunded')
        ];

        Decimal totalSales = (Decimal) salesResult[0].get('totalSales');

        stats.put(
            'totalSales',
            totalSales == null ? 0 : totalSales
        );

        stats.put('pendingOrders', [
            SELECT COUNT()
            FROM Store_Order__c
            WHERE Order_Status__c = 'Pending'
        ]);

        stats.put('lowStockProducts', [
            SELECT COUNT()
            FROM Store_Product__c
            WHERE Active__c = true
            AND Stock_Quantity__c <= 5
        ]);

        return stats;
    }  
        @AuraEnabled(cacheable=true)
    public static List<Store_Order__c> getRecentOrders() {

        return [
            SELECT Id, Name, Customer_Name__c,
                   Order_Date__c, Total_Amount__c, Order_Status__c
            FROM Store_Order__c
            ORDER BY CreatedDate DESC
            LIMIT 5
        ];
    }

    @AuraEnabled
    public static String advanceOrderStatus(Id orderId) {
        Map<String, String> nextStatus = new Map<String, String>{
            'Pending' => 'Confirmed',
            'Confirmed' => 'Shipped',
            'Shipped' => 'Delivered',
            'Refund Requested' => 'Refunded'
        };
        Store_Order__c ord = [
            SELECT Order_Status__c FROM Store_Order__c
            WHERE Id = :orderId
            FOR UPDATE
        ];
        if (!nextStatus.containsKey(ord.Order_Status__c)) {
            throw new AuraHandledException('This order has no next step.');
        }
        ord.Order_Status__c = nextStatus.get(ord.Order_Status__c);
        update ord;
        return ord.Order_Status__c;
    }
}
