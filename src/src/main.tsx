import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {installGlobalAudioUnlock} from './utils/sound';

installGlobalAudioUnlock();

createRoot(document.getElementById('root')!).render(<App />);
