import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import '@aws-amplify/ui-react/styles.css';
import './index.css';
import App from './App.tsx';

const outputModules = import.meta.glob('../amplify_outputs.json', { eager: true });
const outputsModule = outputModules['../amplify_outputs.json'] as
  | { default?: Parameters<typeof Amplify.configure>[0] }
  | undefined;

if (outputsModule?.default) {
  Amplify.configure(outputsModule.default);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App hasOutputs={Boolean(outputsModule?.default)} />
  </StrictMode>,
);
