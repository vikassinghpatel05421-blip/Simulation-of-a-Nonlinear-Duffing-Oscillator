/* ==========================================================================
   Simulation of Non-Linear Duffing Oscillator - Virtual Labs Application
   ========================================================================== */

(function () {
  'use strict';

  /* ========================================================================
     1. NAVIGATION & SIDEBAR MANAGEMENT
     ======================================================================== */
  const SECTION_LABELS = {
    aim: 'Aim',
    theory: 'Theory',
    pretest: 'Pretest',
    procedure: 'Procedure',
    simulation: 'Simulation',
    posttest: 'Posttest',
    references: 'References',
    feedback: 'Feedback'
  };

  let activeSection = 'aim';
  let threeInitialized = false;
  let chartsInitialized = false;

  function initNavigation() {
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const sidebarLinks = document.querySelectorAll('.sidebar-link[data-section]');
    const navTriggers = document.querySelectorAll('[data-nav]');

    function isMobile() {
      return window.innerWidth < 992;
    }

    function updateToggleAria() {
      if (!sidebarToggle) return;
      const expanded = isMobile()
        ? document.body.classList.contains('sidebar-open-mobile')
        : !document.body.classList.contains('sidebar-collapsed');
      sidebarToggle.setAttribute('aria-expanded', String(expanded));
    }

    if (sidebarToggle) {
      sidebarToggle.addEventListener('click', () => {
        if (isMobile()) {
          document.body.classList.toggle('sidebar-open-mobile');
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
        updateToggleAria();
        setTimeout(() => {
          handleThreeResize();
        }, 280);
      });
    }

    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener('click', () => {
        document.body.classList.remove('sidebar-open-mobile');
        updateToggleAria();
      });
    }

    sidebarLinks.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchSection(btn.dataset.section);
        if (isMobile()) {
          document.body.classList.remove('sidebar-open-mobile');
          updateToggleAria();
        }
      });
    });

    navTriggers.forEach((el) => {
      el.addEventListener('click', (e) => {
        const target = el.dataset.nav;
        if (target && SECTION_LABELS[target]) {
          e.preventDefault();
          switchSection(target);
          if (isMobile()) {
            document.body.classList.remove('sidebar-open-mobile');
            updateToggleAria();
          }
        }
      });
    });

    window.addEventListener('resize', () => {
      if (!isMobile()) {
        document.body.classList.remove('sidebar-open-mobile');
      }
      updateToggleAria();
      handleThreeResize();
    });

    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (SECTION_LABELS[hash] && hash !== activeSection) {
        switchSection(hash, false);
      }
    });

    const initialHash = window.location.hash.replace('#', '').toLowerCase();
    if (SECTION_LABELS[initialHash]) {
      switchSection(initialHash, false);
    } else {
      switchSection('aim', false);
    }
  }

  function switchSection(sectionId, updateHash = true) {
    if (!SECTION_LABELS[sectionId]) return;
    activeSection = sectionId;

    document.querySelectorAll('.lab-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `section-${sectionId}`);
    });

    document.querySelectorAll('.sidebar-link[data-section]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.section === sectionId);
    });

    const pill = document.getElementById('currentSectionPill');
    if (pill) {
      pill.textContent = SECTION_LABELS[sectionId];
    }

    if (updateHash && window.location.hash !== `#${sectionId}`) {
      history.replaceState(null, '', `#${sectionId}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (sectionId === 'simulation') {
      requestAnimationFrame(() => {
        if (!chartsInitialized) {
          initCharts();
        }
        if (!threeInitialized) {
          initThreeScene();
        } else {
          handleThreeResize();
        }
        refreshStaticPlots();
        updateAllCharts();
      });
    }

    typesetMath(document.getElementById(`section-${sectionId}`));
  }

  function typesetMath(element) {
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      const target = element ? [element] : undefined;
      window.MathJax.typesetPromise(target).catch(() => {});
    }
  }

  /* ========================================================================
     2. PRETEST & POSTTEST QUIZZES (10 QUESTIONS EACH)
     ======================================================================== */
  const pretestQuestions = [
    {
      question: 'What makes a non-linear oscillator different from a simple linear spring oscillator?',
      options: [
        'Its spring force does not grow evenly with distance $x$ (it has extra terms like $\\beta x^3$)',
        'Its mass keeps changing like a wave with time',
        'It can never have any friction or damping',
        'Its vibration speed never depends on how far it swings'
      ],
      correctIndex: 0,
      explanation: 'A non-linear oscillator has extra higher-power force terms (like $\\beta x^3$), so the spring force is no longer simply proportional to $x$.'
    },
    {
      question: 'In the Duffing equation $m\\ddot{x} + c\\dot{x} + kx + \\beta x^3 = F\\cos(\\omega t)$, which term makes the equation non-linear?',
      options: [
        '$m\\ddot{x}$',
        '$c\\dot{x}$',
        '$\\beta x^3$',
        '$F\\cos(\\omega t)$'
      ],
      correctIndex: 2,
      explanation: 'The cubic term $\\beta x^3$ (power 3 of $x$) makes the equation non-linear.'
    },
    {
      question: 'What does positive damping ($c > 0$) do when there is no outside pushing force ($F = 0$)?',
      options: [
        'It makes the swings grow bigger and bigger forever',
        'It acts like friction, removes energy, and makes the swings slowly die down',
        'It turns one potential valley into two valleys',
        'It forces the mass into chaos right away'
      ],
      correctIndex: 1,
      explanation: 'Damping $c\\dot{x}$ acts against the motion like friction and removes energy, so free swings slowly shrink and stop.'
    },
    {
      question: 'For a simple linear spring with no damping ($\\beta = 0, c = 0$), what is its natural frequency $\\omega_0$?',
      options: [
        '$\\omega_0 = \\frac{k}{m}$',
        '$\\omega_0 = \\sqrt{\\frac{m}{k}}$',
        '$\\omega_0 = \\sqrt{\\frac{k}{m}}$',
        '$\\omega_0 = \\frac{1}{2\\pi}\\sqrt{\\frac{m}{k}}$'
      ],
      correctIndex: 2,
      explanation: 'For $m\\ddot{x} + kx = 0$, the natural angular frequency is $\\omega_0 = \\sqrt{k/m}$.'
    },
    {
      question: 'When $\\beta > 0$ (and $k > 0$), what type of spring do we have?',
      options: [
        'A softening spring',
        'A hardening spring',
        'A critically damped spring',
        'A zero-stiffness spring'
      ],
      correctIndex: 1,
      explanation: 'When $\\beta > 0$, the $\\beta x^3$ force adds extra stiffness at large stretches, making it a hardening (stiffer) spring.'
    },
    {
      question: 'Can we add two solutions together (superposition) in the non-linear Duffing equation ($\\beta \\neq 0$)?',
      options: [
        'Yes, for all pushing forces',
        'Yes, as long as damping is zero',
        'No, because the cubic term $\\beta x^3$ breaks linearity',
        'Only when the pushing speed equals $\\omega_0$'
      ],
      correctIndex: 2,
      explanation: 'Because $(x_1 + x_2)^3 \\neq x_1^3 + x_2^3$, adding two solutions together does not give a valid new solution.'
    },
    {
      question: 'What does a phase space portrait graph show?',
      options: [
        'Acceleration vs. mass',
        'Velocity $v = \\dot{x}$ vs. position (displacement) $x$',
        'Damping vs. driving frequency',
        'Potential energy vs. time'
      ],
      correctIndex: 1,
      explanation: 'A phase space graph plots speed ($v$) on the vertical axis against position ($x$) on the horizontal axis.'
    },
    {
      question: 'What is resonance in a driven oscillator?',
      options: [
        'Motion stops completely no matter how hard you push',
        'Very large swings happen when the pushing frequency $\\omega$ matches the spring’s natural rhythm',
        'The mass stays completely still with zero speed',
        'Something that only happens when $F = 0$'
      ],
      correctIndex: 1,
      explanation: 'Resonance happens when the outside push matches the system’s natural frequency, transferring maximum energy and creating big swings.'
    },
    {
      question: 'Which statement best explains deterministic chaos?',
      options: [
        'Random noise with no mathematical rule behind it',
        'Bounded motion that never repeats and is super sensitive to the starting point',
        'Motion that always shrinks smoothly to $x = 0$',
        'A simple sine wave with constant height'
      ],
      correctIndex: 1,
      explanation: 'Chaos follows exact equations, stays bounded, never repeats the same path, and changes drastically if the starting values change even slightly.'
    },
    {
      question: 'What does the term $F\\cos(\\omega t)$ represent in the Duffing equation?',
      options: [
        'Internal static friction',
        'An outside back-and-forth periodic pushing force',
        'The starting position $x_0$',
        'The height of the potential energy barrier'
      ],
      correctIndex: 1,
      explanation: '$F\\cos(\\omega t)$ is the outside periodic push with strength $F$ and frequency $\\omega$.'
    }
  ];

  const posttestQuestions = [
    {
      question: 'What is the potential energy $V(x)$ for the spring force $-(kx + \\beta x^3)$?',
      options: [
        '$V(x) = kx + \\beta x^3$',
        '$V(x) = \\frac{1}{2}kx^2 + \\frac{1}{4}\\beta x^4$',
        '$V(x) = \\frac{1}{2}kx^2 + \\frac{1}{3}\\beta x^3$',
        '$V(x) = kx^2 + \\beta x^4$'
      ],
      correctIndex: 1,
      explanation: 'Integrating the force gives $V(x) = \\int_0^x (kx + \\beta x^3)\\,dx = \\frac{1}{2}kx^2 + \\frac{1}{4}\\beta x^4$.'
    },
    {
      question: 'In the simulation, which way does the resonance peak bend for a hardening spring ($k > 0, \\beta > 0$)?',
      options: [
        'It bends toward lower frequencies (to the left)',
        'It bends toward higher frequencies (to the right)',
        'It stays straight up and symmetric',
        'It disappears completely whenever $F > 0$'
      ],
      correctIndex: 1,
      explanation: 'In a hardening spring, larger swings make the spring stiffer and faster, so the resonance peak leans to the right (higher frequencies).'
    },
    {
      question: 'Which settings create a double-well potential (two valleys) with an unstable peak at $x = 0$?',
      options: [
        '$k > 0$ and $\\beta > 0$',
        '$k < 0$ and $\\beta > 0$',
        '$k > 0$ and $\\beta = 0$',
        '$k = 0$ and $\\beta < 0$'
      ],
      correctIndex: 1,
      explanation: 'When $k < 0$ and $\\beta > 0$, $V(x) = \\frac{1}{2}kx^2 + \\frac{1}{4}\\beta x^4$ has a peak at $x = 0$ and two stable valleys at $x = \\pm\\sqrt{-k/\\beta}$.'
    },
    {
      question: 'For a double-well spring with $k = -1\\text{ N/m}$ and $\\beta = 1\\text{ N/m}^3$, where are the two stable rest points?',
      options: [
        '$x = 0\\text{ m}$ and $x = 2\\text{ m}$',
        '$x = -1\\text{ m}$ and $x = +1\\text{ m}$',
        '$x = -0.5\\text{ m}$ and $x = +0.5\\text{ m}$',
        '$x = -2\\text{ m}$ and $x = +2\\text{ m}$'
      ],
      correctIndex: 1,
      explanation: 'Solving $kx + \\beta x^3 = 0$ gives $x_{\\pm} = \\pm\\sqrt{-k/\\beta} = \\pm\\sqrt{1/1} = \\pm 1\\text{ m}$.'
    },
    {
      question: 'What shape in the phase portrait ($v$ vs. $x$) shows steady repeating (periodic) motion?',
      options: [
        'A line flying off to infinity',
        'A single closed loop traced over and over',
        'A straight vertical line at $x = 0$',
        'A messy, tangled pattern that never repeats'
      ],
      correctIndex: 1,
      explanation: 'Repeating periodic motion traces the exact same closed loop (limit cycle) every cycle in the $(x, v)$ phase graph.'
    },
    {
      question: 'Why does the "jump phenomenon" happen in the frequency-response curve?',
      options: [
        'Because the RK4 computer solver always fails',
        'Because the bent peak creates a zone where two different swing sizes can exist at the same frequency',
        'Because the mass $m$ suddenly changes during motion',
        'Because friction becomes negative at resonance'
      ],
      correctIndex: 1,
      explanation: 'When the resonance curve leans sideways, two stable swing sizes overlap for the same $\\omega$, causing a sudden jump when $\\omega$ changes.'
    },
    {
      question: 'Why do we use the 4th-order Runge-Kutta (RK4) method instead of the basic Euler method?',
      options: [
        'RK4 needs no starting values',
        'RK4 is much more accurate ($O(h^4)$) and stays stable for non-linear oscillations',
        'Euler’s method only works for chaos',
        'RK4 solves the equation without using time steps'
      ],
      correctIndex: 1,
      explanation: 'RK4 checks four slopes in each small time step, keeping position and speed far more accurate than the basic Euler method.'
    },
    {
      question: 'What happens in a softening spring ($k > 0, \\beta < 0$) if the mass moves past the barrier $|x| > \\sqrt{-k/\\beta}$?',
      options: [
        'The restoring force flips outward and the mass can escape away',
        'The mass locks at $x = 0$ forever',
        'The spring automatically becomes a hardening spring',
        'Damping drops to zero'
      ],
      correctIndex: 0,
      explanation: 'For $\\beta < 0$, the potential energy bends downward past $\\pm\\sqrt{-k/\\beta}$, so high-energy motion can escape.'
    },
    {
      question: 'In the chaotic double-well setting ($k = -1, \\beta = 1, c = 0.3, F = 0.5, \\omega = 1.2$), what do we see in the simulation?',
      options: [
        'Smooth decay straight to $x = 0$',
        'Simple sine-wave motion staying inside one valley',
        'Unpredictable jumping back and forth between both valleys (strange attractor)',
        'Constant speed with zero acceleration'
      ],
      correctIndex: 2,
      explanation: 'With these settings, the mass jumps irregularly between the left and right valleys and draws a non-repeating strange attractor.'
    },
    {
      question: 'If we increase the damping $c$ a lot while keeping $F$ the same, what usually happens?',
      options: [
        'Bigger swings and stronger chaos',
        'Smaller swings and chaos disappears',
        'The two potential valleys shift left',
        'Motion continues forever without losing energy'
      ],
      correctIndex: 1,
      explanation: 'More damping removes more energy per cycle, shrinking the swing size and calming down chaotic motion.'
    }
  ];

  function renderQuiz(containerId, bannerId, questions, prefix) {
    const container = document.getElementById(containerId);
    const banner = document.getElementById(bannerId);
    if (!container || !banner) return;

    let html = `<form id="${prefix}Form">`;
    questions.forEach((q, idx) => {
      html += `
        <div class="quiz-card" id="${prefix}-card-${idx}">
          <div class="quiz-question-title">Q${idx + 1}. ${q.question}</div>
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, optIdx) => `
              <label class="quiz-option">
                <input type="radio" name="${prefix}-q-${idx}" value="${optIdx}" />
                <span><strong>(${String.fromCharCode(65 + optIdx)})</strong> ${opt}</span>
              </label>
            `
              )
              .join('')}
          </div>
          <div class="quiz-feedback d-none" id="${prefix}-fb-${idx}"></div>
        </div>
      `;
    });

    html += `
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button type="submit" class="btn btn-primary-lab">
          <i class="bi bi-check2-circle me-1"></i> Submit ${prefix === 'pretest' ? 'Pretest' : 'Posttest'}
        </button>
        <button type="button" id="${prefix}ResetBtn" class="btn btn-outline-secondary">
          <i class="bi bi-arrow-counterclockwise me-1"></i> Reset Answers
        </button>
      </div>
    </form>`;

    container.innerHTML = html;

    const form = document.getElementById(`${prefix}Form`);
    const resetBtn = document.getElementById(`${prefix}ResetBtn`);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let score = 0;
      let unanswered = 0;

      questions.forEach((q, idx) => {
        const selected = form.querySelector(`input[name="${prefix}-q-${idx}"]:checked`);
        const card = document.getElementById(`${prefix}-card-${idx}`);
        const fb = document.getElementById(`${prefix}-fb-${idx}`);

        card.classList.remove('quiz-correct', 'quiz-incorrect');
        fb.classList.remove('d-none', 'correct', 'incorrect');

        if (!selected) {
          unanswered++;
          card.classList.add('quiz-incorrect');
          fb.classList.add('incorrect');
          fb.innerHTML = `<strong>Not answered.</strong> Correct answer: <strong>(${String.fromCharCode(
            65 + q.correctIndex
          )})</strong>. ${q.explanation}`;
          return;
        }

        const chosen = parseInt(selected.value, 10);
        if (chosen === q.correctIndex) {
          score++;
          card.classList.add('quiz-correct');
          fb.classList.add('correct');
          fb.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i><strong>Correct!</strong> ${q.explanation}`;
        } else {
          card.classList.add('quiz-incorrect');
          fb.classList.add('incorrect');
          fb.innerHTML = `<i class="bi bi-x-circle-fill me-1"></i><strong>Incorrect.</strong> Correct answer: <strong>(${String.fromCharCode(
            65 + q.correctIndex
          )})</strong>. ${q.explanation}`;
        }
      });

      const pct = Math.round((score / questions.length) * 100);
      let perfText = '';
      if (pct >= 90) {
        perfText = 'Excellent mastery of non-linear Duffing oscillator concepts!';
      } else if (pct >= 70) {
        perfText = 'Good performance! Review any missed explanations to solidify your understanding.';
      } else if (pct >= 50) {
        perfText = 'Fair attempt. Revisit the Theory section and run the simulation presets to observe each effect.';
      } else {
        perfText = 'Needs review. Study the Duffing equation parameters in Theory and experiment with the simulator.';
      }

      banner.classList.remove('d-none');
      banner.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 class="fw-bold text-primary mb-1">
              ${prefix === 'pretest' ? 'Pretest' : 'Posttest'} Score: ${score} / ${questions.length} (${pct}%)
            </h5>
            <p class="mb-0 small">${perfText}${
        unanswered > 0 ? ` <em>(${unanswered} question${unanswered > 1 ? 's' : ''} left unanswered.)</em>` : ''
      }</p>
          </div>
          <span class="badge ${pct >= 70 ? 'bg-success' : pct >= 50 ? 'bg-warning text-dark' : 'bg-danger'} fs-6">
            ${pct}%
          </span>
        </div>
      `;
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      typesetMath(container);
    });

    resetBtn.addEventListener('click', () => {
      form.reset();
      banner.classList.add('d-none');
      banner.innerHTML = '';
      questions.forEach((_, idx) => {
        const card = document.getElementById(`${prefix}-card-${idx}`);
        const fb = document.getElementById(`${prefix}-fb-${idx}`);
        card.classList.remove('quiz-correct', 'quiz-incorrect');
        fb.classList.add('d-none');
        fb.classList.remove('correct', 'incorrect');
        fb.innerHTML = '';
      });
    });

    typesetMath(container);
  }

  /* ========================================================================
     3. DUFFING OSCILLATOR PHYSICS & RK4 NUMERICAL SOLVER
     ======================================================================== */
  const PRESETS = {
    linear: { m: 1.0, c: 0.2, k: 1.0, beta: 0.0, F: 0.5, omega: 1.0, x0: 0.5, v0: 0.0, Tmax: 40 },
    hardening: { m: 1.0, c: 0.15, k: 1.0, beta: 2.0, F: 2.5, omega: 1.8, x0: 0.5, v0: 0.0, Tmax: 40 },
    softening: { m: 1.0, c: 0.25, k: 2.0, beta: -0.5, F: 0.45, omega: 1.1, x0: 0.3, v0: 0.0, Tmax: 40 },
    doublewell: { m: 1.0, c: 0.25, k: -1.0, beta: 1.0, F: 0.22, omega: 1.2, x0: 1.0, v0: 0.0, Tmax: 50 },
    chaotic: { m: 1.0, c: 0.3, k: -1.0, beta: 1.0, F: 0.5, omega: 1.2, x0: 0.1, v0: 0.0, Tmax: 60 }
  };

  const simState = {
    params: { ...PRESETS.hardening },
    t: 0,
    x: PRESETS.hardening.x0,
    v: PRESETS.hardening.v0,
    a: 0,
    running: false,
    paused: false,
    completed: false,
    diverged: false,
    dt: 0.01,
    lastFrameMs: null,
    rafId: null,
    // Plotted arrays
    timeSeries: [], // { x: t, y: x }
    velSeries: [],  // { x: t, y: v }
    phaseSeries: [], // { x: x, y: v }
    sampleAccum: 0,
    sampleInterval: 0.03,
    // Stroboscopic samples & well-crossing counter for periodicity vs chaos analysis
    nextStrobeT: 0,
    strobePoints: [],
    lateSignChanges: 0,
    prevLateSign: 0
  };

  function computeAcceleration(t, x, v, p) {
    return (p.F * Math.cos(p.omega * t) - p.c * v - p.k * x - p.beta * x * x * x) / p.m;
  }

  function computePotentialEnergy(x, p) {
    return 0.5 * p.k * x * x + 0.25 * p.beta * x * x * x * x;
  }

  /**
   * Fourth-Order Runge-Kutta (RK4) step for:
   * dx/dt = v
   * dv/dt = (F cos(omega t) - c v - k x - beta x^3) / m
   */
  function rk4Step(t, x, v, dt, p) {
    const k1x = v;
    const k1v = computeAcceleration(t, x, v, p);

    const x2 = x + 0.5 * dt * k1x;
    const v2 = v + 0.5 * dt * k1v;
    const k2x = v2;
    const k2v = computeAcceleration(t + 0.5 * dt, x2, v2, p);

    const x3 = x + 0.5 * dt * k2x;
    const v3 = v + 0.5 * dt * k2v;
    const k3x = v3;
    const k3v = computeAcceleration(t + 0.5 * dt, x3, v3, p);

    const x4 = x + dt * k3x;
    const v4 = v + dt * k3v;
    const k4x = v4;
    const k4v = computeAcceleration(t + dt, x4, v4, p);

    const nextX = x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    const nextV = v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);

    return { x: nextX, v: nextV };
  }

  /**
   * Numerically integrates the Duffing equation across a frequency sweep
   * to generate a realistic Frequency Response curve (steady-state amplitude vs omega).
   */
  function computeFrequencyResponseData(p) {
    const minOmega = 0.2;
    const maxOmega = Math.max(4.5, Math.ceil((p.omega + 1.0) * 2) / 2);
    const numPoints = 44;
    const omegas = [];
    const amplitudes = [];

    if (p.F === 0) {
      for (let i = 0; i < numPoints; i++) {
        const w = minOmega + (i / (numPoints - 1)) * (maxOmega - minOmega);
        omegas.push(Number(w.toFixed(2)));
        amplitudes.push(0);
      }
      return { omegas, amplitudes, currentAmp: 0 };
    }

    // Continuation sweep (carries state from one frequency to the next)
    let x = p.x0;
    let v = p.v0;
    const sweepC = Math.max(p.c, 0.08);
    const sweepParamsBase = { ...p, c: sweepC };
    const dtSweep = 0.025;

    for (let i = 0; i < numPoints; i++) {
      const w = minOmega + (i / (numPoints - 1)) * (maxOmega - minOmega);
      const localP = { ...sweepParamsBase, omega: w };
      const period = (2 * Math.PI) / w;
      const transientTime = Math.min(28, Math.max(10, 4 * period));
      const measureTime = Math.min(14, Math.max(5, 2.5 * period));
      let tLocal = 0;
      let maxAbsX = 0;
      let escaped = false;

      const totalSteps = Math.round((transientTime + measureTime) / dtSweep);
      const measureStartStep = Math.round(transientTime / dtSweep);

      for (let s = 0; s < totalSteps; s++) {
        const next = rk4Step(tLocal, x, v, dtSweep, localP);
        x = next.x;
        v = next.v;
        tLocal += dtSweep;

        if (!Number.isFinite(x) || Math.abs(x) > 35) {
          escaped = true;
          x = 0;
          v = 0;
          break;
        }
        if (s >= measureStartStep) {
          const ax = Math.abs(x);
          if (ax > maxAbsX) maxAbsX = ax;
        }
      }

      omegas.push(Number(w.toFixed(2)));
      amplitudes.push(escaped ? null : Number(maxAbsX.toFixed(4)));
    }

    // Also compute steady-state amplitude at the exact active driving frequency
    let cx = p.x0;
    let cv = p.v0;
    const periodCurr = (2 * Math.PI) / Math.max(0.1, p.omega);
    const tTrans = Math.min(30, Math.max(10, 4 * periodCurr));
    const tMeas = Math.min(14, Math.max(5, 2.5 * periodCurr));
    let tC = 0;
    let currentAmp = 0;
    const stepsTotal = Math.round((tTrans + tMeas) / dtSweep);
    const stepsMeasStart = Math.round(tTrans / dtSweep);

    for (let s = 0; s < stepsTotal; s++) {
      const next = rk4Step(tC, cx, cv, dtSweep, { ...p, c: sweepC });
      cx = next.x;
      cv = next.v;
      tC += dtSweep;
      if (!Number.isFinite(cx) || Math.abs(cx) > 35) {
        currentAmp = null;
        break;
      }
      if (s >= stepsMeasStart) {
        currentAmp = Math.max(currentAmp, Math.abs(cx));
      }
    }

    return { omegas, amplitudes, currentAmp };
  }

  function classifyOscillationStatus() {
    if (simState.diverged) return 'Escaped Potential Well';
    if (!simState.running && !simState.paused && !simState.completed) return 'Ready';

    const p = simState.params;
    if (Math.abs(simState.x) < 1e-3 && Math.abs(simState.v) < 1e-3 && p.F < 1e-3) {
      return 'At Rest (Equilibrium)';
    }
    if (p.F === 0) {
      if (p.c > 0) return 'Free Damped Decay';
      return 'Undamped Free Oscillation';
    }

    if (p.k < 0 && p.beta > 0) {
      const pts = simState.strobePoints;
      if (pts.length >= 4 && simState.t > 14) {
        const recent = pts.slice(-4);
        let meanX = 0;
        let meanV = 0;
        recent.forEach((pt) => {
          meanX += pt.x;
          meanV += pt.v;
        });
        meanX /= recent.length;
        meanV /= recent.length;

        let variance = 0;
        recent.forEach((pt) => {
          const dx = pt.x - meanX;
          const dv = pt.v - meanV;
          variance += dx * dx + dv * dv;
        });
        const rmsSpread = Math.sqrt(variance / recent.length);
        if (rmsSpread > 0.45 && simState.lateSignChanges >= 2) {
          return 'Chaotic (Strange Attractor)';
        }
      }
      return 'Double-Well Forced Oscillation';
    }

    if (Math.abs(p.beta) < 0.01) return 'Forced Linear Harmonic';
    if (p.beta > 0) return 'Forced Non-Linear (Hardening)';
    return 'Forced Non-Linear (Softening)';
  }

  /* ========================================================================
     4. PARAMETER CONTROLS & UI BINDINGS
     ======================================================================== */
  const PARAM_BINDINGS = [
    { key: 'm', rangeId: 'inputMass', numId: 'numMass', min: 0.2, max: 10 },
    { key: 'c', rangeId: 'inputDamping', numId: 'numDamping', min: 0, max: 3 },
    { key: 'k', rangeId: 'inputStiffness', numId: 'numStiffness', min: -5, max: 10 },
    { key: 'beta', rangeId: 'inputBeta', numId: 'numBeta', min: -3, max: 5 },
    { key: 'F', rangeId: 'inputForce', numId: 'numForce', min: 0, max: 10 },
    { key: 'omega', rangeId: 'inputOmega', numId: 'numOmega', min: 0.1, max: 6 },
    { key: 'x0', rangeId: 'inputX0', numId: 'numX0', min: -3, max: 3 },
    { key: 'v0', rangeId: 'inputV0', numId: 'numV0', min: -5, max: 5 },
    { key: 'Tmax', rangeId: 'inputSimTime', numId: 'numSimTime', min: 10, max: 150 }
  ];

  let staticPlotDebounceTimer = null;

  function initSimulationControls() {
    PARAM_BINDINGS.forEach(({ key, rangeId, numId, min, max }) => {
      const rangeEl = document.getElementById(rangeId);
      const numEl = document.getElementById(numId);
      if (!rangeEl || !numEl) return;

      rangeEl.addEventListener('input', () => {
        const val = parseFloat(rangeEl.value);
        numEl.value = val;
        onParameterChanged(key, val);
      });

      numEl.addEventListener('change', () => {
        let val = parseFloat(numEl.value);
        if (!Number.isFinite(val)) val = simState.params[key];
        val = Math.min(max, Math.max(min, val));
        numEl.value = val;
        rangeEl.value = val;
        onParameterChanged(key, val);
      });
    });

    document.querySelectorAll('.btn-preset[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const presetName = btn.dataset.preset;
        if (!PRESETS[presetName]) return;
        document.querySelectorAll('.btn-preset').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applyPreset(PRESETS[presetName]);
      });
    });

    document.getElementById('btnStart')?.addEventListener('click', startSimulation);
    document.getElementById('btnPause')?.addEventListener('click', pauseSimulation);
    document.getElementById('btnResume')?.addEventListener('click', resumeSimulation);
    document.getElementById('btnReset')?.addEventListener('click', resetSimulation);
    document.getElementById('btnResetCamera')?.addEventListener('click', resetThreeCamera);

    resetSimulationState();
    updateTelemetryUI();
    updateControlButtons();
  }

  function applyPreset(preset) {
    simState.params = { ...preset };
    PARAM_BINDINGS.forEach(({ key, rangeId, numId }) => {
      const rangeEl = document.getElementById(rangeId);
      const numEl = document.getElementById(numId);
      if (rangeEl) rangeEl.value = preset[key];
      if (numEl) numEl.value = preset[key];
    });
    resetSimulation();
  }

  function onParameterChanged(key, val) {
    simState.params[key] = val;
    document.querySelectorAll('.btn-preset').forEach((b) => b.classList.remove('active'));

    // If simulation hasn't started yet, sync initial state immediately
    if (!simState.running && !simState.paused && simState.t === 0) {
      simState.x = simState.params.x0;
      simState.v = simState.params.v0;
      simState.a = computeAcceleration(0, simState.x, simState.v, simState.params);
      updateTelemetryUI();
      updateThreeOscillator(simState.x, simState.t);
    }

    clearTimeout(staticPlotDebounceTimer);
    staticPlotDebounceTimer = setTimeout(() => {
      refreshStaticPlots();
    }, 80);
  }

  function resetSimulationState() {
    const p = simState.params;
    simState.t = 0;
    simState.x = p.x0;
    simState.v = p.v0;
    simState.a = computeAcceleration(0, p.x0, p.v0, p);
    simState.running = false;
    simState.paused = false;
    simState.completed = false;
    simState.diverged = false;
    simState.lastFrameMs = null;
    simState.sampleAccum = 0;
    simState.nextStrobeT = (2 * Math.PI) / Math.max(0.1, p.omega);
    simState.strobePoints = [];
    simState.lateSignChanges = 0;
    simState.prevLateSign = Math.sign(p.x0);

    simState.timeSeries = [{ x: 0, y: p.x0 }];
    simState.velSeries = [{ x: 0, y: p.v0 }];
    simState.phaseSeries = [{ x: p.x0, y: p.v0 }];
  }

  function startSimulation() {
    if (simState.rafId) {
      cancelAnimationFrame(simState.rafId);
      simState.rafId = null;
    }
    resetSimulationState();
    simState.running = true;
    simState.lastFrameMs = performance.now();
    updateControlButtons();
    updateTelemetryUI();
    updateAllCharts();
    refreshStaticPlots();
    simState.rafId = requestAnimationFrame(simulationLoop);
  }

  function pauseSimulation() {
    if (!simState.running) return;
    simState.running = false;
    simState.paused = true;
    if (simState.rafId) {
      cancelAnimationFrame(simState.rafId);
      simState.rafId = null;
    }
    updateControlButtons();
    updateTelemetryUI();
  }

  function resumeSimulation() {
    if (simState.running || !simState.paused || simState.completed || simState.diverged) return;
    simState.running = true;
    simState.paused = false;
    simState.lastFrameMs = performance.now();
    updateControlButtons();
    updateTelemetryUI();
    simState.rafId = requestAnimationFrame(simulationLoop);
  }

  function resetSimulation() {
    if (simState.rafId) {
      cancelAnimationFrame(simState.rafId);
      simState.rafId = null;
    }
    resetSimulationState();
    updateControlButtons();
    updateTelemetryUI();
    updateThreeOscillator(simState.x, 0);
    if (chartsInitialized) {
      refreshStaticPlots();
      updateAllCharts();
    }
  }

  function updateControlButtons() {
    const btnStart = document.getElementById('btnStart');
    const btnPause = document.getElementById('btnPause');
    const btnResume = document.getElementById('btnResume');
    const badge = document.getElementById('statusBadge');

    if (btnStart) btnStart.disabled = false;
    if (btnPause) btnPause.disabled = !simState.running;
    if (btnResume) btnResume.disabled = !simState.paused || simState.completed || simState.diverged;

    if (badge) {
      badge.className = 'status-pill';
      if (simState.diverged) {
        badge.classList.add('status-warning');
        badge.textContent = 'Diverged';
      } else if (simState.running) {
        badge.classList.add('status-running');
        badge.textContent = 'Running';
      } else if (simState.paused) {
        badge.classList.add('status-paused');
        badge.textContent = 'Paused';
      } else if (simState.completed) {
        badge.classList.add('status-done');
        badge.textContent = 'Completed';
      } else {
        badge.classList.add('status-ready');
        badge.textContent = 'Ready';
      }
    }
  }

  function updateTelemetryUI() {
    const dispEl = document.getElementById('resDisplacement');
    const velEl = document.getElementById('resVelocity');
    const accEl = document.getElementById('resAcceleration');
    const timeEl = document.getElementById('resTime');
    const statusEl = document.getElementById('resStatus');

    if (dispEl) dispEl.textContent = `${simState.x.toFixed(3)} m`;
    if (velEl) velEl.textContent = `${simState.v.toFixed(3)} m/s`;
    if (accEl) accEl.textContent = `${simState.a.toFixed(3)} m/s²`;
    if (timeEl) timeEl.textContent = `${simState.t.toFixed(2)} s`;
    if (statusEl) statusEl.textContent = classifyOscillationStatus();
  }

  function simulationLoop(nowMs) {
    if (!simState.running) return;

    const elapsedSec = Math.min(0.05, Math.max(0.001, (nowMs - simState.lastFrameMs) / 1000));
    simState.lastFrameMs = nowMs;

    const p = simState.params;
    const dt = simState.dt;
    // Run physical time at 1.5x speed so long time series progress smoothly
    let remaining = elapsedSec * 1.5;

    while (remaining > 0 && simState.t < p.Tmax) {
      const stepDt = Math.min(dt, remaining, p.Tmax - simState.t);
      if (stepDt <= 1e-7) break;

      const next = rk4Step(simState.t, simState.x, simState.v, stepDt, p);
      simState.t += stepDt;
      simState.x = next.x;
      simState.v = next.v;
      simState.a = computeAcceleration(simState.t, simState.x, simState.v, p);
      remaining -= stepDt;
      simState.sampleAccum += stepDt;

      if (!Number.isFinite(simState.x) || !Number.isFinite(simState.v) || Math.abs(simState.x) > 40) {
        simState.diverged = true;
        simState.running = false;
        break;
      }

      if (simState.t > 12) {
        const curSign = Math.sign(simState.x);
        if (curSign !== 0 && simState.prevLateSign !== 0 && curSign !== simState.prevLateSign) {
          simState.lateSignChanges++;
        }
        if (curSign !== 0) simState.prevLateSign = curSign;
      }

      if (simState.t >= simState.nextStrobeT) {
        simState.strobePoints.push({ x: simState.x, v: simState.v });
        simState.nextStrobeT += (2 * Math.PI) / Math.max(0.1, p.omega);
      }

      if (simState.sampleAccum >= simState.sampleInterval) {
        simState.sampleAccum = 0;
        simState.timeSeries.push({ x: Number(simState.t.toFixed(3)), y: Number(simState.x.toFixed(4)) });
        simState.velSeries.push({ x: Number(simState.t.toFixed(3)), y: Number(simState.v.toFixed(4)) });
        simState.phaseSeries.push({ x: Number(simState.x.toFixed(4)), y: Number(simState.v.toFixed(4)) });

        // Keep phase & time arrays bounded for smooth 60fps rendering
        if (simState.phaseSeries.length > 2600) {
          simState.phaseSeries.shift();
        }
      }
    }

    if (simState.t >= p.Tmax - 1e-6 && !simState.diverged) {
      simState.t = p.Tmax;
      simState.running = false;
      simState.completed = true;
      simState.timeSeries.push({ x: Number(simState.t.toFixed(3)), y: Number(simState.x.toFixed(4)) });
      simState.velSeries.push({ x: Number(simState.t.toFixed(3)), y: Number(simState.v.toFixed(4)) });
      simState.phaseSeries.push({ x: Number(simState.x.toFixed(4)), y: Number(simState.v.toFixed(4)) });
    }

    updateThreeOscillator(simState.x, simState.t);
    updateTelemetryUI();
    updateAllCharts();

    if (simState.running) {
      simState.rafId = requestAnimationFrame(simulationLoop);
    } else {
      simState.rafId = null;
      updateControlButtons();
    }
  }

  /* ========================================================================
     5. CHART.JS SCIENTIFIC GRAPHS (5 INTERACTIVE PLOTS)
     ======================================================================== */
  const charts = {
    displacement: null,
    velocity: null,
    phase: null,
    potential: null,
    frequency: null
  };

  function commonLineOptions(xTitle, yTitle) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, font: { size: 11 } }
        }
      },
      scales: {
        x: {
          type: 'linear',
          title: { display: true, text: xTitle, font: { weight: '600', size: 11 } },
          grid: { color: '#eef2f6' }
        },
        y: {
          type: 'linear',
          title: { display: true, text: yTitle, font: { weight: '600', size: 11 } },
          grid: { color: '#eef2f6' }
        }
      }
    };
  }

  function initCharts() {
    if (chartsInitialized || typeof Chart === 'undefined') return;

    // 1. Displacement vs Time
    const ctxDisp = document.getElementById('chartDisplacement')?.getContext('2d');
    if (ctxDisp) {
      charts.displacement = new Chart(ctxDisp, {
        type: 'line',
        data: {
          datasets: [
            {
              label: 'Displacement x(t)',
              data: [],
              borderColor: '#1B4F72',
              backgroundColor: 'rgba(27, 79, 114, 0.1)',
              borderWidth: 2,
              pointRadius: 0,
              fill: false,
              tension: 0.1
            }
          ]
        },
        options: commonLineOptions('Time t (s)', 'Displacement x (m)')
      });
    }

    // 2. Velocity vs Time
    const ctxVel = document.getElementById('chartVelocity')?.getContext('2d');
    if (ctxVel) {
      charts.velocity = new Chart(ctxVel, {
        type: 'line',
        data: {
          datasets: [
            {
              label: 'Velocity v(t)',
              data: [],
              borderColor: '#D35400',
              backgroundColor: 'rgba(211, 84, 0, 0.1)',
              borderWidth: 2,
              pointRadius: 0,
              fill: false,
              tension: 0.1
            }
          ]
        },
        options: commonLineOptions('Time t (s)', 'Velocity v (m/s)')
      });
    }

    // 3. Phase Space Portrait (v vs x)
    const ctxPhase = document.getElementById('chartPhase')?.getContext('2d');
    if (ctxPhase) {
      charts.phase = new Chart(ctxPhase, {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: 'Phase Trajectory (x, v)',
              data: [],
              showLine: true,
              borderColor: '#1F618D',
              backgroundColor: 'rgba(31, 97, 141, 0.15)',
              borderWidth: 1.7,
              pointRadius: 0,
              tension: 0
            },
            {
              label: 'Current State',
              data: [],
              borderColor: '#F26522',
              backgroundColor: '#F26522',
              pointRadius: 5,
              showLine: false
            }
          ]
        },
        options: commonLineOptions('Displacement x (m)', 'Velocity v (m/s)')
      });
    }

    // 4. Potential Energy V(x)
    const ctxPot = document.getElementById('chartPotential')?.getContext('2d');
    if (ctxPot) {
      charts.potential = new Chart(ctxPot, {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: 'Potential Energy V(x)',
              data: [],
              showLine: true,
              borderColor: '#27AE60',
              backgroundColor: 'rgba(39, 174, 96, 0.1)',
              borderWidth: 2.2,
              pointRadius: 0,
              fill: true,
              tension: 0.2
            },
            {
              label: 'Current Oscillator Position',
              data: [],
              borderColor: '#E74C3C',
              backgroundColor: '#E74C3C',
              pointRadius: 6,
              showLine: false
            }
          ]
        },
        options: commonLineOptions('Displacement x (m)', 'Potential Energy V(x) (J)')
      });
    }

    // 5. Frequency Response Curve
    const ctxFreq = document.getElementById('chartFrequency')?.getContext('2d');
    if (ctxFreq) {
      charts.frequency = new Chart(ctxFreq, {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: 'Steady-State Amplitude |X(ω)|',
              data: [],
              showLine: true,
              borderColor: '#1B4F72',
              backgroundColor: 'rgba(27, 79, 114, 0.12)',
              borderWidth: 2.2,
              pointRadius: 2,
              tension: 0.2,
              fill: true
            },
            {
              label: 'Selected Driving Frequency (ω)',
              data: [],
              borderColor: '#F26522',
              backgroundColor: '#F26522',
              pointRadius: 7,
              pointHoverRadius: 9,
              showLine: false
            }
          ]
        },
        options: commonLineOptions('Driving Frequency ω (rad/s)', 'Steady-State Amplitude (m)')
      });
    }

    chartsInitialized = true;
    refreshStaticPlots();
    updateAllCharts();
  }

  function refreshStaticPlots() {
    if (!chartsInitialized) return;
    const p = simState.params;

    // Update Potential Energy V(x)
    if (charts.potential) {
      const potData = [];
      const xLimit = Math.max(2.6, Math.abs(p.x0) + 1.0, Math.abs(simState.x) + 0.5);
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const xVal = -xLimit + (i / steps) * (2 * xLimit);
        const vVal = computePotentialEnergy(xVal, p);
        potData.push({ x: Number(xVal.toFixed(3)), y: Number(vVal.toFixed(4)) });
      }
      charts.potential.data.datasets[0].data = potData;
      charts.potential.data.datasets[1].data = [
        { x: simState.x, y: computePotentialEnergy(simState.x, p) }
      ];
      charts.potential.update('none');
    }

    // Update Frequency Response Curve
    if (charts.frequency) {
      const freqRes = computeFrequencyResponseData(p);
      const curvePts = freqRes.omegas.map((w, idx) => ({
        x: w,
        y: freqRes.amplitudes[idx]
      }));
      charts.frequency.data.datasets[0].data = curvePts;
      charts.frequency.data.datasets[1].data =
        freqRes.currentAmp !== null
          ? [{ x: Number(p.omega.toFixed(2)), y: Number(freqRes.currentAmp.toFixed(4)) }]
          : [];
      charts.frequency.update('none');
    }
  }

  function updateAllCharts() {
    if (!chartsInitialized) return;
    const p = simState.params;

    if (charts.displacement) {
      charts.displacement.data.datasets[0].data = simState.timeSeries;
      charts.displacement.update('none');
    }

    if (charts.velocity) {
      charts.velocity.data.datasets[0].data = simState.velSeries;
      charts.velocity.update('none');
    }

    if (charts.phase) {
      charts.phase.data.datasets[0].data = simState.phaseSeries;
      charts.phase.data.datasets[1].data = [{ x: simState.x, y: simState.v }];
      charts.phase.update('none');
    }

    if (charts.potential) {
      charts.potential.data.datasets[1].data = [
        { x: simState.x, y: computePotentialEnergy(simState.x, p) }
      ];
      charts.potential.update('none');
    }
  }

  /* ========================================================================
     6. THREE.JS 3D MECHANICAL OSCILLATOR VISUALIZATION
     ======================================================================== */
  const threeCtx = {
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    massMesh: null,
    springMesh: null,
    damperPiston: null,
    forceArrow: null,
    wallX: -5.6,
    massHalfSize: 0.55,
    renderRafId: null
  };

  function createSpringGeometry(startX, endX, coils, radius, yOffset, zOffset) {
    const points = [];
    const totalPoints = 160;
    const lead = 0.25;
    const usableStart = startX + lead;
    const usableEnd = Math.max(usableStart + 0.2, endX - lead);

    points.push(new THREE.Vector3(startX, yOffset, zOffset));
    points.push(new THREE.Vector3(usableStart, yOffset, zOffset));

    for (let i = 0; i <= totalPoints; i++) {
      const frac = i / totalPoints;
      const angle = frac * coils * Math.PI * 2;
      const px = usableStart + frac * (usableEnd - usableStart);
      const py = yOffset + Math.cos(angle) * radius;
      const pz = zOffset + Math.sin(angle) * radius;
      points.push(new THREE.Vector3(px, py, pz));
    }

    points.push(new THREE.Vector3(endX, yOffset, zOffset));
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 140, 0.055, 8, false);
  }

  function initThreeScene() {
    const container = document.getElementById('threeContainer');
    if (!container || typeof THREE === 'undefined') return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 330;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f8fc);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0.2, 3.1, 8.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let controls = null;
    if (typeof THREE.OrbitControls === 'function') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.target.set(-1.4, 0.35, 0);
      controls.update();
    }

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(5, 8, 6);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xd6eaf8, 0.35);
    fillLight.position.set(-6, 3, -4);
    scene.add(fillLight);

    // Base lab table / floor grid
    const floorGeo = new THREE.BoxGeometry(13.5, 0.2, 4.4);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xeaf1f8, roughness: 0.75 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(-0.8, -0.55, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(13.5, 26, 0xb8cce0, 0xd8e4f0);
    gridHelper.position.set(-0.8, -0.44, 0);
    scene.add(gridHelper);

    // Rigid left support wall
    const wallGeo = new THREE.BoxGeometry(0.35, 2.3, 2.4);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.5, metalness: 0.25 });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(threeCtx.wallX - 0.18, 0.5, 0);
    wall.castShadow = true;
    scene.add(wall);

    // Equilibrium marker (x = 0)
    const eqGeo = new THREE.BoxGeometry(0.04, 1.5, 2.2);
    const eqMat = new THREE.MeshStandardMaterial({
      color: 0x27ae60,
      transparent: true,
      opacity: 0.35
    });
    const eqPlane = new THREE.Mesh(eqGeo, eqMat);
    eqPlane.position.set(0, 0.3, 0);
    scene.add(eqPlane);

    const eqLineGeo = new THREE.BoxGeometry(0.06, 0.06, 2.4);
    const eqLineMat = new THREE.MeshBasicMaterial({ color: 0x27ae60 });
    const eqLine = new THREE.Mesh(eqLineGeo, eqLineMat);
    eqLine.position.set(0, -0.43, 0);
    scene.add(eqLine);

    // Guide rod along motion axis
    const railGeo = new THREE.CylinderGeometry(0.04, 0.04, 11.4, 16);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, metalness: 0.6, roughness: 0.3 });
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-0.2, -0.25, 0);
    scene.add(rail);

    // Moving Mass Block
    const massGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
    const massMat = new THREE.MeshStandardMaterial({
      color: 0x1b4f72,
      roughness: 0.32,
      metalness: 0.28
    });
    const massMesh = new THREE.Mesh(massGeo, massMat);
    massMesh.position.set(simState.x, 0.35, 0);
    massMesh.castShadow = true;
    scene.add(massMesh);

    // Non-Linear Spring Mesh (placed slightly above center)
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xd35400,
      roughness: 0.35,
      metalness: 0.45
    });
    const springMesh = new THREE.Mesh(
      createSpringGeometry(threeCtx.wallX, simState.x - threeCtx.massHalfSize, 12, 0.22, 0.55, 0.28),
      springMat
    );
    springMesh.castShadow = true;
    scene.add(springMesh);

    // Viscous Damper Element (dashpot cylinder fixed to wall + piston moving with mass)
    // Cylinder spans [-5.4, -2.2] (length 3.2, centered at -3.8)
    const cylGeo = new THREE.CylinderGeometry(0.18, 0.18, 3.2, 20);
    const cylMat = new THREE.MeshStandardMaterial({
      color: 0x566573,
      transparent: true,
      opacity: 0.55,
      metalness: 0.5,
      roughness: 0.25
    });
    const damperCyl = new THREE.Mesh(cylGeo, cylMat);
    damperCyl.rotation.z = Math.PI / 2;
    damperCyl.position.set(threeCtx.wallX + 1.8, 0.18, -0.3);
    scene.add(damperCyl);

    // Damper mounting rod from wall (-5.6) to cylinder (-5.4)
    const wallRodGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.25, 12);
    const wallRodMat = new THREE.MeshStandardMaterial({ color: 0x566573, metalness: 0.6 });
    const wallRod = new THREE.Mesh(wallRodGeo, wallRodMat);
    wallRod.rotation.z = Math.PI / 2;
    wallRod.position.set(threeCtx.wallX + 0.12, 0.18, -0.3);
    scene.add(wallRod);

    // Moving Piston Assembly (rod length 3.2 keeps piston head inside cylinder across full stroke)
    const pistonGroup = new THREE.Group();
    const pistonRodGeo = new THREE.CylinderGeometry(0.055, 0.055, 3.2, 14);
    const pistonRodMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.7, roughness: 0.25 });
    const pistonRod = new THREE.Mesh(pistonRodGeo, pistonRodMat);
    pistonRod.rotation.z = Math.PI / 2;
    pistonRod.position.set(-1.6, 0, 0);
    pistonGroup.add(pistonRod);

    const pistonHeadGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16);
    const pistonHeadMat = new THREE.MeshStandardMaterial({ color: 0x34495e, metalness: 0.6 });
    const pistonHead = new THREE.Mesh(pistonHeadGeo, pistonHeadMat);
    pistonHead.rotation.z = Math.PI / 2;
    pistonHead.position.set(-3.2, 0, 0);
    pistonGroup.add(pistonHead);

    pistonGroup.position.set(simState.x - threeCtx.massHalfSize, 0.18, -0.3);
    scene.add(pistonGroup);

    // External Force Arrow
    const forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(simState.x + threeCtx.massHalfSize, 0.35, 0),
      1.0,
      0xe74c3c,
      0.32,
      0.22
    );
    scene.add(forceArrow);

    threeCtx.scene = scene;
    threeCtx.camera = camera;
    threeCtx.renderer = renderer;
    threeCtx.controls = controls;
    threeCtx.massMesh = massMesh;
    threeCtx.springMesh = springMesh;
    threeCtx.damperPiston = pistonGroup;
    threeCtx.forceArrow = forceArrow;

    threeInitialized = true;
    updateThreeOscillator(simState.x, simState.t);

    function renderLoop() {
      threeCtx.renderRafId = requestAnimationFrame(renderLoop);
      if (threeCtx.controls) threeCtx.controls.update();
      threeCtx.renderer.render(threeCtx.scene, threeCtx.camera);
    }
    renderLoop();
  }

  function updateThreeOscillator(xVal, tVal) {
    if (!threeInitialized) return;
    const p = simState.params;

    // Scale visual displacement so extreme values remain cleanly in frame without clipping
    const visualX = Math.max(-1.35, Math.min(1.35, xVal * 0.48));

    // Scale mass cube slightly by cubic root of mass
    const massScale = Math.max(0.72, Math.min(1.42, Math.cbrt(p.m)));
    threeCtx.massMesh.scale.set(massScale, massScale, massScale);
    const halfSize = 0.55 * massScale;
    threeCtx.massMesh.position.set(visualX, -0.2 + halfSize, 0);

    // Update spring geometry
    const springEndX = visualX - halfSize;
    if (threeCtx.springMesh.geometry) {
      threeCtx.springMesh.geometry.dispose();
    }
    threeCtx.springMesh.geometry = createSpringGeometry(
      threeCtx.wallX,
      springEndX,
      12,
      0.21,
      0.52,
      0.28
    );

    // Update damper piston position
    threeCtx.damperPiston.position.set(springEndX, 0.18, -0.3);

    // Update External Force Arrow
    const instantForce = p.F * Math.cos(p.omega * tVal);
    if (Math.abs(instantForce) < 0.04) {
      threeCtx.forceArrow.visible = false;
    } else {
      threeCtx.forceArrow.visible = true;
      const sign = instantForce >= 0 ? 1 : -1;
      const len = Math.min(2.2, 0.35 + Math.abs(instantForce) * 0.25);
      const originX = sign > 0 ? visualX + halfSize + 0.05 : visualX - halfSize - 0.05;
      threeCtx.forceArrow.position.set(originX, -0.2 + halfSize, 0);
      threeCtx.forceArrow.setDirection(new THREE.Vector3(sign, 0, 0));
      threeCtx.forceArrow.setLength(len, Math.min(0.35, len * 0.35), 0.2);
    }
  }

  function handleThreeResize() {
    if (!threeInitialized) return;
    const container = document.getElementById('threeContainer');
    if (!container) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width <= 0 || height <= 0) return;

    threeCtx.camera.aspect = width / height;
    threeCtx.camera.updateProjectionMatrix();
    threeCtx.renderer.setSize(width, height);
  }

  function resetThreeCamera() {
    if (!threeInitialized) return;
    threeCtx.camera.position.set(0.2, 3.1, 8.8);
    if (threeCtx.controls) {
      threeCtx.controls.target.set(-1.4, 0.35, 0);
      threeCtx.controls.update();
    }
  }

  /* ========================================================================
     7. FEEDBACK FORM HANDLER
     ======================================================================== */
  function initFeedbackForm() {
    const form = document.getElementById('feedbackForm');
    const confirmation = document.getElementById('feedbackConfirmation');
    const summaryText = document.getElementById('feedbackSummaryText');
    const btnNewFeedback = document.getElementById('btnNewFeedback');

    if (!form || !confirmation || !summaryText) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameEl = document.getElementById('studentName');
      const emailEl = document.getElementById('studentEmail');
      const ratingEl = document.getElementById('experimentRating');
      const msgEl = document.getElementById('feedbackMessage');

      const nameVal = nameEl.value.trim();
      const emailVal = emailEl.value.trim();
      const ratingVal = ratingEl.value;
      const msgVal = msgEl.value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      let valid = true;
      if (!nameVal) {
        nameEl.classList.add('is-invalid');
        valid = false;
      } else {
        nameEl.classList.remove('is-invalid');
        nameEl.classList.add('is-valid');
      }

      if (!emailVal || !emailRegex.test(emailVal)) {
        emailEl.classList.add('is-invalid');
        valid = false;
      } else {
        emailEl.classList.remove('is-invalid');
        emailEl.classList.add('is-valid');
      }

      if (!ratingVal) {
        ratingEl.classList.add('is-invalid');
        valid = false;
      } else {
        ratingEl.classList.remove('is-invalid');
        ratingEl.classList.add('is-valid');
      }

      if (!msgVal) {
        msgEl.classList.add('is-invalid');
        valid = false;
      } else {
        msgEl.classList.remove('is-invalid');
        msgEl.classList.add('is-valid');
      }

      if (!valid) return;

      summaryText.textContent = `Submitted by ${nameVal} (${emailVal}) with an experiment rating of ${ratingVal}/5. Your feedback has been recorded for the Non-Linear Duffing Oscillator Virtual Lab.`;
      form.classList.add('d-none');
      confirmation.classList.remove('d-none');
    });

    btnNewFeedback?.addEventListener('click', () => {
      form.reset();
      form.querySelectorAll('.is-valid, .is-invalid').forEach((el) => {
        el.classList.remove('is-valid', 'is-invalid');
      });
      confirmation.classList.add('d-none');
      form.classList.remove('d-none');
    });
  }

  /* ========================================================================
     8. INITIALIZATION ON DOM READY
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    renderQuiz('pretestContainer', 'pretestScoreBanner', pretestQuestions, 'pretest');
    renderQuiz('posttestContainer', 'posttestScoreBanner', posttestQuestions, 'posttest');
    initSimulationControls();
    initFeedbackForm();
    initNavigation();
  });
})();
