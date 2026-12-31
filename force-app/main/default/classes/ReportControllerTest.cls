@IsTest
private class ReportControllerTest {
    @IsTest
    static void returnsSummary() {
        Store_Product__c p = new Store_Product__c(Name = 'Book', SKU__c = 'REP-001', Category__c = 'Books', Price__c = 100, Stock_Quantity__c = 5);
        insert p;
        Store_Order__c o = new Store_Order__c(Customer_Name__c = 'T', Customer_Email__c = 't@example.com', Order_Status__c = 'Pending', Total_Amount__c = 100);
        insert o;
        insert new Store_Order_Item__c(Order__c = o.Id, Product__c = p.Id, Quantity__c = 1, Unit_Price__c = 100, Line_Total__c = 100);

        Map<String, List<AggregateResult>> report = ReportController.getReport();

        Assert.areEqual(1, report.get('status').size());
        Assert.areEqual(100, (Decimal) report.get('category')[0].get('amt'));
    }
}
