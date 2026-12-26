/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { ProxyAgent } = require('undici');

// Used when an event has no user, and as the account ID: PLANKA has no account or tenant concept.
const SYSTEM_ID = 'system';

/**
 * Posts a Track Event to the Pendo Track API. Failures are logged and never thrown,
 * so tracking can't break the request that triggered it.
 *
 * @param {Object} body - Track Event payload.
 * @returns {Promise<void>}
 */
async function postTrackEvent(body) {
  const { pendoDataHost, pendoTrackEventSecret, outgoingProxy } = sails.config.custom;

  try {
    const response = await fetch(`https://${pendoDataHost}/data/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-pendo-integration-key': pendoTrackEventSecret,
      },
      body: JSON.stringify(body),
      dispatcher: outgoingProxy ? new ProxyAgent(outgoingProxy) : undefined,
    });

    if (!response.ok) {
      sails.log.warn(`Pendo track event "${body.event}" failed with status ${response.status}`);
    }
  } catch (error) {
    sails.log.warn(`Pendo track event "${body.event}" failed with error: ${error}`);
  }
}

module.exports = {
  sync: true,

  inputs: {
    event: {
      type: 'string',
      required: true,
    },
    visitorId: {
      type: 'ref',
    },
    accountId: {
      type: 'ref',
    },
    properties: {
      type: 'ref',
    },
    request: {
      type: 'ref',
    },
  },

  fn(inputs) {
    const { pendoDataHost, pendoTrackEventSecret } = sails.config.custom;

    // Tracking is turned off unless the integration key is configured.
    if (!pendoDataHost || !pendoTrackEventSecret) {
      return;
    }

    try {
      const body = {
        type: 'track',
        event: inputs.event,
        visitorId: inputs.visitorId ? String(inputs.visitorId) : SYSTEM_ID,
        accountId: inputs.accountId ? String(inputs.accountId) : SYSTEM_ID,
        timestamp: Date.now(),
        properties: inputs.properties || {},
      };

      const userAgent =
        inputs.request && inputs.request.headers && inputs.request.headers['user-agent'];

      if (userAgent) {
        body.context = {
          userAgent,
        };
      }

      postTrackEvent(body);
    } catch (error) {
      sails.log.warn(`Pendo track event "${inputs.event}" failed with error: ${error}`);
    }
  },
};
