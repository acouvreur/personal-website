// Tooltips for the charts drawn by layouts/_shortcodes/chart.html.
//
// Every number is already on the page, as a label or in the "Show the numbers"
// table, so the tooltip only saves a trip: it never holds the only copy of a
// value. Hover and keyboard focus show the same thing. Text goes in with
// textContent, never innerHTML, because labels come from data files.
//
// Bars, segments and slices carry their tooltip in data-ch-* attributes. A
// line chart carries its series as JSON (data-ch-series) and gets a crosshair
// that snaps to the nearest point, from the pointer or the arrow keys.
(function () {
  if (window.acChartTips) return;
  window.acChartTips = true;

  var tip = document.createElement('div');
  tip.className = 'ac-chart-tip';
  tip.hidden = true;
  tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);

  var current = null;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function add(tag, cls, text) {
    var el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  // Value first and strong, the name second: the reader already knows which
  // mark they are on and wants the number. A short stroke of the mark's own
  // colour keys it, as a legend would.
  function row(color, value, name) {
    var head = add('div', 'ac-chart-tip__head');
    var key = add('span', 'ac-chart-tip__key');
    key.style.backgroundColor = color;
    head.appendChild(key);
    head.appendChild(add('strong', 'ac-chart-tip__value', value));
    if (name) head.appendChild(add('span', 'ac-chart-tip__label', name));
    return head;
  }

  function show(target) {
    if (target === current && !tip.hidden) return;
    current = target;
    tip.textContent = '';
    var mark = target.hasAttribute('data-ch-mark') ? target : target.querySelector('[data-ch-mark]');
    var color = '';
    if (mark) {
      var style = getComputedStyle(mark);
      color = mark instanceof SVGElement ? style.fill : style.backgroundColor;
    }
    tip.appendChild(row(color, target.dataset.chValue));
    tip.appendChild(add('div', 'ac-chart-tip__label', target.dataset.chLabel));
    if (target.dataset.chNote) tip.appendChild(add('div', 'ac-chart-tip__note', target.dataset.chNote));
    tip.hidden = false;
  }

  // Above the point by default, below when there is no room, never off screen.
  function place(x, y) {
    var gap = 12;
    var w = tip.offsetWidth;
    var h = tip.offsetHeight;
    var left = Math.max(8, Math.min(x + gap, window.innerWidth - w - 8));
    var top = y - h - gap;
    if (top < 8) top = y + gap;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  // ----- Line charts --------------------------------------------------------

  var activeLine = null;

  function lineData(plot) {
    if (!plot._ch) {
      var series = JSON.parse(plot.dataset.chSeries);
      var n = 0;
      series.forEach(function (s) { n = Math.max(n, s.values.length); });
      plot._ch = {
        series: series,
        n: n,
        start: Number(plot.dataset.chStart),
        step: Number(plot.dataset.chStep),
        offset: Number(plot.dataset.chOffset),
        yhi: Number(plot.dataset.chYhi),
        unit: plot.dataset.chUnit,
        decimals: Number(plot.dataset.chDecimals),
        cross: plot.querySelector('.ac-chart__cross'),
        dots: series.map(function (s) {
          var dot = add('div', 'ac-chart__ldot');
          var line = plot.querySelector('[data-ch-slot="' + s.slot + '"]');
          dot.style.backgroundColor = line ? getComputedStyle(line).stroke : '';
          dot.hidden = true;
          plot.appendChild(dot);
          return dot;
        })
      };
    }
    return plot._ch;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // The clock of the data's own time zone, not the reader's.
  function when(d, i) {
    var t = new Date((d.start + i * d.step + d.offset * 60) * 1000);
    return MONTHS[t.getUTCMonth()] + ' ' + t.getUTCDate() + ', ' + pad(t.getUTCHours()) + ':' + pad(t.getUTCMinutes());
  }

  function number(d, v) {
    var s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d.decimals, maximumFractionDigits: d.decimals });
    if (Number(s.replace(/,/g, '')) !== 0 && v < 0) s = '−' + s;
    return d.unit ? s + ' ' + d.unit : s;
  }

  function lineAt(plot, i) {
    var d = lineData(plot);
    i = Math.max(0, Math.min(d.n - 1, i));
    plot._i = i;
    if (activeLine && activeLine !== plot) clearLine();
    activeLine = plot;

    var x = i / (d.n - 1);
    d.cross.style.left = (x * 100) + '%';
    d.cross.hidden = false;

    tip.textContent = '';
    var box = plot.getBoundingClientRect();
    var topY = box.bottom;
    d.series.forEach(function (s, k) {
      var v = s.values[i];
      var dot = d.dots[k];
      if (v === undefined || v === null) { dot.hidden = true; return; }
      var y = 1 - v / d.yhi;
      dot.style.left = (x * 100) + '%';
      dot.style.top = (y * 100) + '%';
      dot.hidden = false;
      topY = Math.min(topY, box.top + y * box.height);
      tip.appendChild(row(dot.style.backgroundColor, number(d, v), d.series.length > 1 ? s.name : ''));
    });
    tip.appendChild(add('div', 'ac-chart-tip__label', when(d, i)));
    tip.hidden = false;
    current = plot;
    place(box.left + x * box.width, topY);
  }

  function clearLine() {
    if (!activeLine) return;
    var d = lineData(activeLine);
    d.cross.hidden = true;
    d.dots.forEach(function (dot) { dot.hidden = true; });
    activeLine = null;
  }

  function hide() {
    tip.hidden = true;
    current = null;
    clearLine();
  }

  // ----- Events --------------------------------------------------------------

  function closest(event, selector) {
    return event.target.closest ? event.target.closest(selector) : null;
  }

  document.addEventListener('pointermove', function (event) {
    var plot = closest(event, '[data-ch-line]');
    if (plot) {
      var box = plot.getBoundingClientRect();
      var d = lineData(plot);
      lineAt(plot, Math.round((event.clientX - box.left) / box.width * (d.n - 1)));
      return;
    }
    var target = closest(event, '[data-ch-value]');
    if (!target) {
      if (current && current !== document.activeElement) hide();
      return;
    }
    clearLine();
    show(target);
    place(event.clientX, event.clientY);
  });

  document.addEventListener('focusin', function (event) {
    var plot = closest(event, '[data-ch-line]');
    if (plot) {
      lineAt(plot, plot._i === undefined ? lineData(plot).n - 1 : plot._i);
      return;
    }
    var target = closest(event, '[data-ch-value]');
    if (!target) return;
    show(target);
    var box = target.getBoundingClientRect();
    var mark = target.querySelector('[data-ch-mark]');
    var anchor = mark ? mark.getBoundingClientRect() : box;
    place(anchor.left + anchor.width / 2, box.top);
  });

  document.addEventListener('focusout', hide);

  // Left and right move one point, with Shift an hour's worth, Home and End
  // jump to the ends.
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { hide(); return; }
    var plot = document.activeElement;
    if (!plot || !plot.hasAttribute || !plot.hasAttribute('data-ch-line')) return;
    var d = lineData(plot);
    var i = plot._i === undefined ? d.n - 1 : plot._i;
    var big = Math.max(1, Math.round(3600 / d.step));
    var moves = {
      ArrowLeft: i - (event.shiftKey ? big : 1),
      ArrowRight: i + (event.shiftKey ? big : 1),
      Home: 0,
      End: d.n - 1
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    lineAt(plot, moves[event.key]);
  });

  window.addEventListener('scroll', function () { if (!tip.hidden) hide(); }, { passive: true });
})();
