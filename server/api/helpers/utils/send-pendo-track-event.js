/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { ProxyAgent } = require('undici');

// Used when an event has no user, and as the account ID when the user has no organization.
const SYSTEM_ID = 'system';

/**
 * PLANKA has no account concept, so the user's organization stands in for it. The client's
 * `pendo.identify` sends the same value when there is one, which keeps both kinds of event on one
 * account.
 *
 * @param {string} visitorId - PLANKA user ID, or the system ID.
 * @returns {Promise<string>}
 */
async function getAccountId(visitorId) {
  if (visitorId === SYSTEM_ID) {
    return SYSTEM_ID;
  }

  try {
    const user = await User.qm.getOneById(visitorId);
    return (user && user.organization) || SYSTEM_ID;
  } catch (error) {
    sails.log.warn(`Pendo account lookup failed with error: ${error}`);
    return SYSTEM_ID;
  }
}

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
    const accountId = body.accountId || (await getAccountId(body.visitorId));

    const response = await fetch(`https://${pendoDataHost}/data/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-pendo-integration-key': pendoTrackEventSecret,
      },
      body: JSON.stringify({ ...body, accountId }),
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
        accountId: inputs.accountId ? String(inputs.accountId) : undefined,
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
