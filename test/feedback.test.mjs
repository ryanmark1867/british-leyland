import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import relay from '../tools/feedback-relay/worker.mjs';

const ORIGIN = 'https://ryanmark1867.github.io';
async function post(body, { recent = [], origin = ORIGIN, token = 't' } = {}) {
  const sent = [], real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { if (o.method === 'POST') { sent.push(JSON.parse(o.body)); return new Response('{}', { status: 201 }); } return new Response(JSON.stringify(recent)); };
  try {
    const r = await relay.fetch(new Request('https://relay.test/', { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) }), { GITHUB_TOKEN: token });
    return { status: r.status, sent };
  } finally { globalThis.fetch = real; }
}

test('feedback becomes a labelled issue', async () => {
  const { status, sent } = await post({ type: 'bug', categories: ['Cars', 'nonsense'], details: 'Marina handles too well\n@someone ``` #1', context: { date: '1H 1974', screen: '390x800' } });
  assert.equal(status, 201);
  assert.equal(sent[0].title, 'Bug: Marina handles too well');
  assert.deepEqual(sent[0].labels, ['player-feedback', 'bug']);
  assert.match(sent[0].body, /\*\*About:\*\* Cars\n/);
  assert.match(sent[0].body, /\n````text\n[\s\S]*@someone[\s\S]*\n````\n/);
  assert.match(sent[0].body, /1H 1974/);
});
test('a category alone or text alone is enough, but not neither', async () => {
  assert.equal((await post({ type: 'other', categories: ['LOVE IT!!'] })).sent[0].title, 'Feedback: LOVE IT!!');
  assert.equal((await post({ type: 'feature', details: 'More strikes' })).status, 201);
  assert.equal((await post({ type: 'other' })).status, 400);
});
test('bad types, other sites, robots, floods and a missing token file nothing', async () => {
  const ok = { type: 'other', details: 'hi' }, now = new Date().toISOString();
  for (const [body, opt, status] of [[{ type: 'toString', details: 'x' }, {}, 400], [ok, { origin: 'https://example.com' }, 403], [{ ...ok, website: 'x' }, {}, 201],
    [ok, { recent: Array(20).fill({ created_at: now }) }, 429], [ok, { token: '' }, 503]]) {
    const r = await post(body, opt); assert.equal(r.status, status); assert.equal(r.sent.length, 0);
  }
});
test('the form and the relay agree on categories', () => {
  const cats = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').match(/const CATS = (\[.*\]);/)[1];
  assert.equal(cats('../js/feedback.js'), cats('../tools/feedback-relay/worker.mjs'));
});
