// Automation Runner: a small canvas runner game for novixel.ca.
// Jump the manual tasks, grab integrations, beat your best run.
//
// All gameplay uses logical units: the world is always 300 units tall and its
// width follows the frame's shape, so difficulty is the same on a phone and a
// desktop. Physics runs on a fixed 120 Hz step for consistent jumps.
(function() {
    'use strict';

    // ---------------------------------------------------------------- tuning
    var WORLD_H = 300;
    var GROUND_Y = 252;
    var GRAVITY = 2800;
    var JUMP_VELOCITY = -760;
    var HOLD_GRAVITY_FACTOR = 0.5;   // gravity while the jump is held on the way up
    var MAX_HOLD_TIME = 0.18;
    var MIN_JUMP_VELOCITY = -520;    // releasing early still clears a normal task
    var COYOTE_TIME = 0.08;          // jump allowed just after running off the ground
    var JUMP_BUFFER = 0.12;          // a press just before landing still jumps
    var START_SPEED = 230;
    var SPEED_RAMP = 4.5;            // units per second, per second (top speed after about 73 s)
    var MAX_SPEED = 560;
    var LEVEL_SECONDS = 20;
    var FIRST_TASK_AT = 1.6;         // seconds before the first task appears
    var STEP = 1 / 120;

    var LEVELS = ['Manual mode', 'Spreadsheet season', 'Inbox overload', 'Meeting marathon', 'Full automation'];
    var TASKS = [
        { label: 'Copy', top: '#ef4444', bottom: '#991b1b', minLevel: 1 },
        { label: 'Paste', top: '#f97316', bottom: '#9a3412', minLevel: 1 },
        { label: 'Admin', top: '#e11d48', bottom: '#881337', minLevel: 1 },
        { label: 'Email', top: '#db2777', bottom: '#831843', minLevel: 2 },
        { label: 'Sheets', top: '#a855f7', bottom: '#581c87', minLevel: 2 },
        { label: 'Re-type', top: '#f43f5e', bottom: '#9f1239', minLevel: 3 },
        { label: 'Meeting', top: '#c026d3', bottom: '#701a75', minLevel: 3, tall: true },
        { label: 'Fax', top: '#fb923c', bottom: '#7c2d12', minLevel: 4 }
    ];
    var TOKENS = [
        { label: 'API', color: '#2dd4bf', value: 15 },
        { label: 'Dash', color: '#fbbf24', value: 20 },
        { label: 'AI', color: '#00ff66', value: 25, shield: true }
    ];

    // ------------------------------------------------------------------ DOM
    var frame = document.getElementById('gameFrame');
    var canvas = document.getElementById('gameCanvas');
    var ctx = canvas.getContext('2d');
    var screens = {
        start: document.querySelector('[data-screen="start"]'),
        paused: document.querySelector('[data-screen="paused"]'),
        over: document.querySelector('[data-screen="over"]')
    };
    var announcer = document.getElementById('gameAnnouncer');
    var hud = {
        score: document.getElementById('hudScore'),
        best: document.getElementById('hudBest'),
        tasks: document.getElementById('hudTasks'),
        tokens: document.getElementById('hudTokens')
    };
    var overStats = {
        score: document.getElementById('overScore'),
        best: document.getElementById('overBest'),
        detail: document.getElementById('overDetail'),
        newBest: document.getElementById('overNewBest')
    };
    var pauseButton = document.getElementById('pauseBtn');
    var soundButton = document.getElementById('soundBtn');
    var jumpButton = document.getElementById('jumpBtn');
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------------------------------------------------------------- state
    var view = { width: 800, scale: 1, dpr: 1 };
    var state = 'start';           // start | running | paused | over
    var run = null;
    var input = { held: false, bufferedAt: -1 };
    var lastTime = 0;
    var accumulator = 0;
    var rafId = 0;
    var restartLockedUntil = 0;
    var scenery = buildScenery();

    function newRun() {
        return {
            time: 0,
            distance: 0,
            speed: START_SPEED,
            level: 1,
            score: 0,
            tasksCleared: 0,
            tokensCollected: 0,
            nextTaskX: null,
            spawnedTasks: 0,
            shield: false,
            invulnerableUntil: 0,
            shake: 0,
            flash: 0,
            hintVisible: true,
            player: {
                x: playerX(),
                y: GROUND_Y - 44,
                w: 30,
                h: 44,
                vy: 0,
                grounded: true,
                lastGroundedAt: 0,
                holdTime: 0,
                jumping: false
            },
            tasks: [],
            tokens: [],
            particles: [],
            popups: []
        };
    }

    function playerX() {
        return Math.min(110, Math.max(64, view.width * 0.13));
    }

    // --------------------------------------------------------------- sizing
    function resize() {
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        view.dpr = Math.min(window.devicePixelRatio || 1, 2);
        view.scale = rect.height / WORLD_H;
        view.width = Math.max(360, Math.min(900, rect.width / view.scale));
        canvas.width = Math.round(rect.width * view.dpr);
        canvas.height = Math.round(rect.height * view.dpr);
        if (run) run.player.x = playerX();
        draw();
    }

    // ----------------------------------------------------------- lifecycle
    function showScreen(name) {
        Object.keys(screens).forEach(function(key) {
            screens[key].hidden = key !== name;
        });
    }

    function startRun() {
        run = newRun();
        state = 'running';
        input.held = false;
        input.bufferedAt = -1;
        showScreen(null);
        pauseButton.disabled = false;
        frame.focus({ preventScroll: true });
        NVXAutomationLayer.resetRun();
        announce('Run started. Level 1: ' + LEVELS[0] + '.');
        lastTime = performance.now();
        accumulator = 0;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(loop);
    }

    function pauseRun() {
        if (state !== 'running') return;
        state = 'paused';
        input.held = false;
        showScreen('paused');
        pauseButton.setAttribute('aria-pressed', 'true');
        var resume = screens.paused.querySelector('button');
        if (resume) resume.focus({ preventScroll: true });
        announce('Paused.');
    }

    function resumeRun() {
        if (state !== 'paused') return;
        state = 'running';
        showScreen(null);
        pauseButton.setAttribute('aria-pressed', 'false');
        frame.focus({ preventScroll: true });
        lastTime = performance.now();
        accumulator = 0;
        rafId = requestAnimationFrame(loop);
    }

    function endRun() {
        state = 'over';
        pauseButton.disabled = true;
        var finalScore = Math.floor(run.score);
        var previousBest = NVXLeaderboard.bestScore();
        NVXLeaderboard.submit(finalScore, NVXAutomationLayer.summary());
        var best = Math.max(previousBest, finalScore);

        overStats.score.textContent = finalScore;
        overStats.best.textContent = best;
        overStats.newBest.hidden = !(finalScore > previousBest && finalScore > 0);
        overStats.detail.textContent = 'Level ' + run.level + ' \u00b7 ' + run.tasksCleared + ' tasks cleared \u00b7 ' +
            run.tokensCollected + ' integrations';
        updateHud(true);
        restartLockedUntil = performance.now() + 600;
        showScreen('over');
        var again = screens.over.querySelector('[data-action="restart"]');
        if (again) again.focus({ preventScroll: true });
        sound.play('hit');
        afterglow(performance.now(), performance.now());
        announce('Run over. Score ' + finalScore + (finalScore > previousBest && finalScore > 0 ? ', a new best.' : '. Best ' + best + '.'));
    }

    // ---------------------------------------------------------------- loop
    function loop(now) {
        if (state !== 'running') return;
        var delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        accumulator += delta;
        while (accumulator >= STEP && state === 'running') {
            update(STEP);
            accumulator -= STEP;
        }
        draw();
        updateHud(false);
        if (state === 'running') rafId = requestAnimationFrame(loop);
        else draw();
    }

    // Keeps particles and the crash flash moving for a moment after a run ends.
    function afterglow(startedAt, previous) {
        rafId = requestAnimationFrame(function(now) {
            if (state !== 'over' || now - startedAt > 900) return;
            updateEffects(Math.min(0.05, (now - previous) / 1000));
            draw();
            afterglow(startedAt, now);
        });
    }

    function update(dt) {
        run.time += dt;
        run.speed = Math.min(MAX_SPEED, START_SPEED + SPEED_RAMP * run.time);
        run.distance += run.speed * dt;
        run.score += dt * 10 * (1 + (run.level - 1) * 0.1);

        var level = Math.min(LEVELS.length, 1 + Math.floor(run.time / LEVEL_SECONDS));
        if (level !== run.level) {
            run.level = level;
            run.popups.push({ text: 'Level ' + level + ': ' + LEVELS[level - 1], x: view.width / 2, y: 92, life: 2.2, big: true });
            announce('Level ' + level + ': ' + LEVELS[level - 1] + '.');
            sound.play('level');
        }

        updatePlayer(dt);
        spawn();
        updateEntities(dt);
        updateEffects(dt);
    }

    function updatePlayer(dt) {
        var p = run.player;
        if (p.grounded) p.lastGroundedAt = run.time;

        var wantsJump = input.bufferedAt >= 0 && run.time - input.bufferedAt <= JUMP_BUFFER;
        var canJump = p.grounded || run.time - p.lastGroundedAt <= COYOTE_TIME;
        if (wantsJump && canJump && !p.jumping) {
            p.vy = JUMP_VELOCITY;
            p.grounded = false;
            p.jumping = true;
            p.holdTime = 0;
            input.bufferedAt = -1;
            sound.play('jump');
        }

        var gravity = GRAVITY;
        if (p.jumping && p.vy < 0 && input.held && p.holdTime < MAX_HOLD_TIME) {
            gravity *= HOLD_GRAVITY_FACTOR;
            p.holdTime += dt;
        }
        p.vy += gravity * dt;
        p.y += p.vy * dt;

        if (p.y + p.h >= GROUND_Y) {
            if (!p.grounded && p.vy > 400) burst(p.x + p.w / 2, GROUND_Y, 'rgba(180,255,210,.6)', 5, 60);
            p.y = GROUND_Y - p.h;
            p.vy = 0;
            p.grounded = true;
            p.jumping = false;
        } else if (p.vy !== 0) {
            p.grounded = false;
        }
    }

    function releaseJump() {
        input.held = false;
        if (!run) return;
        var p = run.player;
        if (p.jumping && p.vy < MIN_JUMP_VELOCITY) p.vy = MIN_JUMP_VELOCITY;
    }

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function spawn() {
        var spawnX = run.distance + view.width + 40;
        if (run.nextTaskX === null) {
            if (run.time < FIRST_TASK_AT) return;
            run.nextTaskX = spawnX;
        }
        if (spawnX < run.nextTaskX) return;

        var gentle = run.spawnedTasks < 3;
        var pool = TASKS.filter(function(task) {
            return task.minLevel <= run.level && !(gentle && task.tall);
        });
        var template = pool[Math.floor(Math.random() * pool.length)];
        var maxHeight = gentle ? 34 : Math.min(72, 40 + run.level * 8);
        var height = template.tall ? randomBetween(58, 72) : randomBetween(28, Math.min(maxHeight, 56));
        var width = randomBetween(34, 48);
        var double = !gentle && run.level >= 3 && !template.tall && Math.random() < 0.28;
        if (double) width = randomBetween(78, 96);

        run.tasks.push({
            worldX: spawnX,
            w: width,
            h: height,
            label: template.label,
            top: template.top,
            bottom: template.bottom,
            passed: false
        });
        run.spawnedTasks += 1;

        // Gap to the next task: always long enough to land and jump again.
        var minGap = Math.max(260, run.speed * 0.95) + width;
        var spread = Math.max(120, 300 - run.level * 35);
        if (gentle) minGap += 160;
        var gap = minGap + Math.random() * spread;
        run.nextTaskX = spawnX + gap;

        if (Math.random() < (gentle ? 0.6 : 0.42)) {
            var token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
            if (token.shield && (run.shield || run.level < 2)) token = TOKENS[0];
            run.tokens.push({
                worldX: spawnX + width + gap * randomBetween(0.38, 0.55),
                y: GROUND_Y - randomBetween(92, 128),
                w: 44,
                h: 26,
                phase: Math.random() * Math.PI * 2,
                label: token.label,
                color: token.color,
                value: token.value,
                shield: !!token.shield
            });
        }
    }

    function screenX(worldX) {
        return worldX - run.distance;
    }

    function updateEntities() {
        var p = run.player;
        var hit = { x: p.x + 5, y: p.y + 6, w: p.w - 10, h: p.h - 8 };

        for (var i = 0; i < run.tasks.length; i += 1) {
            var task = run.tasks[i];
            var tx = screenX(task.worldX);
            var box = { x: tx + 3, y: GROUND_Y - task.h + 3, w: task.w - 6, h: task.h - 3 };

            if (!task.passed && tx + task.w < p.x) {
                task.passed = true;
                run.tasksCleared += 1;
                run.score += 5;
                run.hintVisible = false;
            }

            if (!task.smashed && overlaps(hit, box) && run.time >= run.invulnerableUntil) {
                if (run.shield) {
                    run.shield = false;
                    task.smashed = true;
                    run.invulnerableUntil = run.time + 0.8;
                    burst(tx + task.w / 2, GROUND_Y - task.h / 2, task.top, 18, 220);
                    run.popups.push({ text: 'Shield used', x: p.x + 20, y: p.y - 12, life: 1.1 });
                    sound.play('shield');
                } else {
                    run.shake = reducedMotion ? 0 : 0.35;
                    run.flash = reducedMotion ? 0 : 0.25;
                    burst(p.x + p.w / 2, p.y + p.h / 2, '#ff5c6c', 22, 260);
                    state = 'over';
                    endRun();
                    return;
                }
            }
        }

        for (var j = 0; j < run.tokens.length; j += 1) {
            var token = run.tokens[j];
            var bob = Math.sin(run.time * 4 + token.phase) * 5;
            var tokenBox = { x: screenX(token.worldX), y: token.y + bob, w: token.w, h: token.h };
            if (!token.collected && overlaps(hit, tokenBox)) {
                token.collected = true;
                run.tokensCollected += 1;
                run.score += token.value;
                burst(tokenBox.x + token.w / 2, tokenBox.y + token.h / 2, token.color, 14, 180);
                run.popups.push({ text: '+' + token.value + (token.shield ? ' shield' : ''), x: tokenBox.x + token.w / 2, y: tokenBox.y - 6, life: 0.9, color: token.color });
                if (token.shield) run.shield = true;
                sound.play(token.shield ? 'shield' : 'token');
            }
        }

        run.tasks = run.tasks.filter(function(task) {
            return !task.smashed && screenX(task.worldX) + task.w > -40;
        });
        run.tokens = run.tokens.filter(function(token) {
            return !token.collected && screenX(token.worldX) + token.w > -40;
        });
    }

    function updateEffects(dt) {
        run.shake = Math.max(0, run.shake - dt);
        run.flash = Math.max(0, run.flash - dt);
        run.particles = run.particles.filter(function(particle) {
            particle.life -= dt;
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
            particle.vy += 600 * dt;
            return particle.life > 0;
        });
        run.popups = run.popups.filter(function(popup) {
            popup.life -= dt;
            popup.y -= 26 * dt;
            return popup.life > 0;
        });
    }

    function burst(x, y, color, count, power) {
        if (!run) return;
        var amount = reducedMotion ? Math.ceil(count / 3) : count;
        for (var i = 0; i < amount; i += 1) {
            var angle = Math.random() * Math.PI * 2;
            var velocity = power * (0.3 + Math.random() * 0.7);
            run.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity - power * 0.3,
                life: 0.4 + Math.random() * 0.4,
                maxLife: 0.8,
                color: color,
                size: 2 + Math.random() * 3
            });
        }
    }

    function overlaps(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    // ------------------------------------------------------------- drawing
    function buildScenery() {
        function ridge(count, base, variance) {
            var points = [];
            for (var i = 0; i <= count; i += 1) {
                points.push(base - Math.random() * variance - (i % 3 === 0 ? variance * 0.5 : 0));
            }
            points[points.length - 1] = points[0];
            return points;
        }
        var stars = [];
        for (var s = 0; s < 46; s += 1) {
            stars.push({ x: Math.random(), y: Math.random() * 0.55, r: Math.random() * 1.3 + 0.3, t: Math.random() * 6 });
        }
        return { far: ridge(24, 190, 70), near: ridge(18, 225, 40), stars: stars };
    }

    function drawRidge(points, segment, offset, color) {
        var total = segment * (points.length - 1);
        var shift = -(offset % total);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        for (var copy = 0; copy < 3; copy += 1) {
            for (var i = 0; i < points.length; i += 1) {
                ctx.lineTo(shift + copy * total + i * segment, points[i]);
            }
        }
        ctx.lineTo(view.width, GROUND_Y);
        ctx.closePath();
        ctx.fill();
    }

    function draw() {
        var s = view.scale * view.dpr;
        ctx.setTransform(s, 0, 0, s, 0, 0);
        var distance = run ? run.distance : 0;
        var time = run ? run.time : performance.now() / 1000;

        if (run && run.shake > 0) {
            ctx.translate((Math.random() - 0.5) * 10 * run.shake, (Math.random() - 0.5) * 10 * run.shake);
        }

        var sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
        sky.addColorStop(0, '#06110c');
        sky.addColorStop(0.6, '#0b1a1b');
        sky.addColorStop(1, '#030504');
        ctx.fillStyle = sky;
        ctx.fillRect(-10, -10, view.width + 20, WORLD_H + 20);

        scenery.stars.forEach(function(star) {
            var twinkle = reducedMotion ? 0.6 : 0.45 + 0.35 * Math.sin(time * 1.5 + star.t);
            ctx.fillStyle = 'rgba(210,255,230,' + twinkle.toFixed(2) + ')';
            ctx.fillRect((((star.x * view.width) - distance * 0.02) % view.width + view.width) % view.width, star.y * WORLD_H, star.r, star.r);
        });

        drawRidge(scenery.far, 70, distance * 0.08, '#0c211a');
        drawRidge(scenery.near, 90, distance * 0.22, '#0f2a20');

        // Ground and moving grid.
        ctx.fillStyle = '#031107';
        ctx.fillRect(0, GROUND_Y, view.width, WORLD_H - GROUND_Y);
        ctx.fillStyle = 'rgba(0,255,102,.55)';
        ctx.fillRect(0, GROUND_Y, view.width, 2);
        ctx.strokeStyle = 'rgba(45,212,191,.12)';
        ctx.lineWidth = 1;
        var gridOffset = distance % 40;
        for (var gx = -gridOffset; gx < view.width + 40; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, GROUND_Y + 2);
            ctx.lineTo(gx - 26, WORLD_H);
            ctx.stroke();
        }

        if (!run) return;

        run.tokens.forEach(drawToken);
        run.tasks.forEach(drawTask);
        drawPlayer();
        drawParticles();
        drawCanvasHud();

        if (run.flash > 0) {
            ctx.fillStyle = 'rgba(255,92,108,' + (run.flash * 0.9).toFixed(2) + ')';
            ctx.fillRect(0, 0, view.width, WORLD_H);
        }
    }

    function roundRect(x, y, w, h, r) {
        var radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function drawTask(task) {
        var x = screenX(task.worldX);
        var y = GROUND_Y - task.h;
        var gradient = ctx.createLinearGradient(0, y, 0, GROUND_Y);
        gradient.addColorStop(0, task.top);
        gradient.addColorStop(1, task.bottom);
        ctx.fillStyle = gradient;
        roundRect(x, y, task.w, task.h, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(task.label, x + task.w / 2, y + Math.min(task.h / 2, 18));
    }

    function drawToken(token) {
        var x = screenX(token.worldX);
        var y = token.y + Math.sin(run.time * 4 + token.phase) * 5;
        ctx.save();
        ctx.shadowColor = token.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(0,0,0,.78)';
        roundRect(x, y, token.w, token.h, 13);
        ctx.fill();
        ctx.strokeStyle = token.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = token.color;
        ctx.font = '800 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(token.label, x + token.w / 2, y + token.h / 2 + 1);
    }

    function drawPlayer() {
        var p = run.player;
        var blink = run.time < run.invulnerableUntil && Math.floor(run.time * 12) % 2 === 0;
        if (blink) return;
        var cx = p.x + p.w / 2;
        var stride = p.grounded ? Math.sin(run.distance / 9) : 0;

        // Shadow shrinks as the runner rises.
        var lift = Math.max(0, GROUND_Y - (p.y + p.h));
        ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.1, 0.45 - lift / 300).toFixed(2) + ')';
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 3, Math.max(6, 16 - lift / 12), 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs.
        ctx.strokeStyle = '#00cc55';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 6, p.y + p.h - 10);
        ctx.lineTo(cx - 6 + stride * 6, p.y + p.h - (p.grounded ? 0 : 6));
        ctx.moveTo(cx + 6, p.y + p.h - 10);
        ctx.lineTo(cx + 6 - stride * 6, p.y + p.h - (p.grounded ? 0 : 4));
        ctx.stroke();

        // Body.
        ctx.save();
        ctx.shadowColor = 'rgba(0,255,102,.5)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#00ff66';
        roundRect(p.x + 2, p.y + 16, p.w - 4, p.h - 26, 7);
        ctx.fill();
        ctx.restore();

        // Head with visor.
        ctx.fillStyle = '#2dd4bf';
        roundRect(p.x + 3, p.y, p.w - 6, 18, 7);
        ctx.fill();
        ctx.fillStyle = '#04130b';
        roundRect(p.x + 8, p.y + 6, p.w - 14, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#b6ffd6';
        ctx.fillRect(p.x + 16 + Math.sin(run.time * 3) * 3, p.y + 7, 4, 4);

        if (run.shield) {
            ctx.strokeStyle = 'rgba(0,255,102,' + (0.55 + 0.25 * Math.sin(run.time * 6)).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(cx, p.y + p.h / 2, p.w * 0.95, p.h * 0.72, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    function drawParticles() {
        run.particles.forEach(function(particle) {
            ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
            ctx.fillStyle = particle.color;
            ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
        });
        ctx.globalAlpha = 1;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        run.popups.forEach(function(popup) {
            ctx.globalAlpha = Math.min(1, popup.life * 2);
            ctx.fillStyle = popup.color || '#eafff0';
            ctx.font = (popup.big ? '800 20px ' : '800 13px ') + 'system-ui, sans-serif';
            ctx.fillText(popup.text, popup.x, popup.y);
        });
        ctx.globalAlpha = 1;
    }

    function drawCanvasHud() {
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.font = '800 15px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.fillText(String(Math.floor(run.score)), 16, 14);
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(160,255,200,.7)';
        ctx.fillText('EFFICIENCY', 16, 33);

        ctx.textAlign = 'right';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(160,255,200,.85)';
        ctx.fillText('LEVEL ' + run.level + (run.shield ? '  \u00b7  SHIELD' : ''), view.width - 16, 16);

        if (run.hintVisible) {
            var next = run.tasks[0];
            var close = next && screenX(next.worldX) - run.player.x < 230;
            ctx.textAlign = 'center';
            ctx.font = '800 17px system-ui, sans-serif';
            ctx.fillStyle = close ? '#00ff66' : 'rgba(234,255,240,.85)';
            var pulse = reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(run.time * 8);
            ctx.globalAlpha = close ? pulse : 0.9;
            ctx.fillText(close ? 'Jump now!' : (isTouch() ? 'Tap to jump' : 'Space or \u2191 to jump'), view.width / 2, 70);
            ctx.globalAlpha = 1;
        }
    }

    function isTouch() {
        return window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    }

    // ----------------------------------------------------------------- HUD
    var lastHud = 0;
    function updateHud(force) {
        var now = performance.now();
        if (!force && now - lastHud < 120) return;
        lastHud = now;
        var score = run ? Math.floor(run.score) : 0;
        hud.score.textContent = score;
        hud.best.textContent = Math.max(NVXLeaderboard.bestScore(), state === 'over' ? 0 : score);
        hud.tasks.textContent = run ? run.tasksCleared : 0;
        hud.tokens.textContent = run ? run.tokensCollected : 0;
    }

    function announce(message) {
        if (announcer) announcer.textContent = message;
    }

    // --------------------------------------------------------------- input
    function pressJump(event) {
        if (event) NVXAutomationLayer.trackInput(event, snapshot());
        if (state === 'start') {
            startRun();
            return;
        }
        if (state !== 'running') return;
        input.held = true;
        input.bufferedAt = run.time;
    }

    function isTypingTarget(target) {
        return target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    }

    function gameHasFocus() {
        var active = document.activeElement;
        return !active || active === document.body || frame.contains(active);
    }

    document.addEventListener('keydown', function(event) {
        if (isTypingTarget(event.target)) return;
        var isJumpKey = event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW';

        if ((event.code === 'KeyP' || event.code === 'Escape') && (state === 'running' || state === 'paused')) {
            event.preventDefault();
            if (state === 'running') pauseRun();
            else resumeRun();
            return;
        }

        if (!isJumpKey || !gameHasFocus()) return;
        // Let Space and Enter activate a focused overlay button normally.
        if (event.target.tagName === 'BUTTON' && state !== 'running') return;
        event.preventDefault();
        if (event.repeat) return;
        if (state === 'over') {
            if (performance.now() >= restartLockedUntil) startRun();
            return;
        }
        if (state === 'paused') return;
        pressJump(event);
    });

    document.addEventListener('keyup', function(event) {
        if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') releaseJump();
    });

    canvas.addEventListener('pointerdown', function(event) {
        event.preventDefault();
        if (state === 'over' || state === 'paused') return;
        pressJump(event);
    });
    screens.start.addEventListener('pointerdown', function(event) {
        if (event.target.closest('button, a')) return;
        event.preventDefault();
        pressJump(event);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(type) {
        canvas.addEventListener(type, releaseJump);
    });

    jumpButton.addEventListener('pointerdown', function(event) {
        event.preventDefault();
        if (state === 'over') {
            if (performance.now() >= restartLockedUntil) startRun();
            return;
        }
        if (state === 'paused') return;
        pressJump(event);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(type) {
        jumpButton.addEventListener(type, releaseJump);
    });
    // Keyboard and assistive activation of the on-screen Jump button.
    jumpButton.addEventListener('click', function(event) {
        if (event.detail !== 0) return;
        if (state === 'over') return startRun();
        pressJump(event);
        window.setTimeout(releaseJump, 120);
    });

    document.querySelectorAll('[data-action="start"], [data-action="restart"]').forEach(function(button) {
        button.addEventListener('click', function() {
            if (state === 'over' && performance.now() < restartLockedUntil) return;
            startRun();
        });
    });
    document.querySelectorAll('[data-action="resume"]').forEach(function(button) {
        button.addEventListener('click', resumeRun);
    });
    pauseButton.addEventListener('click', function() {
        if (state === 'running') pauseRun();
        else if (state === 'paused') resumeRun();
    });

    document.addEventListener('visibilitychange', function() {
        if (document.hidden) pauseRun();
    });
    window.addEventListener('blur', pauseRun);
    window.addEventListener('resize', resize);

    // --------------------------------------------------------------- sound
    // Tiny synthesized effects. Off by default; the choice is remembered.
    var sound = (function() {
        var KEY = 'nvx_automation_runner_sound_v1';
        var enabled = false;
        var audio = null;
        try {
            enabled = localStorage.getItem(KEY) === 'on';
        } catch (error) {
            enabled = false;
        }

        var notes = {
            jump: [520, 0.07, 'square', 0.035],
            token: [880, 0.09, 'triangle', 0.06],
            shield: [660, 0.16, 'triangle', 0.06],
            level: [740, 0.18, 'sine', 0.06],
            hit: [140, 0.25, 'sawtooth', 0.05]
        };

        function render() {
            soundButton.setAttribute('aria-pressed', enabled ? 'true' : 'false');
            soundButton.querySelector('use').setAttribute('href', '/assets/icons.svg#i-' + (enabled ? 'volume-2' : 'volume-x'));
            soundButton.querySelector('[data-sound-label]').textContent = enabled ? 'Sound on' : 'Sound off';
        }

        function toggle() {
            enabled = !enabled;
            try {
                localStorage.setItem(KEY, enabled ? 'on' : 'off');
            } catch (error) {
                // Storage can be unavailable in privacy-restricted browsers.
            }
            render();
            if (enabled) play('token');
        }

        function play(name) {
            if (!enabled || !window.AudioContext) return;
            try {
                audio = audio || new window.AudioContext();
                var note = notes[name];
                var oscillator = audio.createOscillator();
                var gain = audio.createGain();
                oscillator.type = note[2];
                oscillator.frequency.setValueAtTime(note[0], audio.currentTime);
                if (name === 'jump') oscillator.frequency.exponentialRampToValueAtTime(note[0] * 1.6, audio.currentTime + note[1]);
                if (name === 'hit') oscillator.frequency.exponentialRampToValueAtTime(60, audio.currentTime + note[1]);
                gain.gain.setValueAtTime(note[3], audio.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + note[1]);
                oscillator.connect(gain).connect(audio.destination);
                oscillator.start();
                oscillator.stop(audio.currentTime + note[1]);
            } catch (error) {
                // Audio is optional.
            }
        }

        soundButton.addEventListener('click', toggle);
        render();
        return { play: play };
    })();

    // ------------------------------------------------------ local scores
    var NVXLeaderboard = (function() {
        // Keys are unchanged from the first version so earlier runs carry over.
        var HISTORY_KEY = 'nvx_automation_runner_history_v1';
        var COUNT_KEY = 'nvx_automation_runner_count_v1';
        var LEGACY_KEYS = ['nvx_automation_runner_scores_v1', 'nvx_automation_runner_legends_v1'];
        var list = document.getElementById('leaderboardList');

        function load(key) {
            try {
                var board = JSON.parse(localStorage.getItem(key));
                return Array.isArray(board) ? board : [];
            } catch (error) {
                return [];
            }
        }

        function save(board) {
            try {
                localStorage.setItem(HISTORY_KEY, JSON.stringify(board.slice(0, 10)));
            } catch (error) {
                // Storage can be unavailable in privacy-restricted browsers.
            }
        }

        function board() {
            var history = load(HISTORY_KEY);
            if (history.length) return history;
            return load(LEGACY_KEYS[0]).concat(load(LEGACY_KEYS[1]))
                .sort(function(a, b) { return b.score - a.score; })
                .slice(0, 10);
        }

        function nextRunName(length) {
            try {
                var count = (parseInt(localStorage.getItem(COUNT_KEY), 10) || length) + 1;
                localStorage.setItem(COUNT_KEY, String(count));
                return 'Run ' + count;
            } catch (error) {
                return 'Run ' + (length + 1);
            }
        }

        function submit(score, automation) {
            var entries = board();
            entries.push({
                name: nextRunName(entries.length),
                score: Math.max(0, Math.floor(score)),
                date: new Date().toISOString(),
                automation: automation
            });
            entries.sort(function(a, b) { return b.score - a.score; });
            save(entries);
            render();
        }

        function bestScore() {
            return board().reduce(function(best, entry) {
                return Math.max(best, Number(entry.score) || 0);
            }, 0);
        }

        function formatDate(value) {
            try {
                return new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
            } catch (error) {
                return 'Saved locally';
            }
        }

        function render() {
            if (!list) return;
            list.textContent = '';
            var entries = board().slice(0, 5);
            if (!entries.length) {
                var empty = document.createElement('li');
                empty.className = 'empty';
                empty.textContent = 'No runs yet. Your best five appear here.';
                list.appendChild(empty);
                return;
            }
            entries.forEach(function(entry, index) {
                var item = document.createElement('li');
                var label = document.createElement('span');
                label.textContent = '#' + (index + 1) + ' ' + (entry.name || 'Run');
                var when = document.createElement('small');
                when.textContent = entry.date ? formatDate(entry.date) : 'Saved locally';
                label.appendChild(when);
                var value = document.createElement('strong');
                value.textContent = Math.floor(Number(entry.score) || 0);
                item.appendChild(label);
                item.appendChild(value);
                list.appendChild(item);
            });
        }

        function clear() {
            try {
                localStorage.removeItem(HISTORY_KEY);
                localStorage.removeItem(COUNT_KEY);
                LEGACY_KEYS.forEach(function(key) { localStorage.removeItem(key); });
            } catch (error) {
                // Nothing to clear.
            }
            render();
            updateHud(true);
        }

        return { submit: submit, bestScore: bestScore, render: render, clear: clear };
    })();

    var clearButton = document.getElementById('clearScores');
    if (clearButton) {
        clearButton.addEventListener('click', function() {
            if (window.confirm('Clear your saved runs on this device?')) NVXLeaderboard.clear();
        });
    }

    // ------------------------------------------------- automation easter egg
    // A hidden API (window.NVX_LABS) lets curious visitors script the game.
    // Scripted or perfectly timed play shows a "you automated it" message.
    function snapshot() {
        if (!run) return { running: false };
        var p = run.player;
        var next = run.tasks.filter(function(task) {
            return screenX(task.worldX) + task.w > p.x;
        })[0];
        var token = run.tokens.filter(function(item) {
            return screenX(item.worldX) + item.w > p.x;
        })[0];
        return {
            running: state === 'running',
            score: Math.floor(run.score),
            level: run.level,
            speed: Math.round(run.speed),
            playerY: Math.round(p.y),
            velocityY: Math.round(p.vy),
            grounded: p.grounded,
            nextObstacleDistance: next ? Math.round(screenX(next.worldX) - p.x) : null,
            nextObstacleHeight: next ? Math.round(next.h) : null,
            nextObstacleWidth: next ? Math.round(next.w) : null,
            nextPickupDistance: token ? Math.round(screenX(token.worldX) - p.x) : null
        };
    }

    var NVXAutomationLayer = (function() {
        var stats = { apiReads: 0, apiJumps: 0, syntheticInputs: 0, perfectJumps: 0, detected: false, reason: null, jumps: [] };
        var splash = document.getElementById('automationSplash');
        var reasonText = document.querySelector('[data-automation-reason]');
        var closeButton = document.getElementById('closeAutomationSplash');

        function check(reason) {
            if (stats.detected) return;
            var triggered = stats.syntheticInputs >= 2 || stats.apiJumps >= 2 ||
                (stats.apiReads >= 8 && run && run.score > 3) || stats.perfectJumps >= 3;
            if (!triggered) return;
            stats.detected = true;
            stats.reason = reason;
            if (reasonText) reasonText.textContent = 'Signal detected: ' + reason;
            if (splash) {
                pauseRun();
                splash.hidden = false;
                if (closeButton) closeButton.focus();
            }
        }

        function trackInput(event, snap) {
            if (event && event.isTrusted === false) {
                stats.syntheticInputs += 1;
                check('synthetic-input');
            }
            if (snap && typeof snap.nextObstacleDistance === 'number') {
                stats.jumps.push(snap.nextObstacleDistance);
                if (stats.jumps.length > 6) stats.jumps.shift();
                if (stats.jumps.length >= 5) {
                    var average = stats.jumps.reduce(function(a, b) { return a + b; }, 0) / stats.jumps.length;
                    var spread = stats.jumps.reduce(function(a, b) { return a + Math.abs(b - average); }, 0) / stats.jumps.length;
                    if (spread < 2) stats.perfectJumps += 1;
                }
            }
            check('jump-pattern');
        }

        function resetRun() {
            stats.jumps = [];
        }

        function summary() {
            return {
                detected: stats.detected,
                reason: stats.reason,
                apiReads: stats.apiReads,
                apiJumps: stats.apiJumps,
                syntheticInputs: stats.syntheticInputs,
                perfectJumps: stats.perfectJumps
            };
        }

        if (closeButton) {
            closeButton.addEventListener('click', function() {
                splash.hidden = true;
                if (state === 'paused') resumeRun();
            });
        }

        Object.defineProperty(window, 'NVX_LABS', {
            enumerable: false,
            configurable: false,
            value: Object.freeze({
                sense: function() {
                    stats.apiReads += 1;
                    check('api-sense');
                    return snapshot();
                },
                jump: function() {
                    stats.apiJumps += 1;
                    check('api-jump');
                    if (state === 'start' || state === 'over') startRun();
                    if (state === 'running') {
                        input.held = true;
                        input.bufferedAt = run.time;
                        window.setTimeout(releaseJump, 160);
                    }
                    return true;
                },
                status: summary
            })
        });

        return { trackInput: trackInput, resetRun: resetRun, summary: summary };
    })();

    // ---------------------------------------------------------------- boot
    NVXLeaderboard.render();
    showScreen('start');
    pauseButton.disabled = true;
    resize();
    updateHud(true);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
})();
