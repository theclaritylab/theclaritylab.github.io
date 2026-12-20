/**
 * SERVER-SIDE PLACEHOLDER ONLY — DO NOT IMPORT IN FRONTEND CODE
 *
 * Post-Payment Email Delivery Flow Placeholder
 * Called ONLY by server/bachs-webhook.js after a payment event is verified.
 */

async function sendDigitalDeliveryEmail({ to, name, productName, orderId, deliveryUrl }) {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY;
  const fromEmail = process.env.EMAIL_FROM_ADDRESS || 'hello@claritylab.example';

  if (!apiKey || apiKey === 'YOUR_EMAIL_PROVIDER_API_KEY') {
    console.info('[ClarityLab Email Delivery Placeholder] Skipped real send (no API key configured).', {
      to,
      productName,
      orderId
    });
    return { sent: false, placeholder: true };
  }

  // PLACEHOLDER: Replace with your chosen email provider's API call (e.g., Resend, Brevo, Postmark, MailerLite).
  const emailPayload = {
    from: fromEmail,
    to,
    subject: `Your Clarity Lab access: ${productName}`,
    text: [
      name ? `Hi ${name},` : 'Hi there,',
      '',
      `Thank you for your purchase of ${productName}.`,
      `Your payment has been confirmed (Order: ${orderId}).`,
      '',
      `Access or download your guide here: ${deliveryUrl}`,
      '',
      'With clarity,',
      'Clarity Lab'
    ].join('\n')
  };

  return { sent: true, payload: emailPayload };
}

module.exports = {
  sendDigitalDeliveryEmail
};
