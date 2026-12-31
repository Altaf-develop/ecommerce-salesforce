@IsTest
private class CustomerControllerTest {

    @IsTest
    static void testCreateCustomer() {
        Test.startTest();

        Customer__c customer = CustomerController.saveCustomer(
            null,
            'Altaf Mansuri',
            'altaf@example.com',
            '9876543210'
        );

        Test.stopTest();

        System.assertNotEquals(null, customer.Id);

        Customer__c savedCustomer = [
            SELECT Name, Email__c, Phone__c
            FROM Customer__c
            WHERE Id = :customer.Id
        ];

        System.assertEquals('Altaf Mansuri', savedCustomer.Name);
        System.assertEquals('altaf@example.com', savedCustomer.Email__c);
        System.assertEquals('9876543210', savedCustomer.Phone__c);
    }

    @IsTest
    static void testUpdateCustomer() {
        Customer__c customer = new Customer__c(
            Name = 'Old Customer',
            Email__c = 'old@example.com',
            Phone__c = '1111111111'
        );
        insert customer;

        Test.startTest();

        CustomerController.saveCustomer(
            customer.Id,
            'Updated Customer',
            'updated@example.com',
            '2222222222'
        );

        Test.stopTest();

        Customer__c updatedCustomer = [
            SELECT Name, Email__c, Phone__c
            FROM Customer__c
            WHERE Id = :customer.Id
        ];

        System.assertEquals('Updated Customer', updatedCustomer.Name);
        System.assertEquals('updated@example.com', updatedCustomer.Email__c);
    }

    @IsTest
    static void testGetCustomers() {
        insert new Customer__c(
            Name = 'Test Customer',
            Email__c = 'test@example.com',
            Phone__c = '1234567890'
        );

        Test.startTest();
        List<Customer__c> customers = CustomerController.getCustomers();
        Test.stopTest();

        System.assertEquals(1, customers.size());
    }

    @IsTest
    static void testDeleteCustomer() {
        Customer__c customer = new Customer__c(
            Name = 'Delete Customer',
            Email__c = 'delete@example.com'
        );
        insert customer;

        Test.startTest();
        CustomerController.deleteCustomer(customer.Id);
        Test.stopTest();

        System.assertEquals(
            0,
            [SELECT COUNT() FROM Customer__c WHERE Id = :customer.Id]
        );
    }
}