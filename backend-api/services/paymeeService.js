const ApiError = require('../utils/ApiError');

const getConfig = () => {
  const { PAYMEE_API_TOKEN, PAYMEE_VENDOR_ID, PAYMEE_RETURN_URL, PAYMEE_CANCEL_URL, PAYMEE_WEBHOOK_URL } = process.env;
  const apiBase = (process.env.PAYMEE_API_BASE_URL || 'https://sandbox.paymee.tn/api/v2').replace(/\/+$/, '');
  if (!PAYMEE_API_TOKEN || !PAYMEE_VENDOR_ID || !PAYMEE_RETURN_URL || !PAYMEE_CANCEL_URL || !PAYMEE_WEBHOOK_URL) {
    throw new ApiError(503, 'La configuration Paymee est incomplete', 'PAYMENT_PROVIDER_NOT_CONFIGURED');
  }
  if (process.env.NODE_ENV === 'production' && !apiBase.startsWith('https://')) {
    throw new ApiError(503, 'Paymee doit utiliser une URL HTTPS en production', 'INVALID_PAYMENT_PROVIDER_URL');
  }
  if (process.env.NODE_ENV === 'production' &&
      [PAYMEE_RETURN_URL, PAYMEE_CANCEL_URL, PAYMEE_WEBHOOK_URL].some((url) => !url.startsWith('https://'))) {
    throw new ApiError(503, 'Les URL de retour Paymee doivent utiliser HTTPS en production', 'INVALID_PAYMENT_CALLBACK_URL');
  }
  return { apiBase, PAYMEE_API_TOKEN, PAYMEE_VENDOR_ID, PAYMEE_RETURN_URL, PAYMEE_CANCEL_URL, PAYMEE_WEBHOOK_URL };
};

const requestPaymee = async (path, body) => {
  const config = getConfig();
  let response;
  try {
    response = await fetch(`${config.apiBase}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${config.PAYMEE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    throw new ApiError(502, 'Paymee est momentanement injoignable', 'PAYMENT_PROVIDER_UNAVAILABLE');
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ApiError(502, 'Reponse Paymee invalide', 'INVALID_PAYMENT_PROVIDER_RESPONSE');
  }
  if (!response.ok || payload.status !== true) {
    throw new ApiError(502, 'Paymee a refuse la demande de paiement', 'PAYMENT_PROVIDER_ERROR');
  }
  return payload.data || payload;
};

const createCheckout = async ({ order, user }) => {
  const config = getConfig();
  const data = await requestPaymee('/payments/create', {
    vendor: config.PAYMEE_VENDOR_ID,
    amount: order.total,
    note: `Commande ${order.orderNumber}`,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    phone: user.phone || order.deliveryAddress.phone || '',
    return_url: config.PAYMEE_RETURN_URL,
    cancel_url: config.PAYMEE_CANCEL_URL,
    webhook_url: config.PAYMEE_WEBHOOK_URL,
    order_id: String(order._id),
  });

  if (!data.token || !data.payment_url) {
    throw new ApiError(502, 'Paymee n’a pas retourne de lien de paiement valide', 'INVALID_PAYMENT_PROVIDER_RESPONSE');
  }
  return { token: String(data.token), paymentUrl: data.payment_url };
};

const verifyCheckout = async (token, expectedAmount) => {
  const data = await requestPaymee('/payments/check', { token });
  const amount = Number(data.amount);
  if (data.payment_status !== true || !Number.isFinite(amount) || Math.abs(amount - expectedAmount) > 0.001) {
    return false;
  }
  return true;
};

module.exports = { createCheckout, verifyCheckout };
