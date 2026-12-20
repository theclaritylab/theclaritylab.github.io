/**
 * SERVER-SIDE PLACEHOLDER ONLY — DO NOT IMPORT IN FRONTEND CODE
 *
 * Bachs Payment Webhook Endpoint Placeholder
 * Compatible with serverless runtimes (Cloudflare Workers, Netlify Functions, Vercel Functions, or Node.js).
 *
 * Flow:
 * 1. Receive POST webhook from Bachs.
 * 2. Verify webhook signature using process.env.BACHS_WEBHOOK_SECRET (timing-safe comparison).
 * 3. Confirm payment status is verified/completed (e.g., event.type === 'payment.succeeded').
 * 4. Trigger email delivery (server/email-delivery.js).
 * 5. Optionally send server-side Meta CAPI Purchase event (server/meta-capi.js).
 */

const crypto = require('crypto');
const { sendDigitalDeliveryEmail } = require('./email-delivery');
const { sendMetaCapiEvent } = require('./meta-capi');

function verifyBachsSignature(rawBody, signatureHeader, webhookSecret) {
  if (!rawBody || !signatureHeader || !webhookSecret) {
    return false;
  }

  // PLACEHOLDER: Adjust HMAC algorithm/header format to match Bachs' official webhook docs.
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signatureHeader), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

async function handleBachsWebhook(req) {
  const webhookSecret = process.env.BACHS_WEBHOOK_SECRET;
  const rawBody = req.rawBody || '';
  const signature = req.headers && req.headers['x-bachs-signature'];

  if (!verifyBachsSignature(rawBody, signature, webhookSecret)) {
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'Invalid webhook signature' })
    };
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch (err) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Malformed JSON payload' })
    };
  }

  // Only deliver after the payment event is explicitly confirmed/verified.
  if (event.type !== 'payment.succeeded' || event.data?.status !== 'confirmed') {
    return {
      statusCode: 200,
      body: JSON.stringify({ received: true, delivered: false })
    };
  }

  const customerEmail = event.data?.customer_email;
  const customerName = event.data?.customer_name || '';
  const productName = event.data?.product_name || 'PLACEHOLDER_PRODUCT_NAME';
  const orderId = event.data?.order_id || 'PLACEHOLDER_ORDER_ID';

  await sendDigitalDeliveryEmail({
    to: customerEmail,
    name: customerName,
    productName,
    orderId,
    deliveryUrl: process.env.DELIVERY_ACCESS_URL || 'https://YOUR_DELIVERY_DOWNLOAD_OR_ACCESS_LINK.example'
  });

  await sendMetaCapiEvent({
    eventName: 'Purchase',
    eventId: orderId,
    email: customerEmail,
    value: event.data?.amount || 0,
    currency: event.data?.currency || 'NGN'
  });

  return {
    statusCode: 200,
    body: JSON.stringify({ received: true, delivered: true })
  };
}

module.exports = {
  verifyBachsSignature,
  handleBachsWebhook
};
