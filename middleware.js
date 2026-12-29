import { next, rewrite } from '@vercel/functions';

// Serve the Markdown version of the home page when an agent asks for it.
// Browsers (and anything not explicitly asking for Markdown) get the HTML page.
export default function middleware(request) {
  const accept = request.headers.get('accept') ?? '';
  const wantsMarkdown = accept
    .split(',')
    .some((part) => part.split(';')[0].trim().toLowerCase() === 'text/markdown');

  if (wantsMarkdown) {
    return rewrite(new URL('/portfolio.md', request.url));
  }

  return next();
}
