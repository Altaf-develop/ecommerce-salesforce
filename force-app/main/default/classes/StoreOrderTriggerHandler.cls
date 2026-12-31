public with sharing class StoreOrderTriggerHandler {
    public static void validate(List<Store_Order__c> orders, Map<Id, SObject> oldMap) {
        for (Store_Order__c ord : orders) {
            if (ord.Total_Amount__c < 0) {
                ord.addError('Total amount cannot be negative.');
            }
            if (oldMap != null) {
                Store_Order__c oldOrder = (Store_Order__c) oldMap.get(ord.Id);
                if (oldOrder.Order_Status__c == 'Cancelled' && ord.Order_Status__c != 'Cancelled') {
                    ord.addError('A cancelled order cannot be reopened.');
                }
            }
        }
    }
}
