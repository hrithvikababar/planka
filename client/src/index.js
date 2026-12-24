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

// Boot Novus by Pendo once with an anonymous visitor. The signed-in user is identified
// after the core data loads (see sagas/core/services/core.js).
window.pendo.initialize({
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
