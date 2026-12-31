@IsTest
private class InventoryControllerTest {
    @IsTest
    static void returnsProducts() {
        insert new Store_Product__c(Name = 'Test Item', SKU__c = 'INV-001', Category__c = 'Books', Price__c = 100, Stock_Quantity__c = 5);
        Assert.areEqual(1, InventoryController.getInventory().size());
    }

    @IsTest
    static void incompleteProductIsRejected() {
        Database.SaveResult result = Database.insert(new Store_Product__c(Name = 'Empty Item'), false);
        Assert.isFalse(result.isSuccess());
    }
}
