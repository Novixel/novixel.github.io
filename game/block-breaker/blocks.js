/* Block Breaker: a small block-breaking arcade game for novixel.ca.
   No dependencies. Fixed 400x500 logical board, fixed 240 Hz physics step.
   Scores and the sound setting are kept only in this browser (localStorage). */
(() => {
    'use strict';

    // ---- Board and tuning ------------------------------------------------
    const W = 400;
    const H = 500;
    const STEP = 1 / 240;
    const COLS = 10;
    const SIDE = 14;
    const GAP = 4;
    const TOP = 58;
    const BRICK_H = 15;
    const BRICK_W = (W - SIDE * 2 - GAP * (COLS - 1)) / COLS;
    const PADDLE_Y = 462;
    const PADDLE_H = 10;
    const BALL_R = 6;
    const START_SPEED = 290;   // px/s on level 1
    const LEVEL_SPEED = 18;    // added per level
    const HIT_SPEED = 2.2;     // added per block hit within a level
    const MAX_SPEED = 560;
    const KEY_SPEED = 560;     // paddle speed with the keyboard
    const START_LIVES = 3;
    const WIDE_SECONDS = 12;
    const WIDE_CHANCE = 0.08;
    const RESTART_LOCK_MS = 600;
    const SCORES_KEY = 'nvx_block_breaker_scores_v1';
    const SOUND_KEY = 'nvx_block_breaker_sound_v1';
    const ROW_COLORS = ['#00ff66', '#2dd4bf', '#4ade80', '#5eead4', '#00cc55', '#86efac', '#14b8a6', '#22c55e'];
    const TOUGH_COLOR = '#fbbf24';

    // '1' = one-hit block, '2' = tough block (two hits), '.' = empty.
    const LEVELS = [
        { name: 'Warm-up', rows: ['1111111111', '1111111111', '1111111111', '1111111111'] },
        { name: 'Pyramid', rows: ['....11....', '...1111...', '..111111..', '.11111111.', '1111111111', '2222222222'] },
        { name: 'Checkerboard', rows: ['1.1.1.1.1.', '.1.1.1.1.1', '2222222222', '1.1.1.1.1.', '.1.1.1.1.1', '2222222222'] },
        { name: 'The X', rows: ['22......22', '.22....22.', '..22..22..', '...2222...', '...2222...', '..22..22..', '.22....22.', '22......22'] },
        { name: 'Fortress', rows: ['2222222222', '2111111112', '21......12', '21......12', '2111111112', '2222222222'] },
    ];

    // ---- DOM -------------------------------------------------------------
    const $ = (id) => document.getElementById(id);
    const frame = $('bbFrame');
    const canvas = $('bbCanvas');
    if (!frame || !canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const hud = { score: $('bbScore'), best: $('bbBest'), level: $('bbLevel'), lives: $('bbLives') };
    const announcer = $('bbAnnouncer');
    const pauseBtn = $('bbPause');
    const soundBtn = $('bbSound');
    const scoreList = $('bbScoreList');
    const screens = {};
    frame.querySelectorAll('.gameOverlay[data-screen]').forEach((el) => { screens[el.dataset.screen] = el; });

    const media = (query) => !!(window.matchMedia && window.matchMedia(query).matches);
    const reducedMotion = media('(prefers-reduced-motion: reduce)');
    const coarsePointer = media('(pointer: coarse)');
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    // ---- Saved scores ----------------------------------------------------
    function loadScores() {
        try {
            const list = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
            return Array.isArray(list) ? list.filter((r) => r && Number.isFinite(r.score)).slice(0, 5) : [];
        } catch (error) {
            return [];
        }
    }

    function saveScores(list) {
        try { localStorage.setItem(SCORES_KEY, JSON.stringify(list)); } catch (error) { /* storage blocked */ }
    }

    let scores = loadScores();
    const bestScore = () => scores.reduce((best, r) => Math.max(best, r.score), 0);

    // ---- Sound (off by default) -----------------------------------------
    const audio = (() => {
        let on = false;
        let ac = null;
        try { on = localStorage.getItem(SOUND_KEY) === 'on'; } catch (error) { /* ignore */ }
        const tones = {
            paddle: [420, 0.05], wall: [300, 0.03], brick: [660, 0.06], tough: [520, 0.05],
            launch: [500, 0.06], lose: [170, 0.32], level: [660, 0.3], power: [880, 0.18],
        };
        const context = () => {
            const Ctor = window.AudioContext || window.webkitAudioContext;
            if (!ac && Ctor) ac = new Ctor();
            return ac;
        };
        function play(name) {
            if (!on) return;
            const tone = tones[name];
            const a = context();
            if (!tone || !a) return;
            try {
                const now = a.currentTime;
                const osc = a.createOscillator();
                const gain = a.createGain();
                osc.type = name === 'lose' ? 'sawtooth' : 'square';
                osc.frequency.setValueAtTime(tone[0], now);
                if (name === 'level' || name === 'power') osc.frequency.exponentialRampToValueAtTime(tone[0] * 1.6, now + tone[1]);
                if (name === 'lose') osc.frequency.exponentialRampToValueAtTime(70, now + tone[1]);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + tone[1]);
                osc.connect(gain).connect(a.destination);
                osc.start(now);
                osc.stop(now + tone[1] + 0.02);
            } catch (error) { /* audio unavailable */ }
        }
        function toggle() {
            on = !on;
            try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch (error) { /* ignore */ }
            if (on) {
                const a = context();
                if (a && a.resume) a.resume();
            }
            return on;
        }
        return { play, toggle, isOn: () => on };
    })();

    // ---- Game state ------------------------------------------------------
    const game = {
        state: 'start', score: 0, lives: START_LIVES, level: 0, hits: 0, broken: 0, time: 0,
        bricks: [], particles: [], capsules: [], banner: null, wideUntil: 0,
    };
    const paddle = { x: W / 2, w: 78, target: W / 2, keyDir: 0 };
    const ball = { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true, trail: [], trailTick: 0 };
    const keys = { left: false, right: false };
    let needsDraw = true;

    const levelName = (i) => (i < LEVELS.length ? LEVELS[i].name : 'Overtime ' + (i - LEVELS.length + 1));
    const ballSpeed = () => Math.min(MAX_SPEED, START_SPEED + game.level * LEVEL_SPEED + game.hits * HIT_SPEED);
    function paddleWidth() {
        const base = Math.max(56, 78 - game.level * 3);
        return game.time < game.wideUntil ? base * 1.5 : base;
    }

    function buildLevel(index) {
        const rows = LEVELS[index % LEVELS.length].rows;
        game.bricks = [];
        rows.forEach((row, r) => {
            for (let c = 0; c < COLS; c += 1) {
                const ch = row[c];
                if (ch !== '1' && ch !== '2') continue;
                const hp = ch === '2' ? 2 : 1;
                game.bricks.push({
                    x: SIDE + c * (BRICK_W + GAP),
                    y: TOP + r * (BRICK_H + GAP),
                    hp,
                    maxHp: hp,
                    color: hp > 1 ? TOUGH_COLOR : ROW_COLORS[r % ROW_COLORS.length],
                    flash: 0,
                });
            }
        });
        game.capsules = [];
        game.wideUntil = 0;
        game.hits = 0;
    }

    function stickBall() {
        ball.stuck = true;
        ball.vx = 0;
        ball.vy = 0;
        ball.trail.length = 0;
        ball.x = paddle.x;
        ball.y = PADDLE_Y - BALL_R - 1;
    }

    function launch() {
        if (!ball.stuck || game.state !== 'running') return;
        const angle = (Math.random() * 40 - 20) * Math.PI / 180;
        const speed = ballSpeed();
        ball.vx = speed * Math.sin(angle);
        ball.vy = -speed * Math.cos(angle);
        ball.stuck = false;
        audio.play('launch');
    }

    function showBanner(text, seconds = 1.4) {
        game.banner = { text, until: game.time + seconds, length: seconds };
    }

    function announce(text) {
        if (announcer) announcer.textContent = text;
    }

    function addScore(points) {
        game.score += points * (game.level + 1);
        updateHud();
    }

    function updateHud() {
        if (hud.score) hud.score.textContent = String(game.score);
        if (hud.best) hud.best.textContent = String(Math.max(bestScore(), game.score));
        if (hud.level) hud.level.textContent = String(game.level + 1);
        if (hud.lives) hud.lives.textContent = String(Math.max(0, game.lives));
    }

    // ---- Screens ---------------------------------------------------------
    function setIcon(button, name) {
        const use = button && button.querySelector('use');
        if (use) use.setAttribute('href', '/assets/icons.svg#i-' + name);
    }

    function setState(state) {
        game.state = state;
        Object.keys(screens).forEach((key) => { screens[key].hidden = key !== state; });
        const canPause = state === 'running' || state === 'paused';
        pauseBtn.disabled = !canPause;
        pauseBtn.setAttribute('aria-pressed', String(state === 'paused'));
        pauseBtn.querySelector('[data-pause-label]').textContent = state === 'paused' ? 'Resume' : 'Pause';
        setIcon(pauseBtn, state === 'paused' ? 'play' : 'pause');
        needsDraw = true;
    }

    function newGame() {
        game.score = 0;
        game.lives = START_LIVES;
        game.level = 0;
        game.broken = 0;
        game.time = 0;
        game.particles = [];
        buildLevel(0);
        paddle.x = paddle.target = W / 2;
        paddle.w = paddleWidth();
        stickBall();
        setState('running');
        showBanner('Level 1 \u00b7 ' + levelName(0));
        updateHud();
        announce('Level 1. ' + (coarsePointer ? 'Tap' : 'Click or press Space') + ' to launch the ball.');
        frame.focus({ preventScroll: true });
        // Bring the whole board on screen (the page intro can push it partly below the fold).
        frame.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    }

    function pause() {
        if (game.state !== 'running') return;
        setState('paused');
        announce('Paused.');
    }

    function resume() {
        if (game.state !== 'paused') return;
        setState('running');
        lastTime = performance.now();
        frame.focus({ preventScroll: true });
    }

    function levelClear() {
        addScore(100);
        game.level += 1;
        buildLevel(game.level);
        stickBall();
        showBanner('Level ' + (game.level + 1) + ' \u00b7 ' + levelName(game.level), 1.6);
        audio.play('level');
        updateHud();
        announce('Board cleared! Level ' + (game.level + 1) + ': ' + levelName(game.level) + '.');
    }

    function loseLife() {
        game.lives -= 1;
        audio.play('lose');
        updateHud();
        if (game.lives <= 0) {
            gameOver();
            return;
        }
        game.wideUntil = 0;
        game.capsules = [];
        stickBall();
        showBanner(game.lives === 1 ? 'Last ball!' : game.lives + ' balls left', 1.2);
        announce('Ball lost. ' + game.lives + (game.lives === 1 ? ' ball' : ' balls') + ' left.');
    }

    function gameOver() {
        const previousBest = bestScore();
        if (game.score > 0) {
            scores.push({ score: game.score, level: game.level + 1, at: Date.now() });
            scores.sort((a, b) => b.score - a.score);
            scores = scores.slice(0, 5);
            saveScores(scores);
        }
        const isBest = game.score > 0 && game.score > previousBest;
        $('bbOverScore').textContent = String(game.score);
        $('bbOverBest').textContent = String(bestScore());
        $('bbOverNewBest').hidden = !isBest;
        $('bbOverDetail').textContent = 'Reached level ' + (game.level + 1) + ' \u00b7 ' + game.broken + (game.broken === 1 ? ' block' : ' blocks') + ' broken';
        setState('over');
        renderScores();
        updateHud();
        announce('Game over. Score ' + game.score + (isBest ? '. New best!' : '.'));
        const again = screens.over.querySelector('[data-action="restart"]');
        again.disabled = true;
        window.setTimeout(() => {
            again.disabled = false;
            again.focus({ preventScroll: true });
        }, RESTART_LOCK_MS);
    }

    function renderScores() {
        if (!scoreList) return;
        scoreList.textContent = '';
        if (!scores.length) {
            const li = document.createElement('li');
            li.className = 'empty';
            li.textContent = 'No games yet. Your top 5 will show here.';
            scoreList.appendChild(li);
            return;
        }
        const fmt = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric' });
        scores.forEach((r, i) => {
            const li = document.createElement('li');
            const label = document.createElement('span');
            label.textContent = (i + 1) + '. Level ' + (r.level || 1);
            const when = document.createElement('small');
            when.textContent = r.at ? fmt.format(new Date(r.at)) : '';
            label.appendChild(when);
            const value = document.createElement('strong');
            value.textContent = String(r.score);
            li.append(label, value);
            scoreList.appendChild(li);
        });
    }

    // ---- Physics ---------------------------------------------------------
    function keepAngleSane() {
        const speed = Math.hypot(ball.vx, ball.vy) || ballSpeed();
        const minVy = speed * 0.3;
        if (Math.abs(ball.vy) < minVy) {
            ball.vy = (ball.vy < 0 ? -1 : 1) * minVy;
            ball.vx = (ball.vx < 0 ? -1 : 1) * Math.sqrt(speed * speed - minVy * minVy);
        }
    }

    function burst(x, y, color) {
        const count = reducedMotion ? 4 : 10;
        for (let i = 0; i < count; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 140;
            game.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, life: 0.55, color });
        }
    }

    function hitBrick(brick) {
        brick.hp -= 1;
        brick.flash = 0.12;
        game.hits += 1;
        if (brick.hp <= 0) {
            game.broken += 1;
            addScore(brick.maxHp > 1 ? 25 : 10);
            burst(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, brick.color);
            audio.play('brick');
            if (Math.random() < WIDE_CHANCE && game.time >= game.wideUntil && !game.capsules.length) {
                game.capsules.push({ x: brick.x + BRICK_W / 2, y: brick.y + BRICK_H / 2 });
            }
            if (!game.bricks.some((b) => b.hp > 0)) {
                levelClear();
                return;
            }
        } else {
            addScore(5);
            audio.play('tough');
        }
        const target = ballSpeed();
        const current = Math.hypot(ball.vx, ball.vy) || target;
        ball.vx *= target / current;
        ball.vy *= target / current;
    }

    function moveBall(dt) {
        const prevX = ball.x;
        const prevY = ball.y;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); audio.play('wall'); }
        else if (ball.x > W - BALL_R) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); audio.play('wall'); }
        if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); audio.play('wall'); }

        // Paddle: where the ball lands sets the bounce angle (up to 62 degrees off vertical).
        const half = paddle.w / 2;
        if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && prevY + BALL_R <= PADDLE_Y + 3
            && ball.x >= paddle.x - half - BALL_R && ball.x <= paddle.x + half + BALL_R) {
            const offset = clamp((ball.x - paddle.x) / (half + BALL_R), -1, 1);
            const angle = offset * 62 * Math.PI / 180;
            const speed = ballSpeed();
            ball.vx = speed * Math.sin(angle);
            ball.vy = -speed * Math.cos(angle);
            ball.y = PADDLE_Y - BALL_R;
            audio.play('paddle');
        }

        for (const brick of game.bricks) {
            if (brick.hp <= 0) continue;
            const nx = clamp(ball.x, brick.x, brick.x + BRICK_W);
            const ny = clamp(ball.y, brick.y, brick.y + BRICK_H);
            const dx = ball.x - nx;
            const dy = ball.y - ny;
            if (dx * dx + dy * dy > BALL_R * BALL_R) continue;
            const cameFromSide = (prevX + BALL_R <= brick.x || prevX - BALL_R >= brick.x + BRICK_W)
                && !(prevY + BALL_R <= brick.y || prevY - BALL_R >= brick.y + BRICK_H);
            if (cameFromSide) { ball.vx = -ball.vx; ball.x = prevX; }
            else { ball.vy = -ball.vy; ball.y = prevY; }
            hitBrick(brick);
            break; // one block per step keeps bounces predictable
        }
        if (ball.stuck) return; // the board was just cleared

        keepAngleSane();
        ball.trailTick += 1;
        if (ball.trailTick % 3 === 0) {
            ball.trail.push({ x: ball.x, y: ball.y });
            if (ball.trail.length > 7) ball.trail.shift();
        }
        if (ball.y - BALL_R > H) loseLife();
    }

    function update(dt) {
        game.time += dt;
        paddle.w += (paddleWidth() - paddle.w) * Math.min(1, dt * 10);
        if (paddle.keyDir) {
            paddle.x += paddle.keyDir * KEY_SPEED * dt;
            paddle.target = paddle.x;
        } else {
            paddle.x += (paddle.target - paddle.x) * Math.min(1, dt * 30);
        }
        paddle.x = clamp(paddle.x, paddle.w / 2 + 4, W - paddle.w / 2 - 4);

        if (ball.stuck) {
            ball.x = paddle.x;
            ball.y = PADDLE_Y - BALL_R - 1;
        } else {
            moveBall(dt);
            if (game.state !== 'running') return;
        }

        for (const cap of game.capsules) {
            cap.y += 130 * dt;
            if (cap.y + 7 >= PADDLE_Y && cap.y - 7 <= PADDLE_Y + PADDLE_H && Math.abs(cap.x - paddle.x) <= paddle.w / 2 + 15) {
                cap.taken = true;
                game.wideUntil = game.time + WIDE_SECONDS;
                addScore(25);
                audio.play('power');
                showBanner('Wide paddle!', 0.9);
                announce('Wide paddle for ' + WIDE_SECONDS + ' seconds.');
            }
        }
        game.capsules = game.capsules.filter((c) => !c.taken && c.y < H + 20);

        for (const p of game.particles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 600 * dt;
            p.life -= dt;
        }
        game.particles = game.particles.filter((p) => p.life > 0);
        for (const brick of game.bricks) if (brick.flash > 0) brick.flash -= dt;
        if (game.banner && game.time > game.banner.until) game.banner = null;
    }

    // ---- Drawing ---------------------------------------------------------
    const view = { scale: 1, dpr: 1 };

    function resize() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        view.scale = rect.width / W;
        view.dpr = dpr;
        needsDraw = true;
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function draw(seconds) {
        ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
        ctx.fillStyle = '#040806';
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = 'rgba(0, 255, 102, 0.045)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 25; x < W; x += 25) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
        for (let y = 25; y < H; y += 25) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
        ctx.stroke();

        // Level label and remaining balls.
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = 'rgba(163, 177, 168, 0.85)';
        ctx.fillText(('Level ' + (game.level + 1) + ' \u00b7 ' + levelName(game.level)).toUpperCase(), SIDE, 32);
        for (let i = 0; i < Math.max(0, game.lives); i += 1) {
            ctx.beginPath();
            ctx.arc(W - SIDE - 5 - i * 15, 28, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#00ff66';
            ctx.fill();
        }

        for (const brick of game.bricks) {
            if (brick.hp <= 0) continue;
            const damaged = brick.hp < brick.maxHp;
            ctx.globalAlpha = damaged ? 0.55 : 0.92;
            ctx.fillStyle = brick.color;
            roundRect(brick.x, brick.y, BRICK_W, BRICK_H, 3);
            ctx.fill();
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(brick.x + 3, brick.y + 2, BRICK_W - 6, 2);
            if (brick.maxHp > 1) {
                ctx.globalAlpha = 0.9;
                ctx.strokeStyle = 'rgba(80, 50, 0, 0.75)';
                ctx.lineWidth = 1.5;
                roundRect(brick.x + 2.5, brick.y + 2.5, BRICK_W - 5, BRICK_H - 5, 2);
                ctx.stroke();
            }
            if (damaged) {
                ctx.globalAlpha = 0.9;
                ctx.strokeStyle = 'rgba(4, 8, 6, 0.85)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(brick.x + BRICK_W * 0.3, brick.y + 2);
                ctx.lineTo(brick.x + BRICK_W * 0.48, brick.y + BRICK_H * 0.55);
                ctx.lineTo(brick.x + BRICK_W * 0.4, brick.y + BRICK_H - 2);
                ctx.moveTo(brick.x + BRICK_W * 0.48, brick.y + BRICK_H * 0.55);
                ctx.lineTo(brick.x + BRICK_W * 0.72, brick.y + BRICK_H * 0.4);
                ctx.stroke();
            }
            if (brick.flash > 0) {
                ctx.globalAlpha = (brick.flash / 0.12) * 0.6;
                ctx.fillStyle = '#ffffff';
                roundRect(brick.x, brick.y, BRICK_W, BRICK_H, 3);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;

        for (const p of game.particles) {
            ctx.globalAlpha = Math.max(0, p.life / 0.55);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        }
        ctx.globalAlpha = 1;

        for (const cap of game.capsules) {
            ctx.fillStyle = '#2dd4bf';
            roundRect(cap.x - 15, cap.y - 7, 30, 14, 7);
            ctx.fill();
            ctx.fillStyle = '#00140a';
            ctx.font = '800 8px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('WIDE', cap.x, cap.y + 0.5);
        }

        // Paddle, with a draining bar while it is wide.
        const wide = game.time < game.wideUntil;
        const px = paddle.x - paddle.w / 2;
        const gradient = ctx.createLinearGradient(px, 0, px + paddle.w, 0);
        gradient.addColorStop(0, wide ? '#2dd4bf' : '#00ff66');
        gradient.addColorStop(1, wide ? '#14b8a6' : '#00cc55');
        ctx.shadowColor = wide ? 'rgba(45, 212, 191, 0.6)' : 'rgba(0, 255, 102, 0.55)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = gradient;
        roundRect(px, PADDLE_Y, paddle.w, PADDLE_H, 5);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (wide) {
            const left = (game.wideUntil - game.time) / WIDE_SECONDS;
            ctx.fillStyle = 'rgba(45, 212, 191, 0.7)';
            ctx.fillRect(px, PADDLE_Y + PADDLE_H + 4, paddle.w * left, 2);
        }

        ball.trail.forEach((t, i) => {
            ctx.globalAlpha = (i + 1) / (ball.trail.length + 1) * 0.35;
            ctx.fillStyle = '#00ff66';
            ctx.beginPath();
            ctx.arc(t.x, t.y, BALL_R * (0.5 + i / ball.trail.length / 2), 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.shadowColor = 'rgba(0, 255, 102, 0.8)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#f2fff6';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (game.banner) {
            const remaining = game.banner.until - game.time;
            ctx.globalAlpha = clamp(remaining / 0.35, 0, 1);
            ctx.fillStyle = '#f2fff6';
            ctx.font = '800 22px system-ui, sans-serif';
            ctx.fillText(game.banner.text, W / 2, 318);
            ctx.globalAlpha = 1;
        }
        if (game.state === 'running' && ball.stuck) {
            const blink = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(seconds * 5);
            ctx.globalAlpha = blink;
            ctx.fillStyle = '#00ff66';
            ctx.font = '700 12px system-ui, sans-serif';
            ctx.fillText(coarsePointer ? 'Tap to launch \u00b7 drag to move' : 'Click or press Space to launch', W / 2, 420);
            ctx.globalAlpha = 1;
        }
    }

    // ---- Loop ------------------------------------------------------------
    let lastTime = performance.now();
    let accumulator = 0;

    function loop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (game.state === 'running') {
            accumulator += dt;
            while (accumulator >= STEP && game.state === 'running') {
                update(STEP);
                accumulator -= STEP;
            }
            draw(now / 1000);
        } else {
            accumulator = 0;
            if (needsDraw) draw(now / 1000);
        }
        needsDraw = false;
        window.requestAnimationFrame(loop);
    }

    // ---- Input -----------------------------------------------------------
    const toBoardX = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        return (clientX - rect.left) / rect.width * W;
    };

    canvas.addEventListener('pointermove', (event) => {
        if (game.state !== 'running') return;
        paddle.target = toBoardX(event.clientX);
    });

    canvas.addEventListener('pointerdown', (event) => {
        if (game.state !== 'running') return;
        event.preventDefault();
        if (canvas.setPointerCapture) {
            try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }
        }
        paddle.target = toBoardX(event.clientX);
        launch();
    });

    function updateKeyDir() {
        paddle.keyDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    }

    const isLeft = (k) => k === 'ArrowLeft' || k === 'a' || k === 'A';
    const isRight = (k) => k === 'ArrowRight' || k === 'd' || k === 'D';
    const isLaunch = (k) => k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W';
    const isPause = (k) => k === 'p' || k === 'P' || k === 'Escape';

    window.addEventListener('keydown', (event) => {
        const k = event.key;
        if (game.state === 'running') {
            if (isLeft(k)) keys.left = true;
            else if (isRight(k)) keys.right = true;
            else if (isLaunch(k)) launch();
            else if (isPause(k)) pause();
            else return;
            event.preventDefault();
            updateKeyDir();
        } else if (game.state === 'paused' && (isPause(k) || k === ' ')) {
            event.preventDefault();
            resume();
        } else if ((game.state === 'start' || game.state === 'over') && (k === ' ' || k === 'Enter')
            && document.activeElement === frame) {
            event.preventDefault();
            if (game.state === 'start' || !screens.over.querySelector('[data-action="restart"]').disabled) newGame();
        }
    });

    window.addEventListener('keyup', (event) => {
        if (isLeft(event.key)) keys.left = false;
        if (isRight(event.key)) keys.right = false;
        updateKeyDir();
    });

    frame.addEventListener('click', (event) => {
        const button = event.target.closest('[data-action]');
        if (!button || button.disabled) return;
        const action = button.getAttribute('data-action');
        if (action === 'start' || action === 'restart') newGame();
        else if (action === 'resume') resume();
    });

    pauseBtn.addEventListener('click', () => {
        if (game.state === 'running') pause();
        else if (game.state === 'paused') resume();
    });

    function renderSound() {
        const on = audio.isOn();
        soundBtn.setAttribute('aria-pressed', String(on));
        soundBtn.querySelector('[data-sound-label]').textContent = on ? 'Sound on' : 'Sound off';
        setIcon(soundBtn, on ? 'volume-2' : 'volume-x');
    }

    soundBtn.addEventListener('click', () => {
        audio.toggle();
        renderSound();
    });

    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.addEventListener('blur', pause);

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);

    // ---- Start -----------------------------------------------------------
    buildLevel(0);
    stickBall();
    resize();
    renderScores();
    renderSound();
    updateHud();
    setState('start');
    window.requestAnimationFrame(loop);
})();
