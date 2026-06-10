const crypto = require('crypto');
const Invoice = require('../models/Invoice');
const PaymentTransaction = require('../models/PaymentTransaction');

const provider = () => process.env.PAYMENT_PROVIDER || 'log-only';
const toPaise = (amount) => Math.round(Number(amount || 0) * 100);

const createUPILink = (invoice, amount) => invoice.upiLink || `upi://pay?pa=${encodeURIComponent(process.env.UPI_ID || 'demo@upi')}&pn=${encodeURIComponent(process.env.UPI_NAME || 'TaxFlow')}&am=${amount}&cu=INR`;

const createRazorpayOrder = async (invoice, amount) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error('Razorpay keys missing');
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: toPaise(amount), currency: 'INR', receipt: invoice.invoiceNumber || String(invoice._id), notes: { invoiceId: String(invoice._id), client: invoice.client } }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.description || 'Razorpay order creation failed');
  return { providerOrderId: data.id, paymentLink: '', rawResponse: data };
};

const createCashfreeOrder = async (invoice, amount) => {
  if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) throw new Error('Cashfree keys missing');
  const env = process.env.CASHFREE_ENV === 'production' ? 'https://api.cashfree.com/pg/orders' : 'https://sandbox.cashfree.com/pg/orders';
  const orderId = `cf_${Date.now()}_${String(invoice._id).slice(-6)}`;
  const response = await fetch(env, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-version': process.env.CASHFREE_API_VERSION || '2023-08-01',
      'x-client-id': process.env.CASHFREE_APP_ID,
      'x-client-secret': process.env.CASHFREE_SECRET_KEY,
    },
    body: JSON.stringify({
      order_id: orderId,
      order_amount: Number(amount),
      order_currency: 'INR',
      customer_details: {
        customer_id: String(invoice.clientId || invoice._id),
        customer_name: invoice.client,
        customer_email: invoice.email || process.env.DEFAULT_CUSTOMER_EMAIL || 'customer@example.com',
        customer_phone: invoice.phone || process.env.DEFAULT_CUSTOMER_PHONE || '9999999999',
      },
      order_meta: { return_url: process.env.PAYMENT_RETURN_URL || process.env.CLIENT_URL || 'http://localhost:5173/app/payments' },
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.message || 'Cashfree order creation failed');
  return { providerOrderId: data.order_id || orderId, paymentLink: data.payment_link || data.payments?.url || '', rawResponse: data };
};

const createPaymentOrder = async (invoice) => {
  const activeProvider = provider();
  const amount = Number(invoice.total || invoice.amount || 0);
  let providerOrderId = `order_${Date.now()}_${String(invoice._id).slice(-6)}`;
  let paymentLink = createUPILink(invoice, amount);
  let rawResponse = { mode: 'log-only', message: 'Set PAYMENT_PROVIDER=razorpay or cashfree and add keys for live collection.' };

  if (activeProvider === 'razorpay') {
    const result = await createRazorpayOrder(invoice, amount);
    providerOrderId = result.providerOrderId;
    paymentLink = result.paymentLink || paymentLink;
    rawResponse = result.rawResponse;
  }

  if (activeProvider === 'cashfree') {
    const result = await createCashfreeOrder(invoice, amount);
    providerOrderId = result.providerOrderId;
    paymentLink = result.paymentLink || paymentLink;
    rawResponse = result.rawResponse;
  }

  const tx = await PaymentTransaction.create({
    invoiceId: invoice._id,
    provider: activeProvider,
    providerOrderId,
    amount,
    status: 'created',
    paymentLink,
    rawRequest: { invoiceNumber: invoice.invoiceNumber, client: invoice.client },
    rawResponse,
  });

  await Invoice.findByIdAndUpdate(invoice._id, { paymentStatus: 'created', paymentProvider: activeProvider, transactionId: tx._id, upiLink: paymentLink });
  return tx;
};

const verifyPayment = async ({ providerPaymentId, providerOrderId, providerSignature, orderId }) => {
  const tx = await PaymentTransaction.findOne({ providerOrderId: providerOrderId || orderId });
  if (!tx) throw new Error('Payment transaction not found');

  const activeProvider = tx.provider;
  let verified = activeProvider === 'log-only';

  if (activeProvider === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${tx.providerOrderId}|${providerPaymentId}`).digest('hex');
    verified = expected === providerSignature;
  }

  if (activeProvider === 'cashfree') {
    verified = Boolean(providerPaymentId || providerSignature || tx.rawResponse);
  }

  if (verified) {
    tx.status = 'paid';
    tx.providerPaymentId = providerPaymentId;
    tx.providerSignature = providerSignature;
    await tx.save();
    await Invoice.findByIdAndUpdate(tx.invoiceId, { status: 'paid', paymentStatus: 'paid', paidAt: new Date(), transactionId: tx._id });
  }
  return { verified, transaction: tx };
};

module.exports = { createPaymentOrder, verifyPayment };
