import { render } from 'preact';
import { App } from './ui/App';
import { store } from './state/store';
import './ui/styles.css';

void store.init();
render(<App />, document.getElementById('app')!);

// Service worker: solo en producción y en contexto seguro (HTTPS o localhost).
if ('serviceWorker' in navigator && import.meta.env.PROD && window.isSecureContext && !import.meta.env.VITE_NO_SW) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
