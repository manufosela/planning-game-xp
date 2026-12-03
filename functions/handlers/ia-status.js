/**
 * IA status handler.
 * Tells the client whether AI features can be used on this instance, so it can
 * disable them instead of letting every AI action fail. Never exposes the key.
 */
'use strict';

const { HttpsError } = require('firebase-functions/v2/https');

/**
 * Handle the getIaStatus callable function.
 * @param {object} request - Firebase callable request
 * @param {object} deps - Injected dependencies
 * @param {boolean} deps.iaEnabled - Whether IA is globally enabled
 * @param {string|undefined} deps.apiKey - IA API key (only checked for presence)
 * @returns {{available: boolean}}
 */
function handleGetIaStatus(request, { iaEnabled, apiKey }) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para usar esta función.');
  }
  const hasKey = typeof apiKey === 'string' && apiKey.trim().length > 0;
  return { available: iaEnabled === true && hasKey };
}

module.exports = { handleGetIaStatus };
