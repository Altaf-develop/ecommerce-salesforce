public without sharing class StoreProductController {

    @AuraEnabled(cacheable=true)
    public static List<Store_Product__c> getProducts(
        String searchKey,
        String category
    ) {
        String searchTerm = '%' + (searchKey == null ? '' : searchKey.trim()) + '%';

        if (String.isBlank(category)) {
            return [
                SELECT Id, Name, SKU__c, Category__c, Brand__c, Gender__c,
                       Color__c, MRP__c, Price__c,
                       Stock_Quantity__c, Description__c, Image_URL__c
                FROM Store_Product__c
                WHERE Active__c = true
                AND Name LIKE :searchTerm
                WITH SYSTEM_MODE ORDER BY Name
                LIMIT 500
            ];
        }

        return [
            SELECT Id, Name, SKU__c, Category__c, Brand__c, Gender__c,
                   Color__c, MRP__c, Price__c,
                   Stock_Quantity__c, Description__c, Image_URL__c
            FROM Store_Product__c
            WHERE Active__c = true
            AND Name LIKE :searchTerm
            AND Category__c = :category
            WITH SYSTEM_MODE ORDER BY Name
            LIMIT 500
        ];
    }
}
