public with sharing class InventoryController {
    @AuraEnabled(cacheable=true)
    public static List<Store_Product__c> getInventory() {
        return [
            SELECT Id, Name, Price__c, Stock_Quantity__c, Active__c
            FROM Store_Product__c
            ORDER BY Name
            LIMIT 200
        ];
    }
}
