/* trip-builder.js (TripLink Smart Trip Builder.) Needs booking.js.
   FR-5.1 to 5.8: add/remove packages, total cost, dates, overlap warning, save, submit requests, per-package status. */

const $ = s => document.querySelector(s);
const say = (t, c) => { const m = $('#msg'); m.className = c; m.innerHTML = t; };
const ids = () => TL.get(TL.K.itin, []);
const items = () => ids().map(TL.pkg).filter(Boolean).sort((a, b) => a.start.localeCompare(b.start));

function render() {
  TL.nav('itin');
  const list = items();
  if (!list.length) {
    $('#list').innerHTML = '<div class="empty"><p>Your itinerary is empty.</p><p><a href="search.html">Find packages to add</a></p></div>';
    $('#warn').innerHTML = ''; $('#panel').innerHTML = ''; showSaved(); return;
  }
  $('#list').innerHTML = list.map(p => {                                      // FR-5.2, FR-5.4, FR-5.8
    const st = TL.statusOf(p.id);
    return '<div class="row"><div><h3>' + TL.esc(p.title) + '</h3><small>' + TL.esc(p.agency) + ' | ' + TL.day(p.start) + ' to ' + TL.day(p.end) + ' | ' + TL.money(p.price) + ' per traveler</small>' +
      '<p><small>' + p.services.map(TL.esc).join(', ') + '</small></p>' +
      (st ? '<p><span class="badge ' + (st === 'Confirmed' ? 'b-ok' : st === 'Rejected' ? 'b-bad' : 'b-warn') + '">Booking status: ' + st + '</span></p>' : '') +
      '</div><div><button class="btn alt sm" data-rm="' + p.id + '">Remove</button></div></div>';
  }).join('');
  const w = [];                                                                // FR-5.5 overlap warning
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
    if (TL.overlap(list[i], list[j])) w.push('The dates of <strong>' + TL.esc(list[i].title) + '</strong> and <strong>' + TL.esc(list[j].title) + '</strong> overlap.');
  $('#warn').innerHTML = w.map(t => '<div class="alert">Warning: ' + t + '</div>').join('');
  const perTraveler = list.reduce((s, p) => s + p.price, 0);                    // FR-5.3
  $('#panel').innerHTML = '<div class="panel"><div class="total"><span>Total per traveler</span><span id="tot">' + TL.money(perTraveler) + '</span></div>' +
    '<div class="form"><div><label for="trav">Number of travelers</label><input type="number" id="trav" min="1" value="1"></div>' +
    '<button class="btn" id="submit">Send booking requests</button></div>' +
    '<div class="form"><div><label for="name">Itinerary name</label><input id="name" maxlength="60" placeholder="e.g. Northern circuit"></div>' +
    '<button class="btn alt" id="save">Save itinerary</button></div></div>';
  $('#trav').oninput = e => { $('#tot').textContent = TL.money(perTraveler) + (Number(e.target.value) > 1 ? ' (x ' + e.target.value + ' = ' + TL.money(perTraveler * e.target.value) + ')' : ''); };
  $('#submit').onclick = submit;
  $('#save').onclick = save;
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { TL.set(TL.K.itin, ids().filter(i => i !== Number(b.dataset.rm))); render(); say('Package removed from the itinerary.', 'info'); });
  showSaved();
}

function submit() {                                                            // FR-5.7: one request per package, each sent to its own agency
  const n = $('#trav').value, res = items().map(p => TL.requestBooking(p.id, n));
  if (res[0] && res[0].login) return say(res[0].msg + ' <a href="login.html?next=trip-builder.html">Log in</a>', 'err');
  const good = res.filter(r => r.ok).length;
  render();
  say(res.map(r => (r.ok ? 'Sent: ' : 'Not sent: ') + TL.esc(r.msg)).join('<br>') + '<br>Each agency confirms or rejects its own package independently.', good === res.length ? 'ok' : 'err');
}

function save() {                                                              // FR-5.6
  const name = $('#name').value.trim();
  if (!name) return say('Enter a name for the itinerary.', 'err');
  const s = TL.get(TL.K.saved, []);
  s.push({id: Date.now(), name, ids: ids(), savedOn: new Date().toISOString().slice(0, 10)});
  TL.set(TL.K.saved, s); showSaved(); say('Itinerary saved.', 'ok');
}

function showSaved() {
  const s = TL.get(TL.K.saved, []);
  $('#saved').innerHTML = s.length ? s.map(x => '<div class="row"><div><h3>' + TL.esc(x.name) + '</h3><small>' + x.ids.length + ' package(s), saved ' + x.savedOn + '</small></div>' +
    '<div><button class="btn alt sm" data-load="' + x.id + '">Open</button> <button class="btn alt sm" data-del="' + x.id + '">Delete</button></div></div>').join('')
    : '<p class="sub">No saved itineraries yet.</p>';
  document.querySelectorAll('[data-load]').forEach(b => b.onclick = () => { TL.set(TL.K.itin, TL.get(TL.K.saved, []).find(x => x.id === Number(b.dataset.load)).ids); render(); say('Itinerary opened.', 'info'); });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { TL.set(TL.K.saved, TL.get(TL.K.saved, []).filter(x => x.id !== Number(b.dataset.del))); showSaved(); });
}
render();