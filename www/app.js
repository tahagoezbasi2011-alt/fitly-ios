/* Fitly – UI & navigation */
(() => {
  const S = () => window.FitlyStore;
  const D = () => window.FITLY_DATA;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const DAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  let route = { name: 'home', params: {} };
  let obStep = 0;
  let obData = {};
  let trainFilters = { cat: null, level: null, duration: null, equip: null };
  let workoutSession = null;
  let workoutTimer = null;
  let fastingTick = null;
  let weightRange = '1m';
  let foodSearchMeal = 'Frühstück';

  // ── utils ──
  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Guten Morgen';
    if (h < 18) return 'Guten Tag';
    return 'Guten Abend';
  }

  function formatDate(d = new Date()) {
    return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function formatNum(n) {
    return new Intl.NumberFormat('de-DE').format(n);
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._id);
    toast._id = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function monIndex() {
    return (new Date().getDay() + 6) % 7;
  }

  // ── navigation ──
  function navigate(name, params = {}) {
    route = { name, params };
    if (workoutTimer && name !== 'player') {
      // keep timer only on player
    }
    render();
    window.scrollTo(0, 0);
  }

  function setNavVisible(vis) {
    $('#bottom-nav').classList.toggle('hidden', !vis);
  }

  // ── Onboarding ──
  const OB_STEPS = [
    { key: 'name', title: 'Wie heißt du?', lead: 'Dein Name erscheint auf der Startseite.' },
    { key: 'age', title: 'Wie alt bist du?', lead: 'Hilft bei Kalorien- und Planberechnung.' },
    { key: 'gender', title: 'Geschlecht', lead: 'Optional – für genauere Schätzungen.' },
    { key: 'body', title: 'Größe & Gewicht', lead: 'Angaben in cm und kg.' },
    { key: 'goalWeight', title: 'Dein Zielgewicht', lead: 'Wohin möchtest du dich entwickeln?' },
    { key: 'level', title: 'Fitnesslevel', lead: 'Sei ehrlich – der Plan passt sich an.' },
    { key: 'goal', title: 'Hauptziel', lead: 'Worauf soll der Fokus liegen?' },
    { key: 'freq', title: 'Training pro Woche', lead: 'Wie oft möchtest du trainieren?' },
    { key: 'duration', title: 'Zeit pro Training', lead: 'Wie viel Zeit hast du typischerweise?' },
    { key: 'place', title: 'Wo trainierst du?', lead: 'Zuhause, Studio oder beides.' },
    { key: 'equipment', title: 'Welches Equipment?', lead: 'Mehrfachauswahl möglich.' },
    { key: 'types', title: 'Welche Trainingsarten magst du?', lead: 'Mehrfachauswahl möglich.' },
    { key: 'diet', title: 'Ernährungsweise', lead: 'Für passende Mahlzeiten-Vorschläge.' },
    { key: 'stepsWater', title: 'Tagesziele', lead: 'Schritte und Wasser – du kannst das später ändern.' },
  ];

  function renderOnboarding() {
    setNavVisible(false);
    const step = OB_STEPS[obStep];
    const total = OB_STEPS.length;
    const o = D().onboarding;
    let body = '';

    if (step.key === 'name') {
      body = `<div class="field"><label>Name</label><input id="ob-input" type="text" placeholder="z. B. Alex" value="${esc(obData.name || '')}" autocomplete="name"></div>`;
    } else if (step.key === 'age') {
      body = `<div class="field"><label>Alter</label><input id="ob-input" type="number" min="12" max="100" placeholder="28" value="${obData.age ?? ''}"></div>`;
    } else if (step.key === 'gender') {
      body = `<div class="option-grid">${o.genders.map(g =>
        `<button type="button" class="opt ${obData.gender === g ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'body') {
      body = `
        <div class="field"><label>Größe (cm)</label><input id="ob-height" type="number" min="120" max="230" placeholder="170" value="${obData.height ?? ''}"></div>
        <div class="field"><label>Gewicht (kg)</label><input id="ob-weight" type="number" min="35" max="250" step="0.1" placeholder="70" value="${obData.weight ?? ''}"></div>`;
    } else if (step.key === 'goalWeight') {
      body = `<div class="field"><label>Zielgewicht (kg)</label><input id="ob-input" type="number" min="35" max="250" step="0.1" placeholder="${obData.weight || 65}" value="${obData.goalWeight ?? ''}"></div>`;
    } else if (step.key === 'level') {
      body = `<div class="option-grid one">${o.levels.map(g =>
        `<button type="button" class="opt ${obData.level === g ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'goal') {
      body = `<div class="option-grid one">${o.goals.map(g =>
        `<button type="button" class="opt ${obData.goal === g ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'freq') {
      body = `<div class="option-grid">${o.daysPerWeek.map(g =>
        `<button type="button" class="opt ${obData.daysPerWeek === g ? 'on' : ''}" data-v="${g}">${g}× / Woche</button>`
      ).join('')}</div>`;
    } else if (step.key === 'duration') {
      body = `<div class="option-grid">${o.durations.map(g =>
        `<button type="button" class="opt ${obData.duration === g ? 'on' : ''}" data-v="${g}">${g} Min</button>`
      ).join('')}</div>`;
    } else if (step.key === 'place') {
      body = `<div class="option-grid one">${o.places.map(g =>
        `<button type="button" class="opt ${obData.place === g ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'equipment') {
      const sel = new Set(obData.equipment || []);
      body = `<div class="option-grid">${o.equipment.map(g =>
        `<button type="button" class="opt ${sel.has(g) ? 'on' : ''}" data-multi="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'types') {
      const sel = new Set(obData.workoutTypes || []);
      body = `<div class="option-grid">${o.workoutTypes.map(g =>
        `<button type="button" class="opt ${sel.has(g) ? 'on' : ''}" data-multi-types="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'diet') {
      body = `<div class="option-grid">${o.diets.map(g =>
        `<button type="button" class="opt ${obData.diet === g ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`;
    } else if (step.key === 'stepsWater') {
      body = `
        <div class="field"><label>Tägliches Schrittziel</label><input id="ob-steps" type="number" min="1000" max="30000" step="500" value="${obData.stepGoal || 8000}"></div>
        <div class="field"><label>Tägliches Wasserziel (Liter)</label><input id="ob-water" type="number" min="1" max="6" step="0.1" value="${obData.waterLiters || 2.5}"></div>`;
    }

    const dots = OB_STEPS.map((_, i) => `<i class="${i <= obStep ? 'on' : ''}"></i>`).join('');

    $('#app').innerHTML = `
      <div class="ob-wrap">
        <div class="ob-progress">${dots}</div>
        <div class="muted" style="font-size:0.85rem;font-weight:650;margin-bottom:8px">Schritt ${obStep + 1} von ${total}</div>
        <h1>${esc(step.title)}</h1>
        <p class="lead">${esc(step.lead)}</p>
        <div id="ob-body">${body}</div>
        <div class="ob-footer">
          ${obStep > 0 ? '<button type="button" class="btn btn-secondary" id="ob-back">Zurück</button>' : ''}
          <button type="button" class="btn btn-primary" id="ob-next">${obStep === total - 1 ? 'Plan erstellen' : 'Weiter'}</button>
        </div>
      </div>`;

    // option single select
    $$('#ob-body .opt[data-v]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.v;
        const k = step.key;
        if (k === 'gender') obData.gender = v;
        else if (k === 'level') obData.level = v;
        else if (k === 'goal') obData.goal = v;
        else if (k === 'freq') obData.daysPerWeek = Number(v);
        else if (k === 'duration') obData.duration = Number(v);
        else if (k === 'place') obData.place = v;
        else if (k === 'diet') obData.diet = v;
        renderOnboarding();
      });
    });
    $$('#ob-body .opt[data-multi]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.multi;
        const set = new Set(obData.equipment || []);
        if (set.has(v)) set.delete(v); else set.add(v);
        if (v === 'Kein Equipment') {
          obData.equipment = set.has(v) ? ['Kein Equipment'] : [...set];
        } else {
          set.delete('Kein Equipment');
          obData.equipment = [...set];
        }
        renderOnboarding();
      });
    });
    $$('#ob-body .opt[data-multi-types]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.multiTypes;
        const set = new Set(obData.workoutTypes || []);
        if (set.has(v)) set.delete(v); else set.add(v);
        obData.workoutTypes = [...set];
        renderOnboarding();
      });
    });

    $('#ob-back')?.addEventListener('click', () => { obStep--; renderOnboarding(); });
    $('#ob-next').addEventListener('click', () => {
      if (!collectObStep()) return;
      if (obStep < total - 1) {
        obStep++;
        renderOnboarding();
      } else {
        finishOnboarding();
      }
    });
    const focus = $('#ob-input') || $('#ob-height');
    focus?.focus();
  }

  function collectObStep() {
    const step = OB_STEPS[obStep];
    if (step.key === 'name') {
      const v = ($('#ob-input')?.value || '').trim();
      if (v.length < 1) { toast('Bitte gib deinen Namen ein'); return false; }
      obData.name = v;
    } else if (step.key === 'age') {
      const v = Number($('#ob-input')?.value);
      if (!v || v < 12 || v > 100) { toast('Bitte gültiges Alter eingeben'); return false; }
      obData.age = v;
    } else if (step.key === 'gender') {
      if (!obData.gender) { toast('Bitte auswählen'); return false; }
    } else if (step.key === 'body') {
      const h = Number($('#ob-height')?.value);
      const w = Number($('#ob-weight')?.value);
      if (!h || !w) { toast('Bitte Größe und Gewicht eingeben'); return false; }
      obData.height = h;
      obData.weight = w;
      obData.startWeight = w;
    } else if (step.key === 'goalWeight') {
      const v = Number($('#ob-input')?.value);
      if (!v) { toast('Bitte Zielgewicht eingeben'); return false; }
      obData.goalWeight = v;
    } else if (step.key === 'level') {
      if (!obData.level) { toast('Bitte Level wählen'); return false; }
    } else if (step.key === 'goal') {
      if (!obData.goal) { toast('Bitte Ziel wählen'); return false; }
    } else if (step.key === 'freq') {
      if (!obData.daysPerWeek) { toast('Bitte auswählen'); return false; }
    } else if (step.key === 'duration') {
      if (!obData.duration) { toast('Bitte auswählen'); return false; }
    } else if (step.key === 'place') {
      if (!obData.place) { toast('Bitte auswählen'); return false; }
    } else if (step.key === 'equipment') {
      if (!(obData.equipment || []).length) obData.equipment = ['Kein Equipment'];
    } else if (step.key === 'types') {
      if (!(obData.workoutTypes || []).length) obData.workoutTypes = ['Kraft'];
    } else if (step.key === 'diet') {
      if (!obData.diet) { toast('Bitte auswählen'); return false; }
    } else if (step.key === 'stepsWater') {
      obData.stepGoal = Number($('#ob-steps')?.value) || 8000;
      const liters = Number($('#ob-water')?.value) || 2.5;
      obData.waterLiters = liters;
      obData.waterGoalMl = Math.round(liters * 1000);
    }
    return true;
  }

  function finishOnboarding() {
    const profile = {
      name: obData.name,
      age: obData.age,
      gender: obData.gender,
      height: obData.height,
      weight: obData.weight,
      startWeight: obData.startWeight || obData.weight,
      goalWeight: obData.goalWeight,
      level: obData.level,
      goal: obData.goal,
      daysPerWeek: obData.daysPerWeek,
      duration: obData.duration,
      place: obData.place,
      equipment: obData.equipment || ['Kein Equipment'],
      workoutTypes: obData.workoutTypes || ['Kraft'],
      diet: obData.diet,
      stepGoal: obData.stepGoal || 8000,
      waterGoalMl: obData.waterGoalMl || 2500,
    };
    profile.calorieGoal = S().calcCalorieGoal(profile);
    profile.proteinGoal = Math.round((profile.calorieGoal * 0.3) / 4);
    profile.carbsGoal = Math.round((profile.calorieGoal * 0.4) / 4);
    profile.fatGoal = Math.round((profile.calorieGoal * 0.3) / 9);
    S().setProfile(profile);
    toast('Dein persönlicher Plan ist bereit 🎉');
    navigate('home');
  }

  // ── Home ──
  function renderHome() {
    setNavVisible(true);
    const p = S().get().profile;
    const day = S().getToday();
    const done = S().countCompletedTasks(day);
    const total = 6;
    const pct = Math.round((done / total) * 100);
    const st = S().get().streak;
    const waterL = (day.tasks.water.ml / 1000).toFixed(1).replace('.', ',');
    const waterGoalL = (day.tasks.water.goal / 1000).toFixed(1).replace('.', ',');
    const weightTxt = day.tasks.weight.kg
      ? `${String(day.tasks.weight.kg).replace('.', ',')} kg`
      : 'Heute noch nicht eingetragen';

    const tasks = [
      { key: 'workout', icon: '🏋️', title: 'Training', meta: day.tasks.workout.label || '—', route: day.tasks.workout.workoutId ? 'workoutDetail' : 'training', params: day.tasks.workout.workoutId ? { id: day.tasks.workout.workoutId } : {} },
      { key: 'water', icon: '💧', title: 'Wasser', meta: `${waterL} / ${waterGoalL} Liter`, route: 'water' },
      { key: 'steps', icon: '🚶', title: 'Schritte', meta: `${formatNum(day.tasks.steps.count)} / ${formatNum(day.tasks.steps.goal)}`, route: 'steps' },
      { key: 'nutrition', icon: '🍎', title: 'Ernährung', meta: `${formatNum(day.tasks.nutrition.kcal)} / ${formatNum(day.tasks.nutrition.goal)} kcal`, route: 'nutrition' },
      { key: 'weight', icon: '⚖️', title: 'Gewicht', meta: weightTxt, route: 'weight' },
      { key: 'mindset', icon: '🧠', title: 'Mindset', meta: day.tasks.mindset.label || '5 Minuten', route: 'mindset' },
    ];

    $('#app').innerHTML = `
      <div class="page">
        <div class="greet">
          <div>
            <h1>${greeting()}, ${esc(p.name)}</h1>
            <div class="date">${esc(formatDate())}</div>
          </div>
          <div class="streak-pill">🔥 ${st.current} Tage</div>
        </div>

        <div class="card day-progress mb-16">
          <div class="top">
            <span>Tagesfortschritt</span>
            <span>${done} von ${total} Aufgaben erledigt</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>

        <div class="section-label">Mein heutiger Plan</div>
        <div class="list-gap">
          ${tasks.map(t => `
            <button type="button" class="card card-click" data-go="${t.route}" data-id="${t.params?.id || ''}">
              <div class="card-row">
                <div class="card-icon">${t.icon}</div>
                <div class="card-body">
                  <div class="card-title">${t.title}</div>
                  <div class="card-meta">${esc(t.meta)}</div>
                </div>
                <div class="card-check ${day.tasks[t.key].done ? 'on' : ''}">✓</div>
              </div>
            </button>
          `).join('')}
        </div>

        <div class="section-label">Schnellzugriff</div>
        <div class="chips">
          <button type="button" class="chip" data-go="weekplan">Wochenplan</button>
          <button type="button" class="chip" data-go="fasting">Fasten</button>
          <button type="button" class="chip" data-go="meals">Mahlzeiten</button>
        </div>
      </div>`;

    bindGo();
    maybeCelebrate();
  }

  // ── Training catalog ──
  function renderTraining() {
    setNavVisible(true);
    const templates = D().workoutTemplates.filter(t => {
      if (trainFilters.cat && t.cat !== trainFilters.cat && !(t.tags || []).includes(trainFilters.cat)) return false;
      if (trainFilters.level && t.level !== trainFilters.level) return false;
      if (trainFilters.duration && t.duration !== trainFilters.duration) return false;
      if (trainFilters.equip === 'none' && t.equip !== 'none') return false;
      if (trainFilters.equip === 'equipment' && t.equip !== 'equipment') return false;
      return true;
    });

    $('#app').innerHTML = `
      <div class="page">
        <div class="page-title">Training</div>
        <div class="page-sub">Finde das passende Workout für heute.</div>

        <div class="section-label" style="margin-top:0">Kategorien</div>
        <div class="chips-scroll mb-12">
          <button type="button" class="chip ${!trainFilters.cat ? 'on' : ''}" data-fcat="">Alle</button>
          ${D().categories.map(c => `<button type="button" class="chip ${trainFilters.cat === c ? 'on' : ''}" data-fcat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>

        <div class="section-label">Level</div>
        <div class="chips-scroll mb-12">
          ${['Anfänger', 'Mittelstufe', 'Fortgeschritten'].map(l =>
            `<button type="button" class="chip ${trainFilters.level === l ? 'on' : ''}" data-flevel="${l}">${l}</button>`
          ).join('')}
          ${trainFilters.level ? '<button type="button" class="chip" data-flevel="">✕</button>' : ''}
        </div>

        <div class="section-label">Dauer</div>
        <div class="chips-scroll mb-12">
          ${[5, 10, 15, 20, 30].map(d =>
            `<button type="button" class="chip ${trainFilters.duration === d ? 'on' : ''}" data-fdur="${d}">${d} Min</button>`
          ).join('')}
          ${trainFilters.duration ? '<button type="button" class="chip" data-fdur="">✕</button>' : ''}
        </div>

        <div class="section-label">Equipment</div>
        <div class="chips mb-16">
          <button type="button" class="chip ${trainFilters.equip === 'none' ? 'on' : ''}" data-fequip="none">ohne Equipment</button>
          <button type="button" class="chip ${trainFilters.equip === 'equipment' ? 'on' : ''}" data-fequip="equipment">mit Equipment</button>
          ${trainFilters.equip ? '<button type="button" class="chip" data-fequip="">✕</button>' : ''}
        </div>

        <button type="button" class="btn btn-secondary mb-16" data-go="weekplan">📅 Wochenplan ansehen</button>

        <div class="list-gap">
          ${templates.length ? templates.map(t => `
            <button type="button" class="card card-click" data-go="workoutDetail" data-id="${t.id}">
              <div class="card-row">
                <div class="card-icon">${iconForCat(t.cat)}</div>
                <div class="card-body">
                  <div class="card-title">${esc(t.name)}</div>
                  <div class="card-meta">${t.duration} Min · ${esc(t.level)} · ${esc(t.cat)}</div>
                </div>
                <span class="muted">›</span>
              </div>
            </button>
          `).join('') : '<div class="empty">Keine Workouts für diese Filter. Filter zurücksetzen.</div>'}
        </div>
      </div>`;

    bindGo();
    $$('[data-fcat]').forEach(b => b.addEventListener('click', () => {
      trainFilters.cat = b.dataset.fcat || null;
      renderTraining();
    }));
    $$('[data-flevel]').forEach(b => b.addEventListener('click', () => {
      trainFilters.level = b.dataset.flevel || null;
      renderTraining();
    }));
    $$('[data-fdur]').forEach(b => b.addEventListener('click', () => {
      trainFilters.duration = b.dataset.fdur ? Number(b.dataset.fdur) : null;
      renderTraining();
    }));
    $$('[data-fequip]').forEach(b => b.addEventListener('click', () => {
      trainFilters.equip = b.dataset.fequip || null;
      renderTraining();
    }));
  }

  function iconForCat(cat) {
    const m = {
      Ganzkörper: '🏋️', Bauch: '🌀', Beine: '🦵', Po: '🍑', Rücken: '🦸', Brust: '💪',
      Arme: '🦾', Schultern: '🏔️', Cardio: '🏃', HIIT: '⚡', Pilates: '🧘', Yoga: '🕉️',
      Stretching: '🤸', Mobility: '🔓', Zuhause: '🏠', Fitnessstudio: '🏟️',
    };
    return m[cat] || '🏋️';
  }

  // ── Workout detail ──
  function renderWorkoutDetail() {
    setNavVisible(true);
    const t = D().workoutTemplates.find(x => x.id === route.params.id);
    if (!t) { navigate('training'); return; }
    const expanded = S().expandWorkout(t);
    const bodies = [...new Set(t.exercises.flatMap(e => {
      const ex = D().exercises.find(x => x.id === e.id);
      return ex?.body || [];
    }))];

    $('#app').innerHTML = `
      <div class="page full-view">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="training">←</button>
          <h1>${esc(t.name)}</h1>
        </div>
        <div class="stat-grid mb-16">
          <div class="stat-card"><div class="lbl">Dauer</div><div class="val">${t.duration} Min</div></div>
          <div class="stat-card"><div class="lbl">Level</div><div class="val" style="font-size:1rem">${esc(t.level)}</div></div>
          <div class="stat-card"><div class="lbl">Kalorien ≈</div><div class="val">${expanded.estCal}</div></div>
          <div class="stat-card"><div class="lbl">Übungen</div><div class="val">${expanded.steps.filter(s => !s.isRest).length}</div></div>
        </div>
        <div class="tag-row mb-12">${bodies.map(b => `<span class="mini-tag">${esc(b)}</span>`).join('')}</div>
        <div class="section-label">Übungen</div>
        <div class="list-gap mb-20">
          ${t.exercises.map(block => {
            const ex = D().exercises.find(x => x.id === block.id);
            return `<div class="card">
              <div class="card-row">
                <div class="card-icon">${ex?.icon || '🏋️'}</div>
                <div class="card-body">
                  <div class="card-title">${esc(ex?.name || block.id)}</div>
                  <div class="card-meta">${block.rounds}× ${block.work}s · Pause ${block.rest}s</div>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="start-workout">Training starten</button>
      </div>`;

    bindGo();
    $('#start-workout').addEventListener('click', () => startWorkout(t));
  }

  function startWorkout(template) {
    const expanded = S().expandWorkout(template);
    workoutSession = {
      template,
      steps: expanded.steps,
      index: 0,
      remaining: expanded.steps[0]?.work || 0,
      paused: false,
      startedAt: Date.now(),
      estCal: expanded.estCal,
      completedSteps: 0,
    };
    navigate('player');
    tickWorkout();
  }

  function tickWorkout() {
    clearInterval(workoutTimer);
    workoutTimer = setInterval(() => {
      if (!workoutSession || workoutSession.paused) return;
      workoutSession.remaining -= 1;
      if (workoutSession.remaining <= 0) {
        advanceExercise();
      } else {
        updatePlayerUI();
      }
    }, 1000);
  }

  function advanceExercise() {
    if (!workoutSession) return;
    workoutSession.completedSteps++;
    if (workoutSession.index >= workoutSession.steps.length - 1) {
      finishWorkout();
      return;
    }
    workoutSession.index++;
    workoutSession.remaining = workoutSession.steps[workoutSession.index].work;
    renderPlayer();
  }

  function finishWorkout() {
    clearInterval(workoutTimer);
    workoutTimer = null;
    const sess = workoutSession;
    const elapsedSec = Math.round((Date.now() - sess.startedAt) / 1000);
    const activeSteps = sess.steps.filter(s => !s.isRest).length;
    S().completeWorkout({
      workoutId: sess.template.id,
      name: sess.template.name,
      durationSec: elapsedSec,
      exercises: activeSteps,
      estCal: sess.estCal,
    });
    workoutSession = {
      ...sess,
      finished: true,
      elapsedSec,
      activeSteps,
    };
    renderPlayerDone();
  }

  function renderPlayer() {
    setNavVisible(false);
    const s = workoutSession;
    if (!s) { navigate('training'); return; }
    if (s.finished) { renderPlayerDone(); return; }
    const step = s.steps[s.index];
    const total = s.steps.length;
    const pct = Math.round((s.index / total) * 100);

    $('#app').innerHTML = `
      <div class="player">
        <div class="player-top">
          <button type="button" class="btn btn-ghost" id="wo-exit">Beenden</button>
          <div class="bold">${s.index + 1} / ${total}</div>
          <button type="button" class="btn btn-ghost" id="wo-skip">Skip</button>
        </div>
        <div class="player-progress">
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="player-stage">
          <div class="exercise-visual ${step.isRest ? 'rest' : ''}">${step.icon}</div>
          <h2>${esc(step.name)}</h2>
          <p class="cue">${esc(step.cue || '')}</p>
          <div class="timer" id="wo-timer">${formatDuration(s.remaining)}</div>
          <div class="timer-meta">${step.isRest ? 'Erholung' : 'Arbeitsphase'}</div>
        </div>
        <div class="player-controls">
          <button type="button" class="btn btn-secondary" id="wo-prev">Zurück</button>
          <button type="button" class="btn btn-primary" id="wo-pause">${s.paused ? 'Weiter' : 'Pause'}</button>
          <button type="button" class="btn btn-secondary" id="wo-next">Weiter</button>
        </div>
      </div>`;

    $('#wo-pause').addEventListener('click', () => {
      s.paused = !s.paused;
      renderPlayer();
    });
    $('#wo-skip').addEventListener('click', () => advanceExercise());
    $('#wo-next').addEventListener('click', () => advanceExercise());
    $('#wo-prev').addEventListener('click', () => {
      if (s.index > 0) {
        s.index--;
        s.remaining = s.steps[s.index].work;
        renderPlayer();
      }
    });
    $('#wo-exit').addEventListener('click', () => {
      if (confirm('Training wirklich beenden?')) {
        clearInterval(workoutTimer);
        workoutTimer = null;
        workoutSession = null;
        navigate('training');
      }
    });
  }

  function updatePlayerUI() {
    const el = $('#wo-timer');
    if (el && workoutSession) el.textContent = formatDuration(workoutSession.remaining);
  }

  function renderPlayerDone() {
    setNavVisible(false);
    const s = workoutSession;
    const st = S().get().streak;
    $('#app').innerHTML = `
      <div class="page full-view">
        <div class="done-banner">
          <div style="font-size:2.4rem">🎉</div>
          <h2>Training abgeschlossen</h2>
          <p style="opacity:0.9">Starke Leistung!</p>
        </div>
        <div class="stat-grid mb-16">
          <div class="stat-card"><div class="lbl">Dauer</div><div class="val">${formatDuration(s.elapsedSec)}</div></div>
          <div class="stat-card"><div class="lbl">Übungen</div><div class="val">${s.activeSteps}</div></div>
          <div class="stat-card"><div class="lbl">Kalorien ≈</div><div class="val">${s.estCal}</div></div>
          <div class="stat-card"><div class="lbl">Streak</div><div class="val">🔥 ${st.current}</div></div>
        </div>
        <button type="button" class="btn btn-primary mb-12" data-go="home">Zur Startseite</button>
        <button type="button" class="btn btn-secondary" data-go="training">Mehr Workouts</button>
      </div>`;
    workoutSession = null;
    bindGo();
  }

  // ── Week plan ──
  function renderWeekPlan() {
    setNavVisible(true);
    const plan = S().get().weekPlan;
    const today = monIndex();
    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Wochenplan</h1>
        </div>
        <p class="page-sub">Tippe auf einen Tag, um ihn zu ändern.</p>
        <div class="week-list">
          ${plan.map(d => `
            <button type="button" class="week-item ${d.day === today ? 'today' : ''}" data-edit-day="${d.day}">
              <div class="day">${DAYS[d.day]}</div>
              <div>
                <div class="lbl">${esc(d.label)}</div>
                <div class="tag">${d.type === 'workout' ? 'Training' : d.type === 'walk' ? 'Aktivpause' : 'Erholung'}</div>
              </div>
              <span class="muted">✎</span>
            </button>
          `).join('')}
        </div>
        <button type="button" class="btn btn-secondary mt-16" id="regen-plan">Plan neu generieren</button>
      </div>`;
    bindGo();
    $('#regen-plan').addEventListener('click', () => {
      S().regeneratePlan();
      toast('Wochenplan aktualisiert');
      renderWeekPlan();
    });
    $$('[data-edit-day]').forEach(btn => {
      btn.addEventListener('click', () => openDayEditor(Number(btn.dataset.editDay)));
    });
  }

  function openDayEditor(dayIndex) {
    const templates = D().workoutTemplates;
    const current = S().get().weekPlan.find(d => d.day === dayIndex);
    showSheet(`
      <h2>${DAYS[dayIndex]} ändern</h2>
      <p class="soft mb-12">Wähle Training oder Pause.</p>
      <div class="list-gap" style="max-height:50vh;overflow:auto">
        <button type="button" class="card card-click" data-set-rest="rest"><div class="card-title">Pause / Erholung</div></button>
        <button type="button" class="card card-click" data-set-rest="walk"><div class="card-title">Pause / Spaziergang</div></button>
        ${templates.map(t => `
          <button type="button" class="card card-click" data-set-wo="${t.id}">
            <div class="card-title">${esc(t.name)}</div>
            <div class="card-meta">${t.duration} Min · ${esc(t.level)}</div>
          </button>
        `).join('')}
      </div>
    `);
    $$('[data-set-rest]').forEach(b => b.addEventListener('click', () => {
      const type = b.dataset.setRest;
      S().setWeekDay(dayIndex, {
        type,
        label: type === 'walk' ? 'Pause / Spaziergang' : (dayIndex === 6 ? 'Erholung' : 'Pause'),
        workoutId: null,
      });
      hideSheet();
      renderWeekPlan();
      toast('Tag aktualisiert');
    }));
    $$('[data-set-wo]').forEach(b => b.addEventListener('click', () => {
      const t = templates.find(x => x.id === b.dataset.setWo);
      S().setWeekDay(dayIndex, { type: 'workout', label: t.name, workoutId: t.id, cat: t.cat });
      hideSheet();
      renderWeekPlan();
      toast('Training gesetzt');
    }));
  }

  // ── Water ──
  function renderWater() {
    setNavVisible(true);
    const day = S().getToday();
    const ml = day.tasks.water.ml;
    const goal = day.tasks.water.goal;
    const hist = S().getWaterHistory(7);
    const max = Math.max(...hist.map(h => h.goal), 1);

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Wasser</h1>
        </div>
        <div class="card water-hero">
          <div class="emoji">💧</div>
          <div class="big">${(ml / 1000).toFixed(1).replace('.', ',')} L / ${(goal / 1000).toFixed(1).replace('.', ',')} L</div>
          <div class="sub">${Math.min(100, Math.round((ml / goal) * 100))} % des Tagesziels</div>
          <div class="progress-track mt-12"><div class="progress-fill" style="width:${Math.min(100, (ml / goal) * 100)}%"></div></div>
        </div>
        <div class="big-actions">
          <button type="button" class="btn btn-secondary" data-water="250">+ 250 ml</button>
          <button type="button" class="btn btn-primary" data-water="500">+ 500 ml</button>
        </div>
        <button type="button" class="btn btn-ghost" style="width:100%" id="water-undo">− 250 ml</button>
        <div class="section-label">Tagesziel anpassen</div>
        <div class="chips mb-16">
          ${[1.5, 2, 2.5, 3, 3.5].map(l => {
            const m = Math.round(l * 1000);
            return `<button type="button" class="chip ${goal === m ? 'on' : ''}" data-wgoal="${m}">${String(l).replace('.', ',')} L</button>`;
          }).join('')}
        </div>
        <div class="section-label">Verlauf (7 Tage)</div>
        <div class="card">
          <div class="bar-chart">
            ${hist.map(h => {
              const hPct = Math.max(4, (h.ml / max) * 100);
              const ok = h.ml >= h.goal;
              const label = h.date.slice(8);
              return `<div class="bar-col"><div class="bar ${ok ? 'ok' : ''}" style="height:${hPct}%"></div><div class="lbl">${label}</div></div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    bindGo();
    $$('[data-water]').forEach(b => b.addEventListener('click', () => {
      S().addWater(Number(b.dataset.water));
      toast('Wasser hinzugefügt');
      renderWater();
    }));
    $('#water-undo').addEventListener('click', () => {
      S().addWater(-250);
      renderWater();
    });
    $$('[data-wgoal]').forEach(b => b.addEventListener('click', () => {
      S().setWaterGoal(Number(b.dataset.wgoal));
      toast('Wasserziel aktualisiert');
      renderWater();
    }));
  }

  // ── Steps ──
  function renderSteps() {
    setNavVisible(true);
    const day = S().getToday();
    const p = S().get().profile;
    const count = day.tasks.steps.count;
    const goal = day.tasks.steps.goal;
    const metrics = S().estimateStepsMetrics(count, p.weight);

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Schritte</h1>
        </div>
        <div class="card water-hero">
          <div class="emoji">🚶</div>
          <div class="big">${formatNum(count)} / ${formatNum(goal)}</div>
          <div class="sub">Schritte heute</div>
          <div class="progress-track mt-12"><div class="progress-fill" style="width:${Math.min(100, (count / goal) * 100)}%"></div></div>
        </div>
        <div class="stat-grid mt-16 mb-16">
          <div class="stat-card"><div class="lbl">Distanz</div><div class="val">${String(metrics.distanceKm).replace('.', ',')} km</div></div>
          <div class="stat-card"><div class="lbl">Aktive kcal ≈</div><div class="val">${metrics.activeCal}</div></div>
          <div class="stat-card"><div class="lbl">Tagesziel</div><div class="val" style="font-size:1.05rem">${formatNum(goal)}</div></div>
          <div class="stat-card"><div class="lbl">Status</div><div class="val" style="font-size:1.05rem">${count >= goal ? '✓ Geschafft' : 'Unterwegs'}</div></div>
        </div>
        <div class="section-label">Manuell eintragen</div>
        <div class="field"><input id="steps-input" type="number" min="0" max="100000" placeholder="z. B. 6428" value="${count || ''}"></div>
        <button type="button" class="btn btn-primary" id="steps-save">Schritte speichern</button>
        <p class="soft mt-12" style="font-size:0.88rem;line-height:1.4">
          Automatische Schrittzählung ist im Browser eingeschränkt. Wenn dein Gerät Daten bereitstellt, werden sie übernommen – sonst einfach manuell eintragen.
        </p>
        <button type="button" class="btn btn-secondary mt-12" id="steps-try-sensor">Sensor-Daten versuchen</button>
      </div>`;
    bindGo();
    $('#steps-save').addEventListener('click', () => {
      const v = Number($('#steps-input').value);
      if (Number.isNaN(v) || v < 0) { toast('Ungültige Zahl'); return; }
      S().setSteps(v);
      toast('Schritte gespeichert');
      renderSteps();
    });
    $('#steps-try-sensor').addEventListener('click', tryStepSensor);
  }

  async function tryStepSensor() {
    // Pedometer is not widely available on web; try permissions + DeviceMotion as soft signal only.
    if ('permissions' in navigator) {
      try {
        // No standard 'accelerometer' step count; inform user.
      } catch { /* ignore */ }
    }
    toast('Keine automatischen Schritte verfügbar – bitte manuell eintragen');
  }

  // ── Nutrition ──
  function renderNutrition() {
    setNavVisible(true);
    const day = S().getToday();
    const p = S().get().profile;
    const n = day.tasks.nutrition;
    const pct = Math.min(100, Math.round((n.kcal / n.goal) * 100));

    const mealBlocks = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'].map(m => {
      const items = n.meals[m] || [];
      const sum = items.reduce((s, i) => s + i.kcal, 0);
      return `
        <div class="card">
          <div class="flex-between mb-8">
            <div class="card-title">${m}</div>
            <div class="soft">${sum} kcal</div>
          </div>
          ${items.length ? items.map((it, idx) => `
            <div class="food-item">
              <div>
                <div class="bold" style="font-size:0.95rem">${esc(it.name)}</div>
                <div class="muted" style="font-size:0.8rem">${it.amount} ${esc(it.unit)} · ${it.kcal} kcal</div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-rm-meal="${m}" data-rm-idx="${idx}">✕</button>
            </div>
          `).join('') : '<div class="muted" style="font-size:0.9rem">Noch nichts eingetragen</div>'}
          <button type="button" class="btn btn-secondary btn-sm mt-12" data-add-meal="${m}">+ Essen hinzufügen</button>
        </div>`;
    }).join('');

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Kalorien</h1>
        </div>
        <div class="card mb-12">
          <div class="flex-between mb-8">
            <div class="big bold" style="font-size:1.6rem">${formatNum(n.kcal)} / ${formatNum(n.goal)} kcal</div>
            <div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
          </div>
          <div class="macros">
            <div class="macro-row">
              <div class="name">Protein</div>
              <div class="progress-track"><div class="progress-fill p" style="width:${Math.min(100, (n.protein / (p.proteinGoal || 150)) * 100)}%"></div></div>
              <div class="val">${n.protein} / ${p.proteinGoal || 150} g</div>
            </div>
            <div class="macro-row">
              <div class="name">Kohlenh.</div>
              <div class="progress-track"><div class="progress-fill c" style="width:${Math.min(100, (n.carbs / (p.carbsGoal || 250)) * 100)}%"></div></div>
              <div class="val">${n.carbs} / ${p.carbsGoal || 250} g</div>
            </div>
            <div class="macro-row">
              <div class="name">Fett</div>
              <div class="progress-track"><div class="progress-fill f" style="width:${Math.min(100, (n.fat / (p.fatGoal || 70)) * 100)}%"></div></div>
              <div class="val">${n.fat} / ${p.fatGoal || 70} g</div>
            </div>
          </div>
        </div>
        <div class="chips mb-16">
          <button type="button" class="chip" data-go="foodSearch">Lebensmittel suchen</button>
          <button type="button" class="chip" data-go="meals">Mahlzeiten-Ideen</button>
        </div>
        <div class="list-gap">${mealBlocks}</div>
      </div>`;
    bindGo();
    $$('[data-add-meal]').forEach(b => b.addEventListener('click', () => {
      foodSearchMeal = b.dataset.addMeal;
      navigate('foodSearch');
    }));
    $$('[data-rm-meal]').forEach(b => b.addEventListener('click', () => {
      S().removeFood(b.dataset.rmMeal, Number(b.dataset.rmIdx));
      renderNutrition();
    }));
  }

  function renderFoodSearch() {
    setNavVisible(true);
    const q = (route.params.q || '').toLowerCase();
    const results = D().foods.filter(f => !q || f.name.toLowerCase().includes(q)).slice(0, 30);

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="nutrition">←</button>
          <h1>Lebensmittel</h1>
        </div>
        <p class="page-sub">Wird hinzugefügt zu: <strong>${esc(foodSearchMeal)}</strong></p>
        <div class="search-wrap">
          <span class="ico">🔍</span>
          <input id="food-q" type="search" placeholder="z. B. Banane" value="${esc(route.params.q || '')}">
        </div>
        <div class="list-gap">
          ${results.map(f => `
            <button type="button" class="card card-click" data-food="${f.id}">
              <div class="card-row">
                <div class="card-icon">${f.icon}</div>
                <div class="card-body">
                  <div class="card-title">${esc(f.name)}</div>
                  <div class="card-meta">${f.kcal} kcal / ${f.base} ${f.unit} · P ${f.protein}g</div>
                </div>
                <span class="muted">›</span>
              </div>
            </button>
          `).join('')}
        </div>
      </div>`;
    bindGo();
    const input = $('#food-q');
    let t;
    input.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        route.params.q = input.value;
        renderFoodSearch();
        $('#food-q')?.focus();
        const el = $('#food-q');
        if (el) el.selectionStart = el.selectionEnd = el.value.length;
      }, 180);
    });
    $$('[data-food]').forEach(b => b.addEventListener('click', () => openFoodAmount(b.dataset.food)));
  }

  function openFoodAmount(foodId) {
    const f = D().foods.find(x => x.id === foodId);
    if (!f) return;
    const presets = f.unit === 'g' || f.unit === 'ml'
      ? [50, 100, 150, 200, 250]
      : [1, 2, 3];
    showSheet(`
      <h2>${f.icon} ${esc(f.name)}</h2>
      <p class="soft">pro ${f.base} ${f.unit}: ${f.kcal} kcal · P ${f.protein}g · K ${f.carbs}g · F ${f.fat}g</p>
      <div class="section-label">Menge (${f.unit})</div>
      <div class="qty-row" id="qty-presets">
        ${presets.map(p => `<button type="button" class="chip" data-qty="${p}">${p} ${f.unit}</button>`).join('')}
      </div>
      <div class="field"><label>Eigene Menge</label><input id="qty-input" type="number" min="1" value="${f.base}"></div>
      <div class="card mb-12" id="qty-preview"></div>
      <button type="button" class="btn btn-primary" id="qty-add">Zum ${esc(foodSearchMeal)} hinzufügen</button>
    `);

    const preview = () => {
      const amount = Number($('#qty-input').value) || f.base;
      const factor = amount / f.base;
      const kcal = Math.round(f.kcal * factor);
      const protein = Math.round(f.protein * factor * 10) / 10;
      const carbs = Math.round(f.carbs * factor * 10) / 10;
      const fat = Math.round(f.fat * factor * 10) / 10;
      $('#qty-preview').innerHTML = `<div class="bold">${kcal} kcal</div><div class="soft">P ${protein}g · K ${carbs}g · F ${fat}g</div>`;
      return { amount, kcal, protein, carbs, fat };
    };
    preview();
    $('#qty-input').addEventListener('input', preview);
    $$('[data-qty]').forEach(b => b.addEventListener('click', () => {
      $('#qty-input').value = b.dataset.qty;
      preview();
      $$('[data-qty]').forEach(x => x.classList.toggle('on', x === b));
    }));
    $('#qty-add').addEventListener('click', () => {
      const m = preview();
      S().addFood(foodSearchMeal, {
        foodId: f.id,
        name: f.name,
        amount: m.amount,
        unit: f.unit,
        kcal: m.kcal,
        protein: m.protein,
        carbs: m.carbs,
        fat: m.fat,
      });
      hideSheet();
      toast(`${f.name} hinzugefügt`);
      navigate('nutrition');
    });
  }

  // ── Meals ──
  function renderMeals() {
    setNavVisible(true);
    const p = S().get().profile;
    const tab = route.params.tab || 'Frühstück';
    const list = D().meals.filter(m => {
      if (m.meal !== tab) return false;
      if (p?.goal && m.goals && !m.goals.includes(p.goal)) return false;
      if (p?.diet && m.diets && !m.diets.includes(p.diet) && p.diet !== 'Allesesser') {
        // still show if Allesesser meals or matching
        if (!m.diets.includes(p.diet)) return false;
      }
      return true;
    });
    // fallback if filter too strict
    const shown = list.length ? list : D().meals.filter(m => m.meal === tab);

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="nutrition">←</button>
          <h1>Mahlzeiten</h1>
        </div>
        <div class="tabs">
          ${['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'].map(t =>
            `<button type="button" class="tab ${tab === t ? 'on' : ''}" data-mtab="${t}">${t === 'Mittagessen' ? 'Mittag' : t === 'Abendessen' ? 'Abend' : t}</button>`
          ).join('')}
        </div>
        <div class="list-gap">
          ${shown.map(m => `
            <button type="button" class="card card-click" data-meal="${m.id}">
              <div class="meal-card">
                <div class="meal-thumb">${m.icon}</div>
                <div>
                  <div class="card-title">${esc(m.name)}</div>
                  <div class="card-meta">${m.kcal} kcal · P ${m.protein}g · K ${m.carbs}g · F ${m.fat}g</div>
                </div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>`;
    bindGo();
    $$('[data-mtab]').forEach(b => b.addEventListener('click', () => {
      route.params.tab = b.dataset.mtab;
      renderMeals();
    }));
    $$('[data-meal]').forEach(b => b.addEventListener('click', () => openMealDetail(b.dataset.meal)));
  }

  function openMealDetail(id) {
    const m = D().meals.find(x => x.id === id);
    if (!m) return;
    showSheet(`
      <div class="center mb-12" style="font-size:3rem">${m.icon}</div>
      <h2 class="center">${esc(m.name)}</h2>
      <div class="tag-row" style="justify-content:center">
        <span class="mini-tag">${m.kcal} kcal</span>
        <span class="mini-tag">P ${m.protein}g</span>
        <span class="mini-tag">K ${m.carbs}g</span>
        <span class="mini-tag">F ${m.fat}g</span>
      </div>
      <div class="section-label">Zutaten</div>
      <ul class="soft" style="padding-left:18px;line-height:1.6">${m.ingredients.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <div class="section-label">Zubereitung</div>
      <ol class="soft" style="padding-left:18px;line-height:1.6">${m.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <button type="button" class="btn btn-primary mt-16" id="log-meal">Als ${esc(m.meal)} loggen</button>
    `);
    $('#log-meal').addEventListener('click', () => {
      S().addFood(m.meal, {
        foodId: m.id,
        name: m.name,
        amount: 1,
        unit: 'Portion',
        kcal: m.kcal,
        protein: m.protein,
        carbs: m.carbs,
        fat: m.fat,
      });
      hideSheet();
      toast('Mahlzeit geloggt');
      navigate('nutrition');
    });
  }

  // ── Weight ──
  function renderWeight() {
    setNavVisible(true);
    const p = S().get().profile;
    const series = S().getWeightSeries(weightRange);
    const current = p.weight;
    const start = p.startWeight || current;
    const goal = p.goalWeight;
    const progress = goal === start ? 100 : Math.min(100, Math.max(0, Math.round(((start - current) / (start - goal)) * 100)));
    const progressDisplay = goal < start ? progress : (goal === start ? 0 : Math.min(100, Math.max(0, Math.round(((current - start) / (goal - start)) * 100))));

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Gewicht</h1>
        </div>
        <div class="stat-grid mb-16">
          <div class="stat-card"><div class="lbl">Aktuell</div><div class="val">${fmtKg(current)}</div></div>
          <div class="stat-card"><div class="lbl">Ziel</div><div class="val">${fmtKg(goal)}</div></div>
          <div class="stat-card"><div class="lbl">Start</div><div class="val">${fmtKg(start)}</div></div>
          <div class="stat-card"><div class="lbl">Fortschritt</div><div class="val">${progressDisplay}%</div></div>
        </div>
        <div class="card mb-16">
          <div class="section-label" style="margin-top:0">Heute eintragen</div>
          <div class="field"><input id="weight-input" type="number" step="0.1" min="30" max="300" placeholder="kg" value="${current}"></div>
          <button type="button" class="btn btn-primary" id="weight-save">Speichern</button>
        </div>
        <div class="chips mb-12">
          ${[['7d', '7 Tage'], ['1m', '1 Monat'], ['3m', '3 Monate'], ['all', 'Gesamt']].map(([k, l]) =>
            `<button type="button" class="chip ${weightRange === k ? 'on' : ''}" data-wr="${k}">${l}</button>`
          ).join('')}
        </div>
        <div class="chart-box">
          ${renderWeightSvg(series)}
        </div>
      </div>`;
    bindGo();
    $('#weight-save').addEventListener('click', () => {
      const v = Number($('#weight-input').value);
      if (!v) { toast('Bitte Gewicht eingeben'); return; }
      S().logWeight(v);
      toast('Gewicht gespeichert');
      renderWeight();
    });
    $$('[data-wr]').forEach(b => b.addEventListener('click', () => {
      weightRange = b.dataset.wr;
      renderWeight();
    }));
  }

  function fmtKg(v) {
    return `${String(v).replace('.', ',')} kg`;
  }

  function renderWeightSvg(series) {
    if (!series.length) return '<div class="empty">Noch keine Einträge</div>';
    const w = 320, h = 160, pad = 16;
    const vals = series.map(s => s.kg);
    const min = Math.min(...vals) - 1;
    const max = Math.max(...vals) + 1;
    const pts = series.map((s, i) => {
      const x = pad + (i / Math.max(1, series.length - 1)) * (w - pad * 2);
      const y = pad + (1 - (s.kg - min) / (max - min || 1)) * (h - pad * 2);
      return [x, y];
    });
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
    const area = `${line} L${pts[pts.length - 1][0]},${h - pad} L${pts[0][0]},${h - pad} Z`;
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <path d="${area}" fill="rgba(47,107,79,0.12)" />
      <path d="${line}" fill="none" stroke="#2f6b4f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#2f6b4f" />`).join('')}
    </svg>
    <div class="flex-between soft mt-8" style="font-size:0.8rem">
      <span>${series[0].date}</span>
      <span>${series[series.length - 1].kg} kg</span>
      <span>${series[series.length - 1].date}</span>
    </div>`;
  }

  // ── Progress ──
  function renderProgress() {
    setNavVisible(true);
    const st = S().get();
    const p = st.profile;
    const day = S().getToday();
    const weekWorkouts = Object.values(st.history).filter(h => {
      const d = new Date(h.date);
      const now = new Date();
      const diff = (now - d) / 86400000;
      return diff < 7 && (h.workoutsCompleted || []).length > 0;
    }).length;

    $('#app').innerHTML = `
      <div class="page">
        <div class="page-title">Fortschritt</div>
        <div class="page-sub">Dein Überblick auf einen Blick.</div>

        <div class="card mb-12">
          <div class="flex-between">
            <div>
              <div class="card-title">🔥 ${st.streak.current} Tage Streak</div>
              <div class="card-meta">Bester Rekord: ${st.streak.best} Tage</div>
            </div>
            <button type="button" class="chip soft-on" data-go="streak">Kalender</button>
          </div>
        </div>

        <div class="stat-grid mb-16">
          <button type="button" class="stat-card" data-go="weight" style="text-align:left">
            <div class="lbl">⚖️ Gewicht</div>
            <div class="val">${fmtKg(p.weight)}</div>
            <div class="sub">Ziel ${fmtKg(p.goalWeight)}</div>
          </button>
          <button type="button" class="stat-card" data-go="nutrition" style="text-align:left">
            <div class="lbl">🔥 Kalorien</div>
            <div class="val" style="font-size:1.1rem">${day.tasks.nutrition.kcal}</div>
            <div class="sub">von ${p.calorieGoal} kcal</div>
          </button>
          <button type="button" class="stat-card" data-go="water" style="text-align:left">
            <div class="lbl">💧 Wasser</div>
            <div class="val" style="font-size:1.1rem">${(day.tasks.water.ml / 1000).toFixed(1).replace('.', ',')} L</div>
            <div class="sub">Ziel ${(day.tasks.water.goal / 1000).toFixed(1).replace('.', ',')} L</div>
          </button>
          <button type="button" class="stat-card" data-go="steps" style="text-align:left">
            <div class="lbl">🚶 Schritte</div>
            <div class="val" style="font-size:1.05rem">${formatNum(day.tasks.steps.count)}</div>
            <div class="sub">von ${formatNum(day.tasks.steps.goal)}</div>
          </button>
          <button type="button" class="stat-card" data-go="training" style="text-align:left">
            <div class="lbl">🏋️ Trainings</div>
            <div class="val">${weekWorkouts}</div>
            <div class="sub">diese Woche</div>
          </button>
          <button type="button" class="stat-card" data-go="challenges" style="text-align:left">
            <div class="lbl">📈 Challenges</div>
            <div class="val">${Object.values(st.challenges).filter(c => c.completed).length}</div>
            <div class="sub">abgeschlossen</div>
          </button>
        </div>

        <div class="section-label">Schnell öffnen</div>
        <div class="chips">
          <button type="button" class="chip" data-go="weight">Gewichtskurve</button>
          <button type="button" class="chip" data-go="fasting">Fasten</button>
          <button type="button" class="chip" data-go="weekplan">Wochenplan</button>
        </div>
      </div>`;
    bindGo();
    maybeCelebrate();
  }

  // ── Streak calendar ──
  function renderStreak() {
    setNavVisible(true);
    const st = S().get();
    const cells = [];
    const now = new Date();
    // last 28 days
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = S().todayKey(d);
      const day = st.history[key];
      let cls = '';
      if (day) {
        if (S().isDaySufficient(day)) cls = 'ok';
        else if (S().countCompletedTasks(day) > 0) cls = 'partial';
      }
      if (key === S().todayKey()) cls += ' today';
      cells.push(`<div class="cal-cell ${cls}">${d.getDate()}</div>`);
    }

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="progress">←</button>
          <h1>Streak</h1>
        </div>
        <div class="card water-hero mb-16">
          <div class="emoji">🔥</div>
          <div class="big">${st.streak.current} Tage Streak</div>
          <div class="sub">Rekord: ${st.streak.best} Tage</div>
        </div>
        <div class="section-label">Letzte 28 Tage</div>
        <div class="card">
          <div class="cal-head">${DAYS_SHORT.map(d => `<div>${d}</div>`).join('')}</div>
          <div class="cal-grid">${cells.join('')}</div>
          <p class="soft mt-12" style="font-size:0.85rem">Grün = Tagesplan erfüllt · Hellgrün = teilweise</p>
        </div>
      </div>`;
    bindGo();
  }

  // ── Challenges ──
  function renderChallenges() {
    setNavVisible(true);
    const st = S().get();
    $('#app').innerHTML = `
      <div class="page">
        <div class="page-title">Challenges</div>
        <div class="page-sub">Kleine Ziele, große Wirkung.</div>
        <div class="list-gap">
          ${D().challenges.map(c => {
            const active = st.challenges[c.id];
            const prog = active ? active.progressDays.length : 0;
            const pct = Math.min(100, Math.round((prog / c.days) * 100));
            const status = active?.completed ? 'done' : active ? 'soft-on' : 'idle';
            const badge = active?.completed ? 'Geschafft' : active ? `Runde ${prog}/${c.days}` : 'Nicht gestartet';
            return `
              <div class="card challenge-card">
                <div class="top">
                  <div>
                    <div class="card-title">${c.icon} ${esc(c.name)}</div>
                    <div class="card-meta">${esc(c.desc)}</div>
                  </div>
                  <span class="badge ${status === 'done' ? 'done' : status === 'soft-on' ? '' : 'idle'}">${badge}</span>
                </div>
                <div class="soft mb-8" style="font-size:0.85rem">Dauer: ${c.days} Tage · Fortschritt: ${prog}/${c.days}</div>
                <div class="progress-track mb-12"><div class="progress-fill" style="width:${pct}%"></div></div>
                ${!active ? `<button type="button" class="btn btn-primary btn-sm" data-start-ch="${c.id}">Challenge starten</button>`
                  : active.completed ? `<div class="bold" style="color:var(--accent)">✓ Abgeschlossen</div>`
                  : `<div class="soft">Läuft seit ${active.started}</div>`}
              </div>`;
          }).join('')}
        </div>
      </div>`;
    bindGo();
    $$('[data-start-ch]').forEach(b => b.addEventListener('click', () => {
      S().startChallenge(b.dataset.startCh);
      toast('Challenge gestartet 🔥');
      renderChallenges();
    }));
  }

  // ── Fasting ──
  function renderFasting() {
    setNavVisible(true);
    const f = S().get().fasting;
    const protocols = ['12:12', '14:10', '16:8', '18:6'];

    let body;
    if (f?.active) {
      body = `
        <div class="card fast-timer">
          <div class="mode">FASTEN · ${esc(f.protocol)}</div>
          <div class="clock" id="fast-clock">--:--:--</div>
          <div class="remain" id="fast-remain">verbleibend</div>
          <div class="progress-track mt-16"><div class="progress-fill" id="fast-bar" style="width:0%"></div></div>
        </div>
        <button type="button" class="btn btn-primary mt-16" id="fast-complete">Als erledigt markieren</button>
        <button type="button" class="btn btn-secondary mt-12" id="fast-cancel">Abbrechen</button>`;
    } else {
      body = `
        <p class="page-sub">Wähle ein Protokoll und starte deinen Fastenfenster-Timer.</p>
        <div class="option-grid mb-16">
          ${protocols.map(p => `<button type="button" class="opt" data-proto="${p}">${p}</button>`).join('')}
        </div>
        <div class="section-label">Verlauf</div>
        <div class="card">
          ${(S().get().fastingHistory || []).slice(-5).reverse().map(h => `
            <div class="food-item">
              <div><div class="bold">${esc(h.protocol)}</div><div class="muted" style="font-size:0.8rem">${new Date(h.start).toLocaleString('de-DE')}</div></div>
              <div class="badge done">✓</div>
            </div>
          `).join('') || '<div class="empty">Noch keine Fastenzeiten</div>'}
        </div>`;
    }

    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Fasten</h1>
        </div>
        ${body}
      </div>`;
    bindGo();

    if (f?.active) {
      const update = () => {
        const now = Date.now();
        const left = Math.max(0, f.end - now);
        const total = f.end - f.start;
        const done = Math.min(100, ((now - f.start) / total) * 100);
        const h = Math.floor(left / 3600000);
        const m = Math.floor((left % 3600000) / 60000);
        const s = Math.floor((left % 60000) / 1000);
        const clock = $('#fast-clock');
        if (!clock) return;
        clock.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        $('#fast-remain').textContent = left > 0 ? 'verbleibend' : 'Zeit abgelaufen';
        $('#fast-bar').style.width = `${done}%`;
        if (left <= 0) {
          clearInterval(fastingTick);
          toast('Fastenzeit geschafft 🎉');
        }
      };
      update();
      clearInterval(fastingTick);
      fastingTick = setInterval(update, 1000);
      $('#fast-complete').addEventListener('click', () => {
        S().stopFasting(true);
        clearInterval(fastingTick);
        toast('Fasten gespeichert');
        renderFasting();
      });
      $('#fast-cancel').addEventListener('click', () => {
        if (confirm('Fasten abbrechen?')) {
          S().stopFasting(false);
          clearInterval(fastingTick);
          renderFasting();
        }
      });
    } else {
      $$('[data-proto]').forEach(b => b.addEventListener('click', () => {
        S().startFasting(b.dataset.proto);
        toast(`Fasten ${b.dataset.proto} gestartet`);
        renderFasting();
      }));
    }
  }

  // ── Mindset ──
  function renderMindset() {
    setNavVisible(true);
    const cats = [...new Set(D().mindset.map(m => m.cat))];
    $('#app').innerHTML = `
      <div class="page">
        <div class="detail-header">
          <button type="button" class="back-btn" data-go="home">←</button>
          <h1>Mindset</h1>
        </div>
        <p class="page-sub">Kurze Übungen für Kopf und Fokus (5–10 Min).</p>
        ${cats.map(cat => `
          <div class="section-label">${esc(cat)}</div>
          <div class="list-gap mb-8">
            ${D().mindset.filter(m => m.cat === cat).map(m => `
              <button type="button" class="card card-click" data-mind="${m.id}">
                <div class="card-row">
                  <div class="card-icon">${m.icon}</div>
                  <div class="card-body">
                    <div class="card-title">${esc(m.name)}</div>
                    <div class="card-meta">${m.minutes} Minuten</div>
                  </div>
                  <span class="muted">›</span>
                </div>
              </button>
            `).join('')}
          </div>
        `).join('')}
      </div>`;
    bindGo();
    $$('[data-mind]').forEach(b => b.addEventListener('click', () => openMindset(b.dataset.mind)));
  }

  function openMindset(id) {
    const m = D().mindset.find(x => x.id === id);
    if (!m) return;
    showSheet(`
      <div class="center" style="font-size:2.4rem">${m.icon}</div>
      <h2 class="center">${esc(m.name)}</h2>
      <p class="center soft mb-12">${m.minutes} Minuten · ${esc(m.cat)}</p>
      <ol style="padding-left:18px;line-height:1.65" class="soft">
        ${m.steps.map(s => `<li>${esc(s)}</li>`).join('')}
      </ol>
      <button type="button" class="btn btn-primary mt-16" id="mind-done">Als erledigt markieren</button>
    `);
    $('#mind-done').addEventListener('click', () => {
      S().completeMindset(m.id);
      hideSheet();
      toast('Mindset erledigt ✨');
      navigate('home');
    });
  }

  // ── Profile ──
  function renderProfile() {
    setNavVisible(true);
    const p = S().get().profile;
    $('#app').innerHTML = `
      <div class="page">
        <div class="page-title">Profil</div>
        <div class="page-sub">Hallo ${esc(p.name)} – passe deine Daten an.</div>
        <div class="card mb-16">
          ${[
            ['Name', p.name, 'name', 'text'],
            ['Gewicht (kg)', p.weight, 'weight', 'number'],
            ['Zielgewicht (kg)', p.goalWeight, 'goalWeight', 'number'],
            ['Größe (cm)', p.height, 'height', 'number'],
            ['Trainingsziel', p.goal, 'goal', 'select-goal'],
            ['Trainingshäufigkeit', p.daysPerWeek, 'daysPerWeek', 'select-days'],
            ['Fitnesslevel', p.level, 'level', 'select-level'],
            ['Wasserziel (ml)', p.waterGoalMl, 'waterGoalMl', 'number'],
            ['Schrittziel', p.stepGoal, 'stepGoal', 'number'],
            ['Kalorienziel', p.calorieGoal, 'calorieGoal', 'number'],
          ].map(([label, val, key, type]) => `
            <div class="profile-row">
              <div class="k">${label}</div>
              <button type="button" class="v" data-edit="${key}" data-type="${type}">${esc(String(val))} ›</button>
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn btn-secondary mb-12" data-go="weekplan">Wochenplan bearbeiten</button>
        <button type="button" class="btn btn-secondary mb-12" id="regen-from-profile">Plan aus Profil neu erzeugen</button>
        <button type="button" class="btn btn-ghost" id="reset-app" style="width:100%;color:var(--danger)">App-Daten zurücksetzen</button>
      </div>`;
    bindGo();
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => editProfileField(b.dataset.edit, b.dataset.type)));
    $('#regen-from-profile').addEventListener('click', () => {
      S().regeneratePlan();
      toast('Plan aktualisiert');
    });
    $('#reset-app').addEventListener('click', () => {
      if (confirm('Wirklich alle lokalen Daten löschen und Onboarding neu starten?')) {
        S().resetAll();
        obStep = 0;
        obData = {};
        render();
      }
    });
  }

  function editProfileField(key, type) {
    const p = S().get().profile;
    const o = D().onboarding;
    if (type === 'select-goal') {
      showSheet(`<h2>Trainingsziel</h2><div class="option-grid one mt-12">${o.goals.map(g =>
        `<button type="button" class="opt ${p.goal === g ? 'on' : ''}" data-sv="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`);
      $$('[data-sv]').forEach(b => b.addEventListener('click', () => {
        applyProfileEdit(key, b.dataset.sv);
      }));
      return;
    }
    if (type === 'select-level') {
      showSheet(`<h2>Fitnesslevel</h2><div class="option-grid one mt-12">${o.levels.map(g =>
        `<button type="button" class="opt ${p.level === g ? 'on' : ''}" data-sv="${esc(g)}">${esc(g)}</button>`
      ).join('')}</div>`);
      $$('[data-sv]').forEach(b => b.addEventListener('click', () => applyProfileEdit(key, b.dataset.sv)));
      return;
    }
    if (type === 'select-days') {
      showSheet(`<h2>Trainingshäufigkeit</h2><div class="option-grid mt-12">${o.daysPerWeek.map(g =>
        `<button type="button" class="opt ${p.daysPerWeek === g ? 'on' : ''}" data-sv="${g}">${g}×</button>`
      ).join('')}</div>`);
      $$('[data-sv]').forEach(b => b.addEventListener('click', () => applyProfileEdit(key, Number(b.dataset.sv))));
      return;
    }
    showSheet(`
      <h2>Bearbeiten</h2>
      <div class="field mt-12"><input id="edit-val" type="${type === 'number' ? 'number' : 'text'}" value="${esc(String(p[key] ?? ''))}" step="any"></div>
      <button type="button" class="btn btn-primary" id="edit-save">Speichern</button>
    `);
    $('#edit-save').addEventListener('click', () => {
      let v = $('#edit-val').value;
      if (type === 'number') v = Number(v);
      applyProfileEdit(key, v);
    });
  }

  function applyProfileEdit(key, value) {
    const patch = { [key]: value };
    if (key === 'weight') {
      // also log? optional – just update profile
    }
    if (['weight', 'height', 'age', 'gender', 'goal', 'daysPerWeek'].includes(key)) {
      const p = { ...S().get().profile, ...patch };
      if (key !== 'calorieGoal') {
        patch.calorieGoal = S().calcCalorieGoal(p);
        patch.proteinGoal = Math.round((patch.calorieGoal * 0.3) / 4);
        patch.carbsGoal = Math.round((patch.calorieGoal * 0.4) / 4);
        patch.fatGoal = Math.round((patch.calorieGoal * 0.3) / 9);
      }
    }
    S().updateProfile(patch);
    if (['goal', 'daysPerWeek', 'level', 'duration', 'place'].includes(key)) {
      // soft regenerate suggestion
    }
    hideSheet();
    toast('Gespeichert');
    renderProfile();
  }

  // ── sheets ──
  function showSheet(html) {
    const ov = $('#overlay');
    ov.innerHTML = `<div class="sheet" style="position:relative"><div class="sheet-handle"></div><button type="button" class="close-x" id="sheet-close">✕</button>${html}</div>`;
    ov.classList.add('show');
    $('#sheet-close').addEventListener('click', hideSheet);
    ov.onclick = (e) => { if (e.target === ov) hideSheet(); };
  }
  function hideSheet() {
    $('#overlay').classList.remove('show');
    $('#overlay').innerHTML = '';
  }

  function maybeCelebrate() {
    if (S().get().celebrateRecord) {
      const box = $('#celebrate');
      box.classList.add('show');
      box.innerHTML = `
        <div class="box">
          <div class="big">🔥</div>
          <h2>Neuer persönlicher Rekord!</h2>
          <p>${S().get().streak.best} Tage Streak – weiter so!</p>
          <button type="button" class="btn btn-primary" id="cele-ok">Super</button>
        </div>`;
      $('#cele-ok').addEventListener('click', () => {
        S().clearCelebrate();
        box.classList.remove('show');
        box.innerHTML = '';
      });
    }
  }

  function bindGo() {
    $$('[data-go]').forEach(el => {
      el.addEventListener('click', () => {
        const name = el.dataset.go;
        const id = el.dataset.id;
        navigate(name, id ? { id } : {});
      });
    });
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ── main render ──
  function render() {
    const state = S().get();
    if (!state.onboardingDone || !state.profile) {
      renderOnboarding();
      return;
    }
    // sync nav active
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === route.name ||
      (route.name === 'home' && b.dataset.nav === 'home') ||
      (['workoutDetail', 'weekplan', 'player'].includes(route.name) && b.dataset.nav === 'training' && route.name !== 'home') ||
      (['water', 'steps', 'nutrition', 'foodSearch', 'meals', 'weight', 'mindset', 'fasting', 'streak'].includes(route.name) && false)
    ));
    // clearer nav highlighting
    const navMap = {
      home: 'home', progress: 'progress', streak: 'progress',
      training: 'training', workoutDetail: 'training', weekplan: 'training', player: 'training',
      challenges: 'challenges',
      profile: 'profile',
    };
    const nav = navMap[route.name] || null;
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === nav));

    const map = {
      home: renderHome,
      training: renderTraining,
      workoutDetail: renderWorkoutDetail,
      player: renderPlayer,
      weekplan: renderWeekPlan,
      water: renderWater,
      steps: renderSteps,
      nutrition: renderNutrition,
      foodSearch: renderFoodSearch,
      meals: renderMeals,
      weight: renderWeight,
      progress: renderProgress,
      streak: renderStreak,
      challenges: renderChallenges,
      fasting: renderFasting,
      mindset: renderMindset,
      profile: renderProfile,
    };
    (map[route.name] || renderHome)();
  }

  function isStandalone() {
    return window.navigator.standalone === true
      || window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: fullscreen)').matches;
  }

  function isIos() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function showIosInstallHint() {
    if (!isIos() || isStandalone()) return;
    if (localStorage.getItem('fitly_install_dismissed') === '1') return;
    if ($('#ios-install-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'ios-install-banner';
    banner.innerHTML = `
      <div class="ios-install-card">
        <button type="button" class="ios-install-x" id="ios-install-x" aria-label="Schließen">✕</button>
        <div class="ios-install-emoji">📲</div>
        <h3>Fitly als App installieren</h3>
        <ol>
          <li>Unten auf <strong>Teilen</strong> tippen <span class="ios-share">□↑</span></li>
          <li><strong>„Zum Home-Bildschirm“</strong> wählen</li>
          <li><strong>Hinzufügen</strong> tippen</li>
        </ol>
        <p class="ios-install-note">Danach startest du Fitly wie jede andere App über das Icon.</p>
        <a class="btn btn-primary" href="/install" style="display:block;text-align:center;text-decoration:none;margin-top:12px">Anleitung öffnen</a>
        <button type="button" class="btn btn-ghost" id="ios-install-later" style="width:100%;margin-top:6px">Später</button>
      </div>`;
    document.body.appendChild(banner);
    const dismiss = () => {
      localStorage.setItem('fitly_install_dismissed', '1');
      banner.remove();
    };
    $('#ios-install-x', banner).addEventListener('click', dismiss);
    $('#ios-install-later', banner).addEventListener('click', dismiss);
  }

  function init() {
    // bottom nav
    $$('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.nav));
    });

    // ensure today exists
    if (S().get().onboardingDone) S().ensureToday();

    render();
    setTimeout(showIosInstallHint, 600);

    // midnight-ish refresh when returning
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && S().get().onboardingDone) {
        S().ensureToday();
        if (['home', 'progress'].includes(route.name)) render();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
