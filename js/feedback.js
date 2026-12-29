/* Feedback button and dialog. Submit posts to a small relay (tools/feedback-relay), which files an
   anonymous GitHub issue. The relay holds the GitHub token; nothing in this file is secret. */
(function () {
  'use strict';
  const ENDPOINT = window.BL_FEEDBACK_URL || 'https://british-leyland-feedback.ryanmark2014.workers.dev/';
  const ISSUES = 'https://github.com/ryanmark1867/british-leyland/issues/new', MAX = 3000;
  const TYPES = [['bug', 'Report bug'], ['feature', 'Request feature'], ['other', 'Other']];
  const CATS = ['Accuracy', 'Cars', 'Game play', 'Map', 'Overall user interface', 'LOVE IT!!', 'Other'];
  const dlg = document.getElementById('fb'), $ = (q) => dlg.querySelector(q);
  let busy = false;

  function form() {
    busy = false;
    dlg.innerHTML = `<form><h2 id="fb-h">Feedback</h2>
      <fieldset class="fbt"><legend>What kind of feedback is it?</legend>${TYPES.map(([v, t]) => `<label><input type="radio" name="type" value="${v}"><span>${t}</span></label>`).join('')}</fieldset>
      <div class="fbm" hidden>
        <fieldset class="fbc"><legend>What is it about? Pick any, or none</legend>${CATS.map(c => `<label><input type="checkbox" name="cat" value="${c}"> ${c}</label>`).join('')}</fieldset>
        <label class="fbd">Details<textarea name="details" rows="5" maxlength="${MAX}"></textarea></label>
        <input class="fbw" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="small">This is posted publicly on the game’s GitHub page without your name, so please leave out personal details. The date in your game and your screen size are included.</p>
      </div>
      <div class="row startbar"><div class="fbe" role="alert"></div><button type="button" class="no">Cancel</button><button type="submit" class="primary" disabled>Submit</button></div></form>`;
    $('.no').onclick = () => dlg.close();
    dlg.querySelectorAll('[name=type]').forEach(r => { r.onchange = () => { $('.fbm').hidden = false; $('[type=submit]').disabled = false; }; });
    $('form').onsubmit = send;
    dlg.showModal();
    $('[name=type]').focus();
  }

  function read() {
    const f = $('form').elements, date = document.querySelector('header .date b');
    return { type: f.type.value, categories: [...dlg.querySelectorAll('[name=cat]:checked')].map(c => c.value), details: f.details.value.trim(), website: f.website.value,
      context: { date: date ? date.textContent : '', screen: innerWidth + 'x' + innerHeight } };
  }

  // If the relay can't be reached, offer GitHub's own form with everything filled in. That one needs an account.
  function failed(p, status) {
    const box = $('.fbe'), a = document.createElement('a');
    const body = `**About:** ${p.categories.join(', ') || 'not specified'}\n\n${p.details}`;
    a.href = `${ISSUES}?title=${encodeURIComponent(`${TYPES.find(t => t[0] === p.type)[1]}: ${p.details.split('\n')[0].slice(0, 70) || p.categories.join(', ')}`)}&body=${encodeURIComponent(body)}`;
    a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'post it on GitHub yourself';
    box.textContent = status === 429 ? 'A lot of feedback is arriving right now. Try again in an hour, or ' : 'That did not send. Your text is still here, so try again, or ';
    box.append(a, ' (needs a GitHub account).');
  }

  async function send(e) {
    e.preventDefault();
    if (busy) return;
    const p = read(), ok = $('[type=submit]'), no = $('.no');
    if (!p.categories.length && !p.details) { $('.fbe').textContent = 'Tick a box or write a few words first.'; $('textarea').focus(); return; }
    busy = true; ok.disabled = no.disabled = true; ok.textContent = 'Sending'; $('.fbe').textContent = '';
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    let status = 0;
    try { status = (await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify(p) })).status; } catch (x) { /* offline, blocked or timed out */ }
    clearTimeout(timer); busy = false;
    if (status === 201) {
      dlg.innerHTML = '<h2 id="fb-h">Thank you!</h2><p>Your feedback has been sent. The board will ignore it at the next meeting, but the developer will not.</p><div class="row"><button type="button" class="primary no">Back to the game</button></div>';
      $('.no').onclick = () => dlg.close(); $('.no').focus();
    } else { ok.disabled = no.disabled = false; ok.textContent = 'Submit'; failed(p, status); }
  }

  dlg.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
  document.getElementById('fbb').onclick = form;
})();
