// Novixel Labs public-site behaviors.

window.NOVIXEL_INTAKE_ENDPOINT = window.NOVIXEL_INTAKE_ENDPOINT || '';
window.NOVIXEL_APPOINTMENT_URL = 'https://calendar.app.google/7e4VhS88ChjqZPnR7';

var NOVIXEL_TABS = ['Home', 'RemoteStarts', 'Accessories', 'Software', 'About', 'Contact'];
// Retired tab names that still appear in older links, posts, and supporting pages.
var NOVIXEL_TAB_ALIASES = {
    services: 'RemoteStarts',
    projects: 'Software',
    products: 'Software'
};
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

function scrollOptions(block) {
    return {
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: block || 'start'
    };
}

// Color mode
function setDarkModeButtonIcon(isDark) {
    document.querySelectorAll('[data-theme-toggle], .iconBtn').forEach(function(button) {
        button.classList.remove('fa-moon', 'fa-sun');
        button.classList.add(isDark ? 'fa-sun' : 'fa-moon');
        button.setAttribute('aria-label', isDark ? 'Use light color mode' : 'Use dark color mode');
    });
}

function setInitialDarkMode() {
    var savedTheme = null;
    try {
        savedTheme = localStorage.getItem('novixel-theme');
    } catch (error) {
        savedTheme = null;
    }

    var isDark = savedTheme !== 'light';
    document.body.classList.toggle('dark-mode', isDark);
    setDarkModeButtonIcon(isDark);
}

function toggleDarkMode() {
    var isDark = document.body.classList.toggle('dark-mode');
    setDarkModeButtonIcon(isDark);
    try {
        localStorage.setItem('novixel-theme', isDark ? 'dark' : 'light');
    } catch (error) {
        // Browsers may disable storage in privacy-restricted modes.
    }
}

function toggleLogo() {
    var logo = document.querySelector('.mainlogo');
    if (!logo) return;
    var currentSource = logo.getAttribute('src') || '';
    logo.setAttribute(
        'src',
        currentSource.indexOf('Trans1.png') !== -1
            ? currentSource.replace('Trans1.png', 'Trans2.png')
            : currentSource.replace('Trans2.png', 'Trans1.png')
    );
}

function initHeaderControls() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function(button) {
        button.addEventListener('click', toggleDarkMode);
    });
    document.querySelectorAll('[data-logo-toggle]').forEach(function(button) {
        button.addEventListener('click', toggleLogo);
    });
}

// Tab navigation
function canonicalTabName(value) {
    var requested = String(value || '').toLowerCase();
    if (Object.prototype.hasOwnProperty.call(NOVIXEL_TAB_ALIASES, requested)) {
        return NOVIXEL_TAB_ALIASES[requested];
    }
    return NOVIXEL_TABS.find(function(tabName) {
        return tabName.toLowerCase() === requested;
    }) || null;
}

function isAllowedIntent(value) {
    return NOVIXEL_INTENTS.indexOf(value) !== -1;
}

function tabLocation(tabName, intent) {
    var url = new URL(window.location.href);
    url.hash = '';

    if (tabName === 'Home') {
        url.searchParams.delete('tab');
    } else {
        url.searchParams.set('tab', tabName);
    }

    if (tabName === 'Contact' && isAllowedIntent(intent)) {
        url.searchParams.set('intent', intent);
    } else {
        url.searchParams.delete('intent');
    }

    return url.pathname + url.search;
}

function activateTab(tabName, options) {
    var settings = options || {};
    var resolvedTab = canonicalTabName(tabName);
    var panel = resolvedTab ? document.getElementById(resolvedTab) : null;
    if (!panel) return false;

    document.querySelectorAll('.tabcontent').forEach(function(item) {
        item.hidden = item !== panel;
    });

    document.querySelectorAll('.tablinks[role="tab"]').forEach(function(tab) {
        var isActive = tab.getAttribute('data-tab-target') === resolvedTab;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    var intent = isAllowedIntent(settings.intent) ? settings.intent : '';
    if (settings.updateUrl !== false && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', tabLocation(resolvedTab, intent));
    }

    if (settings.focusTab) {
        var activeTab = document.getElementById('tab-' + resolvedTab);
        if (activeTab) activeTab.focus();
    } else if (settings.focusPanel) {
        panel.focus({ preventScroll: true });
        panel.scrollIntoView(scrollOptions('start'));
    }

    return true;
}

function initTabNavigation() {
    var tabs = Array.from(document.querySelectorAll('.tablinks[role="tab"]'));
    if (!tabs.length) return;

    tabs.forEach(function(tab, index) {
        tab.addEventListener('click', function() {
            activateTab(tab.getAttribute('data-tab-target'), {
                updateUrl: true
            });
        });

        tab.addEventListener('keydown', function(event) {
            var nextIndex = null;
            if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
            if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
            if (event.key === 'Home') nextIndex = 0;
            if (event.key === 'End') nextIndex = tabs.length - 1;
            if (nextIndex === null) return;

            event.preventDefault();
            var nextTab = tabs[nextIndex];
            activateTab(nextTab.getAttribute('data-tab-target'), {
                updateUrl: true,
                focusTab: true
            });
        });
    });

    document.querySelectorAll('[data-tab-target]:not([role="tab"])').forEach(function(control) {
        control.addEventListener('click', function() {
            activateTab(control.getAttribute('data-tab-target'), {
                updateUrl: true,
                focusPanel: true
            });
        });
    });
}

// Quote form modes. Vehicle requests collect vehicle details; software requests
// collect business details. Hidden fieldsets are disabled so their required
// fields never block submission and their values are never sent.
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
}

function selectContactIntent(intent) {
    if (!isAllowedIntent(intent)) return false;
    var helpCategory = document.getElementById('help_category');
    if (helpCategory) helpCategory.value = intent;
    updateContactFormMode();
    return true;
}

function firstEmptyField(form) {
    var fields = form.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]), textarea');
    for (var index = 0; index < fields.length; index += 1) {
        var field = fields[index];
        if (!field.disabled && !field.closest('[hidden]') && !field.value.trim()) return field;
    }
    return null;
}

function focusContactForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    form.scrollIntoView(scrollOptions('start'));
    window.setTimeout(function() {
        var target = firstEmptyField(form) || document.getElementById('workflow_description');
        if (target) target.focus({ preventScroll: true });
    }, prefersReducedMotion() ? 0 : 150);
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

function prepareContact(intent) {
    var resolvedIntent = isAllowedIntent(intent) ? intent : 'other';
    activateTab('Contact', {
        updateUrl: true,
        intent: resolvedIntent
    });
    selectContactIntent(resolvedIntent);
    focusContactForm();
}

function initContactCtas() {
    document.querySelectorAll('[data-contact-intent]').forEach(function(control) {
        control.addEventListener('click', function() {
            prepareContact(control.getAttribute('data-contact-intent'));
        });
    });

    document.querySelectorAll('[data-focus-target]').forEach(function(control) {
        control.addEventListener('click', function() {
            var target = document.querySelector(control.getAttribute('data-focus-target'));
            if (!target) return;
            target.scrollIntoView(scrollOptions('start'));
            var firstField = target.querySelector('input:not([type="hidden"]), select, textarea, button');
            if (firstField) {
                window.setTimeout(function() {
                    firstField.focus({ preventScroll: true });
                }, prefersReducedMotion() ? 0 : 150);
            }
        });
    });
}

function openInitialTab() {
    var query = new URLSearchParams(window.location.search);
    var queryTab = canonicalTabName(query.get('tab'));
    var legacyHashTab = canonicalTabName(window.location.hash.replace('#', ''));
    var intent = query.get('intent');
    var validIntent = isAllowedIntent(intent) ? intent : '';
    var tabName = queryTab || legacyHashTab || (validIntent ? 'Contact' : 'Home');

    activateTab(tabName, {
        updateUrl: false,
        intent: validIntent
    });

    if (validIntent && tabName === 'Contact') {
        selectContactIntent(validIntent);
    }

    var aliasedQueryTab = queryTab && query.get('tab') !== queryTab;
    if ((legacyHashTab || aliasedQueryTab || (intent && !validIntent)) && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', tabLocation(tabName, validIntent));
    }

    window.setTimeout(function() {
        window.scrollTo(0, 0);
    }, 0);
}

// Contact form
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

function initAjaxContactForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;

    var statusMessage = document.getElementById('formStatus');
    var successMessage = document.getElementById('contactSuccess');
    var submitButton = form.querySelector('button[type="submit"]');
    var defaultButtonText = submitButton ? submitButton.textContent : 'Send Request';

    var helpCategory = document.getElementById('help_category');
    if (helpCategory) helpCategory.addEventListener('change', updateContactFormMode);
    updateContactFormMode();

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
            // Buttons that scroll to the form would do nothing once it's hidden.
            document.querySelectorAll('[data-focus-target="#contactForm"]').forEach(function(button) {
                button.hidden = true;
            });
            if (successMessage) {
                successMessage.hidden = false;
                successMessage.focus();
                successMessage.scrollIntoView(scrollOptions('center'));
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

function configureTurnstileSize() {
    var widget = document.querySelector('.cf-turnstile');
    if (!widget) return;
    var compact = window.matchMedia && window.matchMedia('(max-width: 420px)').matches;
    widget.setAttribute('data-size', compact ? 'compact' : 'flexible');
}

// This script runs at the end of the document, before the deferred Turnstile
// script renders the widget. Compact mode stays usable below the 300px
// minimum width required by the flexible widget.
configureTurnstileSize();

document.addEventListener('DOMContentLoaded', function() {
    setInitialDarkMode();
    initHeaderControls();
    initTabNavigation();
    initContactCtas();
    initAjaxContactForm();
    openInitialTab();
});

// Backward-compatible globals for older cached markup.
window.toggleDarkMode = toggleDarkMode;
window.CoolThing = toggleLogo;
window.prepareContact = prepareContact;
window.openTab = function(event, tabName) {
    activateTab(tabName, { updateUrl: true, focusPanel: true });
};
