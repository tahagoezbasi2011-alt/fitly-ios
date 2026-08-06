/* Fitly – persistence, plan generation, daily stats */
window.FitlyStore = (() => {
  const KEY = 'fitly_v1';
  const D = () => window.FITLY_DATA;

  const defaultState = () => ({
    onboardingDone: false,
    profile: null,
    weekPlan: [], // [{day:0-6, type:'workout'|'rest'|'walk', workoutId?, label}]
    weightLog: [], // {date, kg}
    history: {}, // date -> dayData
    challenges: {}, // id -> {started, progressDays:[], completed}
    fasting: null, // {protocol, start, end, active}
    fastingHistory: [],
    streak: { current: 0, best: 0, lastDate: null },
    celebrateRecord: false,
  });

  function todayKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const s = { ...defaultState(), ...JSON.parse(raw) };
      return s;
    } catch {
      return defaultState();
    }
  }

  let state = load();

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function get() { return state; }

  function setProfile(profile) {
    state.profile = profile;
    state.onboardingDone = true;
    if (!state.weightLog.length && profile.weight) {
      state.weightLog.push({ date: todayKey(), kg: profile.weight });
    }
    state.weekPlan = generateWeekPlan(profile);
    ensureToday();
    recomputeTargets();
    save();
  }

  function updateProfile(partial) {
    state.profile = { ...state.profile, ...partial };
    recomputeTargets();
    // Refresh today's workout label from plan if needed
    ensureToday();
    save();
  }

  function recomputeTargets() {
    const p = state.profile;
    if (!p) return;
    if (!p.calorieGoal) p.calorieGoal = calcCalorieGoal(p);
    if (!p.proteinGoal) p.proteinGoal = Math.round((p.calorieGoal * 0.3) / 4);
    if (!p.carbsGoal) p.carbsGoal = Math.round((p.calorieGoal * 0.4) / 4);
    if (!p.fatGoal) p.fatGoal = Math.round((p.calorieGoal * 0.3) / 9);
  }

  function calcCalorieGoal(p) {
    // Mifflin-St Jeor
    const w = p.weight || 70;
    const h = p.height || 170;
    const age = p.age || 30;
    let bmr;
    if (p.gender === 'Männlich') bmr = 10 * w + 6.25 * h - 5 * age + 5;
    else if (p.gender === 'Weiblich') bmr = 10 * w + 6.25 * h - 5 * age - 161;
    else bmr = 10 * w + 6.25 * h - 5 * age - 78;
    const act = { 2: 1.375, 3: 1.55, 4: 1.55, 5: 1.725, 6: 1.725 }[p.daysPerWeek] || 1.45;
    let tdee = bmr * act;
    if (p.goal === 'Abnehmen') tdee -= 400;
    else if (p.goal === 'Muskeln aufbauen') tdee += 250;
    return Math.round(Math.max(1400, tdee));
  }

  function generateWeekPlan(profile) {
    const days = profile.daysPerWeek || 3;
    const place = profile.place || 'Zuhause';
    const equipPref = (profile.equipment || []).some(e => e !== 'Kein Equipment') ? 'equipment' : 'none';
    const duration = profile.duration || 20;
    const level = profile.level || 'Anfänger';
    const types = profile.workoutTypes || [];
    const templates = D().workoutTemplates;

    const pick = (cats, fallbackCats) => {
      const pool = templates.filter(t => {
        const catOk = cats.some(c => t.cat === c || (t.tags || []).includes(c));
        const placeOk = place === 'Beides' || (t.place || []).includes(place) || (t.place || []).includes('Zuhause');
        const equipOk = equipPref === 'none' ? t.equip === 'none' : true;
        const lvlOk = !level || t.level === level || (level === 'Fortgeschritten') || (level === 'Mittelstufe' && t.level !== 'Fortgeschritten');
        const durOk = Math.abs(t.duration - duration) <= 10 || t.duration <= duration;
        return catOk && placeOk && equipOk;
      });
      if (pool.length) {
        // prefer duration match
        pool.sort((a, b) => Math.abs(a.duration - duration) - Math.abs(b.duration - duration));
        return pool[0];
      }
      const fb = templates.filter(t => (fallbackCats || []).includes(t.cat) && (equipPref === 'none' ? t.equip === 'none' : true));
      return fb[0] || templates.find(t => t.equip === 'none') || templates[0];
    };

    // Map preferred week patterns by training days
    const patterns = {
      2: [0, 3],
      3: [0, 2, 4],
      4: [0, 2, 4, 5],
      5: [0, 1, 2, 4, 5],
      6: [0, 1, 2, 3, 4, 5],
    };
    const trainDays = new Set(patterns[days] || patterns[3]);
    const rotation = [];
    if (types.includes('Kraft') || !types.length) rotation.push('Ganzkörper', 'Beine', 'Oberkörper');
    if (types.includes('Cardio') || types.includes('HIIT')) rotation.push('Cardio');
    if (types.includes('Yoga') || types.includes('Pilates')) rotation.push('Yoga');
    if (types.includes('Stretching') || types.includes('Mobility')) rotation.push('Mobility');
    if (!rotation.length) rotation.push('Ganzkörper', 'Beine', 'Cardio');

    let r = 0;
    const plan = [];
    for (let d = 0; d < 7; d++) {
      if (!trainDays.has(d)) {
        if (d === 6) plan.push({ day: d, type: 'rest', label: 'Erholung' });
        else if (d === 1 || d === 3) plan.push({ day: d, type: 'walk', label: 'Pause / Spaziergang' });
        else plan.push({ day: d, type: 'rest', label: 'Pause' });
        continue;
      }
      const focus = rotation[r % rotation.length];
      r++;
      let w;
      if (focus === 'Oberkörper') w = pick(['Brust', 'Rücken', 'Arme', 'Schultern'], ['Ganzkörper']);
      else if (focus === 'Beine') w = pick(['Beine', 'Po'], ['Ganzkörper']);
      else if (focus === 'Cardio') w = pick(['Cardio', 'HIIT'], ['Cardio']);
      else if (focus === 'Yoga') w = pick(['Yoga', 'Pilates'], ['Stretching']);
      else if (focus === 'Mobility') w = pick(['Mobility', 'Stretching'], ['Stretching']);
      else w = pick(['Ganzkörper'], ['Ganzkörper']);
      plan.push({
        day: d,
        type: 'workout',
        workoutId: w.id,
        label: w.name,
        cat: w.cat,
      });
    }
    return plan;
  }

  function regeneratePlan() {
    if (!state.profile) return;
    state.weekPlan = generateWeekPlan(state.profile);
    ensureToday(true);
    save();
  }

  function setWeekDay(dayIndex, entry) {
    state.weekPlan = state.weekPlan.map(d => d.day === dayIndex ? { ...d, ...entry, day: dayIndex } : d);
    const today = new Date().getDay(); // 0 Sun
    const monBased = (today + 6) % 7; // 0 Mon
    if (dayIndex === monBased) {
      const day = ensureToday(true);
      if (entry.type === 'workout' && entry.workoutId) {
        day.tasks.workout = { ...day.tasks.workout, done: false, workoutId: entry.workoutId, label: entry.label };
      } else {
        day.tasks.workout = { ...day.tasks.workout, done: entry.type !== 'rest', label: entry.label, workoutId: null, optional: true };
      }
    }
    save();
  }

  function emptyDay(profile) {
    const p = profile || state.profile;
    const monBased = (new Date().getDay() + 6) % 7;
    const plan = state.weekPlan.find(x => x.day === monBased) || { type: 'rest', label: 'Pause' };
    const waterGoal = (p?.waterGoalMl) || 2500;
    const stepGoal = (p?.stepGoal) || 8000;
    const calGoal = p?.calorieGoal || calcCalorieGoal(p || { weight: 70, height: 170, age: 30, gender: 'Keine Angabe', daysPerWeek: 3, goal: 'Form halten' });
    return {
      date: todayKey(),
      tasks: {
        workout: {
          done: plan.type === 'rest',
          label: plan.type === 'workout' ? plan.label : plan.label,
          workoutId: plan.workoutId || null,
          optional: plan.type !== 'workout',
        },
        water: { done: false, ml: 0, goal: waterGoal },
        steps: { done: false, count: 0, goal: stepGoal },
        nutrition: { done: false, kcal: 0, protein: 0, carbs: 0, fat: 0, goal: calGoal, meals: { Frühstück: [], Mittagessen: [], Abendessen: [], Snacks: [] } },
        weight: { done: false, kg: null },
        mindset: { done: false, label: '5 Minuten', sessionId: null },
      },
      workoutsCompleted: [],
      fastingDone: false,
    };
  }

  function ensureToday(forceRefreshWorkout = false) {
    const key = todayKey();
    if (!state.history[key]) {
      state.history[key] = emptyDay();
    } else if (forceRefreshWorkout && state.profile) {
      const monBased = (new Date().getDay() + 6) % 7;
      const plan = state.weekPlan.find(x => x.day === monBased);
      if (plan && !state.history[key].tasks.workout.done) {
        state.history[key].tasks.workout.label = plan.label;
        state.history[key].tasks.workout.workoutId = plan.workoutId || null;
        state.history[key].tasks.workout.optional = plan.type !== 'workout';
      }
    }
    // sync goals from profile
    const p = state.profile;
    const day = state.history[key];
    if (p) {
      day.tasks.water.goal = p.waterGoalMl || day.tasks.water.goal;
      day.tasks.steps.goal = p.stepGoal || day.tasks.steps.goal;
      day.tasks.nutrition.goal = p.calorieGoal || day.tasks.nutrition.goal;
    }
    updateTaskFlags(day);
    return day;
  }

  function updateTaskFlags(day) {
    day.tasks.water.done = day.tasks.water.ml >= day.tasks.water.goal;
    day.tasks.steps.done = day.tasks.steps.count >= day.tasks.steps.goal;
    day.tasks.nutrition.done = day.tasks.nutrition.kcal > 0 && day.tasks.nutrition.kcal >= day.tasks.nutrition.goal * 0.7;
    // weight optional – done if logged today
    day.tasks.weight.done = !!day.tasks.weight.kg;
  }

  function getToday() {
    return ensureToday();
  }

  function countCompletedTasks(day) {
    const t = day.tasks;
    // Rest days: workout auto-done doesn't force
    const keys = ['workout', 'water', 'steps', 'nutrition', 'weight', 'mindset'];
    return keys.filter(k => t[k].done).length;
  }

  function isDaySufficient(day) {
    // "ausreichend" = at least 4 of 6 OR (workout + water + steps)
    const n = countCompletedTasks(day);
    if (n >= 4) return true;
    const t = day.tasks;
    return t.workout.done && t.water.done && (t.steps.done || t.mindset.done);
  }

  function refreshStreak() {
    const key = todayKey();
    const day = state.history[key];
    if (!day || !isDaySufficient(day)) {
      // don't break streak until day ends; only update if yesterday chain
      return;
    }
    if (state.streak.lastDate === key) return;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yKey = todayKey(y);
    if (state.streak.lastDate === yKey || state.streak.lastDate === key) {
      if (state.streak.lastDate !== key) {
        state.streak.current += 1;
        state.streak.lastDate = key;
      }
    } else if (!state.streak.lastDate) {
      state.streak.current = 1;
      state.streak.lastDate = key;
    } else {
      // check if lastDate was yesterday-ish break
      state.streak.current = 1;
      state.streak.lastDate = key;
    }
    if (state.streak.current > state.streak.best) {
      state.streak.best = state.streak.current;
      state.celebrateRecord = true;
    }
    updateChallengesOnDayComplete(key);
    save();
  }

  function markTask(task, done) {
    const day = ensureToday();
    day.tasks[task].done = done;
    save();
    refreshStreak();
  }

  function addWater(ml) {
    const day = ensureToday();
    day.tasks.water.ml = Math.max(0, day.tasks.water.ml + ml);
    updateTaskFlags(day);
    if (day.tasks.water.done) updateChallengeProgress('water', todayKey());
    save();
    refreshStreak();
  }

  function setWaterGoal(ml) {
    state.profile.waterGoalMl = ml;
    const day = ensureToday();
    day.tasks.water.goal = ml;
    updateTaskFlags(day);
    save();
  }

  function setSteps(count) {
    const day = ensureToday();
    day.tasks.steps.count = Math.max(0, Math.round(count));
    updateTaskFlags(day);
    if (day.tasks.steps.done) updateChallengeProgress('steps', todayKey());
    save();
    refreshStreak();
  }

  function addFood(mealType, foodEntry) {
    const day = ensureToday();
    if (!day.tasks.nutrition.meals[mealType]) day.tasks.nutrition.meals[mealType] = [];
    day.tasks.nutrition.meals[mealType].push(foodEntry);
    recomputeNutrition(day);
    save();
    refreshStreak();
  }

  function removeFood(mealType, index) {
    const day = ensureToday();
    day.tasks.nutrition.meals[mealType].splice(index, 1);
    recomputeNutrition(day);
    save();
  }

  function recomputeNutrition(day) {
    let kcal = 0, protein = 0, carbs = 0, fat = 0;
    Object.values(day.tasks.nutrition.meals).forEach(list => {
      list.forEach(f => {
        kcal += f.kcal; protein += f.protein; carbs += f.carbs; fat += f.fat;
      });
    });
    day.tasks.nutrition.kcal = Math.round(kcal);
    day.tasks.nutrition.protein = Math.round(protein * 10) / 10;
    day.tasks.nutrition.carbs = Math.round(carbs * 10) / 10;
    day.tasks.nutrition.fat = Math.round(fat * 10) / 10;
    updateTaskFlags(day);
  }

  function logWeight(kg) {
    const key = todayKey();
    const day = ensureToday();
    day.tasks.weight.kg = kg;
    day.tasks.weight.done = true;
    state.profile.weight = kg;
    const existing = state.weightLog.findIndex(w => w.date === key);
    if (existing >= 0) state.weightLog[existing].kg = kg;
    else state.weightLog.push({ date: key, kg });
    state.weightLog.sort((a, b) => a.date.localeCompare(b.date));
    save();
    refreshStreak();
  }

  function completeWorkout(summary) {
    const day = ensureToday();
    day.tasks.workout.done = true;
    day.workoutsCompleted.push({ ...summary, at: Date.now() });
    updateChallengeProgress('workout', todayKey());
    save();
    refreshStreak();
  }

  function completeMindset(sessionId) {
    const day = ensureToday();
    day.tasks.mindset.done = true;
    day.tasks.mindset.sessionId = sessionId;
    save();
    refreshStreak();
  }

  function updateChallengeProgress(type, dateKey) {
    Object.keys(state.challenges).forEach(id => {
      const def = D().challenges.find(c => c.id === id);
      const ch = state.challenges[id];
      if (!def || !ch || ch.completed) return;
      if (def.type !== type && !(def.type === 'day_complete')) return;
      if (def.type === 'day_complete') return; // handled separately
      if (def.type === 'steps') {
        const day = state.history[dateKey];
        if (!day || day.tasks.steps.count < (def.target || 10000)) return;
      }
      if (!ch.progressDays.includes(dateKey)) {
        ch.progressDays.push(dateKey);
        if (ch.progressDays.length >= def.days) ch.completed = true;
      }
    });
  }

  function updateChallengesOnDayComplete(dateKey) {
    Object.keys(state.challenges).forEach(id => {
      const def = D().challenges.find(c => c.id === id);
      const ch = state.challenges[id];
      if (!def || !ch || ch.completed) return;
      if (def.type !== 'day_complete') return;
      if (!ch.progressDays.includes(dateKey)) {
        ch.progressDays.push(dateKey);
        if (ch.progressDays.length >= def.days) ch.completed = true;
      }
    });
  }

  function startChallenge(id) {
    if (state.challenges[id]) return;
    state.challenges[id] = { started: todayKey(), progressDays: [], completed: false };
    save();
  }

  function startFasting(protocol) {
    // protocol e.g. "16:8" -> fast hours 16
    const [fastH] = protocol.split(':').map(Number);
    const start = Date.now();
    const end = start + fastH * 3600 * 1000;
    state.fasting = { protocol, start, end, active: true };
    save();
  }

  function stopFasting(completed = false) {
    if (!state.fasting) return;
    if (completed || Date.now() >= state.fasting.end) {
      state.fastingHistory.push({
        protocol: state.fasting.protocol,
        start: state.fasting.start,
        end: Date.now(),
        completed: true,
      });
    }
    state.fasting = null;
    save();
  }

  function clearCelebrate() {
    state.celebrateRecord = false;
    save();
  }

  function getWaterHistory(days = 7) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = todayKey(d);
      const day = state.history[key];
      out.push({ date: key, ml: day?.tasks?.water?.ml || 0, goal: day?.tasks?.water?.goal || state.profile?.waterGoalMl || 2500 });
    }
    return out;
  }

  function getWeightSeries(range) {
    const log = state.weightLog || [];
    if (!log.length) return [];
    const now = new Date();
    let from = null;
    if (range === '7d') { from = new Date(now); from.setDate(from.getDate() - 7); }
    else if (range === '1m') { from = new Date(now); from.setMonth(from.getMonth() - 1); }
    else if (range === '3m') { from = new Date(now); from.setMonth(from.getMonth() - 3); }
    if (!from) return log.slice();
    const fromKey = todayKey(from);
    return log.filter(w => w.date >= fromKey);
  }

  function estimateStepsMetrics(steps, weightKg) {
    const distKm = steps * 0.00078; // rough
    const cal = Math.round(distKm * (weightKg || 70) * 0.9);
    return { distanceKm: Math.round(distKm * 100) / 100, activeCal: cal };
  }

  function expandWorkout(template) {
    const exMap = Object.fromEntries(D().exercises.map(e => [e.id, e]));
    const steps = [];
    (template.exercises || []).forEach(block => {
      for (let r = 0; r < (block.rounds || 1); r++) {
        steps.push({
          exerciseId: block.id,
          name: exMap[block.id]?.name || block.id,
          icon: exMap[block.id]?.icon || '🏋️',
          cue: exMap[block.id]?.cue || '',
          body: exMap[block.id]?.body || [],
          work: block.work,
          rest: block.rest,
          isRest: false,
        });
        if (block.rest > 0) {
          steps.push({
            exerciseId: 'rest',
            name: 'Pause',
            icon: '⏸️',
            cue: 'Atme ruhig, bereite dich vor.',
            body: [],
            work: block.rest,
            rest: 0,
            isRest: true,
          });
        }
      }
    });
    // drop trailing rest
    if (steps.length && steps[steps.length - 1].isRest) steps.pop();
    const totalSec = steps.reduce((s, x) => s + x.work, 0);
    const avgCal = steps.filter(s => !s.isRest).reduce((s, x) => {
      const ex = exMap[x.exerciseId];
      return s + ((ex?.calPerMin || 6) * (x.work / 60));
    }, 0);
    return { steps, totalSec, estCal: Math.round(avgCal) };
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  return {
    get, save, setProfile, updateProfile, regeneratePlan, setWeekDay,
    getToday, ensureToday, countCompletedTasks, isDaySufficient,
    markTask, addWater, setWaterGoal, setSteps, addFood, removeFood,
    logWeight, completeWorkout, completeMindset,
    startChallenge, startFasting, stopFasting, clearCelebrate,
    getWaterHistory, getWeightSeries, estimateStepsMetrics, expandWorkout,
    generateWeekPlan, calcCalorieGoal, todayKey, resetAll, refreshStreak,
  };
})();
