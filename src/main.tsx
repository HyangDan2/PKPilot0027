import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-kr/index.css';
import App from './App';
import './styles/tokens.css';
import './styles/app.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root element not found');

createRoot(container).render(<App />);
