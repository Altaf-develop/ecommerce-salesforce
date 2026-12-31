public with sharing class CustomerController {

    @AuraEnabled(cacheable=true)
    public static List<Customer__c> getCustomers() {
        return [
            SELECT Id, Name, Email__c, Phone__c,
                (SELECT Id, Name, Order_Date__c,
                        Order_Status__c, Total_Amount__c
                 FROM Store_Orders__r
                 ORDER BY CreatedDate DESC)
            FROM Customer__c
            ORDER BY CreatedDate DESC
        ];
    }

    @AuraEnabled
    public static Customer__c saveCustomer(
        Id customerId,
        String customerName,
        String email,
        String phone
    ) {
        if (String.isBlank(customerName) ||
            String.isBlank(email)) {
            throw new AuraHandledException(
                'Customer name and email are required.'
            );
        }

        Customer__c customer;

        if (customerId == null) {
            customer = new Customer__c();
        } else {
            customer = [
                SELECT Id
                FROM Customer__c
                WHERE Id = :customerId
                LIMIT 1
            ];
        }

        customer.Name = customerName.trim();
        customer.Email__c = email.trim();
        customer.Phone__c = phone;

        upsert customer;

        return customer;
    }

    @AuraEnabled
    public static void deleteCustomer(Id customerId) {
        if (customerId == null) {
            throw new AuraHandledException(
                'Customer ID is required.'
            );
        }

        Customer__c customer = [
            SELECT Id
            FROM Customer__c
            WHERE Id = :customerId
            LIMIT 1
        ];

        delete customer;
    }
}