import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assets from '../../palace/manifest.json';

// An isolated game document owns the canvas, controls and the WebGL lifecycle.
// It shares the school origin and Supabase cookies without loading a second UI.
export const dynamic = 'force-static';

export function GET() {
  const shell = readFileSync(join(process.cwd(), 'palace', 'shell.html'), 'utf8');
  const html = shell.replace('__PALACE_JS__', assets.js).replace('__PALACE_CSS__', assets.css);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
