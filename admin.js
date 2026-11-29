/* ==========================================================================
   admin.js  —  IIST Learning Management Mini Portal (Admin Section)
   --------------------------------------------------------------------------
   One file for every admin page. Each page is detected by an element that
   already exists in its HTML, so the same script is safe on all pages:

     admin-login.html      -> .admin-login-form
     admin-students.html   -> .admin-students-table
     admin-teachers.html   -> .admin-teacher-table
     admin-courses.html    -> .admin-course-table
     admin-assign.html     -> .assign-page
     admin-dashboard.html / admin-reports.html -> nothing interactive (static)

   Data (students, teachers, courses, assignments) is kept in localStorage,
   so changes on one page are visible on the others. The first time, it is
   filled with the same sample data that is written in the HTML.
   ========================================================================== */
(function () {
    'use strict';

    /* ======================================================================
       0. SETTINGS  (change these if you want)
       ====================================================================== */
    // Demo admin account used by the login page.
    var DEMO_ADMIN = { email: 'admin@iist.edu', password: 'admin123' };

    // false = every admin page can be opened directly (demo mode).
    // true  = other admin pages redirect to the login page until logged in.
    var REQUIRE_LOGIN = false;

    var PREFIX = 'iistlmp.admin.';
    var SESSION_KEY = PREFIX + 'session';
    var PAGE_LOGIN = 'admin-login.html';
    var PAGE_DASHBOARD = 'admin-dashboard.html';

    /* ======================================================================
       1. SMALL HELPERS
       ====================================================================== */
    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var clone = function (v) { return JSON.parse(JSON.stringify(v)); };
    var uid = function (p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
    var norm = function (s) { return String(s == null ? '' : s).trim().toLowerCase(); };

    // Create an element safely (text is always set with textContent, never innerHTML).
    function el(tag, props) {
        var n = document.createElement(tag);
        if (props) {
            Object.keys(props).forEach(function (k) {
                var v = props[k];
                if (k === 'class') n.className = v;
                else if (k === 'text') n.textContent = v;
                else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), v);
                else n.setAttribute(k, v);
            });
        }
        for (var i = 2; i < arguments.length; i++) {
            var kid = arguments[i];
            if (kid == null) continue;
            if (Array.isArray(kid)) { kid.forEach(function (x) { n.append(x); }); }
            else n.append(kid);
        }
        return n;
    }

    /* ======================================================================
       2. STORAGE  (localStorage, with an in-memory fallback)
       ====================================================================== */
    var mem = {};
    var Store = {
        get: function (key, fallback) {
            try {
                var raw = window.localStorage.getItem(PREFIX + key);
                if (raw !== null) return JSON.parse(raw);
            } catch (e) { /* storage blocked */ }
            return mem[key] !== undefined ? mem[key] : fallback;
        },
        set: function (key, value) {
            mem[key] = value;
            try { window.localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
        }
    };

    // Sample data — same as the rows already written in the HTML pages.
    var SEED = {
        students: [
            { id: 's1', name: 'Rahim Ahmed', mobile: '01700000001', email: 'rahim@example.com', course: 'Web Development L3', status: 'Pending' },
            { id: 's2', name: 'Karim Hasan', mobile: '01800000002', email: 'karim@example.com', course: 'Graphic Design L3', status: 'Approved' }
        ],
        teachers: [
            { id: 't-a', name: 'Teacher A', mobile: '01711111111', email: 'teacher.a@example.com', expertise: 'Web Development', status: 'Approved' },
            { id: 't-b', name: 'Teacher B', mobile: '01722222222', email: 'teacher.b@example.com', expertise: 'Graphic Design', status: 'Pending' }
        ],
        courses: [
            { id: 'wd-l3', title: 'Web Development', level: '3', duration: '3 Months', description: '', status: 'Active' },
            { id: 'gd-l3', title: 'Graphic Design', level: '3', duration: '3 Months', description: '', status: 'Active' },
            { id: 'dm-l3', title: 'Digital Marketing', level: '3', duration: '3 Months', description: '', status: 'Active' }
        ],
        assignments: [
            { id: 'a1', teacherId: 't01', teacher: 'Rahim', courseId: 'wd-l3', course: 'Web Development L3' },
            { id: 'a2', teacherId: 't03', teacher: 'Salma', courseId: 'gd-l3', course: 'Graphic Design L3' }
        ]
    };

    function load(key) {
        var v = Store.get(key, null);
        if (!Array.isArray(v)) { v = clone(SEED[key]); Store.set(key, v); }
        return v;
    }

    function courseLabel(c) { return c.title + ' L' + c.level; }

    /* ======================================================================
       3. VALIDATION RULES  (each returns '' when OK, or an error message)
       ====================================================================== */
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var MOBILE_RE = /^01[0-9]{9}$/;            // same pattern used in the HTML
    var NAME_RE = /^[\p{L}][\p{L} .'\-]*$/u;
    var COURSE_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
    var DURATION_RE = /^[0-9]+\s*(day|week|month|year)s?$/i;

    var Rules = {
        required: function (v, label) { return String(v).trim() ? '' : label + ' is required.'; },
        name: function (v, label) {
            v = String(v).trim(); label = label || 'Name';
            if (!v) return label + ' is required.';
            if (v.length < 3) return label + ' must be at least 3 characters.';
            if (v.length > 50) return label + ' must be 50 characters or less.';
            if (!NAME_RE.test(v)) return label + ' can contain only letters, spaces, dots, apostrophes and hyphens.';
            return '';
        },
        mobile: function (v) {
            v = String(v).trim();
            if (!v) return 'Mobile number is required.';
            if (!MOBILE_RE.test(v)) return 'Enter a valid 11-digit mobile number (01XXXXXXXXX).';
            return '';
        },
        email: function (v, label) {
            v = String(v).trim(); label = label || 'Email';
            if (!v) return label + ' is required.';
            if (!EMAIL_RE.test(v)) return 'Enter a valid email address (e.g. name@example.com).';
            return '';
        },
        select: function (v, label) { return v ? '' : 'Please select ' + label + '.'; },
        courseId: function (v) {
            v = String(v).trim();
            if (!v) return 'Course ID is required.';
            if (!COURSE_ID_RE.test(v)) return 'Use lowercase letters, numbers and hyphens, like wd-l3.';
            if (v.length > 20) return 'Course ID must be 20 characters or less.';
            return '';
        },
        title: function (v) {
            v = String(v).trim();
            if (!v) return 'Course title is required.';
            if (v.length < 3) return 'Course title must be at least 3 characters.';
            if (v.length > 60) return 'Course title must be 60 characters or less.';
            return '';
        },
        duration: function (v) {
            v = String(v).trim();
            if (!v) return 'Duration is required.';
            if (!DURATION_RE.test(v)) return 'Write the duration like "3 Months", "8 Weeks" or "1 Year".';
            return '';
        },
        description: function (v) {
            return String(v).trim().length > 300 ? 'Description must be 300 characters or less.' : '';
        }
    };

    /* ======================================================================
       4. FIELD ERRORS  (red border + message under the field)
       ====================================================================== */
    function setFieldError(input, msg) {
        var box = input.nextElementSibling;
        var hasBox = box && box.classList.contains('field-error');
        if (!hasBox) {
            if (!msg) {
                input.classList.remove('input-invalid');
                input.removeAttribute('aria-invalid');
                return true;
            }
            box = el('small', { 'class': 'field-error', role: 'alert' });
            input.insertAdjacentElement('afterend', box);
        }
        box.textContent = msg || '';
        box.hidden = !msg;
        input.classList.toggle('input-invalid', !!msg);
        if (msg) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
        return !msg;
    }

    // specs = [{ input, validate: function() -> message }]
    function validateSpecs(specs) {
        var firstBad = null;
        specs.forEach(function (s) {
            var ok = setFieldError(s.input, s.validate());
            if (!ok && !firstBad) firstBad = s.input;
        });
        if (firstBad) firstBad.focus();
        return !firstBad;
    }

    // Live validation. Errors are NOT shown when a field loses focus, because the
    // error box would push the layout down and swallow the click on the next
    // button/link. They appear while typing (after the field was visited), on
    // select change, and always on submit.
    function attachLive(specs) {
        specs.forEach(function (s) {
            var run = function () { setFieldError(s.input, s.validate()); };
            var touched = false;
            s.input.addEventListener('blur', function () { touched = true; });
            if (s.input.tagName === 'SELECT') s.input.addEventListener('change', run);
            s.input.addEventListener('input', function () {
                if (touched || s.input.classList.contains('input-invalid')) run();
            });
        });
    }

    function clearSpecs(specs) {
        specs.forEach(function (s) { setFieldError(s.input, ''); });
    }

    // Banner inside a form (used by login).
    function formMessage(form, text, type) {
        var box = $('.form-msg', form);
        if (!box) {
            box = el('p', { 'class': 'form-msg', role: 'alert' });
            form.append(box);
        }
        box.className = 'form-msg form-msg-' + (type || 'error');
        box.textContent = text || '';
        box.hidden = !text;
    }

    // Button click, Enter key and form submit all run the same handler.
    function bindForm(form, button, handler) {
        form.setAttribute('novalidate', '');
        form.addEventListener('submit', function (e) { e.preventDefault(); handler(); });
        if (button) button.addEventListener('click', function (e) { e.preventDefault(); handler(); });
        form.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); handler(); }
        });
    }

    /* ======================================================================
       5. UI HELPERS  (toast, modal, confirm, details)
       ====================================================================== */
    function toast(message, type) {
        var wrap = document.getElementById('adminToastWrap');
        if (!wrap) {
            wrap = el('div', { id: 'adminToastWrap', 'aria-live': 'polite' });
            document.body.append(wrap);
        }
        var t = el('div', { 'class': 'admin-toast admin-toast-' + (type || 'success'), text: message });
        wrap.append(t);
        setTimeout(function () { t.classList.add('hide'); }, 2600);
        setTimeout(function () { t.remove(); }, 3100);
    }

    // opts: { title, body (Node), actions: [{label, kind, onClick}], onClose }
    // An action's onClick may return false to keep the modal open.
    function openModal(opts) {
        var previous = document.activeElement;
        var overlay = el('div', { 'class': 'admin-modal-overlay' });
        var dialog = el('div', { 'class': 'admin-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title });
        var foot = el('div', { 'class': 'admin-modal-actions' });
        var primaryBtn = null;
        var closed = false;

        function close() {
            if (closed) return;
            closed = true;
            document.removeEventListener('keydown', onKey);
            overlay.remove();
            if (opts.onClose) opts.onClose();
            if (previous && previous.focus) previous.focus();
        }
        function onKey(e) { if (e.key === 'Escape') close(); }

        (opts.actions || []).forEach(function (a) {
            var b = el('button', {
                type: 'button',
                'class': 'admin-btn admin-btn-' + (a.kind || 'secondary'),
                text: a.label,
                onclick: function () {
                    if (a.onClick && a.onClick() === false) return;
                    close();
                }
            });
            if (a.kind === 'primary' || a.kind === 'danger') primaryBtn = b;
            foot.append(b);
        });

        dialog.append(el('h3', { text: opts.title }), opts.body, foot);
        overlay.append(dialog);
        overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
        dialog.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target.tagName === 'INPUT' && primaryBtn) {
                e.preventDefault();
                primaryBtn.click();
            }
        });
        document.addEventListener('keydown', onKey);
        document.body.append(overlay);

        var first = $('input:not([readonly]), select, textarea', dialog) || primaryBtn || $('button', dialog);
        if (first) first.focus();
        return { close: close };
    }

    function confirmDialog(message, okLabel) {
        return new Promise(function (resolve) {
            openModal({
                title: 'Please confirm',
                body: el('p', { 'class': 'admin-modal-text', text: message }),
                actions: [
                    { label: 'Cancel', onClick: function () { resolve(false); } },
                    { label: okLabel || 'Delete', kind: 'danger', onClick: function () { resolve(true); } }
                ],
                onClose: function () { resolve(false); }
            });
        });
    }

    function detailsModal(title, pairs) {
        var dl = el('dl', { 'class': 'admin-detail' });
        pairs.forEach(function (p) {
            dl.append(el('dt', { text: p[0] }), el('dd', { text: p[1] === '' || p[1] == null ? '—' : p[1] }));
        });
        openModal({ title: title, body: dl, actions: [{ label: 'Close', kind: 'primary' }] });
    }

    // Build a small form for the Edit modals.
    // fields: [{ key, label, type, options:[{value,label}], readonly, validate }]
    function buildFields(fields, values) {
        var node = el('div', { 'class': 'admin-modal-form' });
        var specs = [];
        fields.forEach(function (f) {
            var id = 'm-' + f.key;
            var input;
            if (f.type === 'select') {
                input = el('select', { id: id, name: f.key });
                f.options.forEach(function (o) { input.append(el('option', { value: o.value, text: o.label })); });
            } else if (f.type === 'textarea') {
                input = el('textarea', { id: id, name: f.key, rows: '3' });
            } else {
                input = el('input', { id: id, name: f.key, type: f.type || 'text' });
            }
            if (f.readonly) input.setAttribute('readonly', '');
            input.value = values[f.key] == null ? '' : values[f.key];
            node.append(el('label', { 'for': id, text: f.label }), input);
            specs.push({
                key: f.key, input: input,
                validate: function () { return f.validate && !f.readonly ? f.validate(input.value) : ''; }
            });
        });
        attachLive(specs);
        return {
            node: node,
            validate: function () { return validateSpecs(specs); },
            values: function () {
                var out = {};
                specs.forEach(function (s) { out[s.key] = s.input.value.trim(); });
                return out;
            }
        };
    }

    function editModal(title, fields, values, onSave) {
        var f = buildFields(fields, values);
        openModal({
            title: title,
            body: f.node,
            actions: [
                { label: 'Cancel' },
                { label: 'Save changes', kind: 'primary', onClick: function () {
                    if (!f.validate()) return false;
                    onSave(f.values());
                } }
            ]
        });
    }

    /* ======================================================================
       6. TABLE HELPERS
       ====================================================================== */
    // Remove every row except the header (first) row.
    function resetTable(table) {
        var body = table.tBodies[0] || table.createTBody();
        while (body.rows.length > 1) body.deleteRow(1);
        return body;
    }

    function emptyRow(body, cols, text) {
        var td = body.insertRow().insertCell();
        td.colSpan = cols;
        td.className = 'admin-empty';
        td.textContent = text;
    }

    function badge(status) {
        return el('span', { 'class': 'status-badge status-' + norm(status), text: status });
    }

    function actionButton(action, label) {
        return el('button', { type: 'button', 'data-action': action, text: label });
    }

    function onTableAction(table, handler) {
        table.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-action]');
            if (!b || !table.contains(b)) return;
            var tr = b.closest('tr');
            handler(b.getAttribute('data-action'), tr && tr.getAttribute('data-id'));
        });
    }

    function findById(list, id) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
        return null;
    }

    /* ======================================================================
       7. LOGIN PAGE
       ====================================================================== */
    function isLoggedIn() {
        try { return !!window.sessionStorage.getItem(SESSION_KEY); } catch (e) { return !!mem.session; }
    }

    function initLogin() {
        var form = $('.admin-login-form');
        if (!form) return;
        var email = $('#adminEmail');
        var pass = $('#adminPassword');
        var btn = $('button', form);

        var specs = [
            { input: email, validate: function () { return Rules.email(email.value, 'Admin email'); } },
            { input: pass, validate: function () {
                var v = pass.value;
                if (!v) return 'Password is required.';
                if (v.length < 6) return 'Password must be at least 6 characters.';
                return '';
            } }
        ];
        attachLive(specs);

        bindForm(form, btn, function () {
            formMessage(form, '');
            if (!validateSpecs(specs)) return;

            var creds = getCreds();
            if (norm(email.value) === norm(creds.email) && pass.value === creds.password) {
                try { window.sessionStorage.setItem(SESSION_KEY, email.value.trim()); } catch (e) { mem.session = email.value.trim(); }
                formMessage(form, 'Login successful. Redirecting to the dashboard…', 'success');
                btn.disabled = true;
                setTimeout(function () { window.location.href = PAGE_DASHBOARD; }, 600);
            } else {
                formMessage(form, 'Incorrect admin email or password.', 'error');
                pass.value = '';
                pass.focus();
            }
        });
    }

    // Admin credentials: the default demo account, or the password the admin saved later.
    function getCreds() {
        var c = Store.get('creds', null);
        return c && c.email && c.password ? c : DEMO_ADMIN;
    }

    function passwordRule(v) {
        if (!v) return 'New password is required.';
        if (v.length < 6) return 'Password must be at least 6 characters.';
        if (!/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) return 'Use at least one letter and one number.';
        return '';
    }

    /* ---- Forgot Password + Update Password (login page) ---- */
    function initPasswordTools() {
        var loginForm = $('.admin-login-form');
        var forgotForm = $('#adminForgotForm'), resetForm = $('#adminResetForm'), updateForm = $('#adminUpdateForm');
        if (!loginForm || !forgotForm || !resetForm || !updateForm) return;

        var intro = $('#adminLoginIntro'), links = $('.admin-login-links');
        var panels = {
            login: [loginForm, intro, links],
            forgot: [forgotForm],
            reset: [resetForm],
            update: [updateForm]
        };
        var allForms = [loginForm, forgotForm, resetForm, updateForm];
        var allSpecs = [];

        function show(name) {
            Object.keys(panels).forEach(function (k) {
                panels[k].forEach(function (n) { if (n) n.hidden = (k !== name); });
            });
            allForms.forEach(function (f) { formMessage(f, ''); });
        }
        function wipe(form, specs) { form.reset(); clearSpecs(specs); }

        // ---- Forgot step 1: email -> verification code
        var fEmail = $('#forgotEmail');
        var fSpecs = [{ input: fEmail, validate: function () { return Rules.email(fEmail.value, 'Admin email'); } }];
        attachLive(fSpecs);

        var code = null, codeExpires = 0;

        bindForm(forgotForm, $('#forgotSendBtn'), function () {
            formMessage(forgotForm, '');
            if (!validateSpecs(fSpecs)) return;
            if (norm(fEmail.value) !== norm(getCreds().email)) {
                setFieldError(fEmail, 'No admin account found with this email.');
                return;
            }
            code = String(Math.floor(100000 + Math.random() * 900000));
            codeExpires = Date.now() + 5 * 60 * 1000;
            wipe(forgotForm, fSpecs);
            show('reset');
            formMessage(resetForm, 'Demo mode: no email is sent. Your verification code is ' + code + ' (valid for 5 minutes).', 'success');
            $('#resetCode').focus();
        });

        // ---- Forgot step 2: code + new password
        var rCode = $('#resetCode'), rNew = $('#resetNew'), rConf = $('#resetConfirm');
        var rSpecs = [
            { input: rCode, validate: function () {
                var v = rCode.value.trim();
                if (!v) return 'Verification code is required.';
                if (!/^[0-9]{6}$/.test(v)) return 'Enter the 6-digit code.';
                return '';
            } },
            { input: rNew, validate: function () { return passwordRule(rNew.value); } },
            { input: rConf, validate: function () {
                if (!rConf.value) return 'Please confirm the new password.';
                return rConf.value === rNew.value ? '' : 'Passwords do not match.';
            } }
        ];
        attachLive(rSpecs);
        rNew.addEventListener('input', function () { if (rConf.value) setFieldError(rConf, rSpecs[2].validate()); });

        bindForm(resetForm, $('#resetSaveBtn'), function () {
            if (!validateSpecs(rSpecs)) return;
            if (!code || Date.now() > codeExpires) {
                setFieldError(rCode, 'This code has expired. Go back and request a new one.');
                return;
            }
            if (rCode.value.trim() !== code) {
                setFieldError(rCode, 'Incorrect verification code.');
                return;
            }
            Store.set('creds', { email: getCreds().email, password: rNew.value });
            code = null;
            wipe(resetForm, rSpecs);
            show('login');
            formMessage(loginForm, 'Password reset successful. Please log in with your new password.', 'success');
        });

        // ---- Update Password (needs the current password)
        var uEmail = $('#updEmail'), uCur = $('#updCurrent'), uNew = $('#updNew'), uConf = $('#updConfirm');
        var uSpecs = [
            { input: uEmail, validate: function () { return Rules.email(uEmail.value, 'Admin email'); } },
            { input: uCur, validate: function () { return uCur.value ? '' : 'Current password is required.'; } },
            { input: uNew, validate: function () {
                var m = passwordRule(uNew.value);
                if (m) return m;
                return uNew.value === uCur.value ? 'New password must be different from the current one.' : '';
            } },
            { input: uConf, validate: function () {
                if (!uConf.value) return 'Please confirm the new password.';
                return uConf.value === uNew.value ? '' : 'Passwords do not match.';
            } }
        ];
        attachLive(uSpecs);
        uNew.addEventListener('input', function () { if (uConf.value) setFieldError(uConf, uSpecs[3].validate()); });

        bindForm(updateForm, $('#updSaveBtn'), function () {
            formMessage(updateForm, '');
            if (!validateSpecs(uSpecs)) return;
            var creds = getCreds();
            if (norm(uEmail.value) !== norm(creds.email)) {
                setFieldError(uEmail, 'No admin account found with this email.');
                uEmail.focus();
                return;
            }
            if (uCur.value !== creds.password) {
                setFieldError(uCur, 'Current password is incorrect.');
                uCur.focus();
                return;
            }
            Store.set('creds', { email: creds.email, password: uNew.value });
            wipe(updateForm, uSpecs);
            show('login');
            formMessage(loginForm, 'Password updated successfully. Please log in with your new password.', 'success');
        });

        // ---- Links
        $('#adminForgotLink').addEventListener('click', function (e) { e.preventDefault(); show('forgot'); fEmail.focus(); });
        $('#adminUpdateLink').addEventListener('click', function (e) { e.preventDefault(); show('update'); uEmail.focus(); });
        Array.prototype.forEach.call(document.querySelectorAll('.admin-back-link'), function (a) {
            a.addEventListener('click', function (e) {
                e.preventDefault();
                wipe(forgotForm, fSpecs); wipe(resetForm, rSpecs); wipe(updateForm, uSpecs);
                show('login');
            });
        });
    }

    /* ---- Logout (dashboard) ---- */
    function initLogout() {
        var btn = $('#adminLogoutBtn');
        if (!btn) return;
        btn.addEventListener('click', function () {
            try { window.sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
            delete mem.session;
            window.location.href = PAGE_LOGIN;
        });
    }

    function guardPages() {
        if (!REQUIRE_LOGIN) return;
        if ($('.admin-login-form')) return;
        if (!isLoggedIn()) window.location.replace(PAGE_LOGIN);
    }

    /* ======================================================================
       8. STUDENT MANAGEMENT PAGE
       ====================================================================== */
    function initStudents() {
        var table = $('.admin-students-table');
        if (!table) return;
        var form = $('.admin-students-form');
        var input = $('#studentSearch');
        var searchBtn = $('button', form);
        var students = load('students');
        var query = '';

        function save() { Store.set('students', students); }

        function render() {
            var q = norm(query);
            var list = students.filter(function (s) {
                return !q || norm(s.name).indexOf(q) > -1 || norm(s.mobile).indexOf(q) > -1 || norm(s.email).indexOf(q) > -1;
            });
            var body = resetTable(table);
            if (!list.length) {
                emptyRow(body, 7, q ? 'No student matches your search.' : 'No students found.');
                return;
            }
            list.forEach(function (s, i) {
                var tr = body.insertRow();
                tr.setAttribute('data-id', s.id);
                [i + 1, s.name, s.mobile, s.email, s.course].forEach(function (v) { tr.insertCell().textContent = v; });
                tr.insertCell().append(badge(s.status));
                var act = tr.insertCell();
                act.className = 'admin-students-actions';
                [['view', 'View'], ['edit', 'Edit'], ['approve', 'Approve'], ['reject', 'Reject'], ['delete', 'Delete']]
                    .forEach(function (a) { act.append(actionButton(a[0], a[1])); });
            });
        }

        function courseOptions(current) {
            var opts = load('courses').map(function (c) { var l = courseLabel(c); return { value: l, label: l }; });
            if (current && !opts.some(function (o) { return o.value === current; })) opts.push({ value: current, label: current });
            return [{ value: '', label: 'Select Course' }].concat(opts);
        }

        function runSearch() { query = input.value; render(); }
        bindForm(form, searchBtn, runSearch);
        input.addEventListener('input', runSearch);

        onTableAction(table, function (action, id) {
            var s = findById(students, id);
            if (!s) return;

            if (action === 'view') {
                detailsModal('Student Details', [
                    ['Name', s.name], ['Mobile', s.mobile], ['Email', s.email],
                    ['Course', s.course], ['Status', s.status]
                ]);
            } else if (action === 'edit') {
                editModal('Edit Student', [
                    { key: 'name', label: 'Name', validate: function (v) { return Rules.name(v, 'Name'); } },
                    { key: 'mobile', label: 'Mobile', type: 'tel', validate: Rules.mobile },
                    { key: 'email', label: 'Email', type: 'email', validate: function (v) {
                        var m = Rules.email(v);
                        if (m) return m;
                        var dup = students.some(function (x) { return x.id !== s.id && norm(x.email) === norm(v); });
                        return dup ? 'Another student already uses this email.' : '';
                    } },
                    { key: 'course', label: 'Course', type: 'select', options: courseOptions(s.course),
                      validate: function (v) { return Rules.select(v, 'a course'); } }
                ], s, function (vals) {
                    s.name = vals.name; s.mobile = vals.mobile; s.email = vals.email; s.course = vals.course;
                    save(); render(); toast('Student updated.');
                });
            } else if (action === 'approve') {
                if (s.status === 'Approved') { toast(s.name + ' is already approved.', 'info'); return; }
                s.status = 'Approved'; save(); render(); toast(s.name + ' approved.');
            } else if (action === 'reject') {
                if (s.status === 'Rejected') { toast(s.name + ' is already rejected.', 'info'); return; }
                s.status = 'Rejected'; save(); render(); toast(s.name + ' rejected.', 'warn');
            } else if (action === 'delete') {
                confirmDialog('Delete student "' + s.name + '"? This cannot be undone.').then(function (ok) {
                    if (!ok) return;
                    students = students.filter(function (x) { return x.id !== s.id; });
                    save(); render(); toast('Student deleted.', 'warn');
                });
            }
        });

        render();
    }

    /* ======================================================================
       9. TEACHER MANAGEMENT PAGE
       ====================================================================== */
    function initTeachers() {
        var table = $('.admin-teacher-table');
        if (!table) return;
        var form = $('.admin-teacher-form');
        var nameI = $('#teacherName'), mobileI = $('#teacherMobile'),
            emailI = $('#teacherEmail'), expI = $('#teacherExpertise');
        var addBtn = $('button', form);
        var teachers = load('teachers');

        function save() { Store.set('teachers', teachers); }

        function emailTaken(v, exceptId) {
            return teachers.some(function (t) { return t.id !== exceptId && norm(t.email) === norm(v); });
        }
        function emailRule(v, exceptId) {
            var m = Rules.email(v);
            if (m) return m;
            return emailTaken(v, exceptId) ? 'Another teacher already uses this email.' : '';
        }

        var specs = [
            { input: nameI, validate: function () { return Rules.name(nameI.value, 'Teacher name'); } },
            { input: mobileI, validate: function () { return Rules.mobile(mobileI.value); } },
            { input: emailI, validate: function () { return emailRule(emailI.value); } },
            { input: expI, validate: function () { return Rules.select(expI.value, 'an expertise'); } }
        ];
        attachLive(specs);

        // Which buttons to show for each status (same as the HTML samples).
        var ACTIONS = {
            Approved: [['view', 'View'], ['edit', 'Edit'], ['reject', 'Reject']],
            Pending: [['view', 'View'], ['approve', 'Approve'], ['delete', 'Delete']],
            Rejected: [['view', 'View'], ['approve', 'Approve'], ['delete', 'Delete']]
        };

        function render() {
            var body = resetTable(table);
            if (!teachers.length) { emptyRow(body, 6, 'No teachers found.'); return; }
            teachers.forEach(function (t, i) {
                var tr = body.insertRow();
                tr.setAttribute('data-id', t.id);
                [i + 1, t.name, t.email, t.expertise].forEach(function (v) { tr.insertCell().textContent = v; });
                tr.insertCell().append(badge(t.status));
                var act = tr.insertCell();
                (ACTIONS[t.status] || ACTIONS.Pending).forEach(function (a) { act.append(actionButton(a[0], a[1])); });
            });
        }

        bindForm(form, addBtn, function () {
            if (!validateSpecs(specs)) return;
            teachers.push({
                id: uid('t'),
                name: nameI.value.trim(),
                mobile: mobileI.value.trim(),
                email: emailI.value.trim(),
                expertise: expI.value,
                status: 'Pending'
            });
            save(); render();
            form.reset();
            clearSpecs(specs);
            toast('Teacher added. Status: Pending.');
        });

        var expertiseOptions = Array.prototype.map.call(expI.options, function (o) {
            return { value: o.value, label: o.value ? o.text : 'Select Expertise' };
        });

        onTableAction(table, function (action, id) {
            var t = findById(teachers, id);
            if (!t) return;

            if (action === 'view') {
                detailsModal('Teacher Details', [
                    ['Name', t.name], ['Mobile', t.mobile], ['Email', t.email],
                    ['Expertise', t.expertise], ['Status', t.status]
                ]);
            } else if (action === 'edit') {
                editModal('Edit Teacher', [
                    { key: 'name', label: 'Teacher Name', validate: function (v) { return Rules.name(v, 'Teacher name'); } },
                    { key: 'mobile', label: 'Mobile Number', type: 'tel', validate: Rules.mobile },
                    { key: 'email', label: 'Email Address', type: 'email', validate: function (v) { return emailRule(v, t.id); } },
                    { key: 'expertise', label: 'Expertise', type: 'select', options: expertiseOptions,
                      validate: function (v) { return Rules.select(v, 'an expertise'); } }
                ], t, function (vals) {
                    t.name = vals.name; t.mobile = vals.mobile; t.email = vals.email; t.expertise = vals.expertise;
                    save(); render(); toast('Teacher updated.');
                });
            } else if (action === 'approve') {
                t.status = 'Approved'; save(); render(); toast(t.name + ' approved.');
            } else if (action === 'reject') {
                t.status = 'Rejected'; save(); render(); toast(t.name + ' rejected.', 'warn');
            } else if (action === 'delete') {
                var related = load('assignments').filter(function (a) { return a.teacherId === t.id; }).length;
                var msg = 'Delete teacher "' + t.name + '"?' +
                    (related ? ' Their ' + related + ' course assignment(s) will also be removed.' : '') +
                    ' This cannot be undone.';
                confirmDialog(msg).then(function (ok) {
                    if (!ok) return;
                    teachers = teachers.filter(function (x) { return x.id !== t.id; });
                    Store.set('assignments', load('assignments').filter(function (a) { return a.teacherId !== t.id; }));
                    save(); render(); toast('Teacher deleted.', 'warn');
                });
            }
        });

        render();
    }

    /* ======================================================================
       10. COURSE MANAGEMENT PAGE
       ====================================================================== */
    function initCourses() {
        var table = $('.admin-course-table');
        if (!table) return;
        var form = $('.admin-course-form');
        var idI = form.elements.courseId, titleI = $('#courseTitle'), levelI = $('#courseLevel'),
            durI = form.elements.courseDuration, descI = $('#courseDescription'), statusI = $('#courseStatus');
        var addBtn = $('button', form);
        var courses = load('courses');

        function save() { Store.set('courses', courses); }

        var specs = [
            { input: idI, validate: function () {
                var m = Rules.courseId(idI.value);
                if (m) return m;
                return courses.some(function (c) { return c.id === idI.value.trim(); }) ? 'This Course ID already exists.' : '';
            } },
            { input: titleI, validate: function () { return Rules.title(titleI.value); } },
            { input: levelI, validate: function () { return Rules.select(levelI.value, 'a level'); } },
            { input: durI, validate: function () { return Rules.duration(durI.value); } },
            { input: descI, validate: function () { return Rules.description(descI.value); } }
        ];
        attachLive(specs);

        function render() {
            var body = resetTable(table);
            if (!courses.length) { emptyRow(body, 6, 'No courses found.'); return; }
            courses.forEach(function (c) {
                var tr = body.insertRow();
                tr.setAttribute('data-id', c.id);
                [c.id, c.title, c.level, c.duration].forEach(function (v) { tr.insertCell().textContent = v; });
                tr.insertCell().append(badge(c.status));
                var act = tr.insertCell();
                act.append(actionButton('edit', 'Edit'), ' ', actionButton('delete', 'Delete'));
            });
        }

        bindForm(form, addBtn, function () {
            if (!validateSpecs(specs)) return;
            courses.push({
                id: idI.value.trim(),
                title: titleI.value.trim(),
                level: levelI.value,
                duration: durI.value.trim().replace(/\s+/g, ' '),
                description: descI.value.trim(),
                status: statusI.value
            });
            save(); render();
            form.reset();
            clearSpecs(specs);
            toast('Course added.');
        });

        var levelOptions = Array.prototype.map.call(levelI.options, function (o) {
            return { value: o.value, label: o.value ? o.text : 'Select Level' };
        });
        var statusOptions = Array.prototype.map.call(statusI.options, function (o) {
            return { value: o.value || o.text, label: o.text };
        });

        onTableAction(table, function (action, id) {
            var c = findById(courses, id);
            if (!c) return;

            if (action === 'edit') {
                editModal('Edit Course', [
                    { key: 'id', label: 'Course ID (cannot be changed)', readonly: true },
                    { key: 'title', label: 'Course Title', validate: Rules.title },
                    { key: 'level', label: 'Level', type: 'select', options: levelOptions,
                      validate: function (v) { return Rules.select(v, 'a level'); } },
                    { key: 'duration', label: 'Duration', validate: Rules.duration },
                    { key: 'description', label: 'Description', type: 'textarea', validate: Rules.description },
                    { key: 'status', label: 'Status', type: 'select', options: statusOptions }
                ], c, function (vals) {
                    c.title = vals.title; c.level = vals.level;
                    c.duration = vals.duration.replace(/\s+/g, ' ');
                    c.description = vals.description; c.status = vals.status;
                    // keep assignment labels in sync
                    var all = load('assignments');
                    all.forEach(function (a) { if (a.courseId === c.id) a.course = courseLabel(c); });
                    Store.set('assignments', all);
                    save(); render(); toast('Course updated.');
                });
            } else if (action === 'delete') {
                var related = load('assignments').filter(function (a) { return a.courseId === c.id; }).length;
                var msg = 'Delete course "' + c.title + '" (' + c.id + ')?' +
                    (related ? ' ' + related + ' teacher assignment(s) for this course will also be removed.' : '') +
                    ' This cannot be undone.';
                confirmDialog(msg).then(function (ok) {
                    if (!ok) return;
                    courses = courses.filter(function (x) { return x.id !== c.id; });
                    Store.set('assignments', load('assignments').filter(function (a) { return a.courseId !== c.id; }));
                    save(); render(); toast('Course deleted.', 'warn');
                });
            }
        });

        render();
    }

    /* ======================================================================
       11. TEACHER–COURSE ASSIGNMENT PAGE
       ====================================================================== */
    function initAssign() {
        var page = $('.assign-page');
        if (!page) return;
        var form = $('.assign-section form');
        var selT = $('#selectTeacher'), selC = $('#selectCourse');
        var btn = $('button', form);
        var table = $('.assign-table');
        var assignments = load('assignments');

        function save() { Store.set('assignments', assignments); }

        // Courses: the dropdown always matches the Courses page (active only).
        function fillCourses() {
            var keep = selC.value;
            while (selC.options.length > 1) selC.remove(1);
            load('courses').filter(function (c) { return c.status === 'Active'; })
                .forEach(function (c) { selC.add(new Option(courseLabel(c), c.id)); });
            selC.value = keep;
        }
        // Teachers: keep the ones written in the HTML, add approved teachers from the Teachers page.
        function fillTeachers() {
            var have = {};
            Array.prototype.forEach.call(selT.options, function (o) { have[o.value] = true; });
            load('teachers').filter(function (t) { return t.status === 'Approved' && !have[t.id]; })
                .forEach(function (t) { selT.add(new Option(t.name, t.id)); });
        }

        var specs = [
            { input: selT, validate: function () { return Rules.select(selT.value, 'a teacher'); } },
            { input: selC, validate: function () {
                var m = Rules.select(selC.value, 'a course');
                if (m) return m;
                var dup = assignments.some(function (a) { return a.teacherId === selT.value && a.courseId === selC.value; });
                return dup ? 'This teacher is already assigned to this course.' : '';
            } }
        ];
        attachLive(specs);
        selT.addEventListener('change', function () { if (selC.value) setFieldError(selC, specs[1].validate()); });

        function render() {
            var body = resetTable(table);
            if (!assignments.length) { emptyRow(body, 5, 'No assignments yet.'); return; }
            assignments.forEach(function (a, i) {
                var tr = body.insertRow();
                tr.setAttribute('data-id', a.id);
                [i + 1, a.teacher, a.course].forEach(function (v) { tr.insertCell().textContent = v; });
                tr.insertCell().append(badge('Assigned'));
                tr.insertCell().append(actionButton('remove', 'Remove'));
            });
        }

        bindForm(form, btn, function () {
            if (!validateSpecs(specs)) return;
            var tOpt = selT.options[selT.selectedIndex], cOpt = selC.options[selC.selectedIndex];
            assignments.push({
                id: uid('a'),
                teacherId: selT.value,
                teacher: tOpt.text.split(' - ').pop().trim(),
                courseId: selC.value,
                course: cOpt.text
            });
            save(); render();
            form.reset();
            clearSpecs(specs);
            toast('Teacher assigned to course.');
        });

        onTableAction(table, function (action, id) {
            var a = findById(assignments, id);
            if (!a || action !== 'remove') return;
            confirmDialog('Remove ' + a.teacher + ' from ' + a.course + '?', 'Remove').then(function (ok) {
                if (!ok) return;
                assignments = assignments.filter(function (x) { return x.id !== a.id; });
                save(); render(); toast('Assignment removed.', 'warn');
            });
        });

        fillCourses();
        fillTeachers();
        render();
    }

    /* ======================================================================
       12. START
       ====================================================================== */
    function boot() {
        // Safety: no admin form should ever reload the page.
        Array.prototype.forEach.call(document.querySelectorAll('form'), function (f) {
            f.addEventListener('submit', function (e) { e.preventDefault(); });
        });
        guardPages();
        initLogin();
        initPasswordTools();
        initLogout();
        initStudents();
        initTeachers();
        initCourses();
        initAssign();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
