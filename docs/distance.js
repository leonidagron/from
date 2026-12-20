(() => {
  'use strict';
  const format = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
  const valid = ({km, min}) => Number.isFinite(km) && km > 0 && km <= 99999.99 &&
    Number.isInteger(min) && min > 0 && min <= 999999;
  // SameDistance weights journey duration more heavily than distance.
  function score(a, b) {
    return Math.round(100 * Math.max(0, 1 -
      (.5 * Math.abs(Math.log(a.km / b.km)) + .8 * Math.abs(Math.log(a.min / b.min)))));
  }
  function difference(a, b) {
    const d = Math.round((a.km - b.km) * 100) / 100;
    const t = a.min - b.min;
    const length = d ? 'на ' + format.format(Math.abs(d)) + ' км ' + (d > 0 ? 'длиннее' : 'короче') : 'той же длины';
    const time = t ? 'на ' + format.format(Math.abs(t)) + ' мин ' + (t > 0 ? 'больше' : 'меньше') : 'столько же времени';
    return 'Этот маршрут ' + length + '. В пути ' + time + '.';
  }
  window.mountDistance = (info, m) => {
    const trip = {km: Number(m.km), min: Number(m.minutes)};
    if (!valid(trip)) return;
    const bike = m.type === 1 || m.type === 'bike';
    const key = 'from-leonid.distance.' + (bike ? 'bike' : 'walk');
    const box = document.createElement('section');
    box.className = 'sd-compare';
    box.setAttribute('aria-label', 'Сравнение с привычным маршрутом');
    box.innerHTML = `
      <div class="sd-heading">
        <h3>Сравни со своим маршрутом</h3>
        <a href="https://samedistance-leonid.leonid-agron.chatgpt.site/" target="_blank" rel="noopener noreferrer" aria-label="Открыть SameDistance в новой вкладке">SameDistance <span aria-hidden="true">↗</span></a>
      </div>
      <div class="sd-fields">
        <label><span>Твой путь, км</span>
          <input type="text" inputmode="decimal" maxlength="8" autocomplete="off" enterkeyhint="next" aria-describedby="sd-feedback">
        </label>
        <label><span>Твоё время, мин</span>
          <input type="text" inputmode="numeric" maxlength="6" autocomplete="off" enterkeyhint="done" aria-describedby="sd-feedback">
        </label>
      </div>
      <output id="sd-feedback" aria-live="polite" aria-atomic="true"></output>
      <label class="sd-save"><input type="checkbox" autocomplete="off"> Запомнить в этом браузере</label>
      <div class="sd-warning" role="status" hidden></div>`;
    const [kmField, minField, remember] = box.querySelectorAll('input');
    const result = box.querySelector('output');
    const warning = box.querySelector('.sd-warning');
    kmField.placeholder = bike ? '15' : '3,5';
    minField.placeholder = bike ? '60' : '45';
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && valid(saved)) {
        kmField.value = String(saved.km).replace('.', ',');
        minField.value = String(saved.min);
        remember.checked = true;
      }
    } catch { /* Comparison also works with storage disabled. */ }
    function sync(change = false) {
      const rawKm = kmField.value.trim().replace(',', '.');
      const rawMin = minField.value.trim();
      const home = {
        km: /^\d{0,5}(?:\.\d{1,2})?$/.test(rawKm) ? Number(rawKm) : NaN,
        min: /^\d{1,6}$/.test(rawMin) ? Number(rawMin) : NaN
      };
      const badKm = !!rawKm && !(home.km > 0);
      const badMin = !!rawMin && !(home.min > 0);
      kmField.setAttribute('aria-invalid', String(badKm));
      minField.setAttribute('aria-invalid', String(badMin));
      result.classList.toggle('sd-ready', valid(home));
      if (valid(home)) {
        const match = document.createElement('strong');
        match.textContent = 'Сходство ' + score(trip, home) + '%';
        const copy = document.createElement('span');
        copy.textContent = difference(trip, home);
        result.replaceChildren(match, copy);
      } else {
        result.textContent = badKm ? 'Укажи расстояние в километрах, например 3,5.'
          : badMin ? 'Укажи целое число минут больше нуля.'
          : bike ? 'Введи длину и время привычной велопоездки.' : 'Введи длину и время привычной прогулки.';
      }
      if (!change) return;
      warning.hidden = true;
      try {
        if (remember.checked && valid(home)) localStorage.setItem(key, JSON.stringify(home));
        else if (!remember.checked) localStorage.removeItem(key);
      } catch {
        warning.textContent = remember.checked ? 'Браузер не разрешил сохранить данные.' : 'Браузер не разрешил удалить данные.';
        warning.hidden = false;
        remember.checked = false;
      }
    }
    for (const field of [kmField, minField]) field.addEventListener('input', () => sync(remember.checked));
    remember.addEventListener('change', () => sync(true));
    kmField.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); minField.focus(); } });
    minField.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); minField.blur(); } });
    sync();
    info.append(box);
  };
})();
