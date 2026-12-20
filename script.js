// Novixel Labs public-site behaviors: legacy link redirects, color mode, and the quote form.

window.NOVIXEL_INTAKE_ENDPOINT = window.NOVIXEL_INTAKE_ENDPOINT || '';

// The intent values are a contract with the external intake Worker; keep them unchanged.
// The visible request type is added to the description so mapped labels stay readable.
var NOVIXEL_INTENTS = [
    'free-workflow-call',
    'workflow-audit',
    'ai-system',
    'custom-software',
    'api-integration',
    'tech-support',
    'product-question',
    'other'
];

function isAllowedIntent(value) {
    return NOVIXEL_INTENTS.indexOf(value) !== -1;
}

// ---------------------------------------------------------------------------
// Legacy links. Until 2026-12 the home page was a tab interface reached with
// /?tab=<Name>, /#<Name> and /?tab=Contact&intent=<value>. Those links live on
// in posts, ads and bookmarks, so the home page forwards them to the real pages.
// ---------------------------------------------------------------------------
var NOVIXEL_LEGACY_TABS = {
    home: '/',
    remotestarts: '/auto/',
    services: '/auto/',
    accessories: '/auto/#accessories',
    software: '/software/',
    products: '/software/',
    projects: '/projects/',
    about: '/about/',
    contact: '/contact/'
};

function legacyDestination(location) {
    var path = location.pathname;
    if (path !== '/' && path !== '/index.html') return null;

    var query = new URLSearchParams(location.search);
    var tab = String(query.get('tab') || location.hash.replace('#', '')).toLowerCase();
    var intent = query.get('intent');
    var target = Object.prototype.hasOwnProperty.call(NOVIXEL_LEGACY_TABS, tab) ? NOVIXEL_LEGACY_TABS[tab] : null;

    if (isAllowedIntent(intent) && (!target || target === '/' || target === '/contact/')) {
        return '/contact/?intent=' + encodeURIComponent(intent);
    }
    return target;
}

(function redirectLegacyLinks() {
    var destination = legacyDestination(window.location);
    if (destination === '/') {
        // Already on the home page: just tidy the old ?tab=Home / #home out of the address bar.
        window.history.replaceState(null, '', '/');
    } else if (destination) {
        window.location.replace(destination);
    }
})();

// ---------------------------------------------------------------------------
// Color mode. Dark is the default; a saved choice wins.
// ---------------------------------------------------------------------------
function setThemeButtonState(isDark) {
    document.querySelectorAll('[data-theme-toggle]').forEach(function(button) {
        button.setAttribute('aria-label', isDark ? 'Use light color mode' : 'Use dark color mode');
        button.setAttribute('aria-pressed', isDark ? 'false' : 'true');
        var use = button.querySelector('use');
        if (use) use.setAttribute('href', '/assets/icons.svg#i-' + (isDark ? 'sun' : 'moon'));
    });
}

function applySavedTheme() {
    var savedTheme = null;
    try {
        savedTheme = localStorage.getItem('novixel-theme');
    } catch (error) {
        savedTheme = null;
    }
    var isDark = savedTheme !== 'light';
    document.body.classList.toggle('dark-mode', isDark);
    setThemeButtonState(isDark);
}

function toggleTheme() {
    var isDark = document.body.classList.toggle('dark-mode');
    setThemeButtonState(isDark);
    try {
        localStorage.setItem('novixel-theme', isDark ? 'dark' : 'light');
    } catch (error) {
        // Browsers may disable storage in privacy-restricted modes.
    }
}

function initThemeToggle() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function(button) {
        button.addEventListener('click', toggleTheme);
    });
}

// ---------------------------------------------------------------------------
// Header brand intro: the green word after "Novixel" flicks through what the
// business does, then settles back on "Labs". Plays on every load of the home
// page (only there), never with reduced motion, and not on narrow phones (where
// the word is hidden or would crowd the quote button). The real "Labs" text stays in place for
// layout and screen readers; the cycling word is a decorative overlay.
// ---------------------------------------------------------------------------
var BRAND_WORDS = ['Labs', 'Computers', 'Automotive', 'Software', 'Gaming', 'Automation', 'AI', 'Labs'];
var BRAND_WORD_MS = 280;      // about 3.5 words a second
var BRAND_FIRST_HOLD_MS = 550; // show "Labs" briefly before it starts

function cycleBrandWord() {
    var sub = document.querySelector('.siteHeader .brandSub');
    if (!sub || prefersReducedMotion()) return;
    if (!window.matchMedia || !window.matchMedia('(min-width: 480px)').matches) return;
    var path = window.location.pathname;
    if (path !== '/' && path !== '/index.html') return;

    var overlay = null;
    function show(word) {
        if (overlay) overlay.remove();
        overlay = document.createElement('span');
        overlay.className = 'brandCycle';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.textContent = word;
        sub.appendChild(overlay);
    }

    sub.classList.add('isCycling');
    show(BRAND_WORDS[0]);
    var index = 0;
    window.setTimeout(function step() {
        index += 1;
        show(BRAND_WORDS[index]);
        if (index < BRAND_WORDS.length - 1) {
            window.setTimeout(step, BRAND_WORD_MS);
        } else {
            window.setTimeout(function() {
                if (overlay) overlay.remove();
                sub.classList.remove('isCycling');
            }, 400);
        }
    }, BRAND_FIRST_HOLD_MS);
}

// ---------------------------------------------------------------------------
// Quote form (contact page only). Vehicle requests collect vehicle details;
// software requests collect business details. Hidden fieldsets are disabled
// so their required fields never block submission and their values are never sent.
// ---------------------------------------------------------------------------
function isLocalHost() {
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

function intakeEndpoint() {
    if (window.NOVIXEL_INTAKE_ENDPOINT) return window.NOVIXEL_INTAKE_ENDPOINT;
    return isLocalHost() ? 'http://127.0.0.1:8787/api/send-email' : '/api/send-email';
}

function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

var FORM_MODE_BY_INTENT = {
    'tech-support': 'remote',
    'product-question': 'remote',
    'other': 'other'
};

var DESCRIPTION_LABELS = {
    remote: 'Anything else? <span class="optional">(Best times, questions)</span>',
    other: 'What do you need installed or fixed?',
    software: 'What are you trying to build or improve?'
};

var DESCRIPTION_PLACEHOLDERS = {
    remote: 'For example: weekday evenings work best, the truck is parked outside.',
    other: 'For example: hardwired front and rear dash cam on a 2021 Ram 1500.',
    software: 'For example: job tracking, quoting, customer intake, or manual reporting.'
};

function formModeFor(intent) {
    return FORM_MODE_BY_INTENT[intent] || 'software';
}

function setFieldsetActive(fieldset, isActive) {
    if (!fieldset) return;
    fieldset.hidden = !isActive;
    fieldset.disabled = !isActive;
}

function updateContactFormMode() {
    var form = document.getElementById('contactForm');
    var helpCategory = document.getElementById('help_category');
    if (!form || !helpCategory) return;

    var mode = formModeFor(helpCategory.value);
    var isVehicle = mode !== 'software';

    setFieldsetActive(form.querySelector('[data-form-mode="vehicle"]'), isVehicle);
    setFieldsetActive(form.querySelector('[data-form-mode="software"]'), !isVehicle);

    var vehicleDetails = document.getElementById('vehicle_details');
    if (vehicleDetails) vehicleDetails.required = mode === 'remote';

    var phone = document.getElementById('phone');
    if (phone) phone.required = isVehicle;
    var phoneHint = form.querySelector('[data-phone-hint]');
    if (phoneHint) phoneHint.textContent = isVehicle ? '(for booking)' : '(Optional)';

    var description = document.getElementById('workflow_description');
    if (description) {
        description.required = mode !== 'remote';
        description.placeholder = DESCRIPTION_PLACEHOLDERS[mode];
    }
    var descriptionLabel = form.querySelector('[data-description-label]');
    if (descriptionLabel) descriptionLabel.innerHTML = DESCRIPTION_LABELS[mode];

    var heading = document.querySelector('[data-form-heading]');
    if (heading) heading.textContent = isVehicle ? 'Request a quote' : 'Tell us about your project';
}

function selectContactIntent(intent) {
    if (!isAllowedIntent(intent)) return false;
    var helpCategory = document.getElementById('help_category');
    if (helpCategory) helpCategory.value = intent;
    updateContactFormMode();
    return true;
}

var VEHICLE_FIELDS = [
    ['Vehicle', 'vehicle_details'],
    ['Fuel', 'vehicle_fuel'],
    ['Key type', 'vehicle_key'],
    ['Town', 'vehicle_town'],
    ['Install location', 'vehicle_location']
];

// Folds the request type and vehicle details into the existing description
// field so the intake payload keeps the field set the Worker already accepts.
function buildIntakePayload(form, formProps) {
    var helpCategory = document.getElementById('help_category');
    var selectedOption = helpCategory && helpCategory.selectedOptions ? helpCategory.selectedOptions[0] : null;
    var lines = ['Request: ' + (selectedOption ? selectedOption.textContent.trim() : formProps.help_category)];

    VEHICLE_FIELDS.forEach(function(field) {
        var value = String(formProps[field[1]] || '').trim();
        if (value) lines.push(field[0] + ': ' + value);
        delete formProps[field[1]];
    });

    var details = String(formProps.workflow_description || '').trim();
    lines.push('', 'Details: ' + (details || 'None provided'));
    formProps.workflow_description = lines.join('\n').slice(0, 4000);

    // Disabled fieldsets omit these keys; send them empty, as an unfilled field always has.
    if (!Object.prototype.hasOwnProperty.call(formProps, 'company')) formProps.company = '';
    if (!Object.prototype.hasOwnProperty.call(formProps, 'budget_range')) formProps.budget_range = '';
    return formProps;
}

function showFormStatus(statusElement, message, isError) {
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.className = isError ? 'formStatus error' : 'formStatus';
    statusElement.setAttribute('role', isError ? 'alert' : 'status');
    statusElement.hidden = false;
}

function resetTurnstile() {
    if (window.turnstile) window.turnstile.reset();
}

// The intake Worker answers errors with JSON like { ok: false, stage, error }.
// Only the stage is used; server error details are never shown to visitors.
function publicErrorMessage(response, body) {
    var stage = body && typeof body.stage === 'string' ? body.stage : '';
    if (stage === 'turnstile') {
        return 'The security check could not be verified. Please try again.';
    }
    if (response.status === 400 || response.status === 422) {
        return 'Please review the form fields and try again.';
    }
    if (response.status === 403) {
        return 'The security check could not be verified. Please try again.';
    }
    if (response.status === 413) {
        return 'Your inquiry is too long. Please shorten it and try again.';
    }
    if (response.status === 429) {
        return 'Too many requests were received. Please wait a moment and try again.';
    }
    return 'The request service is temporarily unavailable. Please call or text (250) 219-4276, or email Novixel@novixel.ca.';
}

function initContactForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;

    var statusMessage = document.getElementById('formStatus');
    var successMessage = document.getElementById('contactSuccess');
    var submitButton = form.querySelector('button[type="submit"]');
    var defaultButtonText = submitButton ? submitButton.textContent : 'Send Request';

    var helpCategory = document.getElementById('help_category');
    if (helpCategory) helpCategory.addEventListener('change', updateContactFormMode);

    var requestedIntent = new URLSearchParams(window.location.search).get('intent');
    if (!selectContactIntent(requestedIntent)) updateContactFormMode();

    form.addEventListener('submit', function(event) {
        event.preventDefault();
        if (!form.reportValidity()) return;

        if (statusMessage) statusMessage.hidden = true;
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Sending...';
        }

        var turnstileWidget = form.querySelector('.cf-turnstile');
        var siteKey = turnstileWidget ? (turnstileWidget.getAttribute('data-sitekey') || '').trim() : '';
        var formData = new FormData(form);
        var formProps = Object.fromEntries(formData);
        formProps.consent = formData.has('consent');
        buildIntakePayload(form, formProps);

        if (!siteKey || !formProps['cf-turnstile-response']) {
            showFormStatus(statusMessage, 'Please complete the security check and try again.', true);
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = defaultButtonText;
            }
            resetTurnstile();
            return;
        }

        var controller = window.AbortController ? new AbortController() : null;
        var timeoutId = window.setTimeout(function() {
            if (controller) controller.abort();
        }, 15000);

        fetch(intakeEndpoint(), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(formProps),
            signal: controller ? controller.signal : undefined
        })
        .then(function(response) {
            if (!response.ok) {
                return response.json().catch(function() {
                    return null;
                }).then(function(body) {
                    throw new Error(publicErrorMessage(response, body));
                });
            }

            var contentType = response.headers.get('content-type') || '';
            if (contentType.toLowerCase().indexOf('application/json') === -1) {
                throw new Error('The inquiry service returned an unexpected response. Please try again later or email Novixel@novixel.ca.');
            }

            return response.json().catch(function() {
                throw new Error('The inquiry service returned an unexpected response. Please try again later or email Novixel@novixel.ca.');
            });
        })
        .then(function(data) {
            // The deployed Worker answers success with { message } and no success
            // flag, so any 2xx JSON counts unless it explicitly reports failure.
            if (!data || data.success === false || data.ok === false) {
                throw new Error('The inquiry could not be confirmed. Please try again later or email Novixel@novixel.ca.');
            }

            form.hidden = true;
            if (statusMessage) statusMessage.hidden = true;
            if (successMessage) {
                successMessage.hidden = false;
                successMessage.focus();
                successMessage.scrollIntoView({
                    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                    block: 'center'
                });
            }
        })
        .catch(function(error) {
            var message = error && error.name === 'AbortError'
                ? 'The inquiry request timed out. Please try again or email Novixel@novixel.ca.'
                : (error.message || 'The inquiry could not be sent. Please try again later.');
            showFormStatus(statusMessage, message, true);
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = defaultButtonText;
            }
            resetTurnstile();
        })
        .finally(function() {
            window.clearTimeout(timeoutId);
        });
    });
}

// This script runs at the end of the document, before the deferred Turnstile
// script renders the widget. Compact mode stays usable below the 300px
// minimum width required by the flexible widget.
function configureTurnstileSize() {
    var widget = document.querySelector('.cf-turnstile');
    if (!widget) return;
    var compact = window.matchMedia && window.matchMedia('(max-width: 420px)').matches;
    widget.setAttribute('data-size', compact ? 'compact' : 'flexible');
}

configureTurnstileSize();
applySavedTheme();
initThemeToggle();
cycleBrandWord();
initContactForm();
