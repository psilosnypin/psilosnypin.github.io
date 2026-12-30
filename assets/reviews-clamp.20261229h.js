/* Review cards: clamp long reviews to about 6 lines with an accessible Read more toggle.
   The full review text stays in the HTML. Without JavaScript, reviews show in full. */
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('figure.review'));
  if (!cards.length) return;
  var states = [];

  function visible(el) { return el.getClientRects().length > 0; }

  function label(card, expanded) {
    var who = card.querySelector('figcaption strong');
    var name = who ? who.textContent.trim() : '';
    return (expanded ? 'Read less' : 'Read more') + (name ? ' of the review from ' + name : '');
  }

  function setExpanded(st, expanded) {
    st.expanded = expanded;
    st.bq.classList.toggle('is-clamped', !expanded);
    st.btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    st.btn.textContent = expanded ? 'Read less' : 'Read more';
    st.btn.setAttribute('aria-label', label(st.card, expanded));
  }

  function measure(st) {
    if (!visible(st.bq)) return;
    if (st.expanded) return;
    st.bq.classList.add('is-clamped');
    var overflows = st.bq.scrollHeight > st.bq.clientHeight + 2;
    if (overflows) {
      if (!st.btn) {
        var bq = st.bq;
        if (!bq.id) bq.id = 'review-text-' + (states.indexOf(st) + 1);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'review-toggle';
        btn.setAttribute('aria-controls', bq.id);
        btn.addEventListener('click', function () { setExpanded(st, !st.expanded); });
        bq.parentNode.insertBefore(btn, bq.nextSibling);
        st.btn = btn;
        setExpanded(st, false);
      }
      st.btn.hidden = false;
    } else {
      st.bq.classList.remove('is-clamped');
      if (st.btn) st.btn.hidden = true;
    }
  }

  cards.forEach(function (card) {
    var bq = card.querySelector('blockquote');
    if (bq) states.push({ card: card, bq: bq, btn: null, expanded: false });
  });

  function measureAll() { states.forEach(measure); }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureAll);
  measureAll();
  window.addEventListener('load', measureAll);

  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(measureAll, 120); });

  Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) {
    if (d.querySelector('figure.review')) d.addEventListener('toggle', measureAll);
  });
})();
