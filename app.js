const STORAGE_KEY = 'mr_mercado_tug_spa_state_v5';
const LEGACY_STORAGE_KEYS = [];
const STEP_PIXELS = 22;
const LETTERS = ['A', 'B', 'C', 'D'];

const DEFAULT_BANK_TEXT = `What does slope in a distance-time graph represent?
A) Mass
B) Speed*
C) Force
D) Voltage

The SI unit of force is ____.
Answer: newton

If I = 3 A and R = 4 ohm, find V.
Answer: 12

A wave has frequency 5 Hz and period ____ seconds.
Answer: 0.2

What type of heat transfer happens by direct contact?
Answer: conduction`;

const DEFAULT_CONFIG_SCALARS = {
  gameName: 'Mr. Mercado Tug of War',
  topic: 'Physics',
  classGroup: 'Groups Competition',
  groupCount: 15,
  questionCount: 15,
  questionTimeSec: 30,
  classTimeMin: 45,
  winSteps: 5
};

const els = {
  gameTitleDisplay: document.getElementById('game-title-display'),
  topicDisplay: document.getElementById('topic-display'),
  questionCounter: document.getElementById('question-counter'),
  questionTimer: document.getElementById('question-timer'),
  classTimer: document.getElementById('class-timer'),
  stepsToWin: document.getElementById('steps-to-win'),
  currentGroup: document.getElementById('current-group'),
  blueGroupPoints: document.getElementById('blue-group-points'),
  redGroupPoints: document.getElementById('red-group-points'),
  matchState: document.getElementById('match-state'),
  arenaTeam1Score: document.getElementById('arena-team1-score'),
  arenaTeam2Score: document.getElementById('arena-team2-score'),
  arenaGroupLabel: document.getElementById('arena-group-label'),
  arenaRoundTimer: document.getElementById('arena-round-timer'),
  seriesLabel: document.getElementById('series-label'),
  seriesBlue: document.getElementById('series-blue'),
  seriesRed: document.getElementById('series-red'),
  responseTimeBlue: document.getElementById('response-time-blue'),
  responseTimeRed: document.getElementById('response-time-red'),
  startGameBtn: document.getElementById('start-game-btn'),

  restartBtn: document.getElementById('restart-btn'),
  teacherAdminBtn: document.getElementById('teacherAdminBtn'),

  questionBlue: document.getElementById('question-blue'),
  questionRed: document.getElementById('question-red'),
  feedbackBlue: document.getElementById('feedback-blue'),
  feedbackRed: document.getElementById('feedback-red'),
  revealBlue: document.getElementById('reveal-blue'),
  revealRed: document.getElementById('reveal-red'),
  submitBlue: document.getElementById('submit-blue'),
  submitRed: document.getElementById('submit-red'),

  tugStage: document.getElementById('tug-stage'),
  ropeGroup: document.getElementById('rope-group'),
  markerBlue: document.getElementById('marker-blue'),
  markerRed: document.getElementById('marker-red'),
  arenaFx: document.getElementById('arena-fx'),
  roundMessage: document.getElementById('round-message'),
  nextRoundBtn: document.getElementById('next-round-btn'),

  adminOverlay: document.getElementById('admin-overlay'),
  closeAdminBtn: document.getElementById('close-admin-btn'),
  tabButtons: Array.from(document.querySelectorAll('.tab-btn')),
  tabPanels: Array.from(document.querySelectorAll('.admin-tab')),

  cfgGameName: document.getElementById('cfg-game-name'),
  cfgTopic: document.getElementById('cfg-topic'),
  cfgClassGroup: document.getElementById('cfg-class-group'),
  cfgQuestionCount: document.getElementById('cfg-question-count'),
  cfgQuestionTime: document.getElementById('cfg-question-time'),
  cfgClassTime: document.getElementById('cfg-class-time'),
  cfgWinSteps: document.getElementById('cfg-win-steps'),
  cfgGroupCount: document.getElementById('cfg-group-count'),

  cfgEditGroupSelect: document.getElementById('cfg-edit-group-select'),
  cfgAddGroupBtn: document.getElementById('cfg-add-group-btn'),
  cfgRemoveGroupBtn: document.getElementById('cfg-remove-group-btn'),
  cfgEditGroupName: document.getElementById('cfg-edit-group-name'),
  cfgGroupQuestionCount: document.getElementById('cfg-group-question-count'),
  cfgGroupQuestionTime: document.getElementById('cfg-group-question-time'),
  cfgGroupWinSteps: document.getElementById('cfg-group-win-steps'),
  cfgGroupProgress: document.getElementById('cfg-group-progress'),
  cfgCreateGroupsTitle: document.getElementById('create-groups-title'),

  cfgQuestions: document.getElementById('cfg-questions'),
  applyConfigBtn: document.getElementById('apply-config-btn'),
  adminSaveMsg: document.getElementById('admin-save-msg'),

  exportJsonBtn: document.getElementById('export-json-btn'),
  importJsonBtn: document.getElementById('import-json-btn'),
  importJsonFile: document.getElementById('import-json-file'),
  adminImportMsg: document.getElementById('admin-import-msg'),

  fireworksCanvas: document.getElementById('fireworks-canvas')
};

const state = {
  gameConfig: null,
  match: null,
  ticker: null,
  autoAdvanceTimer: null,
  stageEffectTimer: null,
  stageShakeTimer: null,
  fxCleanupTimer: null,
  fireworksFrame: null,
  fireworksStopTimer: null,
  audio: {
    ctx: null,
    enabled: true
  },
  inputDebounceTimers: {
    blue: null,
    red: null
  },
  adminDraft: {
    groups: [],
    activeGroupId: ''
  }
};

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function text(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function canonical(value) {
  return text(value).toLowerCase();
}

function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function formatElapsedSeconds(value) {
  if (!Number.isFinite(value) || value < 0) {
    return '--';
  }
  return formatTimer(Math.round(value));
}

function getAudioContext() {
  if (!state.audio.enabled) {
    return null;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }

  if (!state.audio.ctx) {
    try {
      state.audio.ctx = new AudioCtx();
    } catch {
      state.audio.ctx = null;
    }
  }
  return state.audio.ctx;
}

function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playTone({ freq = 220, freqEnd = null, duration = 0.12, type = 'sine', volume = 0.06 } = {}) {
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  if (freqEnd !== null && Number.isFinite(freqEnd)) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(0.8, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playPullSound(direction) {
  const up = direction > 0;
  playTone({ freq: up ? 210 : 240, freqEnd: up ? 120 : 145, duration: 0.16, type: 'sawtooth', volume: 0.055 });
  window.setTimeout(() => {
    playTone({ freq: up ? 130 : 150, duration: 0.08, type: 'triangle', volume: 0.045 });
  }, 44);
}

function playLockSound(isCorrect) {
  if (isCorrect) {
    playTone({ freq: 610, freqEnd: 850, duration: 0.11, type: 'triangle', volume: 0.045 });
  } else {
    playTone({ freq: 190, freqEnd: 120, duration: 0.14, type: 'square', volume: 0.04 });
  }
}

function playWinSound(winner) {
  const base = winner === 'blue' ? 520 : 460;
  playTone({ freq: base, duration: 0.08, type: 'triangle', volume: 0.06 });
  window.setTimeout(() => playTone({ freq: base * 1.25, duration: 0.1, type: 'triangle', volume: 0.058 }), 110);
  window.setTimeout(() => playTone({ freq: base * 1.52, duration: 0.14, type: 'triangle', volume: 0.056 }), 230);
}

function playFallSound() {
  playTone({ freq: 180, freqEnd: 60, duration: 0.28, type: 'sawtooth', volume: 0.05 });
}

function playImpactSound() {
  playTone({ freq: 120, freqEnd: 75, duration: 0.18, type: 'square', volume: 0.048 });
  window.setTimeout(() => {
    playTone({ freq: 82, duration: 0.12, type: 'triangle', volume: 0.034 });
  }, 60);
}

function playCrowdRush() {
  playTone({ freq: 320, freqEnd: 430, duration: 0.24, type: 'sawtooth', volume: 0.02 });
  window.setTimeout(() => {
    playTone({ freq: 280, freqEnd: 360, duration: 0.2, type: 'triangle', volume: 0.018 });
  }, 90);
}

function triggerStageShake(strong = false) {
  if (!els.tugStage) {
    return;
  }

  if (state.stageShakeTimer) {
    window.clearTimeout(state.stageShakeTimer);
    state.stageShakeTimer = null;
  }

  els.tugStage.classList.remove('stage-shake', 'stage-shake-strong');
  void els.tugStage.offsetWidth;
  els.tugStage.classList.add(strong ? 'stage-shake-strong' : 'stage-shake');

  state.stageShakeTimer = window.setTimeout(() => {
    els.tugStage.classList.remove('stage-shake', 'stage-shake-strong');
    state.stageShakeTimer = null;
  }, strong ? 560 : 310);
}

function spawnArenaFx({ side = 'blue', burst = 14, impact = false } = {}) {
  if (!els.arenaFx) {
    return;
  }

  const leftBase = side === 'blue' ? 25 : 75;
  const driftDir = side === 'blue' ? -1 : 1;

  for (let i = 0; i < burst; i += 1) {
    const puff = document.createElement('span');
    puff.className = 'dust-puff';
    const x = leftBase + (Math.random() * 14 - 7);
    const size = 14 + Math.random() * 26;
    const dur = 650 + Math.random() * 520;
    const bottom = 58 + Math.random() * 46;
    const drift = driftDir * (6 + Math.random() * 26);

    puff.style.setProperty('--x', `${x}%`);
    puff.style.setProperty('--size', `${size}px`);
    puff.style.setProperty('--dur', `${dur}ms`);
    puff.style.setProperty('--bottom', `${bottom}px`);
    puff.style.setProperty('--drift', `${drift}px`);
    els.arenaFx.appendChild(puff);
  }

  if (impact) {
    for (let i = 0; i < 7; i += 1) {
      const line = document.createElement('span');
      line.className = 'impact-line';
      const x = leftBase + (Math.random() * 10 - 5);
      const bottom = 80 + Math.random() * 42;
      const width = 18 + Math.random() * 34;
      const rot = (Math.random() * 80 - 40) * driftDir;

      line.style.setProperty('--x', `${x}%`);
      line.style.setProperty('--bottom', `${bottom}px`);
      line.style.setProperty('--w', `${width}px`);
      line.style.setProperty('--rot', `${rot}deg`);
      els.arenaFx.appendChild(line);
    }
  }

  if (state.fxCleanupTimer) {
    window.clearTimeout(state.fxCleanupTimer);
  }
  state.fxCleanupTimer = window.setTimeout(() => {
    if (els.arenaFx) {
      els.arenaFx.innerHTML = '';
    }
    state.fxCleanupTimer = null;
  }, 1500);
}

function groupNameFromIndex(index) {
  if (index >= 0 && index < 26) {
    return `Group ${String.fromCharCode(65 + index)}`;
  }
  return `Group ${index + 1}`;
}

function parseStrictNumber(value) {
  const cleaned = String(value || '').trim().replace(/,/g, '');
  if (!cleaned) {
    return null;
  }
  if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTolerance(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return null;
  }
  if (raw.endsWith('%')) {
    const num = parseStrictNumber(raw.slice(0, -1));
    if (num === null || num < 0) {
      return null;
    }
    return { mode: 'percent', value: num };
  }
  const num = parseStrictNumber(raw);
  if (num === null || num < 0) {
    return null;
  }
  return { mode: 'absolute', value: num };
}

function normalizeQuestion(input) {
  const type = text(input?.type).toLowerCase();
  const prompt = text(input?.prompt);

  if (!prompt || !['mcq', 'fill', 'numeric'].includes(type)) {
    return null;
  }

  const base = {
    id: input?.id || uid('q'),
    type,
    prompt,
    options: [],
    answer: {
      mode: type === 'mcq' ? 'choice' : type === 'numeric' ? 'number' : 'text',
      value: null,
      display: '',
      tolerance: null
    }
  };

  if (type === 'mcq') {
    const options = Array.isArray(input?.options)
      ? input.options
          .map((option, index) => {
            const key = text(option?.key || LETTERS[index]).toUpperCase();
            const optText = text(option?.text);
            if (!LETTERS.includes(key) || !optText) {
              return null;
            }
            return { key, text: optText };
          })
          .filter(Boolean)
      : [];

    const correctKey = text(input?.answer?.value).toUpperCase();
    const found = options.find((item) => item.key === correctKey);
    if (!found || options.length < 2) {
      return null;
    }

    base.options = options;
    base.answer.value = found.key;
    base.answer.display = `${found.key}) ${found.text}`;
    return base;
  }

  if (type === 'fill') {
    const ans = text(input?.answer?.display || input?.answer?.value);
    if (!ans) {
      return null;
    }
    base.answer.value = canonical(ans);
    base.answer.display = ans;
    return base;
  }

  const number = typeof input?.answer?.value === 'number' ? input.answer.value : parseStrictNumber(input?.answer?.value);
  if (number === null) {
    return null;
  }

  const tolerance = input?.answer?.tolerance?.mode
    ? {
        mode: input.answer.tolerance.mode,
        value: Number(input.answer.tolerance.value)
      }
    : null;

  base.answer.value = number;
  base.answer.display = String(number);
  base.answer.tolerance =
    tolerance && (tolerance.mode === 'absolute' || tolerance.mode === 'percent') && Number.isFinite(tolerance.value)
      ? tolerance
      : null;

  return base;
}

function parseOptionLine(line) {
  const match = line.match(/^([A-Da-d])[\).:\-]?\s*(.+)$/);
  if (!match) {
    return null;
  }

  let body = match[2].trim();
  const isCorrect = /\*\s*$/.test(body);
  body = body.replace(/\*\s*$/, '').trim();

  return {
    key: match[1].toUpperCase(),
    text: body,
    isCorrect
  };
}

function parseQuestionBlocks(rawText) {
  const blocks = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  const questions = [];
  const errors = [];

  blocks.forEach((block, blockIndex) => {
    const lines = block
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const promptParts = [];
    const options = [];
    let answerText = '';
    let toleranceText = '';

    for (const line of lines) {
      const option = parseOptionLine(line);
      if (option) {
        options.push(option);
        continue;
      }

      const ans = line.match(/^Answer\s*:\s*(.+)$/i);
      if (ans) {
        answerText = ans[1].trim();
        continue;
      }

      const tol = line.match(/^Tolerance\s*:\s*(.+)$/i);
      if (tol) {
        toleranceText = tol[1].trim();
        continue;
      }

      promptParts.push(line);
    }

    const prompt = text(promptParts.join(' '));
    if (!prompt) {
      errors.push(`Block ${blockIndex + 1}: missing prompt.`);
      return;
    }

    if (options.length) {
      const normalizedOptions = [];
      const map = new Map();
      let correctKey = '';

      for (const opt of options) {
        if (!LETTERS.includes(opt.key)) {
          continue;
        }
        map.set(opt.key, opt);
        if (opt.isCorrect) {
          correctKey = opt.key;
        }
      }

      LETTERS.forEach((letter) => {
        if (map.has(letter)) {
          normalizedOptions.push({ key: letter, text: map.get(letter).text });
        }
      });

      if (!correctKey) {
        errors.push(`Block ${blockIndex + 1}: MCQ requires * on the correct option.`);
        return;
      }

      const question = normalizeQuestion({
        type: 'mcq',
        prompt,
        options: normalizedOptions,
        answer: { value: correctKey }
      });

      if (!question) {
        errors.push(`Block ${blockIndex + 1}: invalid MCQ format.`);
        return;
      }

      questions.push(question);
      return;
    }

    if (!answerText) {
      errors.push(`Block ${blockIndex + 1}: missing Answer:.`);
      return;
    }

    const numericAnswer = parseStrictNumber(answerText);
    const tolerance = parseTolerance(toleranceText);

    if (numericAnswer !== null || tolerance !== null) {
      if (numericAnswer === null) {
        errors.push(`Block ${blockIndex + 1}: invalid numeric Answer.`);
        return;
      }

      const question = normalizeQuestion({
        type: 'numeric',
        prompt,
        answer: {
          value: numericAnswer,
          tolerance
        }
      });

      if (!question) {
        errors.push(`Block ${blockIndex + 1}: invalid numeric question.`);
        return;
      }

      questions.push(question);
      return;
    }

    const fill = normalizeQuestion({
      type: 'fill',
      prompt,
      answer: {
        value: answerText,
        display: answerText
      }
    });

    if (!fill) {
      errors.push(`Block ${blockIndex + 1}: invalid fill question.`);
      return;
    }

    questions.push(fill);
  });

  return {
    questions,
    errors,
    blocks
  };
}

function evaluateQuestion(question, inputValue) {
  if (!question) {
    return false;
  }

  if (question.type === 'mcq') {
    return text(inputValue).toUpperCase() === question.answer.value;
  }

  if (question.type === 'fill') {
    return canonical(inputValue) === question.answer.value;
  }

  const userNumber = parseStrictNumber(inputValue);
  if (userNumber === null) {
    return false;
  }

  const expected = Number(question.answer.value);
  const tolerance = question.answer.tolerance;

  if (!tolerance) {
    return Math.abs(userNumber - expected) <= 1e-9;
  }

  if (tolerance.mode === 'absolute') {
    return Math.abs(userNumber - expected) <= tolerance.value + 1e-9;
  }

  const margin = Math.max(Math.abs(expected) * (tolerance.value / 100), tolerance.value / 100);
  return Math.abs(userNumber - expected) <= margin + 1e-9;
}

function normalizePositiveInt(value, fallback, min = 1) {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < min) {
    return Math.max(min, Math.floor(Number(fallback || min)));
  }
  return parsed;
}

function createGroup(input, index) {
  const id = text(input?.id) || uid(`grp${index + 1}`);
  const name = text(input?.name) || groupNameFromIndex(index);

  let questionBank = Array.isArray(input?.questionBank)
    ? input.questionBank.map(normalizeQuestion).filter(Boolean)
    : [];

  let questionsText = typeof input?.questionsText === 'string' ? input.questionsText : '';

  if (!questionBank.length && questionsText) {
    questionBank = parseQuestionBlocks(questionsText).questions;
  }

  if (!questionsText && questionBank.length) {
    questionsText = bankToText(questionBank);
  }

  const questionCount = normalizePositiveInt(input?.questionCount, DEFAULT_CONFIG_SCALARS.questionCount, 1);
  const questionTimeSec = normalizePositiveInt(input?.questionTimeSec, DEFAULT_CONFIG_SCALARS.questionTimeSec, 30);
  const winSteps = normalizePositiveInt(input?.winSteps, DEFAULT_CONFIG_SCALARS.winSteps, 1);

  return {
    id,
    name,
    questionCount,
    questionTimeSec,
    winSteps,
    questionBank,
    questionsText
  };
}

function normalizeGroupsToCount(groups, count) {
  const normalized = Array.isArray(groups)
    ? groups
        .map((group, index) => createGroup(group, index))
        .filter((group) => Boolean(group && (group.name || group.questionsText || group.questionBank.length)))
    : [];

  if (!normalized.length) {
    return [];
  }

  return normalized.map((group, index) =>
    createGroup(
      {
        ...group,
        name: text(group.name) || groupNameFromIndex(index)
      },
      index
    )
  );
}

function ensureUniqueGroupNames(groups) {
  const seen = new Set();
  return groups.map((group, index) => {
    let name = text(group.name) || groupNameFromIndex(index);
    let key = canonical(name);
    if (seen.has(key)) {
      name = groupNameFromIndex(index);
      key = canonical(name);
    }
    seen.add(key);
    return createGroup({ ...group, name }, index);
  });
}

function createDefaultConfig() {
  return {
    ...DEFAULT_CONFIG_SCALARS,
    groups: []
  };
}

function enforceCompetitionRules(config) {
  config.questionCount = normalizePositiveInt(config.questionCount, DEFAULT_CONFIG_SCALARS.questionCount, 1);
  config.questionTimeSec = Math.max(
    30,
    normalizePositiveInt(config.questionTimeSec, DEFAULT_CONFIG_SCALARS.questionTimeSec, 30)
  );
  config.winSteps = normalizePositiveInt(config.winSteps, DEFAULT_CONFIG_SCALARS.winSteps, 1);
  config.classTimeMin = normalizePositiveInt(config.classTimeMin, DEFAULT_CONFIG_SCALARS.classTimeMin, 1);
  config.groupCount = Math.max(1, Math.floor(Number(config.groupCount || config.groups?.length || 1)));

  if (Array.isArray(config.groups)) {
    config.groups = config.groups.map((group, index) =>
      createGroup(
        {
          ...group,
          questionCount: group?.questionCount ?? config.questionCount,
          questionTimeSec: Math.max(
            30,
            normalizePositiveInt(group?.questionTimeSec ?? config.questionTimeSec, config.questionTimeSec, 30)
          ),
          winSteps: group?.winSteps ?? config.winSteps
        },
        index
      )
    );
  }
}

function normalizeScalarConfig(input) {
  const classGroupInput = text(input?.classGroup || input?.group);

  return {
    gameName: text(input?.gameName) || DEFAULT_CONFIG_SCALARS.gameName,
    topic: text(input?.topic) || DEFAULT_CONFIG_SCALARS.topic,
    classGroup: classGroupInput || DEFAULT_CONFIG_SCALARS.classGroup,
    groupCount: Math.max(1, Math.floor(Number(input?.groupCount || DEFAULT_CONFIG_SCALARS.groupCount))),
    questionCount: normalizePositiveInt(input?.questionCount, DEFAULT_CONFIG_SCALARS.questionCount, 1),
    questionTimeSec: normalizePositiveInt(input?.questionTimeSec, DEFAULT_CONFIG_SCALARS.questionTimeSec, 30),
    classTimeMin: normalizePositiveInt(input?.classTimeMin, DEFAULT_CONFIG_SCALARS.classTimeMin, 1),
    winSteps: normalizePositiveInt(input?.winSteps, DEFAULT_CONFIG_SCALARS.winSteps, 1)
  };
}

function normalizeConfig(input, legacyBank = null) {
  const base = normalizeScalarConfig(input);

  let groups = Array.isArray(input?.groups)
    ? input.groups
        .map((group, index) =>
          createGroup(
            {
              ...group,
              questionCount: group?.questionCount ?? base.questionCount,
              questionTimeSec: group?.questionTimeSec ?? base.questionTimeSec,
              winSteps: group?.winSteps ?? base.winSteps
            },
            index
          )
        )
        .filter(Boolean)
    : [];

  if (!groups.length && Array.isArray(legacyBank)) {
    const normalizedLegacyBank = legacyBank.map(normalizeQuestion).filter(Boolean);
    if (normalizedLegacyBank.length) {
      groups = [
        createGroup(
          {
            name: groupNameFromIndex(0),
            questionBank: normalizedLegacyBank,
            questionsText: bankToText(normalizedLegacyBank)
          },
          0
        )
      ];
    }
  }

  if (!groups.length) {
    groups = createDefaultConfig().groups;
  }

  const normalizedGroups = normalizeGroupsToCount(groups, base.groupCount || groups.length);

  return {
    ...base,
    groupCount: base.groupCount,
    groups: normalizedGroups
  };
}

function createInitialMatch(config) {
  return {
    phase: 'idle',
    round: 0,
    position: 0,
    winner: '',
    queue: [],
    cursor: 0,
    questionSecondsRemaining: Math.max(30, Number(config.questionTimeSec || 45)),
    classSecondsRemaining: Math.max(60, Number(config.classTimeMin || 45) * 60),
    current: {
      blue: null,
      red: null
    },
    answers: {
      blue: '',
      red: ''
    },
    finalAnswers: {
      blue: '',
      red: ''
    },
    submitted: {
      blue: false,
      red: false
    },
    responseSeconds: {
      blue: null,
      red: null
    },
    roundStartedAt: 0,
    started: false,
    currentGroupIndex: 0,
    blueGroupPoints: 0,
    redGroupPoints: 0,
    lastMessage: 'The system evaluates only after both teams answer.',
    lastMessageClass: ''
  };
}

function bankToText(bank) {
  if (!Array.isArray(bank) || !bank.length) {
    return '';
  }

  return bank
    .map((question) => {
      if (question.type === 'mcq') {
        const lines = [question.prompt];
        question.options.forEach((option) => {
          const star = option.key === question.answer.value ? '*' : '';
          lines.push(`${option.key}) ${option.text}${star}`);
        });
        return lines.join('\n');
      }

      if (question.type === 'fill') {
        return `${question.prompt}\nAnswer: ${question.answer.display}`;
      }

      const lines = [question.prompt, `Answer: ${question.answer.display}`];
      if (question.answer.tolerance) {
        const tol = question.answer.tolerance;
        lines.push(`Tolerance: ${tol.mode === 'percent' ? `${tol.value}%` : tol.value}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

function clampGroupIndex() {
  const maxIndex = Math.max(0, state.gameConfig.groups.length - 1);
  state.match.currentGroupIndex = Math.max(0, Math.min(maxIndex, Number(state.match.currentGroupIndex || 0)));
}

function getActiveGroup() {
  clampGroupIndex();
  return state.gameConfig.groups[state.match.currentGroupIndex] || null;
}

function getActiveQuestionBank() {
  return getActiveGroup()?.questionBank || [];
}

function getActiveGroupRules() {
  const active = getActiveGroup();
  return {
    questionCount: normalizePositiveInt(active?.questionCount, state.gameConfig.questionCount, 1),
    questionTimeSec: normalizePositiveInt(active?.questionTimeSec, state.gameConfig.questionTimeSec, 30),
    winSteps: normalizePositiveInt(active?.winSteps, state.gameConfig.winSteps, 1)
  };
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestionSequence(questionCount, targetCount) {
  if (!Number.isFinite(questionCount) || questionCount <= 0) {
    return [];
  }

  const goal = Math.max(1, Math.floor(targetCount));
  const indices = Array.from({ length: questionCount }, (_, i) => i);

  if (questionCount >= goal) {
    return shuffle(indices).slice(0, goal);
  }

  const output = [];
  while (output.length < goal) {
    const cycle = shuffle(indices);
    for (const idx of cycle) {
      output.push(idx);
      if (output.length >= goal) {
        break;
      }
    }
  }
  return output;
}

function ensureQueuesForConfig() {
  const rules = getActiveGroupRules();
  const totalQuestions = rules.questionCount;
  const bankSize = getActiveQuestionBank().length;

  state.match.queue = buildQuestionSequence(bankSize, totalQuestions);
  state.match.cursor = 0;
}

function saveState() {
  const payload = {
    gameConfig: state.gameConfig,
    match: state.match
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadState() {
  const defaults = createDefaultConfig();

  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      LEGACY_STORAGE_KEYS.map((key) => localStorage.getItem(key)).find((value) => typeof value === 'string');
    if (!raw) {
      state.gameConfig = defaults;
      state.match = createInitialMatch(state.gameConfig);
      ensureQueuesForConfig();
      saveState();
      return;
    }

    const parsed = JSON.parse(raw);
    const legacyBank = Array.isArray(parsed?.questionBank) ? parsed.questionBank : null;

    state.gameConfig = normalizeConfig(parsed?.gameConfig || {}, legacyBank);
    enforceCompetitionRules(state.gameConfig);
    state.gameConfig.groups = ensureUniqueGroupNames(
      normalizeGroupsToCount(state.gameConfig.groups, state.gameConfig.groupCount)
    );

    const baseMatch = createInitialMatch(state.gameConfig);
    const loadedMatch = parsed?.match && typeof parsed.match === 'object' ? parsed.match : {};

    state.match = {
      ...baseMatch,
      ...loadedMatch
    };

    if (!state.match.current || typeof state.match.current !== 'object') {
      state.match.current = { blue: null, red: null };
    } else {
      state.match.current.blue = normalizeQuestion(state.match.current.blue) || null;
      state.match.current.red = normalizeQuestion(state.match.current.red) || null;
    }

    if (!state.match.answers || typeof state.match.answers !== 'object') {
      state.match.answers = { blue: '', red: '' };
    }
    if (!state.match.finalAnswers || typeof state.match.finalAnswers !== 'object') {
      state.match.finalAnswers = { blue: '', red: '' };
    }
    if (!state.match.submitted || typeof state.match.submitted !== 'object') {
      state.match.submitted = { blue: false, red: false };
    }
    if (!state.match.responseSeconds || typeof state.match.responseSeconds !== 'object') {
      state.match.responseSeconds = { blue: null, red: null };
    }

    state.match.answers.blue = String(state.match.answers.blue || '');
    state.match.answers.red = String(state.match.answers.red || '');
    state.match.finalAnswers.blue = String(state.match.finalAnswers.blue || '');
    state.match.finalAnswers.red = String(state.match.finalAnswers.red || '');
    state.match.submitted.blue = Boolean(state.match.submitted.blue);
    state.match.submitted.red = Boolean(state.match.submitted.red);
    state.match.responseSeconds.blue = Number.isFinite(Number(state.match.responseSeconds.blue))
      ? Number(state.match.responseSeconds.blue)
      : null;
    state.match.responseSeconds.red = Number.isFinite(Number(state.match.responseSeconds.red))
      ? Number(state.match.responseSeconds.red)
      : null;
    state.match.roundStartedAt = Number.isFinite(Number(state.match.roundStartedAt)) ? Number(state.match.roundStartedAt) : 0;

    const phaseMap = {
      evaluated: 'transition',
      closed: 'transition',
      finished: 'group_end'
    };
    const normalizedPhase = phaseMap[state.match.phase] || state.match.phase;
    const allowedPhases = ['idle', 'answering', 'transition', 'group_end', 'session_end'];
    state.match.phase = allowedPhases.includes(normalizedPhase) ? normalizedPhase : 'idle';
    state.match.started =
      typeof loadedMatch.started === 'boolean'
        ? loadedMatch.started
        : ['answering', 'transition', 'group_end'].includes(state.match.phase);

    state.match.round = Math.max(0, Math.floor(Number(state.match.round || 0)));
    state.match.position = Number.isFinite(Number(state.match.position)) ? Number(state.match.position) : 0;
    state.match.winner = ['blue', 'red'].includes(state.match.winner) ? state.match.winner : '';
    state.match.questionSecondsRemaining = Math.max(
      0,
      Math.floor(Number(state.match.questionSecondsRemaining || state.gameConfig.questionTimeSec))
    );
    state.match.classSecondsRemaining = Math.max(
      0,
      Math.floor(Number(state.match.classSecondsRemaining || state.gameConfig.classTimeMin * 60))
    );

    const legacyIndex = Math.max(0, Math.floor(Number(state.match.currentGroupNumber || 1)) - 1);
    state.match.currentGroupIndex = Math.max(0, Math.floor(Number(state.match.currentGroupIndex ?? legacyIndex)));
    clampGroupIndex();

    const activeRules = getActiveGroupRules();
    state.match.questionSecondsRemaining = Math.max(
      0,
      Math.floor(Number(state.match.questionSecondsRemaining || activeRules.questionTimeSec))
    );

    state.match.blueGroupPoints = Math.max(0, Math.floor(Number(state.match.blueGroupPoints || 0)));
    state.match.redGroupPoints = Math.max(0, Math.floor(Number(state.match.redGroupPoints || 0)));

    if (!Array.isArray(state.match.queue)) {
      const legacyQueue =
        Array.isArray(state.match.queueBlue) && state.match.queueBlue.length
          ? state.match.queueBlue
          : Array.isArray(state.match.queueRed) && state.match.queueRed.length
            ? state.match.queueRed
            : [];
      state.match.queue = legacyQueue;
    }

    state.match.cursor = Math.max(0, Math.floor(Number(state.match.cursor || 0)));

    state.match.lastMessage = text(state.match.lastMessage) || 'The system evaluates only after both teams answer.';
    state.match.lastMessageClass = text(state.match.lastMessageClass);

    const maxSteps = Math.max(1, activeRules.winSteps);
    state.match.position = Math.max(-maxSteps, Math.min(maxSteps, state.match.position));

    if (!state.match.queue.length) {
      ensureQueuesForConfig();
    }

    saveState();
  } catch {
    state.gameConfig = defaults;
    state.match = createInitialMatch(state.gameConfig);
    ensureQueuesForConfig();
    saveState();
  }
}

function setRoundMessage(message, cssClass = '', persist = true) {
  els.roundMessage.textContent = message;
  els.roundMessage.classList.remove('correct', 'incorrect', 'warning');
  if (cssClass) {
    els.roundMessage.classList.add(cssClass);
  }

  if (persist && state.match) {
    state.match.lastMessage = message;
    state.match.lastMessageClass = cssClass;
  }
}

function setFeedback(team, message, cssClass = '') {
  const target = team === 'blue' ? els.feedbackBlue : els.feedbackRed;
  target.textContent = message;
  target.classList.remove('correct', 'incorrect', 'warning');
  if (cssClass) {
    target.classList.add(cssClass);
  }
}

function syncHeader() {
  const rules = getActiveGroupRules();
  els.gameTitleDisplay.textContent = state.gameConfig.gameName;
  els.topicDisplay.textContent = '';
  els.stepsToWin.textContent = String(rules.winSteps);
}

function syncStatus() {
  const rules = getActiveGroupRules();
  const total = rules.questionCount;
  const shownRound = state.match.started ? Math.max(1, Math.min(total, state.match.round || 1)) : 0;
  els.questionCounter.textContent = `${shownRound}/${total}`;
  const questionTimerValue = formatTimer(state.match.questionSecondsRemaining);
  els.questionTimer.textContent = questionTimerValue;
  els.classTimer.textContent = formatTimer(state.match.classSecondsRemaining);

  const activeGroup = getActiveGroup();
  const currentGroupNumber = state.gameConfig.groups.length ? state.match.currentGroupIndex + 1 : 0;
  if (state.gameConfig.groups.length) {
    const fallbackName = groupNameFromIndex(state.match.currentGroupIndex);
    els.currentGroup.textContent = `${currentGroupNumber}/${state.gameConfig.groups.length} - ${activeGroup?.name || fallbackName}`;
  } else {
    els.currentGroup.textContent = 'No groups created';
  }

  els.blueGroupPoints.textContent = String(state.match.blueGroupPoints);
  els.redGroupPoints.textContent = String(state.match.redGroupPoints);
  const blueSteps = Math.max(0, Number(state.match.position || 0));
  const redSteps = Math.max(0, -Number(state.match.position || 0));
  if (els.seriesBlue) {
    els.seriesBlue.textContent = String(blueSteps);
  }
  if (els.seriesRed) {
    els.seriesRed.textContent = String(redSteps);
  }
  if (els.seriesLabel) {
    if (state.gameConfig.groups.length) {
      const labelGroup = activeGroup?.name || groupNameFromIndex(Math.max(0, state.match.currentGroupIndex));
      els.seriesLabel.textContent = `${labelGroup} Steps (first to ${rules.winSteps})`;
    } else {
      els.seriesLabel.textContent = `Current Group Steps (first to ${rules.winSteps})`;
    }
  }
  if (els.arenaGroupLabel) {
    if (state.gameConfig.groups.length) {
      els.arenaGroupLabel.textContent = activeGroup?.name || groupNameFromIndex(state.match.currentGroupIndex);
    } else {
      els.arenaGroupLabel.textContent = 'Create Groups';
    }
  }
  if (els.arenaTeam1Score) {
    els.arenaTeam1Score.textContent = String(state.match.blueGroupPoints);
  }
  if (els.arenaTeam2Score) {
    els.arenaTeam2Score.textContent = String(state.match.redGroupPoints);
  }
  if (els.arenaRoundTimer) {
    els.arenaRoundTimer.textContent = questionTimerValue;
  }
  if (els.responseTimeBlue) {
    els.responseTimeBlue.textContent = formatElapsedSeconds(state.match.responseSeconds.blue);
  }
  if (els.responseTimeRed) {
    els.responseTimeRed.textContent = formatElapsedSeconds(state.match.responseSeconds.red);
  }

  let label = 'Playing';
  if (state.match.phase === 'transition') {
    label = 'Checking';
  }
  if (state.match.phase === 'group_end') {
    label = 'Group Finished';
  }
  if (state.match.phase === 'session_end') {
    label = 'Session Ended';
  }
  if (state.match.phase === 'idle') {
    label = 'Waiting';
  }
  els.matchState.textContent = label;
}

function syncRopeMarkers() {
  if (!els.markerBlue || !els.markerRed) {
    return;
  }
  const rules = getActiveGroupRules();
  const centerX = 500;
  const distance = Math.max(36, Math.min(210, rules.winSteps * STEP_PIXELS));
  const apexY = 248;
  const baseY = 276;
  const halfWidth = 11;

  const blueApex = centerX - distance;
  const redApex = centerX + distance;

  els.markerBlue.setAttribute(
    'd',
    `M${blueApex} ${apexY} L${blueApex - halfWidth} ${baseY} L${blueApex + halfWidth} ${baseY} Z`
  );
  els.markerRed.setAttribute(
    'd',
    `M${redApex} ${apexY} L${redApex - halfWidth} ${baseY} L${redApex + halfWidth} ${baseY} Z`
  );
}

function setRopeOffset(position, durationMs = 0) {
  const offset = -position * STEP_PIXELS;
  if (durationMs > 0) {
    els.ropeGroup.style.transition = `transform ${durationMs}ms ease-in-out`;
  } else {
    els.ropeGroup.style.transition = 'none';
  }
  els.ropeGroup.style.transform = `translateX(${offset}px)`;
}

function playPullAnimation(direction, durationMs) {
  const cssClass = direction > 0 ? 'pull-blue' : 'pull-red';
  els.tugStage.classList.remove('pull-blue', 'pull-red', 'finish-blue', 'finish-red');
  els.tugStage.style.setProperty('--pull-duration', `${durationMs}ms`);
  void els.tugStage.offsetWidth;
  els.tugStage.classList.add(cssClass);
  triggerStageShake(false);
  playCrowdRush();
  playPullSound(direction);
  window.setTimeout(() => {
    els.tugStage.classList.remove('pull-blue', 'pull-red');
  }, durationMs + 80);
}

function clearStageEffects() {
  if (state.stageEffectTimer) {
    window.clearTimeout(state.stageEffectTimer);
    state.stageEffectTimer = null;
  }
  if (state.stageShakeTimer) {
    window.clearTimeout(state.stageShakeTimer);
    state.stageShakeTimer = null;
  }
  if (state.fxCleanupTimer) {
    window.clearTimeout(state.fxCleanupTimer);
    state.fxCleanupTimer = null;
  }
  if (els.arenaFx) {
    els.arenaFx.innerHTML = '';
  }
  els.tugStage.classList.remove('pull-blue', 'pull-red', 'finish-blue', 'finish-red');
  els.tugStage.classList.remove('stage-shake', 'stage-shake-strong');
}

function playFinishAnimation(winner) {
  if (!winner) {
    return;
  }
  clearStageEffects();
  const cssClass = winner === 'blue' ? 'finish-blue' : 'finish-red';
  void els.tugStage.offsetWidth;
  els.tugStage.classList.add(cssClass);
  triggerStageShake(true);
  playWinSound(winner);
  window.setTimeout(() => {
    playFallSound();
    playImpactSound();
    spawnArenaFx({ side: winner === 'blue' ? 'red' : 'blue', burst: 18, impact: true });
  }, 320);
  state.stageEffectTimer = window.setTimeout(() => {
    els.tugStage.classList.remove('finish-blue', 'finish-red');
    state.stageEffectTimer = null;
  }, 1700);
}

function clearAutoAdvanceTimer() {
  if (state.autoAdvanceTimer) {
    window.clearTimeout(state.autoAdvanceTimer);
    state.autoAdvanceTimer = null;
  }
}

function clearInputDebounceTimers() {
  if (state.inputDebounceTimers.blue) {
    window.clearTimeout(state.inputDebounceTimers.blue);
    state.inputDebounceTimers.blue = null;
  }
  if (state.inputDebounceTimers.red) {
    window.clearTimeout(state.inputDebounceTimers.red);
    state.inputDebounceTimers.red = null;
  }
}

function clearFireworks() {
  if (state.fireworksFrame) {
    window.cancelAnimationFrame(state.fireworksFrame);
    state.fireworksFrame = null;
  }
  if (state.fireworksStopTimer) {
    window.clearTimeout(state.fireworksStopTimer);
    state.fireworksStopTimer = null;
  }

  if (els.fireworksCanvas) {
    const ctx = els.fireworksCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, els.fireworksCanvas.width, els.fireworksCanvas.height);
    }
    els.fireworksCanvas.hidden = true;
  }
}

function launchFireworks(winner) {
  if (!els.fireworksCanvas) {
    return;
  }

  clearFireworks();

  const canvas = els.fireworksCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  resize();
  canvas.hidden = false;

  const particles = [];
  const palette =
    winner === 'blue'
      ? ['#4da3ff', '#8bc5ff', '#d9ecff', '#ffffff']
      : ['#ff6a5f', '#ff9f8f', '#ffd8d2', '#ffffff'];

  const spawnBurst = () => {
    const cx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
    const cy = Math.random() * canvas.height * 0.5 + canvas.height * 0.1;

    for (let i = 0; i < 64; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 2;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: Math.random() * 38 + 32,
        color: palette[Math.floor(Math.random() * palette.length)],
        size: Math.random() * 2.4 + 1.3
      });
    }
  };

  const endAt = performance.now() + 2600;
  let lastBurst = 0;

  const frame = (now) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (now - lastBurst > 220 && now < endAt) {
      spawnBurst();
      lastBurst = now;
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.life -= 1;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.05;
      particle.vx *= 0.99;

      if (particle.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, particle.life / 70);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    if (now < endAt || particles.length) {
      state.fireworksFrame = window.requestAnimationFrame(frame);
    } else {
      clearFireworks();
    }
  };

  state.fireworksFrame = window.requestAnimationFrame(frame);
  state.fireworksStopTimer = window.setTimeout(clearFireworks, 3400);
}

function renderQuestion(team, question) {
  const shell = team === 'blue' ? els.questionBlue : els.questionRed;
  shell.innerHTML = '';

  if (!question) {
    shell.textContent = state.match?.started ? 'No question available.' : 'Press Start Game.';
    return;
  }

  const prompt = document.createElement('h3');
  prompt.textContent = question.prompt;
  shell.append(prompt);

  if (question.type === 'mcq') {
    const grid = document.createElement('div');
    grid.className = 'mcq-grid';

    question.options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option-btn';
      button.dataset.option = option.key;
      button.textContent = `${option.key}) ${option.text}`;

      button.addEventListener('click', () => {
        if (state.match.phase !== 'answering' || state.match.submitted[team]) {
          return;
        }

        state.match.answers[team] = option.key;
        grid.querySelectorAll('.option-btn').forEach((node) => node.classList.remove('active'));
        button.classList.add('active');
        submitTeam(team, { quiet: true });

        saveState();
      });

      grid.appendChild(button);
    });

    shell.appendChild(grid);
    return;
  }

  const input = document.createElement('input');
  input.className = 'answer-input';
  input.dataset.answerInput = '1';
  input.autocomplete = 'off';

  if (question.type === 'numeric') {
    input.type = 'number';
    input.step = 'any';
    input.placeholder = 'Enter numeric answer';
  } else {
    input.type = 'text';
    input.placeholder = 'Type your answer';
  }

  input.value = state.match.answers[team] || '';
  input.addEventListener('input', () => {
    state.match.answers[team] = input.value;

    if (state.match.phase === 'answering' && !state.match.submitted[team]) {
      if (state.inputDebounceTimers[team]) {
        window.clearTimeout(state.inputDebounceTimers[team]);
      }
      state.inputDebounceTimers[team] = window.setTimeout(() => {
        if (state.match.phase === 'answering' && !state.match.submitted[team] && hasAnswer(question, state.match.answers[team])) {
          submitTeam(team, { quiet: true });
        }
      }, 900);
    }

    saveState();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitTeam(team, { quiet: true });
    }
  });
  input.addEventListener('blur', () => {
    if (state.match.phase === 'answering' && !state.match.submitted[team] && hasAnswer(question, state.match.answers[team])) {
      submitTeam(team, { quiet: true });
    }
  });

  shell.appendChild(input);
}

function lockTeamInputs(team) {
  const shell = team === 'blue' ? els.questionBlue : els.questionRed;
  shell.querySelectorAll('button[data-option], input[data-answer-input]').forEach((node) => {
    node.disabled = true;
  });
}

function hasAnswer(question, value) {
  if (!question) {
    return false;
  }
  if (question.type === 'mcq') {
    return LETTERS.includes(String(value || '').toUpperCase());
  }
  return String(value || '').trim().length > 0;
}

function paintMcqSelection(team, isCorrect) {
  const question = state.match.current[team];
  if (!question || question.type !== 'mcq') {
    return;
  }

  const shell = team === 'blue' ? els.questionBlue : els.questionRed;
  const selected = text(state.match.finalAnswers[team]).toUpperCase();
  if (!selected) {
    return;
  }

  shell.querySelectorAll('.option-btn').forEach((button) => {
    button.classList.remove('correct-choice', 'wrong-choice');
    if (String(button.dataset.option || '').toUpperCase() === selected) {
      button.classList.add(isCorrect ? 'correct-choice' : 'wrong-choice');
    }
  });
}

function nextQuestionIndex() {
  const queue = state.match.queue;
  if (!Array.isArray(queue) || !queue.length || state.match.cursor >= queue.length) {
    return null;
  }

  const picked = queue[state.match.cursor];
  state.match.cursor += 1;
  return picked;
}

function disableTeamActions() {
  els.submitBlue.disabled = true;
  els.submitRed.disabled = true;
  lockTeamInputs('blue');
  lockTeamInputs('red');
}

function resetCurrentGroupProgress() {
  clearStageEffects();
  const rules = getActiveGroupRules();
  state.match.round = 0;
  state.match.position = 0;
  state.match.winner = '';
  state.match.current.blue = null;
  state.match.current.red = null;
  state.match.answers.blue = '';
  state.match.answers.red = '';
  state.match.finalAnswers.blue = '';
  state.match.finalAnswers.red = '';
  state.match.submitted.blue = false;
  state.match.submitted.red = false;
  state.match.responseSeconds.blue = null;
  state.match.responseSeconds.red = null;
  state.match.roundStartedAt = 0;
  state.match.questionSecondsRemaining = rules.questionTimeSec;
  state.match.phase = 'idle';

  ensureQueuesForConfig();
  syncRopeMarkers();
  setRopeOffset(0, 0);
}

function startRound() {
  clearAutoAdvanceTimer();
  clearInputDebounceTimers();
  clearStageEffects();
  if (els.startGameBtn) {
    els.startGameBtn.hidden = true;
  }

  if (state.match.phase === 'session_end') {
    return;
  }

  if (!state.match.started) {
    state.match.phase = 'idle';
    disableTeamActions();
    setRoundMessage('Press Start Game to begin.');
    syncStatus();
    saveState();
    return;
  }

  const activeGroup = getActiveGroup();
  const questionBank = getActiveQuestionBank();
  const rules = getActiveGroupRules();

  if (!questionBank.length) {
    state.match.phase = 'idle';
    disableTeamActions();
    setRoundMessage(`No questions in ${activeGroup ? activeGroup.name : 'this group'}. Open Teacher Admin.`, 'warning');
    setFeedback('blue', 'Waiting for questions...', 'warning');
    setFeedback('red', 'Waiting for questions...', 'warning');
    saveState();
    syncStatus();
    return;
  }

  if (state.match.round >= rules.questionCount) {
    endCurrentGroup('limit');
    return;
  }

  state.match.phase = 'answering';
  state.match.round += 1;
  state.match.questionSecondsRemaining = rules.questionTimeSec;
  state.match.answers.blue = '';
  state.match.answers.red = '';
  state.match.finalAnswers.blue = '';
  state.match.finalAnswers.red = '';
  state.match.submitted.blue = false;
  state.match.submitted.red = false;
  state.match.responseSeconds.blue = null;
  state.match.responseSeconds.red = null;
  state.match.roundStartedAt = Date.now();

  const questionIndex = nextQuestionIndex();
  const sharedQuestion = questionBank[questionIndex] || questionBank[0] || null;

  state.match.current.blue = sharedQuestion;
  state.match.current.red = sharedQuestion;

  renderQuestion('blue', state.match.current.blue);
  renderQuestion('red', state.match.current.red);

  els.submitBlue.disabled = false;
  els.submitRed.disabled = false;
  els.submitBlue.textContent = 'Submit Blue';
  els.submitRed.textContent = 'Submit Red';
  els.nextRoundBtn.hidden = true;

  els.revealBlue.textContent = '';
  els.revealRed.textContent = '';

  setFeedback('blue', 'Answer now.');
  setFeedback('red', 'Answer now.');
  setRoundMessage('Both teams have the same question. Fastest correct answer wins the pull.');

  syncStatus();
  saveState();
}

function getGroupWinner() {
  return state.match.winner || '';
}

function endCurrentGroup(reason) {
  if (state.match.phase === 'group_end' || state.match.phase === 'session_end') {
    return;
  }

  clearAutoAdvanceTimer();
  if (els.startGameBtn) {
    els.startGameBtn.hidden = true;
  }

  const winner = getGroupWinner();
  state.match.winner = winner;

  const groupName = getActiveGroup()?.name || groupNameFromIndex(state.match.currentGroupIndex);
  const hasNextGroup = state.match.currentGroupIndex < state.gameConfig.groups.length - 1;

  disableTeamActions();

  if (winner === 'blue') {
    playFinishAnimation('blue');
    state.match.blueGroupPoints += 1;
    launchFireworks('blue');
  } else if (winner === 'red') {
    playFinishAnimation('red');
    state.match.redGroupPoints += 1;
    launchFireworks('red');
  } else {
    clearStageEffects();
  }

  if (hasNextGroup) {
    const nextGroupIndex = state.match.currentGroupIndex + 1;
    const settleMs = winner ? 1800 : 0;
    if (winner === 'blue') {
      setRoundMessage(`${groupName} winner: Team Blue!`, 'correct');
    } else if (winner === 'red') {
      setRoundMessage(`${groupName} winner: Team Red!`, 'correct');
    } else {
      setRoundMessage(`${groupName} ended in a draw.`, 'warning');
    }

    const finalizeNextGroup = () => {
      clearFireworks();
      state.match.currentGroupIndex = nextGroupIndex;
      resetCurrentGroupProgress();
      state.match.phase = 'idle';
      state.match.started = false;
      els.nextRoundBtn.hidden = true;
      if (els.startGameBtn) {
        els.startGameBtn.hidden = false;
      }

      const nextGroupName = getActiveGroup()?.name || groupNameFromIndex(state.match.currentGroupIndex);
      setFeedback('blue', 'Waiting for Start.');
      setFeedback('red', 'Waiting for Start.');
      setRoundMessage(`Press Start Game for ${nextGroupName}.`);
      syncStatus();
      saveState();
    };

    if (settleMs > 0) {
      syncStatus();
      saveState();
      clearAutoAdvanceTimer();
      state.autoAdvanceTimer = window.setTimeout(finalizeNextGroup, settleMs);
      return;
    }

    finalizeNextGroup();
    return;
  } else if (state.gameConfig.groups.length === 1) {
    state.match.phase = 'idle';
    state.match.started = false;
    els.nextRoundBtn.hidden = true;

    if (winner === 'blue') {
      setRoundMessage(`${groupName} winner: Team Blue. Restarting with new questions...`, 'correct');
    } else if (winner === 'red') {
      setRoundMessage(`${groupName} winner: Team Red. Restarting with new questions...`, 'correct');
    } else {
      setRoundMessage(`${groupName} ended in a draw. Restarting with new questions...`, 'warning');
    }

    setFeedback('blue', 'Preparing next round...');
    setFeedback('red', 'Preparing next round...');
    syncStatus();
    saveState();

    clearAutoAdvanceTimer();
    state.autoAdvanceTimer = window.setTimeout(() => {
      if (state.match.phase !== 'idle' || state.match.started) {
        return;
      }
      clearFireworks();
      state.match.started = true;
      resetCurrentGroupProgress();
      saveState();
      startRound();
    }, 2200);
    return;
  } else {
    state.match.phase = 'session_end';
    state.match.started = false;
    els.nextRoundBtn.hidden = true;
    if (els.startGameBtn) {
      els.startGameBtn.hidden = false;
    }

    if (winner === 'blue') {
      setRoundMessage(
        `${groupName} winner: Team Blue. Session complete. Final points Blue ${state.match.blueGroupPoints} - Red ${state.match.redGroupPoints}.`,
        'correct'
      );
    } else if (winner === 'red') {
      setRoundMessage(
        `${groupName} winner: Team Red. Session complete. Final points Blue ${state.match.blueGroupPoints} - Red ${state.match.redGroupPoints}.`,
        'correct'
      );
    } else {
      setRoundMessage(
        `${groupName} draw. Session complete. Final points Blue ${state.match.blueGroupPoints} - Red ${state.match.redGroupPoints}.`,
        'warning'
      );
    }
  }

  if (reason === 'limit' && !winner && !hasNextGroup) {
    setFeedback('blue', 'Group ended.');
    setFeedback('red', 'Group ended.');
  }

  syncStatus();
  saveState();
}

function scheduleAutoNextRound() {
  clearAutoAdvanceTimer();
  state.autoAdvanceTimer = window.setTimeout(() => {
    if (state.match.phase === 'transition') {
      startRound();
    }
  }, 1300);
}

function scheduleAutoNextGroup() {
  clearAutoAdvanceTimer();
  state.autoAdvanceTimer = window.setTimeout(() => {
    if (state.match.phase === 'group_end') {
      startNextGroup();
    }
  }, 2300);
}

function evaluateRound() {
  const rules = getActiveGroupRules();
  const blueCorrect = evaluateQuestion(state.match.current.blue, state.match.finalAnswers.blue);
  const redCorrect = evaluateQuestion(state.match.current.red, state.match.finalAnswers.red);
  const blueTime = Number.isFinite(state.match.responseSeconds.blue) ? state.match.responseSeconds.blue : Infinity;
  const redTime = Number.isFinite(state.match.responseSeconds.red) ? state.match.responseSeconds.red : Infinity;
  const timeGap = 0.001;

  setFeedback('blue', blueCorrect ? 'Correct' : 'Incorrect', blueCorrect ? 'correct' : 'incorrect');
  setFeedback('red', redCorrect ? 'Correct' : 'Incorrect', redCorrect ? 'correct' : 'incorrect');
  paintMcqSelection('blue', blueCorrect);
  paintMcqSelection('red', redCorrect);

  let movement = 0;
  let movementMessage = 'Both teams had the same result. Rope does not move. Next question...';
  let movementClass = '';

  if (blueCorrect && !redCorrect) {
    movement = 1;
    movementMessage = 'Blue correct and Red incorrect. Rope moves one step to Blue. Next question...';
    movementClass = 'correct';
  } else if (redCorrect && !blueCorrect) {
    movement = -1;
    movementMessage = 'Red correct and Blue incorrect. Rope moves one step to Red. Next question...';
    movementClass = 'incorrect';
  } else if (blueCorrect && redCorrect) {
    if (blueTime + timeGap < redTime) {
      movement = 1;
      movementMessage = `Both correct. Blue was faster (${formatElapsedSeconds(blueTime)} vs ${formatElapsedSeconds(redTime)}). Rope moves to Blue.`;
      movementClass = 'correct';
    } else if (redTime + timeGap < blueTime) {
      movement = -1;
      movementMessage = `Both correct. Red was faster (${formatElapsedSeconds(redTime)} vs ${formatElapsedSeconds(blueTime)}). Rope moves to Red.`;
      movementClass = 'incorrect';
    } else {
      movementMessage = 'Both correct with same response time. Rope does not move. Next question...';
    }
  }

  if (movement !== 0) {
    const max = rules.winSteps;
    state.match.position = Math.max(-max, Math.min(max, state.match.position + movement));

    const duration = 700 + Math.floor(Math.random() * 301);
    setRopeOffset(state.match.position, duration);
    playPullAnimation(movement, duration);
    spawnArenaFx({ side: movement > 0 ? 'red' : 'blue', burst: 8, impact: false });
  }

  if (state.match.position >= rules.winSteps) {
    state.match.winner = 'blue';
    endCurrentGroup('winner');
    return;
  }
  if (state.match.position <= -rules.winSteps) {
    state.match.winner = 'red';
    endCurrentGroup('winner');
    return;
  }

  if (state.match.round >= rules.questionCount) {
    if (state.match.position > 0) {
      state.match.winner = 'blue';
    } else if (state.match.position < 0) {
      state.match.winner = 'red';
    } else {
      state.match.winner = '';
    }
    endCurrentGroup('limit');
    return;
  }

  state.match.phase = 'transition';
  setRoundMessage(movementMessage, movementClass);

  syncStatus();
  saveState();
  scheduleAutoNextRound();
}

function submitTeam(team, { forced = false, quiet = false } = {}) {
  if (state.match.phase !== 'answering') {
    return false;
  }
  unlockAudio();

  const answer = state.match.answers[team];
  const question = state.match.current[team];

  if (!forced && !hasAnswer(question, answer)) {
    if (!quiet) {
      setFeedback(team, 'Please answer.', 'warning');
    }
    return false;
  }

  state.match.submitted[team] = true;
  state.match.finalAnswers[team] = answer;
  const instantCorrect = !forced ? evaluateQuestion(question, answer) : false;
  if (forced) {
    state.match.responseSeconds[team] = null;
  } else if (state.match.roundStartedAt > 0) {
    state.match.responseSeconds[team] = (Date.now() - state.match.roundStartedAt) / 1000;
  }

  lockTeamInputs(team);

  if (team === 'blue') {
    if (state.inputDebounceTimers.blue) {
      window.clearTimeout(state.inputDebounceTimers.blue);
      state.inputDebounceTimers.blue = null;
    }
    els.submitBlue.disabled = true;
    els.submitBlue.textContent = 'Blue Submitted';
    if (forced) {
      setFeedback('blue', 'Time up (no answer).', 'warning');
    } else {
      setFeedback(
        'blue',
        instantCorrect ? 'Correct. Locked (one chance).' : 'Incorrect. Locked (one chance).',
        instantCorrect ? 'correct' : 'incorrect'
      );
      paintMcqSelection('blue', instantCorrect);
      playLockSound(instantCorrect);
    }
  } else {
    if (state.inputDebounceTimers.red) {
      window.clearTimeout(state.inputDebounceTimers.red);
      state.inputDebounceTimers.red = null;
    }
    els.submitRed.disabled = true;
    els.submitRed.textContent = 'Red Submitted';
    if (forced) {
      setFeedback('red', 'Time up (no answer).', 'warning');
    } else {
      setFeedback(
        'red',
        instantCorrect ? 'Correct. Locked (one chance).' : 'Incorrect. Locked (one chance).',
        instantCorrect ? 'correct' : 'incorrect'
      );
      paintMcqSelection('red', instantCorrect);
      playLockSound(instantCorrect);
    }
  }

  if (state.match.submitted.blue && state.match.submitted.red) {
    evaluateRound();
  }

  syncStatus();
  saveState();
  return true;
}

function autoSubmitMissing() {
  if (state.match.phase !== 'answering') {
    return;
  }

  if (!state.match.submitted.blue) {
    submitTeam('blue', { forced: true, quiet: true });
  }
  if (!state.match.submitted.red) {
    submitTeam('red', { forced: true, quiet: true });
  }
}

function finishSession(message) {
  state.match.phase = 'session_end';
  state.match.started = false;
  clearAutoAdvanceTimer();
  disableTeamActions();
  els.nextRoundBtn.hidden = true;
  if (els.startGameBtn) {
    els.startGameBtn.hidden = false;
  }
  setRoundMessage(message, 'warning');
  syncStatus();
  saveState();
}

function startTicker() {
  if (state.ticker) {
    window.clearInterval(state.ticker);
  }

  state.ticker = window.setInterval(() => {
    if (!state.match) {
      return;
    }

    if (state.match.started && state.match.phase !== 'session_end') {
      if (state.match.classSecondsRemaining > 0) {
        state.match.classSecondsRemaining -= 1;
      }

      if (state.match.classSecondsRemaining <= 0) {
        finishSession('Class time is over. Session ended.');
        return;
      }

      if (state.match.phase === 'answering') {
        if (state.match.questionSecondsRemaining > 0) {
          state.match.questionSecondsRemaining -= 1;
        }

        if (state.match.questionSecondsRemaining <= 0) {
          autoSubmitMissing();
        }
      }
    }

    syncStatus();
    saveState();
  }, 1000);
}

function startNextGroup() {
  if (state.match.phase !== 'group_end') {
    return;
  }

  clearFireworks();
  clearAutoAdvanceTimer();

  if (state.match.currentGroupIndex >= state.gameConfig.groups.length - 1) {
    finishSession('No more groups configured. Session ended.');
    return;
  }

  state.match.currentGroupIndex += 1;
  resetCurrentGroupProgress();

  const groupName = getActiveGroup()?.name || groupNameFromIndex(state.match.currentGroupIndex);
  setRoundMessage(`${groupName} started.`);
  saveState();
  startRound();
}

function resetMatch() {
  clearAutoAdvanceTimer();
  clearInputDebounceTimers();
  clearStageEffects();
  clearFireworks();

  state.match = createInitialMatch(state.gameConfig);
  ensureQueuesForConfig();

  syncRopeMarkers();
  setRopeOffset(0, 0);
  els.revealBlue.textContent = '';
  els.revealRed.textContent = '';
  els.nextRoundBtn.hidden = true;

  setFeedback('blue', 'Waiting for Start.');
  setFeedback('red', 'Waiting for Start.');
  setRoundMessage('Press Start Game to begin.');

  saveState();
  renderCurrentView();
}

function startGame() {
  if (state.match.started && state.match.phase === 'answering') {
    return;
  }

  if (state.match.phase === 'session_end') {
    resetMatch();
  }

  const validGroupCount = state.gameConfig.groups.filter((group) => Array.isArray(group.questionBank) && group.questionBank.length).length;
  if (!validGroupCount) {
    setRoundMessage('Setup incomplete: add at least one group with valid questions in Teacher Admin.', 'warning');
    syncStatus();
    saveState();
    return;
  }

  clearAutoAdvanceTimer();
  clearInputDebounceTimers();
  clearFireworks();

  const firstSessionStart =
    state.match.currentGroupIndex === 0 &&
    state.match.round === 0 &&
    state.match.blueGroupPoints === 0 &&
    state.match.redGroupPoints === 0 &&
    !state.match.started;

  state.match.started = true;
  state.match.phase = 'idle';
  if (firstSessionStart) {
    state.match.classSecondsRemaining = state.gameConfig.classTimeMin * 60;
  }

  resetCurrentGroupProgress();
  saveState();
  startRound();
}

function createAdminDraftFromConfig() {
  const groups = state.gameConfig.groups.map((group, index) => ({
    id: group.id || uid(`grp${index + 1}`),
    name: text(group.name) || groupNameFromIndex(index),
    questionCount: normalizePositiveInt(group.questionCount, state.gameConfig.questionCount, 1),
    questionTimeSec: normalizePositiveInt(group.questionTimeSec, state.gameConfig.questionTimeSec, 30),
    winSteps: normalizePositiveInt(group.winSteps, state.gameConfig.winSteps, 1),
    questionsText: typeof group.questionsText === 'string' && group.questionsText.trim() ? group.questionsText : bankToText(group.questionBank)
  }));

  const activeFromMatch = state.gameConfig.groups[state.match.currentGroupIndex]?.id;
  return {
    groups,
    activeGroupId: activeFromMatch && groups.some((group) => group.id === activeFromMatch) ? activeFromMatch : groups[0]?.id || ''
  };
}

function getDraftActiveGroup() {
  return state.adminDraft.groups.find((group) => group.id === state.adminDraft.activeGroupId) || null;
}

function persistActiveDraftGroupFields() {
  const active = getDraftActiveGroup();
  if (!active) {
    return;
  }

  active.name = text(els.cfgEditGroupName.value) || active.name;
  active.questionCount = normalizePositiveInt(els.cfgGroupQuestionCount.value, active.questionCount, 1);
  active.questionTimeSec = normalizePositiveInt(els.cfgGroupQuestionTime.value, active.questionTimeSec, 30);
  active.winSteps = normalizePositiveInt(els.cfgGroupWinSteps.value, active.winSteps, 1);
  active.questionsText = String(els.cfgQuestions.value || '');
}

function syncAdminGroupSelector() {
  const prevValue = state.adminDraft.activeGroupId;
  els.cfgEditGroupSelect.innerHTML = '';

  state.adminDraft.groups.forEach((group, index) => {
    const option = document.createElement('option');
    option.value = group.id;
    option.textContent = `${index + 1}. ${group.name || groupNameFromIndex(index)}`;
    els.cfgEditGroupSelect.appendChild(option);
  });

  if (!state.adminDraft.groups.some((group) => group.id === prevValue)) {
    state.adminDraft.activeGroupId = state.adminDraft.groups[0]?.id || '';
  }

  els.cfgEditGroupSelect.value = state.adminDraft.activeGroupId;
  els.cfgRemoveGroupBtn.disabled = state.adminDraft.groups.length <= 1;
  syncAdminGroupProgress();
  syncCreateGroupsTitle();
}

function syncAdminGroupProgress() {
  const target = Math.max(1, Math.floor(Number(els.cfgGroupCount.value || state.gameConfig.groupCount || 1)));
  const current = state.adminDraft.groups.length;
  if (els.cfgGroupProgress) {
    els.cfgGroupProgress.textContent = `Created ${current} / ${target} groups`;
  }
  if (els.cfgAddGroupBtn) {
    els.cfgAddGroupBtn.disabled = current >= target;
  }
  syncCreateGroupsTitle();
}

function syncCreateGroupsTitle() {
  if (!els.cfgCreateGroupsTitle) {
    return;
  }

  const currentTotal = state.adminDraft.groups.length;
  const active = getDraftActiveGroup();
  if (!active || !currentTotal) {
    els.cfgCreateGroupsTitle.textContent = 'Create Groups';
    return;
  }

  const activeIndex = Math.max(
    0,
    state.adminDraft.groups.findIndex((group) => group.id === active.id)
  );
  const safeName = text(active.name) || groupNameFromIndex(activeIndex);
  els.cfgCreateGroupsTitle.textContent = `Create Groups · Editing ${safeName} (${activeIndex + 1}/${currentTotal})`;
}

function enforceDraftGroupLimit() {
  const target = Math.max(1, Math.floor(Number(els.cfgGroupCount.value || 1)));
  if (state.adminDraft.groups.length <= target) {
    return;
  }

  state.adminDraft.groups = state.adminDraft.groups.slice(0, target);
  if (!state.adminDraft.groups.some((group) => group.id === state.adminDraft.activeGroupId)) {
    state.adminDraft.activeGroupId = state.adminDraft.groups[target - 1]?.id || state.adminDraft.groups[0]?.id || '';
  }
}

function syncAdminGroupFields() {
  const active = getDraftActiveGroup();
  if (!active) {
    els.cfgEditGroupName.value = '';
    els.cfgGroupQuestionCount.value = String(state.gameConfig.questionCount);
    els.cfgGroupQuestionTime.value = String(state.gameConfig.questionTimeSec);
    els.cfgGroupWinSteps.value = String(state.gameConfig.winSteps);
    els.cfgQuestions.value = '';
    syncCreateGroupsTitle();
    return;
  }

  els.cfgEditGroupName.value = active.name;
  els.cfgGroupQuestionCount.value = String(normalizePositiveInt(active.questionCount, state.gameConfig.questionCount, 1));
  els.cfgGroupQuestionTime.value = String(normalizePositiveInt(active.questionTimeSec, state.gameConfig.questionTimeSec, 30));
  els.cfgGroupWinSteps.value = String(normalizePositiveInt(active.winSteps, state.gameConfig.winSteps, 1));
  els.cfgQuestions.value = active.questionsText;
  syncCreateGroupsTitle();
}

function loadAdminFromState() {
  els.cfgGameName.value = state.gameConfig.gameName;
  els.cfgTopic.value = state.gameConfig.topic;
  els.cfgClassGroup.value = state.gameConfig.classGroup;
  els.cfgGroupCount.value = String(state.gameConfig.groupCount || state.gameConfig.groups.length);
  els.cfgQuestionCount.value = String(state.gameConfig.questionCount);
  els.cfgQuestionTime.value = String(state.gameConfig.questionTimeSec);
  els.cfgClassTime.value = String(state.gameConfig.classTimeMin);
  els.cfgWinSteps.value = String(state.gameConfig.winSteps);

  state.adminDraft = createAdminDraftFromConfig();
  enforceDraftGroupLimit();
  syncAdminGroupSelector();
  syncAdminGroupFields();
  syncAdminGroupProgress();
}

function addDraftGroup() {
  persistActiveDraftGroupFields();

  const target = Math.max(1, Math.floor(Number(els.cfgGroupCount.value || 1)));
  if (state.adminDraft.groups.length >= target) {
    els.adminSaveMsg.textContent = `You already created ${target} groups.`;
    syncAdminGroupProgress();
    return;
  }

  const newIndex = state.adminDraft.groups.length;
  const newGroup = {
    id: uid('grp'),
    name: groupNameFromIndex(newIndex),
    questionCount: normalizePositiveInt(els.cfgQuestionCount.value, state.gameConfig.questionCount, 1),
    questionTimeSec: normalizePositiveInt(els.cfgQuestionTime.value, state.gameConfig.questionTimeSec, 30),
    winSteps: normalizePositiveInt(els.cfgWinSteps.value, state.gameConfig.winSteps, 1),
    questionsText: ''
  };

  state.adminDraft.groups.push(newGroup);
  state.adminDraft.activeGroupId = newGroup.id;

  syncAdminGroupSelector();
  syncAdminGroupFields();
  syncAdminGroupProgress();
}

function removeDraftGroup() {
  if (state.adminDraft.groups.length <= 1) {
    return;
  }

  const removeId = state.adminDraft.activeGroupId;
  const removeIndex = state.adminDraft.groups.findIndex((group) => group.id === removeId);
  if (removeIndex === -1) {
    return;
  }

  state.adminDraft.groups.splice(removeIndex, 1);

  const nextIndex = Math.min(removeIndex, state.adminDraft.groups.length - 1);
  state.adminDraft.activeGroupId = state.adminDraft.groups[nextIndex]?.id || '';

  syncAdminGroupSelector();
  syncAdminGroupFields();
  syncAdminGroupProgress();
}

function applyConfigFromAdmin() {
  persistActiveDraftGroupFields();

  const scalarConfig = normalizeScalarConfig({
    gameName: els.cfgGameName.value,
    topic: els.cfgTopic.value,
    classGroup: els.cfgClassGroup.value,
    groupCount: els.cfgGroupCount.value,
    questionCount: els.cfgQuestionCount.value,
    questionTimeSec: els.cfgQuestionTime.value,
    classTimeMin: els.cfgClassTime.value,
    winSteps: els.cfgWinSteps.value
  });
  enforceCompetitionRules(scalarConfig);

  const parsedGroups = [];
  const hardErrors = [];
  const warnings = [];

  if (!state.adminDraft.groups.length) {
    els.adminSaveMsg.textContent = 'Save failed: create at least one group.';
    return;
  }

  state.adminDraft.groups.forEach((draft, index) => {
    const parsed = parseQuestionBlocks(draft.questionsText);
    const groupName = text(draft.name) || groupNameFromIndex(index);

    if (!parsed.questions.length) {
      hardErrors.push(`${groupName}: no valid questions found.`);
      return;
    }

    parsedGroups.push(
      createGroup(
        {
          id: draft.id,
          name: groupName,
          questionCount: normalizePositiveInt(draft.questionCount, scalarConfig.questionCount, 1),
          questionTimeSec: normalizePositiveInt(draft.questionTimeSec, scalarConfig.questionTimeSec, 30),
          winSteps: normalizePositiveInt(draft.winSteps, scalarConfig.winSteps, 1),
          questionBank: parsed.questions,
          questionsText: draft.questionsText
        },
        index
      )
    );
  });

  if (hardErrors.length || !parsedGroups.length) {
    const errorMsg = hardErrors.length ? hardErrors.join(' | ') : 'no valid question banks found.';
    els.adminSaveMsg.textContent = `Save failed: ${errorMsg}`;
    return;
  }

  const finalGroups = parsedGroups;
  scalarConfig.groupCount = Math.max(scalarConfig.groupCount, finalGroups.length);

  if (finalGroups.length < scalarConfig.groupCount) {
    warnings.push(`You planned ${scalarConfig.groupCount} groups but created ${finalGroups.length}.`);
  }

  finalGroups.forEach((group) => {
    if (group.questionBank.length < group.questionCount) {
      warnings.push(`${group.name} has only ${group.questionBank.length} questions for ${group.questionCount} rounds (repeats will occur).`);
    }
  });

  state.gameConfig = {
    ...scalarConfig,
    groupCount: scalarConfig.groupCount,
    groups: ensureUniqueGroupNames(finalGroups)
  };

  state.match = createInitialMatch(state.gameConfig);
  ensureQueuesForConfig();
  syncRopeMarkers();
  setRopeOffset(0, 0);
  setRoundMessage('Press Start Game to begin.');

  syncHeader();
  syncStatus();
  saveState();
  renderCurrentView();

  const warningText = warnings.length ? ` Warnings: ${warnings.join(' ')}` : '';
  els.adminSaveMsg.textContent = `Preset applied. Groups: ${finalGroups.length}.${warningText}`;
}

function openAdmin() {
  loadAdminFromState();
  els.adminOverlay.hidden = false;
}

function closeAdmin() {
  els.adminOverlay.hidden = true;
}

function setActiveTab(tabName) {
  els.tabButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabName);
  });

  els.tabPanels.forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.tabPanel === tabName);
  });
}

function exportJson() {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    gameConfig: state.gameConfig
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mr-mercado-tug-preset-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  els.adminImportMsg.textContent = 'Export complete.';
}

function importJsonFromFile(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      const importedConfig = normalizeConfig(parsed?.gameConfig || parsed, parsed?.questionBank || null);
      enforceCompetitionRules(importedConfig);
      importedConfig.groups = ensureUniqueGroupNames(
        normalizeGroupsToCount(importedConfig.groups, importedConfig.groupCount || importedConfig.groups.length)
      );

      if (!importedConfig.groups.length || !importedConfig.groups.some((group) => group.questionBank.length)) {
        els.adminImportMsg.textContent = 'Import failed: invalid or empty groups.';
        return;
      }

      state.gameConfig = importedConfig;
      state.match = createInitialMatch(state.gameConfig);

      ensureQueuesForConfig();
      syncRopeMarkers();
      setRopeOffset(0, 0);

      syncHeader();
      syncStatus();
      saveState();
      loadAdminFromState();
      setRoundMessage('Press Start Game to begin.');
      renderCurrentView();

      els.adminImportMsg.textContent = 'Import applied successfully.';
    } catch {
      els.adminImportMsg.textContent = 'Invalid JSON file.';
    }
  };

  reader.onerror = () => {
    els.adminImportMsg.textContent = 'File read error.';
  };

  reader.readAsText(file);
}

function renderCurrentView() {
  renderQuestion('blue', state.match.current.blue);
  renderQuestion('red', state.match.current.red);

  els.revealBlue.textContent = '';
  els.revealRed.textContent = '';
  els.nextRoundBtn.hidden = true;

  const showStartButton = !state.match.started || state.match.phase === 'session_end';

  if (showStartButton) {
    disableTeamActions();
  } else if (state.match.phase === 'answering') {
    els.submitBlue.disabled = state.match.submitted.blue;
    els.submitRed.disabled = state.match.submitted.red;
    els.submitBlue.textContent = state.match.submitted.blue ? 'Blue Submitted' : 'Submit Blue';
    els.submitRed.textContent = state.match.submitted.red ? 'Red Submitted' : 'Submit Red';

    setFeedback('blue', state.match.submitted.blue ? 'Locked. Waiting for Team Red...' : 'Answer now.');
    setFeedback('red', state.match.submitted.red ? 'Locked. Waiting for Team Blue...' : 'Answer now.');

    if (state.match.submitted.blue) {
      lockTeamInputs('blue');
    }
    if (state.match.submitted.red) {
      lockTeamInputs('red');
    }
  } else if (state.match.phase === 'transition') {
    disableTeamActions();
  } else if (state.match.phase === 'group_end') {
    disableTeamActions();
  } else {
    disableTeamActions();
  }

  if (els.startGameBtn) {
    els.startGameBtn.hidden = !showStartButton;
  }

  syncRopeMarkers();
  setRopeOffset(state.match.position, 0);
  setRoundMessage(state.match.lastMessage, state.match.lastMessageClass, false);
  syncHeader();
  syncStatus();
}

function bindEvents() {
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  els.submitBlue.addEventListener('click', () => submitTeam('blue'));
  els.submitRed.addEventListener('click', () => submitTeam('red'));

  if (els.startGameBtn) {
    els.startGameBtn.addEventListener('click', startGame);
  }
  els.nextRoundBtn.addEventListener('click', startNextGroup);
  els.restartBtn.addEventListener('click', resetMatch);

  els.teacherAdminBtn.addEventListener('click', openAdmin);
  els.closeAdminBtn.addEventListener('click', closeAdmin);

  els.tabButtons.forEach((button) => {
    button.addEventListener('click', () => setActiveTab(button.dataset.tab));
  });

  els.cfgEditGroupSelect.addEventListener('change', () => {
    persistActiveDraftGroupFields();
    state.adminDraft.activeGroupId = els.cfgEditGroupSelect.value;
    syncAdminGroupFields();
  });

  els.cfgGroupCount.addEventListener('input', () => {
    const safe = Math.max(1, Math.floor(Number(els.cfgGroupCount.value || 1)));
    els.cfgGroupCount.value = String(safe);
    enforceDraftGroupLimit();
    syncAdminGroupSelector();
    syncAdminGroupFields();
    syncAdminGroupProgress();
  });

  els.cfgQuestionCount.addEventListener('input', () => {
    els.cfgQuestionCount.value = String(normalizePositiveInt(els.cfgQuestionCount.value, state.gameConfig.questionCount, 1));
  });

  els.cfgQuestionTime.addEventListener('input', () => {
    els.cfgQuestionTime.value = String(normalizePositiveInt(els.cfgQuestionTime.value, state.gameConfig.questionTimeSec, 30));
  });

  els.cfgWinSteps.addEventListener('input', () => {
    els.cfgWinSteps.value = String(normalizePositiveInt(els.cfgWinSteps.value, state.gameConfig.winSteps, 1));
  });

  els.cfgEditGroupName.addEventListener('input', () => {
    const active = getDraftActiveGroup();
    if (!active) {
      return;
    }
    active.name = text(els.cfgEditGroupName.value);
    syncAdminGroupSelector();
    els.cfgEditGroupSelect.value = active.id;
  });

  els.cfgQuestions.addEventListener('input', () => {
    const active = getDraftActiveGroup();
    if (!active) {
      return;
    }
    active.questionsText = String(els.cfgQuestions.value || '');
  });

  els.cfgGroupQuestionCount.addEventListener('input', () => {
    const active = getDraftActiveGroup();
    if (!active) {
      return;
    }
    active.questionCount = normalizePositiveInt(els.cfgGroupQuestionCount.value, active.questionCount, 1);
    els.cfgGroupQuestionCount.value = String(active.questionCount);
  });

  els.cfgGroupQuestionTime.addEventListener('input', () => {
    const active = getDraftActiveGroup();
    if (!active) {
      return;
    }
    active.questionTimeSec = normalizePositiveInt(els.cfgGroupQuestionTime.value, active.questionTimeSec, 30);
    els.cfgGroupQuestionTime.value = String(active.questionTimeSec);
  });

  els.cfgGroupWinSteps.addEventListener('input', () => {
    const active = getDraftActiveGroup();
    if (!active) {
      return;
    }
    active.winSteps = normalizePositiveInt(els.cfgGroupWinSteps.value, active.winSteps, 1);
    els.cfgGroupWinSteps.value = String(active.winSteps);
  });

  els.cfgAddGroupBtn.addEventListener('click', addDraftGroup);
  els.cfgRemoveGroupBtn.addEventListener('click', removeDraftGroup);

  els.applyConfigBtn.addEventListener('click', applyConfigFromAdmin);

  els.exportJsonBtn.addEventListener('click', exportJson);
  els.importJsonBtn.addEventListener('click', () => {
    els.importJsonFile.value = '';
    els.importJsonFile.click();
  });
  els.importJsonFile.addEventListener('change', importJsonFromFile);
}

function init() {
  loadState();
  enforceCompetitionRules(state.gameConfig);
  state.gameConfig.groups = ensureUniqueGroupNames(
    normalizeGroupsToCount(state.gameConfig.groups, state.gameConfig.groupCount || state.gameConfig.groups.length)
  );

  const rules = getActiveGroupRules();
  state.match.questionSecondsRemaining = Math.min(state.match.questionSecondsRemaining, rules.questionTimeSec);
  state.match.position = Math.max(-rules.winSteps, Math.min(rules.winSteps, state.match.position));
  closeAdmin();

  bindEvents();
  startTicker();
  resetMatch();

  syncHeader();
  syncStatus();
}

init();
