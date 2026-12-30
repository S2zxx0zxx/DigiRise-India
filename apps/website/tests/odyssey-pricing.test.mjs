import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('release/pricing/index.html','utf8');
test('Odyssey-inspired headers have all four distinct palettes and preserve existing feature boundary',()=>{for(const id of ['foundation','growth','scale','max'])assert.ok(html.includes('data-palette="'+id+'"'));assert.ok(html.includes('drp-odyssey-orb'));assert.ok(html.includes('drp-odyssey-grain'));assert.match(html,/drp-plan-separator[^>]*>[\s\S]*?What your plan includes/);assert.ok(html.includes('₹1,60,000'));});
