public with sharing class InventoryController {
    @AuraEnabled(cacheable=true)
    public static List<Store_Product__c> getInventory() {
        return [
            SELECT Id, Name, Brand__c, Gender__c, Color__c, MRP__c,
                   Price__c, Stock_Quantity__c, Active__c
            FROM Store_Product__c
            ORDER BY Name
            LIMIT 200
        ];
    }
}
