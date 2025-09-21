import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
// Importa il Provider da FirebaseContext
import { FirebaseProvider } from './FirebaseContext'; 

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {/* Avvolgi l'intera app con il FirebaseProvider */}
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </React.StrictMode>
);

// Registrazione manuale del Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Aggiorna il percorso del file del service worker
    navigator.serviceWorker.register('/firebase-messaging-sw.js')
      .then(registration => {
        console.log('Service Worker registrato con successo:', registration.scope);
      })
      .catch(error => {
        console.error('Registrazione Service Worker fallita:', error);
      });
  });
}