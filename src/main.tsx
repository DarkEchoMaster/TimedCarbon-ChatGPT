import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

async function bootstrapTimedCarbon() {
  const playerKey = 'timedcarbon_player_id';
  let playerId = localStorage.getItem(playerKey);
  if (!playerId) {
    playerId = crypto.randomUUID();
    localStorage.setItem(playerKey, playerId);
  }

  // Load the cloud save before GameProvider initializes its state.
  try {
    const response = await fetch(`/api/state?playerId=${encodeURIComponent(playerId)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (response.ok) {
      const payload = await response.json();
      if (payload.exists && payload.state && typeof payload.state === 'object') {
        for (const [key, value] of Object.entries(payload.state)) {
          if (key.startsWith('genesis_') && typeof value === 'string') {
            localStorage.setItem(key, value);
          }
        }
      }
    }
  } catch (error) {
    console.warn('Timed Carbon cloud save is unavailable; using the local save.', error);
  }

  // Mirror the application's existing save keys to D1 without rewriting game features.
  const originalSetItem = Storage.prototype.setItem;
  const originalRemoveItem = Storage.prototype.removeItem;
  let saveTimer: number | undefined;
  let saveQueue = Promise.resolve();

  const saveToCloud = () => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      const state: Record<string, string> = {};
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith('genesis_')) {
          const value = localStorage.getItem(key);
          if (value !== null) state[key] = value;
        }
      }
      saveQueue = saveQueue
        .catch(() => undefined)
        .then(() => fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId, state }),
        }))
        .then((response) => {
          if (!response.ok) throw new Error(`Cloud save failed: ${response.status}`);
        })
        .catch((error) => console.warn('Timed Carbon cloud save failed; local save remains available.', error));
    }, 700);
  };

  Storage.prototype.setItem = function (key: string, value: string) {
    originalSetItem.call(this, key, value);
    if (this === localStorage && key.startsWith('genesis_')) saveToCloud();
  };
  Storage.prototype.removeItem = function (key: string) {
    originalRemoveItem.call(this, key);
    if (this === localStorage && key.startsWith('genesis_')) saveToCloud();
  };

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}

void bootstrapTimedCarbon();
