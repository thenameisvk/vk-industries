
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
 import './index.css'
 



import './styles/sky/skyee.min.css';
import './styles/sky/skyee-icons.css';
import './styles/payback.css';   // PayBack theme, last so it wins
import './styles/sky-theme.css';  // Sky CSS theme, logo colours

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

