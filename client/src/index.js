/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import ReactDOM from 'react-dom/client';

import store from './store';
import history from './history';
import Root from './components/common/Root';

import './i18n';

// Artifact build ID written by `pendo build create` (the client "prebuild" script) before each
// fresh build. The module exports only the ID and is bundled into this entry. Builds that skip
// the helper (for example the in-container Docker build without a host-created module) still
// boot, just without a build ID.
const pendoBuild = import.meta.glob('./pendo-build.js', { eager: true })['./pendo-build.js'];

// Boot Novus by Pendo once with an anonymous visitor. The signed-in user is identified
// after the core data loads (see sagas/core/services/core.js).
window.pendo.initialize({
  ...(pendoBuild && { buildId: pendoBuild.buildId }),
  visitor: {
    id: '',
  },
  location: {
    transforms: [
      // In demo mode the login page reads the email or username and password from the URL
      // fragment (see components/common/Login/Content.jsx). Routing uses browser history, so
      // the fragment carries no page identity and is cleared from every recorded URL.
      {
        attr: 'hash',
        action: 'Clear',
      },
    ],
  },
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(Root, { store, history }));
