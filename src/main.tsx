import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { installViewportHeightFallback } from './lib/viewport';
import './index.css';

// Runs before the first paint so older mobile browsers already have a correct
// --app-height by the time anything is laid out.
installViewportHeightFallback();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
