public with sharing class ReportController {
    @AuraEnabled
    public static Map<String, List<AggregateResult>> getReport() {
        return new Map<String, List<AggregateResult>>{
            'status' => [SELECT Order_Status__c grp, COUNT(Id) amt FROM Store_Order__c GROUP BY Order_Status__c],
            'category' => [SELECT Product__r.Category__c grp, SUM(Line_Total__c) amt FROM Store_Order_Item__c
                WHERE Order__r.Order_Status__c NOT IN ('Cancelled', 'Refunded') GROUP BY Product__r.Category__c]
        };
    }
}
