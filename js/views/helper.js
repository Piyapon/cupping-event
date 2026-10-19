/* Helper (shuffler) screen: letter -> cup number for ONE round (SPEC 4). Route #helper.
 * Opened from the Rounds tab. The helper sets their own PIN when saving; redoing a locked
 * mapping needs that PIN, so the event master cannot peek at the shuffle. Leaving a locked
 * round needs the master PIN, so the helper cannot go back and see which coffees were in it. */
var Views = window.Views || (window.Views = {});

Views.helper = function (root) {
  var ev = State.ev;
  if (!ev.helperPins) ev.helperPins = {};
  function exit() { App.helperDraft = null; App.go('#'); }
  var head = h('header', { class: 'bar' }, h('b', null, t('Helper')), h('span', { class: 'grow' }, ev.name));
  root.appendChild(head);

  if (!ev.rounds) {
    head.appendChild(h('button', { onclick: exit }, t('Back')));
    return root.appendChild(h('main', null, h('p', { class: 'warn' }, t('The master has not locked rounds yet.'))));
  }
  var keys = State.roundKeys().concat(State.hasFinal() ? ['F'] : []);
  var k = App.helperRound;
  if (k === undefined || keys.indexOf(k) < 0) k = App.helperRound = keys[0];

  var letters = State.lettersFor(k), n = letters.length;
  var draft = App.helperDraft && App.helperDraft.k === k ? App.helperDraft.map : null;
  if (!draft) { draft = {}; App.helperDraft = { k: k, map: draft, pin: '', pin2: '' }; }
  var hd = App.helperDraft;
  var isLocked = !!ev.letters[k];
  var title = k === 'F' ? t('Final') : t('Round') + ' ' + k;

  /** Masked PIN check; runs then() only when the entered PIN matches (no PIN set = pass). */
  function checkPin(pin, message, then) {
    if (!pin) return then();
    askPin(message, function (v) { if (v === pin) then(); else toast(t('Wrong PIN')); });
  }

  var main = h('main', null, h('h2', null, title));
  if (isLocked) {
    head.appendChild(h('button', { onclick: function () { checkPin(ev.pin, t('Event master PIN to leave'), exit); } }, t('Done')));
    main.appendChild(h('p', { class: 'ok' }, t('Locked ✓. Letters are mapped. Nothing more to do for this round.')));
    main.appendChild(h('p', { class: 'note' }, t('Hand the device back to the event master. They enter their PIN to leave.')));
    main.appendChild(h('button', { class: 'danger', disabled: State.ballotsFor(k).length > 0, onclick: function () {
      checkPin(ev.helperPins[k], t('Helper PIN to redo'), function () {
        if (!confirm(t('Clear this mapping and redo it?'))) return;
        State.update(function (s) { delete s.letters[k]; if (s.helperPins) delete s.helperPins[k]; });
      });
    } }, t('Redo mapping')));
  } else {
    head.appendChild(h('button', { onclick: function () {
      if (!confirm(t('Leave without saving? The shuffle will be discarded.'))) return;
      exit();
    } }, t('Cancel')));
    var nums = []; for (var i = 1; i <= n; i++) nums.push(i);
    var used = {}, dup = false;
    letters.forEach(function (l) { var v = draft[l]; if (v) { if (used[v]) dup = true; used[v] = true; } });
    var complete = letters.every(function (l) { return draft[l]; }) && !dup;

    main.appendChild(h('p', { class: 'note' }, t('Put the cup numbers (stickers underneath) on the table letters. Each number exactly once.')));
    main.appendChild(h('button', { class: 'primary', onclick: function () {
      var p = shuffle(nums);
      letters.forEach(function (l, i2) { draft[l] = p[i2]; });
      App.render();
    } }, t('Shuffle for me')));
    main.appendChild(h('ul', { class: 'plain' }, letters.map(function (l) {
      return h('li', { class: 'row' }, h('span', { class: 'letter' }, l),
        selectEl([{ value: '', label: '—' }].concat(nums.map(function (x) { return { value: x, label: String(x) }; })),
          draft[l] || '', function (v) { draft[l] = v ? +v : 0; App.render(); }));
    })));
    if (dup) main.appendChild(h('p', { class: 'warn' }, t('A number is used more than once.')));
    main.appendChild(h('h3', null, t('Your PIN')));
    main.appendChild(h('p', { class: 'note' }, t('Choose a PIN (4+ digits) that only you know. It is needed to redo the mapping after saving.')));
    main.appendChild(field(t('PIN'), h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', value: hd.pin,
      oninput: function (e) { hd.pin = e.target.value; }, onchange: function () { App.render(); } })));
    main.appendChild(field(t('Repeat PIN'), h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', value: hd.pin2,
      oninput: function (e) { hd.pin2 = e.target.value; }, onchange: function () { App.render(); } })));
    if (hd.pin && hd.pin2 && hd.pin !== hd.pin2) main.appendChild(h('p', { class: 'warn' }, t('PINs do not match.')));
    main.appendChild(h('button', { class: 'primary', disabled: !complete, onclick: function () {
      if (!/^\d{4,}$/.test(hd.pin) || hd.pin !== hd.pin2) { toast(t('Set a matching PIN of 4+ digits')); return; }
      State.update(function (s) {
        if (!s.helperPins) s.helperPins = {};
        s.letters[k] = JSON.parse(JSON.stringify(draft)); s.helperPins[k] = hd.pin;
      });
      App.helperDraft = null; toast(t('Saved and locked'));
    } }, t('Save & lock')));
  }
  root.appendChild(main);
};
