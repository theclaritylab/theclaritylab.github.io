/**
 * SERVER-SIDE PLACEHOLDER ONLY — DO NOT IMPORT IN FRONTEND CODE
 *
 * Meta Conversions API (CAPI) Placeholder
 * Keeps META_CAPI_ACCESS_TOKEN strictly on the server.
 */

const crypto = require('crypto');

function sha256Lower(value) {
  return crypto
    .createHash('sha256')
    .update(String(value || '').trim().toLowerCase())
    .digest('hex');
}

async function sendMetaCapiEvent({ eventName, eventId, email, value, currency }) {
  const pixelId = process.env.META_PIXEL_ID;
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;

  if (!pixelId || !accessToken || accessToken === 'YOUR_META_CAPI_ACCESS_TOKEN') {
    console.info('[ClarityLab Meta CAPI Placeholder] Skipped real send (credentials not configured).', {
      eventName,
      eventId
    });
    return { sent: false, placeholder: true };
  }

  const endpoint = `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`;

  const body = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        user_data: {
          em: email ? [sha256Lower(email)] : []
        },
        custom_data: {
          value: value || 0,
          currency: currency || 'NGN'
        }
      }
    ]
  };

  // PLACEHOLDER: Uncomment when deployed to a server runtime with fetch() enabled.
  // const response = await fetch(endpoint, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(body)
  // });
  // return response.json();

  return { sent: false, ready: true, endpointPlaceholder: Boolean(endpoint), body };
}

module.exports = {
  sendMetaCapiEvent
};
