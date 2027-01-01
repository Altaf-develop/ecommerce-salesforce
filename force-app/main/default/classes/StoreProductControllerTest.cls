@IsTest
private class StoreProductControllerTest {

    @TestSetup
    static void setupData() {
        insert new List<Store_Product__c>{
            new Store_Product__c(
                Name = 'Wireless Mouse',
                SKU__c = 'MOUSE-001',
                Category__c = 'Electronics',
                Brand__c = 'Nova Foundry',
                Color__c = 'Graphite',
                MRP__c = 999,
                Price__c = 799,
                Stock_Quantity__c = 20,
                Active__c = true
            ),
            new Store_Product__c(
                Name = 'Running Shoes',
                SKU__c = 'SHOE-001',
                Category__c = 'Fashion',
                Brand__c = 'Aster Lane',
                Gender__c = 'Unisex',
                Color__c = 'Indigo',
                MRP__c = 2499,
                Price__c = 1999,
                Stock_Quantity__c = 10,
                Active__c = true
            ),
            new Store_Product__c(
                Name = 'Inactive Product',
                SKU__c = 'INACTIVE-001',
                Category__c = 'Electronics',
                MRP__c = 600,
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
        Store_Product__c mouseResult;
        for (Store_Product__c product : results) {
            if (product.SKU__c == 'MOUSE-001') {
                mouseResult = product;
                break;
            }
        }
        System.assertNotEquals(null, mouseResult);
        System.assertEquals('Nova Foundry', mouseResult.Brand__c);
        System.assertEquals(999, mouseResult.MRP__c);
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
        System.assertEquals('Unisex', results[0].Gender__c);
        System.assertEquals('Indigo', results[0].Color__c);
    }

    @IsTest
    static void testMRPCannotBeBelowSellingPrice() {
        Store_Product__c invalidProduct = new Store_Product__c(
            Name = 'Invalid MRP Product',
            SKU__c = 'TEST-MRP-LOW',
            Category__c = 'Home',
            MRP__c = 99,
            Price__c = 100,
            Stock_Quantity__c = 1,
            Active__c = true
        );

        Database.SaveResult result = Database.insert(invalidProduct, false);
        System.assertEquals(false, result.isSuccess());
        System.assertEquals(
            StatusCode.FIELD_CUSTOM_VALIDATION_EXCEPTION,
            result.getErrors()[0].getStatusCode()
        );
    }

    @IsTest
    static void testMRPEqualToSellingPriceIsAllowed() {
        Store_Product__c validProduct = new Store_Product__c(
            Name = 'Valid MRP Product',
            SKU__c = 'TEST-MRP-EQUAL',
            Category__c = 'Home',
            MRP__c = 100,
            Price__c = 100,
            Stock_Quantity__c = 1,
            Active__c = true
        );

        insert validProduct;
        System.assertNotEquals(null, validProduct.Id);
    }

    @IsTest
    static void testBlankMRPIsAllowed() {
        Store_Product__c validProduct = new Store_Product__c(
            Name = 'Product Without MRP',
            SKU__c = 'TEST-MRP-BLANK',
            Category__c = 'Home',
            Price__c = 100,
            Stock_Quantity__c = 1,
            Active__c = true
        );

        insert validProduct;
        System.assertNotEquals(null, validProduct.Id);
    }
}
