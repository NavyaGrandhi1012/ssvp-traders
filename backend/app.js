const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect DB
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser:true, useUnifiedTopology:true })
  .then(()=> console.log('DB connected'))
  .catch(e=> console.error('DB error', e));

// Schemas

// Trader – only one fixed login
const TraderSchema = new mongoose.Schema({
  name: String,
  phone: String,
  gstNumber: String,
  address: String
});
const Trader = mongoose.model('Trader', TraderSchema);

// Item catalog – fixed rates (set by trader)
const ItemSchema = new mongoose.Schema({
  category: String,
  name: String,
  rate: Number  // fixed price per unit
});
const Item = mongoose.model('Item', ItemSchema);

// Customer (shop)
const CustomerSchema = new mongoose.Schema({
  name: String,
  phone: { type: String, unique: true },
  address: String,
  pendingAmount: { type: Number, default: 0 }
});
const Customer = mongoose.model('Customer', CustomerSchema);

// Order from customer
const OrderSchema = new mongoose.Schema({
  traderId: mongoose.Types.ObjectId,
  customerId: mongoose.Types.ObjectId,
  items: [ { itemId: mongoose.Types.ObjectId, name: String, rate: Number, quantity: Number, amount: Number } ],
  subtotal: Number,
  gstAmount: Number,
  total: Number,
  paid: { type: Boolean, default:false },
  createdAt: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', OrderSchema);

// Bulk supply to trader from miller
const BulkSupplySchema = new mongoose.Schema({
  traderId: mongoose.Types.ObjectId,
  millerName: String,
  category: String,
  itemName: String,
  quantity: Number,
  rate: Number,
  totalPrice: Number,
  paidToMiller: { type:Boolean, default:false },
  dateReceived: Date
});
const BulkSupply = mongoose.model('BulkSupply', BulkSupplySchema);

// Simple auth middleware for fixed trader login
const traderAuth = async (req, res, next) => {
  const { phone, name } = req.body.auth || {};
  // Or you may use headers: but simpler body for login only
  const trader = await Trader.findOne({ name:"SSVP Traders", phone:"9866400125" });
  if (!trader) return res.status(401).json({ error:'Trader credentials invalid' });
  req.trader = trader;
  next();
};

// --- ROUTES ---

// Setup initial trader – maybe run once via script
// (skip for brevity)

// Login route
app.post('/api/traders/login', async (req, res) => {
  const { name, phone } = req.body;
  if (name === "SSVP Traders" && phone === "9866400125") {
    const trader = await Trader.findOne({ name, phone });
    if (!trader) {
      // Create if not exists
      const t = new Trader({ name, phone, gstNumber:"YOUR‑GST‑NO", address:"Your Address" });
      await t.save();
      res.json({ traderId: t._id, name: t.name });
    } else {
      res.json({ traderId: trader._id, name: trader.name });
    }
  } else {
    res.status(400).json({ error:'Invalid name or phone' });
  }
});

// Items catalog management (only trader)
app.post('/api/items', async (req, res) => {
  const { traderId, category, name, rate } = req.body;
  // (you can check traderId matches your fixed trader)
  const item = new Item({ category, name, rate });
  await item.save();
  res.status(201).json(item);
});
app.get('/api/items', async (req, res) => {
  const items = await Item.find({});
  res.json(items);
});

// Customers
app.post('/api/customers', async (req, res) => {
  const { name, phone, address } = req.body;
  let customer = await Customer.findOne({ phone });
  if (customer) {
    return res.status(400).json({ error:'Customer with this phone already exists' });
  }
  customer = new Customer({ name, phone, address });
  await customer.save();
  res.status(201).json(customer);
});
app.get('/api/customers/:phone', async (req, res) => {
  const { phone } = req.params;
  const customer = await Customer.findOne({ phone });
  if (!customer) return res.status(404).json({ error:'Customer not found' });
  res.json(customer);
});

// Place order
app.post('/api/orders', async (req, res) => {
  const { traderId, customerPhone, items } = req.body;
  const trader = await Trader.findById(traderId);
  if (!trader) return res.status(400).json({ error:'Trader not found' });

  let customer = await Customer.findOne({ phone: customerPhone });
  if (!customer) {
    // create new
    customer = new Customer({ name:"", phone:customerPhone, address:"" });
    await customer.save();
  }

  let subtotal = 0;
  const orderItems = [];
  for (const it of items) {
    const itemDoc = await Item.findById(it.itemId);
    if (!itemDoc) return res.status(400).json({ error:`Item ${it.itemId} not found` });
    const amount = itemDoc.rate * it.quantity;
    subtotal += amount;
    orderItems.push({
      itemId: itemDoc._id,
      name: itemDoc.name,
      rate: itemDoc.rate,
      quantity: it.quantity,
      amount
    });
  }
  const gstAmount = subtotal * 0.05; // assuming 5% GST
  const total = subtotal + gstAmount;

  const order = new Order({
    traderId: trader._id,
    customerId: customer._id,
    items: orderItems,
    subtotal,
    gstAmount,
    total,
    paid: false
  });
  await order.save();

  // update customer pending amount
  customer.pendingAmount += total;
  await customer.save();

  res.status(201).json({ orderId: order._id, total });
});

// Get orders for a customer
app.get('/api/orders/customer/:phone', async (req, res) => {
  const { phone } = req.params;
  const customer = await Customer.findOne({ phone });
  if (!customer) return res.status(404).json({ error:'Customer not found' });
  const orders = await Order.find({ customerId: customer._id });
  res.json({ customer, orders });
});

// Get pending bills
app.get('/api/customers/pending', async (req, res) => {
  const list = await Customer.find({ pendingAmount: { $gt:0 } });
  res.json(list);
});

// Bulk supplies from miller
app.post('/api/bulksupplies', async (req, res) => {
  const { traderId, millerName, category, itemName, quantity, rate, dateReceived } = req.body;
  const totalPrice = quantity * rate;
  const bs = new BulkSupply({
    traderId,
    millerName,
    category,
    itemName,
    quantity,
    rate,
    totalPrice,
    paidToMiller: false,
    dateReceived
  });
  await bs.save();
  res.status(201).json(bs);
});
app.get('/api/bulksupplies', async (req, res) => {
  const { traderId } = req.query;
  const list = await BulkSupply.find({ traderId });
  res.json(list);
});
app.get('/api/bulksupplies/pending', async (req, res) => {
  const list = await BulkSupply.find({ paidToMiller: false });
  res.json(list);
});

// Mark order paid
app.post('/api/orders/:id/pay', async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error:'Order not found' });
  if (!order.paid) {
    order.paid = true;
    await order.save();
    // update customer pending
    const customer = await Customer.findById(order.customerId);
    customer.pendingAmount -= order.total;
    await customer.save();
  }
  res.json(order);
});

// Mark bulk supply paid
app.post('/api/bulksupplies/:id/pay', async (req, res) => {
  const bs = await BulkSupply.findById(req.params.id);
  if (!bs) return res.status(404).json({ error:'BulkSupply not found' });
  if (!bs.paidToMiller) {
    bs.paidToMiller = true;
    await bs.save();
  }
  res.json(bs);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=> console.log('Server running at', PORT));
