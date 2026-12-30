@IsTest
private class StoreProductControllerTest {

    @TestSetup
    static void setupData() {
        insert new List<Store_Product__c>{
            new Store_Product__c(
                Name = 'Wireless Mouse',
                SKU__c = 'MOUSE-001',
                Category__c = 'Electronics',
                Price__c = 799,
                Stock_Quantity__c = 20,
                Active__c = true
            ),
            new Store_Product__c(
                Name = 'Running Shoes',
                SKU__c = 'SHOE-001',
                Category__c = 'Fashion',
                Price__c = 1999,
                Stock_Quantity__c = 10,
                Active__c = true
            ),
            new Store_Product__c(
                Name = 'Inactive Product',
                SKU__c = 'INACTIVE-001',
                Category__c = 'Electronics',
                Price__c = 500,
                Stock_Quantity__c = 5,
                Active__c = false
            )
        };
    }

    @IsTest
    static void testGetAllProducts() {
        Test.startTest();
        List<Store_Product__c> results =
            StoreProductController.getProducts('', '');
        Test.stopTest();

        System.assertEquals(2, results.size());
    }

    @IsTest
    static void testSearchProduct() {
        Test.startTest();
        List<Store_Product__c> results =
            StoreProductController.getProducts('Mouse', '');
        Test.stopTest();

        System.assertEquals(1, results.size());
        System.assertEquals('Wireless Mouse', results[0].Name);
    }

    @IsTest
    static void testCategoryFilter() {
        Test.startTest();
        List<Store_Product__c> results =
            StoreProductController.getProducts('', 'Fashion');
        Test.stopTest();

        System.assertEquals(1, results.size());
        System.assertEquals('Fashion', results[0].Category__c);
    }
}
