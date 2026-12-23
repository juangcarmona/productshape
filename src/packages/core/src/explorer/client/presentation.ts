// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const presentation = String.raw`
  /* ---------------------------------------------------------- presentation */

  var applyPresentation = function () {
    var a = state.cat.a;
    if (a) root.setAttribute('data-appearance', a);
    else root.removeAttribute('data-appearance');
    doc.body.setAttribute('data-master', state.cat.m === 'rail' ? 'rail' : 'open');
    var choices = doc.querySelectorAll('[data-appearance-set]');
    for (var i = 0; i < choices.length; i += 1) {
      choices[i].setAttribute('aria-pressed', String(choices[i].getAttribute('data-appearance-set') === (a || 'auto')));
    }
    doc.body.setAttribute('data-lens', state.cat.l === 'b' ? 'business' : 'off');
    var lens = doc.getElementById('lens-toggle');
    doc.body.setAttribute('data-panel', state.cat.l ? 'open' : 'closed');
    if (lens) {
      lens.setAttribute('aria-expanded', String(Boolean(state.cat.l)));
      lens.setAttribute('aria-label', state.cat.l ? 'Close panel' : 'Open panel');
      lens.title = (state.cat.l ? 'Close panel' : 'Open panel') + ' (l)';
    }
    if (EV) EV.coverage(state.cat.o === 'c');
    if (CI) CI.overlay(state.cat.o === 'u');
    var toggle = doc.getElementById('master-toggle');
    if (toggle) {
      var rail = state.cat.m === 'rail';
      toggle.setAttribute('aria-expanded', String(!rail));
      var label = rail ? 'Expand the artifact list (Ctrl+B)' : 'Collapse the artifact list to a kind rail (Ctrl+B)';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
    }
  };
  var setPresentation = function (changes) {
    go({ view: state.view, id: state.id, cat: catWith(state.cat, changes), unknown: state.unknown }, 'replace', false);
  };
  var toggleMaster = function () {
    setPresentation({ m: state.cat.m === 'rail' ? null : 'rail' });
  };
  /* The panel speaks the business's words unless the reader asked for the model's. */
  var panelMode = 'b';
  var toggleLens = function () {
    setPresentation({ l: state.cat.l ? null : panelMode });
  };
  /* At most one overlay is on: turning one on turns the other off. */
  var toggleOverlay = function (which) {
    return function () {
      setPresentation({ o: state.cat.o === which ? null : which });
    };
  };

  var toastTimer = null;
  var showToast = function (message) {
    var toast = doc.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.setAttribute('data-on', '');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.removeAttribute('data-on');
    }, 1800);
  };
  var copyText = function (text, message) {
    var fallback = function () {
      var area = doc.createElement('textarea');
      area.value = text;
      doc.body.appendChild(area);
      area.select();
      try {
        doc.execCommand('copy');
      } catch (err) {
        /* Nothing more to try; the text is still shown in the message. */
      }
      doc.body.removeChild(area);
      showToast(message);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast(message);
        }, fallback);
        return;
      }
    } catch (err) {
      /* Fall through to the selection-based copy. */
    }
    fallback();
  };

`;
