/* The Book Shop sample data. Every output table and diagram on the site is computed from it. */
(() => {
  const customers = [['0001', 'Asha', 'Vadodara'], ['0002', 'Ravi', 'Chennai'], ['0003', 'Meena', 'Mumbai']]
    .map(([id, name, city]) => ({ id, name, city }));
  const orders = [
    ['001001', '0001', 'ABAP Basics', 3, 300, 'N'], ['001002', '0002', 'CDS Made Easy', 2, 310, 'S'],
    ['001003', '0001', 'SQL Guide', 3, 299, 'S'], ['001004', '0003', 'HANA Story', 1, 350, 'N'],
    ['001005', '0002', 'ABAP Advanced', 1, 200, 'C'], ['001006', '0003', 'Fiori Design', 3, 360, 'N']
  ].map(([id, cust, title, qty, price, status]) => ({ id, cust, title, qty, price, status, date: '20261230' }));
  const money = n => n.toFixed(2);
  const statusText = { N: 'New', S: 'Shipped', C: 'Cancelled' };
  AV.shop = {
    customers, orders, money, statusText,
    customer: id => customers.find(c => c.id === id),
    amount: o => o.qty * o.price,
    active: () => orders.filter(o => o.status !== 'C')
  };
})();
