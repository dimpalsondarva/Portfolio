import { renderToString } from 'react-dom/server';
import App from './App';
import type { Page } from './App';

export function render(page: Page = 'home') {
  return renderToString(<App page={page} />);
}
