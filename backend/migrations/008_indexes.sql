create index ledger_page on ledger_entries(shop_id,customer_id,occurred_at desc,id desc);
create index credit_due on ledger_entries(shop_id,due_date) where type='CREDIT';
create index customers_page on customers(shop_id,created_at desc,id desc) where archived_at is null;
create index active_shops on shop_members(user_id,shop_id) where active;
create index reminder_queue on reminders(shop_id,status,created_at);
create index allocations_credit on payment_allocations(credit_id);
