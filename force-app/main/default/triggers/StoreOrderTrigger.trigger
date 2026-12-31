trigger StoreOrderTrigger on Store_Order__c (before insert, before update) {
    StoreOrderTriggerHandler.validate(Trigger.new, Trigger.oldMap);
}
