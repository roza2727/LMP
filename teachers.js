// =====================================================
// teachers.js  -  IIST LMP  (Teacher role)
// Storage keys used:
//   lmpTeachers      (teachers added by Admin)
//   lmpCourses       (courses added by Admin)
//   lmpAssignments   (Admin: which teacher teaches which course)
//   lmpAttendance, lmpExams, lmpResults, lmpHomework, lmpSubmissions
// Student panel keys (READ ONLY here - the teacher never changes them):
//   spStudents       (registered students)
//   spEnrollments    (student -> course, course saved as course TITLE)
//   spQuizResults    (quiz attempts submitted by students)
// Session keys: lmpTeacherLogin, lmpTeacherEmail
// =====================================================
(function () {
    "use strict";

    // ---------- Validation rules ----------
    const MOBILE_RE = /^01[0-9]{9}$/;
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const TEXT_RE = /^[A-Za-z0-9][A-Za-z0-9 .,'&()\-]{2,79}$/;

    function passwordError(pw) {
        if (pw === "") return "Password is required.";
        if (/\s/.test(pw)) return "Password cannot contain spaces.";
        if (pw.length < 8) return "Password must be at least 8 characters.";
        if (pw.length > 30) return "Password must be 30 characters or less.";
        if (!/[A-Z]/.test(pw)) return "Password must contain at least one uppercase letter.";
        if (!/[a-z]/.test(pw)) return "Password must contain at least one lowercase letter.";
        if (!/[0-9]/.test(pw)) return "Password must contain at least one number.";
        if (!/[^A-Za-z0-9]/.test(pw)) return "Password must contain at least one special character (example: @ # $ !).";
        return "";
    }

    const PASSWORD_HINT = "8-30 characters with uppercase, lowercase, number and special character";

    // ---------- Storage helpers ----------
    function getData(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
            return value && typeof value === "object" ? value : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function saveData(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function newId() {
        return Date.now() + "-" + Math.floor(Math.random() * 10000);
    }

    // ---------- Course helpers ----------
    function getCourses() {
        return getData("lmpCourses", []);
    }

    function getCourseTitle(id) {
        const c = getCourses().find(function (item) { return item.id === id; });
        return c ? c.title + " L" + c.level : (id || "-");
    }

    // Only the courses the Admin assigned to this teacher
    function getMyCourses() {
        const email = sessionStorage.getItem("lmpTeacherEmail");
        const ids = getData("lmpAssignments", []).filter(function (a) {
            return a.teacherEmail === email;
        }).map(function (a) { return a.courseId; });
        return getCourses().filter(function (c) {
            return ids.indexOf(c.id) !== -1 && c.status !== "Inactive";
        });
    }

    function fillCourseSelect(select, firstText) {
        const mine = getMyCourses();
        select.innerHTML = "";
        const first = document.createElement("option");
        first.value = "";
        first.textContent = firstText;
        select.appendChild(first);
        mine.forEach(function (c) {
            const op = document.createElement("option");
            op.value = c.id;
            op.textContent = c.title + " L" + c.level;
            select.appendChild(op);
        });

        const old = select.parentNode.querySelector(".no-course-note");
        if (old) old.remove();
        if (mine.length === 0) {
            const p = document.createElement("p");
            p.className = "no-course-note";
            p.textContent = "No course is assigned to you yet. Please ask the Admin to assign a course.";
            p.style.color = "#b12b2b";
            select.parentNode.insertBefore(p, select.nextSibling);
        }
    }

    function isMyCourse(courseId) {
        return getMyCourses().some(function (c) { return c.id === courseId; });
    }

    // ---------- Student panel data (READ ONLY) ----------
    // The Student panel saves its data under the "sp..." keys. A student is linked
    // to a teacher through the COURSE: the Admin assigns a course to the teacher
    // (lmpAssignments) and the student enrolls in the same course title.
    function norm(text) {
        return String(text === undefined || text === null ? "" : text).trim().toLowerCase();
    }

    function getStudents() {
        return getData("spStudents", []).map(function (s) {
            return {
                id: s.id,
                name: s.fullname || s.name || "",
                email: norm(s.email),
                mobile: s.phone || s.mobile || "",
                dob: s.dob || "",
                gender: s.gender || "",
                department: s.department || ""
            };
        });
    }

    function getEnrollments() {
        return getData("spEnrollments", []);
    }

    function getQuizResults() {
        return getData("spQuizResults", []);
    }

    // Students enrolled in one course (courseId comes from lmpCourses)
    function studentsOfCourse(courseId) {
        const course = getCourses().find(function (c) { return c.id === courseId; });
        if (!course) return [];
        const students = getStudents();
        const seen = {};
        const list = [];
        getEnrollments().forEach(function (en) {
            if (norm(en.course) !== norm(course.title)) return;
            if (en.status && en.status !== "Enrolled") return;
            const st = students.find(function (s) { return String(s.id) === String(en.studentId); }) ||
                students.find(function (s) { return s.email === norm(en.email); });
            if (!st || seen[st.email]) return;
            seen[st.email] = true;
            list.push(Object.assign({}, st, { enrolledOn: en.date || "" }));
        });
        return list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    }

    function pctOf(score, total) {
        return total > 0 ? Math.round(score / total * 100) : 0;
    }

    function sameStudent(record, student) {
        return String(record.studentId) === String(student.id) || norm(record.email) === student.email;
    }

    // Quiz attempts of one student, limited to the given course titles
    function quizAttemptsFor(student, courseTitles) {
        return getQuizResults().filter(function (r) {
            return sameStudent(r, student) && courseTitles.indexOf(norm(r.course)) !== -1;
        });
    }

    // Attendance of one student in this teacher's records for the given course ids
    function attendanceStats(email, courseIds) {
        let present = 0;
        let total = 0;
        getData("lmpAttendance", []).forEach(function (rec) {
            if (rec.teacherEmail !== myEmail() || courseIds.indexOf(rec.course) === -1) return;
            rec.records.forEach(function (x) {
                if (norm(x.email) !== email) return;
                total++;
                if (x.status === "present") present++;
            });
        });
        return { present: present, total: total, pct: total ? Math.round(present / total * 100) : null };
    }

    function renderStats(container, items) {
        container.innerHTML = "";
        items.forEach(function (item) {
            const box = document.createElement("div");
            box.className = "teacher-stat";
            const num = document.createElement("strong");
            num.textContent = item[1];
            const label = document.createElement("span");
            label.textContent = item[0];
            box.appendChild(num);
            box.appendChild(label);
            container.appendChild(box);
        });
    }

    // ---------- Date / time helpers ----------
    function todayString() {
        const d = new Date();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return d.getFullYear() + "-" + m + "-" + day;
    }

    function isValidDate(str) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
        const parts = str.split("-");
        const y = Number(parts[0]);
        const m = Number(parts[1]);
        const day = Number(parts[2]);
        const d = new Date(y, m - 1, day);
        return d.getFullYear() === y && d.getMonth() === m - 1 && d.getDate() === day;
    }

    function formatTime(t) {
        const parts = t.split(":");
        let h = parseInt(parts[0], 10);
        const suffix = h >= 12 ? "PM" : "AM";
        h = h % 12 === 0 ? 12 : h % 12;
        return h + ":" + parts[1] + " " + suffix;
    }

    function gradeOf(marks) {
        if (marks >= 80) return "A+";
        if (marks >= 70) return "A";
        if (marks >= 60) return "A-";
        if (marks >= 50) return "B";
        if (marks >= 40) return "C";
        if (marks >= 33) return "D";
        return "F";
    }

    // ---------- DOM helpers ----------
    function buildTable(table, headers) {
        table.innerHTML = "";
        const thead = table.createTHead();
        const tr = thead.insertRow();
        headers.forEach(function (text) {
            const th = document.createElement("th");
            th.textContent = text;
            tr.appendChild(th);
        });
        return table.createTBody();
    }

    function addCell(row, text) {
        const td = row.insertCell();
        td.textContent = text;
        return td;
    }

    function addButton(parent, text, handler) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = text;
        btn.style.marginRight = "4px";
        btn.addEventListener("click", handler);
        parent.appendChild(btn);
        return btn;
    }

    function addEmptyRow(tbody, cols, text) {
        const row = tbody.insertRow();
        const td = row.insertCell();
        td.colSpan = cols;
        td.textContent = text;
    }

    function makeMessage(afterNode) {
        const p = document.createElement("p");
        p.setAttribute("role", "alert");
        afterNode.parentNode.insertBefore(p, afterNode.nextSibling);
        return p;
    }

    function showMessage(el, text, ok) {
        el.textContent = text;
        el.style.color = ok ? "#1a7f37" : "#b12b2b";
        el.style.fontWeight = "bold";
        el.style.marginTop = "8px";
    }

    // Adds a labeled element (label + control) before a node, using DOM methods
    function insertField(form, beforeNode, labelText, control) {
        const label = document.createElement("label");
        label.textContent = labelText;
        label.htmlFor = control.id;
        form.insertBefore(label, beforeNode);
        form.insertBefore(control, beforeNode);
    }

    // Creates a small standalone form with labeled inputs.
    // onSubmit(values) returns {ok, text}
    function createSmallForm(title, fields, buttonText, onSubmit) {
        const form = document.createElement("form");
        form.noValidate = true;
        form.style.cssText = "margin-top:15px;padding:15px;border:1px solid #d6dee8;" +
            "border-radius:8px;background:#f7f9fc;";

        const h3 = document.createElement("h3");
        h3.textContent = title;
        form.appendChild(h3);

        const inputs = {};
        fields.forEach(function (f) {
            const label = document.createElement("label");
            label.textContent = f.label;
            label.style.cssText = "display:block;margin-top:10px;font-weight:bold;";
            const input = document.createElement("input");
            input.type = f.type || "text";
            input.id = f.id;
            input.placeholder = f.placeholder || "";
            inputs[f.id] = input;
            form.appendChild(label);
            form.appendChild(input);
        });

        const button = document.createElement("button");
        button.type = "submit";
        button.textContent = buttonText;
        button.style.marginTop = "12px";
        form.appendChild(button);

        const msg = document.createElement("p");
        form.appendChild(msg);

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const values = {};
            Object.keys(inputs).forEach(function (id) { values[id] = inputs[id].value; });
            const result = onSubmit(values);
            showMessage(msg, result.text, result.ok);
            if (result.ok) form.reset();
        });
        return form;
    }

    // Simple popup with one textarea (used for assignment feedback)
    function openFeedbackModal(title, oldText, onSave) {
        const old = document.getElementById("teacherModal");
        if (old) old.remove();

        const overlay = document.createElement("div");
        overlay.id = "teacherModal";
        overlay.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;" +
            "background:rgba(0,0,0,0.5);display:flex;align-items:center;" +
            "justify-content:center;z-index:999;padding:15px;";

        const box = document.createElement("form");
        box.noValidate = true;
        box.style.cssText = "background:#fff;padding:20px;border-radius:8px;" +
            "max-width:440px;width:100%;display:grid;gap:8px;";

        const h3 = document.createElement("h3");
        h3.textContent = title;
        const area = document.createElement("textarea");
        area.rows = 4;
        area.value = oldText;
        area.placeholder = "Write feedback (3-300 characters)";
        const err = document.createElement("p");
        err.style.cssText = "color:#b12b2b;font-weight:bold;";
        const save = document.createElement("button");
        save.type = "submit";
        save.textContent = "Save Feedback";
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.textContent = "Cancel";
        cancel.addEventListener("click", function () { overlay.remove(); });

        [h3, area, err, save, cancel].forEach(function (n) { box.appendChild(n); });
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        box.addEventListener("submit", function (e) {
            e.preventDefault();
            const text = area.value.trim();
            if (text.length < 3) { err.textContent = "Feedback must be at least 3 characters."; return; }
            if (text.length > 300) { err.textContent = "Feedback must be 300 characters or less."; return; }
            onSave(text);
            overlay.remove();
        });
    }

    // ---------- Session helpers ----------
    function getLoggedTeacher() {
        if (sessionStorage.getItem("lmpTeacherLogin") !== "true") return null;
        const email = sessionStorage.getItem("lmpTeacherEmail");
        const t = getData("lmpTeachers", []).find(function (item) { return item.email === email; });
        if (!t || t.status === "Rejected") return null;
        return t;
    }

    function teacherLogout() {
        sessionStorage.removeItem("lmpTeacherLogin");
        sessionStorage.removeItem("lmpTeacherEmail");
        window.location.replace("teacher-login.html");
    }

    function myEmail() {
        return sessionStorage.getItem("lmpTeacherEmail");
    }

    // =====================================================
    // PAGE SETUP
    // =====================================================
    document.addEventListener("DOMContentLoaded", function () {
        const page = location.pathname.split("/").pop();
        const protectedPages = ["teacher-dashboard.html", "attendance.html",
            "exams.html", "results.html", "assignments.html",
            "teacher-students.html", "teacher-quiz.html"];

        if (protectedPages.indexOf(page) !== -1) {
            if (!getLoggedTeacher()) {
                teacherLogout();
                return;
            }
            addLogoutLink();
        }

        initTeacherLogin();
        initDashboard();
        initStudentsPage();
        initAttendancePage();
        initExamsPage();
        initResultsPage();
        initQuizPage();
        initAssignmentsPage();
    });

    function addLogoutLink() {
        const nav = document.querySelector("nav");
        if (!nav) return;
        nav.appendChild(document.createTextNode(" | "));
        const a = document.createElement("a");
        a.href = "#";
        a.textContent = "Logout";
        a.addEventListener("click", function (e) {
            e.preventDefault();
            teacherLogout();
        });
        nav.appendChild(a);
    }

    // =====================================================
    // TEACHER LOGIN + FORGOT / RESET PASSWORD
    // =====================================================
    function initTeacherLogin() {
        const section = document.querySelector(".teacher-login-section");
        if (!section) return;

        const form = section.querySelector("form");
        const emailInput = document.getElementById("teacherEmail");
        const passInput = document.getElementById("teacherPassword");
        const button = form.querySelector("button");
        const message = makeMessage(form);
        form.noValidate = true;

        function login() {
            const email = emailInput.value.trim().toLowerCase();
            const password = passInput.value;

            if (email === "") return showMessage(message, "Email is required.", false);
            if (!EMAIL_RE.test(email)) return showMessage(message, "Enter a valid email address.", false);
            if (password === "") return showMessage(message, "Password is required.", false);
            if (/\s/.test(password)) return showMessage(message, "Password cannot contain spaces.", false);
            if (password.length < 8) return showMessage(message, "Password must be at least 8 characters.", false);

            const teacher = getData("lmpTeachers", []).find(function (t) {
                return t.email === email && t.password === password;
            });
            if (!teacher) return showMessage(message, "Invalid email or password!", false);
            if (teacher.status === "Rejected") {
                return showMessage(message, "Your account was rejected. Please contact the Admin.", false);
            }
            if (teacher.status !== "Approved") {
                return showMessage(message, "Your account is waiting for Admin approval.", false);
            }

            sessionStorage.setItem("lmpTeacherLogin", "true");
            sessionStorage.setItem("lmpTeacherEmail", teacher.email);
            window.location.href = "teacher-dashboard.html";
        }

        button.addEventListener("click", login);
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            login();
        });

        // ----- Forgot password -----
        const linkWrap = document.createElement("p");
        const link = document.createElement("a");
        link.href = "#";
        link.textContent = "Forgot Password?";
        linkWrap.appendChild(link);
        message.parentNode.insertBefore(linkWrap, message.nextSibling);

        // Identity is checked with the registered email + mobile number
        const resetForm = createSmallForm("Reset Password", [
            { id: "resetEmail", label: "Registered Email", type: "email", placeholder: "Enter your email" },
            { id: "resetMobile", label: "Registered Mobile", type: "tel", placeholder: "01XXXXXXXXX" },
            { id: "resetNew", label: "New Password", type: "password", placeholder: PASSWORD_HINT },
            { id: "resetConfirm", label: "Confirm New Password", type: "password" }
        ], "Reset Password", function (v) {
            const email = v.resetEmail.trim().toLowerCase();
            const mobile = v.resetMobile.trim();

            if (!EMAIL_RE.test(email)) return { ok: false, text: "Enter a valid email address." };
            if (!MOBILE_RE.test(mobile)) return { ok: false, text: "Mobile must be 11 digits and start with 01." };

            const teachers = getData("lmpTeachers", []);
            const teacher = teachers.find(function (t) {
                return t.email === email && t.mobile === mobile;
            });
            if (!teacher) return { ok: false, text: "No account matches this email and mobile number." };

            const pErr = passwordError(v.resetNew);
            if (pErr) return { ok: false, text: pErr };
            if (v.resetNew !== v.resetConfirm) return { ok: false, text: "Passwords do not match." };
            if (v.resetNew === teacher.password) {
                return { ok: false, text: "New password must be different from the old one." };
            }

            teacher.password = v.resetNew;
            saveData("lmpTeachers", teachers);
            resetForm.hidden = true;
            showMessage(message, "Password reset successful. Please login with your new password.", true);
            return { ok: true, text: "" };
        });
        resetForm.hidden = true;
        linkWrap.parentNode.insertBefore(resetForm, linkWrap.nextSibling);

        link.addEventListener("click", function (e) {
            e.preventDefault();
            resetForm.hidden = !resetForm.hidden;
        });
    }

    // =====================================================
    // DASHBOARD (welcome, profile, my courses, change password)
    // =====================================================
    function initDashboard() {
        const main = document.querySelector(".teacher-dashboard");
        if (!main) return;
        const teacher = getLoggedTeacher();
        if (!teacher) return;

        const h2 = main.querySelector("h2");
        const welcome = document.createElement("p");
        welcome.id = "teacherWelcome";
        welcome.textContent = "Welcome, " + teacher.name + "!";
        welcome.style.fontWeight = "bold";
        h2.parentNode.insertBefore(welcome, h2.nextSibling);

        // Summary numbers (students come from the Student panel)
        const myCourseList = getMyCourses();
        const myTitles = myCourseList.map(function (c) { return norm(c.title); });
        const uniqueStudents = {};
        myCourseList.forEach(function (c) {
            studentsOfCourse(c.id).forEach(function (s) { uniqueStudents[s.email] = true; });
        });
        const myAttendance = getData("lmpAttendance", []).filter(function (r) {
            return r.teacherEmail === teacher.email;
        }).length;
        const myQuiz = getQuizResults().filter(function (r) {
            return myTitles.indexOf(norm(r.course)) !== -1;
        }).length;
        const stats = document.createElement("div");
        stats.className = "teacher-stats";
        renderStats(stats, [
            ["My Courses", myCourseList.length],
            ["My Students", Object.keys(uniqueStudents).length],
            ["Attendance Records", myAttendance],
            ["Quiz Attempts", myQuiz]
        ]);
        welcome.parentNode.insertBefore(stats, welcome.nextSibling);

        // Profile box
        const box = document.createElement("section");
        box.style.cssText = "margin-top:20px;padding:15px;border:1px solid #d6dee8;border-radius:8px;";
        const h3 = document.createElement("h3");
        h3.textContent = "My Profile";
        box.appendChild(h3);

        const myCourses = getMyCourses().map(function (c) { return c.title + " L" + c.level; });
        const rows = [
            ["Name", teacher.name], ["Mobile", teacher.mobile], ["Email", teacher.email],
            ["Expertise", teacher.expertise], ["Status", teacher.status],
            ["Assigned Courses", myCourses.length ? myCourses.join(", ") : "None yet (Admin will assign)"]
        ];
        rows.forEach(function (r) {
            const p = document.createElement("p");
            const s = document.createElement("strong");
            s.textContent = r[0] + ": ";
            p.appendChild(s);
            p.appendChild(document.createTextNode(r[1] || "-"));
            box.appendChild(p);
        });

        const changeForm = createSmallForm("Change Password", [
            { id: "currentPassword", label: "Current Password", type: "password" },
            { id: "newPassword", label: "New Password", type: "password", placeholder: PASSWORD_HINT },
            { id: "newConfirm", label: "Confirm New Password", type: "password" }
        ], "Update Password", function (v) {
            const teachers = getData("lmpTeachers", []);
            const me = teachers.find(function (t) { return t.email === teacher.email; });
            if (!me) return { ok: false, text: "Account not found." };
            if (v.currentPassword === "") return { ok: false, text: "Current password is required." };
            if (me.password !== v.currentPassword) return { ok: false, text: "Current password is incorrect." };
            const pErr = passwordError(v.newPassword);
            if (pErr) return { ok: false, text: pErr };
            if (v.newPassword !== v.newConfirm) return { ok: false, text: "Passwords do not match." };
            if (v.newPassword === me.password) {
                return { ok: false, text: "New password must be different from the current one." };
            }
            me.password = v.newPassword;
            saveData("lmpTeachers", teachers);
            return { ok: true, text: "Password updated successfully." };
        });
        changeForm.hidden = true;

        const changeBtn = document.createElement("button");
        changeBtn.type = "button";
        changeBtn.textContent = "Change Password";
        changeBtn.style.marginRight = "8px";
        changeBtn.addEventListener("click", function () { changeForm.hidden = !changeForm.hidden; });

        const logoutBtn = document.createElement("button");
        logoutBtn.type = "button";
        logoutBtn.textContent = "Logout";
        logoutBtn.addEventListener("click", teacherLogout);

        const btnWrap = document.createElement("p");
        btnWrap.appendChild(changeBtn);
        btnWrap.appendChild(logoutBtn);
        box.appendChild(btnWrap);
        box.appendChild(changeForm);
        main.appendChild(box);
    }

    // =====================================================
    // ATTENDANCE
    // =====================================================
    function initAttendancePage() {
        const form = document.getElementById("attendanceForm");
        if (!form) return;

        const courseSelect = document.getElementById("attendanceCourse");
        const dateInput = document.getElementById("attendanceDate");
        const table = form.querySelector(".attendance-table");
        const note = form.querySelector(".attendance-note");
        const saveBtn = form.querySelector("button");
        const main = document.querySelector(".attendance-page");
        form.noValidate = true;

        fillCourseSelect(courseSelect, "Select Course");
        dateInput.max = todayString();
        dateInput.value = todayString();

        const message = makeMessage(saveBtn);
        let students = [];

        function findRecord(courseId, date) {
            return getData("lmpAttendance", []).find(function (r) {
                return r.teacherEmail === myEmail() && r.course === courseId && r.date === date;
            });
        }

        // Draws one row per approved student of the selected course
        function renderStudents() {
            const tbody = buildTable(table, ["SL", "Student Name", "Present", "Absent"]);
            students = [];
            saveBtn.textContent = "Save Attendance";

            if (courseSelect.value === "") {
                addEmptyRow(tbody, 4, "Select a course to see its students.");
                note.textContent = "Select course and date, then mark each student.";
                return;
            }
            students = studentsOfCourse(courseSelect.value);
            if (students.length === 0) {
                addEmptyRow(tbody, 4, "No enrolled student in this course.");
                note.textContent = "Students appear here after they enroll in this course from the Student panel.";
                return;
            }

            const saved = findRecord(courseSelect.value, dateInput.value);
            if (saved) saveBtn.textContent = "Update Attendance";
            note.textContent = saved
                ? "Attendance already saved for this date. You can change it and update."
                : "Mark every student, then click Save Attendance.";

            students.forEach(function (s, i) {
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, s.name);
                ["present", "absent"].forEach(function (value) {
                    const td = row.insertCell();
                    const radio = document.createElement("input");
                    radio.type = "radio";
                    radio.name = "att_" + i;
                    radio.value = value;
                    if (saved) {
                        const old = saved.records.find(function (r) { return r.email === s.email; });
                        if (old && old.status === value) radio.checked = true;
                    }
                    td.appendChild(radio);
                });
            });
        }

        function saveAttendance() {
            const courseId = courseSelect.value;
            const date = dateInput.value;

            if (courseId === "") return showMessage(message, "Please select a course.", false);
            if (!isMyCourse(courseId)) return showMessage(message, "This course is not assigned to you.", false);
            if (date === "") return showMessage(message, "Please select a date.", false);
            if (!isValidDate(date)) return showMessage(message, "Enter a valid date.", false);
            if (date > todayString()) return showMessage(message, "Attendance cannot be taken for a future date.", false);
            if (students.length === 0) return showMessage(message, "There are no students to mark.", false);

            const records = [];
            for (let i = 0; i < students.length; i++) {
                const checked = form.querySelector('input[name="att_' + i + '"]:checked');
                if (!checked) {
                    return showMessage(message, "Please mark attendance for " + students[i].name + ".", false);
                }
                records.push({ email: students[i].email, name: students[i].name, status: checked.value });
            }

            const all = getData("lmpAttendance", []);
            const old = all.find(function (r) {
                return r.teacherEmail === myEmail() && r.course === courseId && r.date === date;
            });
            if (old) {
                old.records = records;
            } else {
                all.push({ id: newId(), teacherEmail: myEmail(), course: courseId, date: date, records: records });
            }
            saveData("lmpAttendance", all);

            showMessage(message, old ? "Attendance updated successfully." : "Attendance saved successfully.", true);
            renderStudents();
            renderHistory();
        }

        // ----- History table (built with DOM) -----
        const historyTitle = document.createElement("h2");
        historyTitle.textContent = "Attendance History";
        const wrap = document.createElement("div");
        wrap.className = "attendance-table-wrap";
        const historyTable = document.createElement("table");
        historyTable.className = "attendance-table";
        wrap.appendChild(historyTable);
        main.appendChild(historyTitle);
        main.appendChild(wrap);

        function renderHistory() {
            const list = getData("lmpAttendance", []).filter(function (r) {
                return r.teacherEmail === myEmail();
            }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });

            const tbody = buildTable(historyTable, ["SL", "Date", "Course", "Present", "Absent", "Action"]);
            if (list.length === 0) return addEmptyRow(tbody, 6, "No attendance saved yet.");

            list.forEach(function (r, i) {
                const present = r.records.filter(function (x) { return x.status === "present"; }).length;
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, r.date);
                addCell(row, getCourseTitle(r.course));
                addCell(row, present);
                addCell(row, r.records.length - present);
                const actions = row.insertCell();
                addButton(actions, "Edit", function () {
                    courseSelect.value = r.course;
                    dateInput.value = r.date;
                    renderStudents();
                    form.scrollIntoView({ behavior: "smooth" });
                });
                addButton(actions, "Delete", function () {
                    if (!confirm("Delete this attendance record?")) return;
                    const rest = getData("lmpAttendance", []).filter(function (x) { return x.id !== r.id; });
                    saveData("lmpAttendance", rest);
                    renderStudents();
                    renderHistory();
                    showMessage(message, "Attendance record deleted.", true);
                });
            });
        }

        courseSelect.addEventListener("change", function () { message.textContent = ""; renderStudents(); });
        dateInput.addEventListener("change", function () { message.textContent = ""; renderStudents(); });
        saveBtn.addEventListener("click", saveAttendance);
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            saveAttendance();
        });

        renderStudents();
        renderHistory();
    }

    // =====================================================
    // EXAMS  (Add / Edit / Update / Delete)
    // =====================================================
    function initExamsPage() {
        const form = document.getElementById("examForm");
        if (!form) return;

        const nameInput = document.getElementById("examName");
        const courseSelect = document.getElementById("examCourse");
        const subjectInput = document.getElementById("examSubject");
        const dateInput = document.getElementById("examDate");
        const timeInput = document.getElementById("examTime");
        const marksInput = document.getElementById("totalMarks");
        const saveBtn = form.querySelector("button");
        const table = document.querySelector(".exam-table");
        const note = document.querySelector(".exam-note");
        form.noValidate = true;

        fillCourseSelect(courseSelect, "Select Course");
        saveBtn.textContent = "Save Exam";

        const heading = table.closest("section").querySelector("h2");
        if (heading) heading.textContent = "Exam Schedule";

        const message = makeMessage(saveBtn);
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = "Cancel Edit";
        cancelBtn.hidden = true;
        form.appendChild(cancelBtn);

        let editId = null;

        function resetForm() {
            form.reset();
            editId = null;
            saveBtn.textContent = "Save Exam";
            cancelBtn.hidden = true;
        }

        function saveExam() {
            const exam = {
                name: nameInput.value.trim(),
                course: courseSelect.value,
                subject: subjectInput.value.trim(),
                date: dateInput.value,
                time: timeInput.value,
                marks: marksInput.value.trim()
            };
            const exams = getData("lmpExams", []);
            const oldExam = editId ? exams.find(function (e) { return e.id === editId; }) : null;

            if (exam.name === "") return showMessage(message, "Exam name is required.", false);
            if (!TEXT_RE.test(exam.name)) return showMessage(message, "Exam name must be 3-80 characters (letters, numbers and . , ' & ( ) - only).", false);
            if (exam.course === "") return showMessage(message, "Please select a course.", false);
            if (!isMyCourse(exam.course)) return showMessage(message, "This course is not assigned to you.", false);
            if (exam.subject === "") return showMessage(message, "Subject / topic is required.", false);
            if (!TEXT_RE.test(exam.subject)) return showMessage(message, "Subject must be 3-80 characters (letters, numbers and . , ' & ( ) - only).", false);
            if (exam.date === "") return showMessage(message, "Exam date is required.", false);
            if (!isValidDate(exam.date)) return showMessage(message, "Enter a valid exam date.", false);
            if ((!oldExam || oldExam.date !== exam.date) && exam.date < todayString()) {
                return showMessage(message, "Exam date cannot be in the past.", false);
            }
            if (exam.time === "") return showMessage(message, "Exam time is required.", false);
            if (exam.marks === "") return showMessage(message, "Total marks is required.", false);
            if (!/^[0-9]+$/.test(exam.marks) || Number(exam.marks) < 1 || Number(exam.marks) > 1000) {
                return showMessage(message, "Total marks must be a whole number from 1 to 1000.", false);
            }
            exam.marks = Number(exam.marks);

            const duplicate = exams.some(function (e) {
                return e.id !== editId && e.teacherEmail === myEmail() && e.course === exam.course &&
                    e.date === exam.date && e.name.toLowerCase() === exam.name.toLowerCase();
            });
            if (duplicate) return showMessage(message, "This exam is already scheduled for that course and date.", false);

            if (oldExam) {
                oldExam.name = exam.name;
                oldExam.course = exam.course;
                oldExam.subject = exam.subject;
                oldExam.date = exam.date;
                oldExam.time = exam.time;
                oldExam.marks = exam.marks;
                showMessage(message, "Exam updated successfully.", true);
            } else {
                exam.id = newId();
                exam.teacherEmail = myEmail();
                exams.push(exam);
                showMessage(message, "Exam saved successfully.", true);
            }
            saveData("lmpExams", exams);
            resetForm();
            render();
        }

        function editExam(exam) {
            editId = exam.id;
            nameInput.value = exam.name;
            courseSelect.value = exam.course;
            subjectInput.value = exam.subject;
            dateInput.value = exam.date;
            timeInput.value = exam.time;
            marksInput.value = exam.marks;
            saveBtn.textContent = "Update Exam";
            cancelBtn.hidden = false;
            message.textContent = "";
            form.scrollIntoView({ behavior: "smooth" });
        }

        function deleteExam(exam) {
            if (!confirm("Delete this exam?")) return;
            const rest = getData("lmpExams", []).filter(function (e) { return e.id !== exam.id; });
            saveData("lmpExams", rest);
            if (editId === exam.id) resetForm();
            render();
            showMessage(message, "Exam deleted.", true);
        }

        function render() {
            const exams = getData("lmpExams", []).filter(function (e) {
                return e.teacherEmail === myEmail();
            }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });

            const tbody = buildTable(table, ["Exam", "Course", "Subject", "Date", "Time", "Marks", "Action"]);
            if (exams.length === 0) {
                addEmptyRow(tbody, 7, "No exam scheduled yet.");
            }
            exams.forEach(function (e) {
                const row = tbody.insertRow();
                addCell(row, e.name);
                addCell(row, getCourseTitle(e.course));
                addCell(row, e.subject);
                addCell(row, e.date);
                addCell(row, formatTime(e.time));
                addCell(row, e.marks);
                const actions = row.insertCell();
                addButton(actions, "Edit", function () { editExam(e); });
                addButton(actions, "Delete", function () { deleteExam(e); });
            });
            if (note) note.textContent = "Total exams: " + exams.length;
        }

        saveBtn.addEventListener("click", saveExam);
        cancelBtn.addEventListener("click", function () { resetForm(); message.textContent = ""; });
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            saveExam();
        });

        render();
    }

    // =====================================================
    // RESULTS  (Add / Edit / Delete / Publish)
    // Exam list comes from the teacher's own exams, student list from
    // the students who enrolled in the chosen course (Student panel).
    // =====================================================
    function initResultsPage() {
        const form = document.querySelector(".result-form");
        if (!form) return;

        const courseSelect = document.getElementById("resultCourse");
        const examSelect = document.getElementById("resultExam");
        const marksInput = document.getElementById("obtainedMarks");
        const saveBtn = form.querySelector("button");
        const table = document.querySelector(".result-table");
        const publishBtn = document.querySelector(".result-publish");
        const note = document.querySelector(".result-note");
        form.noValidate = true;

        // Student: a select filled from the enrolled students of the course
        const oldInput = document.getElementById("studentId");
        const studentSelect = document.createElement("select");
        studentSelect.id = "studentId";
        studentSelect.name = "studentId";
        oldInput.parentNode.replaceChild(studentSelect, oldInput);
        const studentLabel = form.querySelector('label[for="studentId"]');
        if (studentLabel) studentLabel.textContent = "Student";

        const marksHint = document.createElement("small");
        marksHint.style.color = "#555";
        marksInput.parentNode.appendChild(marksHint);

        fillCourseSelect(courseSelect, "Select Course");
        saveBtn.textContent = "Save Result";

        const message = makeMessage(saveBtn);
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = "Cancel Edit";
        cancelBtn.hidden = true;
        form.appendChild(cancelBtn);

        let editId = null;

        function myExams(courseId) {
            return getData("lmpExams", []).filter(function (e) {
                return e.teacherEmail === myEmail() && e.course === courseId;
            }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
        }

        function examById(id) {
            return getData("lmpExams", []).find(function (e) { return e.id === id; });
        }

        function fillStudents(selectedEmail) {
            studentSelect.innerHTML = "";
            const first = document.createElement("option");
            first.value = "";
            first.textContent = courseSelect.value === "" ? "Select a course first" : "Select Student";
            studentSelect.appendChild(first);
            if (courseSelect.value === "") return;

            studentsOfCourse(courseSelect.value).forEach(function (s) {
                const op = document.createElement("option");
                op.value = s.email;
                op.textContent = s.name + " (" + s.email + ")";
                studentSelect.appendChild(op);
            });
            if (studentSelect.options.length === 1) first.textContent = "No enrolled student in this course";
            if (selectedEmail) studentSelect.value = selectedEmail;
        }

        function fillExams(selectedId) {
            examSelect.innerHTML = "";
            const first = document.createElement("option");
            first.value = "";
            first.textContent = courseSelect.value === "" ? "Select a course first" : "Select Exam";
            examSelect.appendChild(first);
            if (courseSelect.value === "") return;

            myExams(courseSelect.value).forEach(function (e) {
                const op = document.createElement("option");
                op.value = e.id;
                op.textContent = e.name + " - " + e.subject + " (" + e.marks + " marks)";
                examSelect.appendChild(op);
            });
            if (examSelect.options.length === 1) first.textContent = "No exam for this course (create one in Exams)";
            if (selectedId) examSelect.value = selectedId;
        }

        function updateHint() {
            const exam = examById(examSelect.value);
            if (exam) {
                marksInput.max = exam.marks;
                marksHint.textContent = "Out of " + exam.marks + " marks";
            } else {
                marksInput.removeAttribute("max");
                marksHint.textContent = "Select an exam to see its total marks.";
            }
        }

        function resetForm() {
            form.reset();
            editId = null;
            fillStudents();
            fillExams();
            updateHint();
            saveBtn.textContent = "Save Result";
            cancelBtn.hidden = true;
        }

        function saveResult() {
            const courseId = courseSelect.value;
            const email = studentSelect.value;
            const marksText = marksInput.value.trim();

            if (courseId === "") return showMessage(message, "Please select a course.", false);
            if (!isMyCourse(courseId)) return showMessage(message, "This course is not assigned to you.", false);
            const exam = examById(examSelect.value);
            if (!exam || exam.course !== courseId) return showMessage(message, "Please select an exam.", false);
            if (email === "") return showMessage(message, "Please select a student.", false);
            if (marksText === "") return showMessage(message, "Obtained marks is required.", false);
            if (!/^[0-9]{1,4}$/.test(marksText) || Number(marksText) > exam.marks) {
                return showMessage(message, "Marks must be a whole number from 0 to " + exam.marks + ".", false);
            }
            const marks = Number(marksText);
            const student = studentsOfCourse(courseId).find(function (s) { return s.email === email; });
            if (!student) return showMessage(message, "This student is not enrolled in the course.", false);

            const results = getData("lmpResults", []);
            const duplicate = results.some(function (r) {
                return r.id !== editId && r.teacherEmail === myEmail() && r.examId === exam.id &&
                    r.studentEmail === email;
            });
            if (duplicate) return showMessage(message, "A result for this student and exam already exists. Use Edit.", false);

            const grade = gradeOf(pctOf(marks, exam.marks));
            const old = editId ? results.find(function (r) { return r.id === editId; }) : null;
            if (old) {
                old.course = courseId;
                old.examId = exam.id;
                old.examName = exam.name;
                old.examTotal = exam.marks;
                old.studentEmail = email;
                old.studentName = student.name;
                old.marks = marks;
                old.grade = grade;
                showMessage(message, "Result updated successfully.", true);
            } else {
                results.push({
                    id: newId(), teacherEmail: myEmail(), course: courseId,
                    examId: exam.id, examName: exam.name, examTotal: exam.marks,
                    studentEmail: email, studentName: student.name, marks: marks,
                    grade: grade, status: "Draft"
                });
                showMessage(message, "Result saved successfully.", true);
            }
            saveData("lmpResults", results);
            resetForm();
            render();
        }

        function editResult(r) {
            editId = r.id;
            courseSelect.value = r.course;
            fillStudents(r.studentEmail);
            fillExams(r.examId);
            updateHint();
            marksInput.value = r.marks;
            saveBtn.textContent = "Update Result";
            cancelBtn.hidden = false;
            message.textContent = "";
            form.scrollIntoView({ behavior: "smooth" });
        }

        function deleteResult(r) {
            if (!confirm("Delete this result?")) return;
            const rest = getData("lmpResults", []).filter(function (x) { return x.id !== r.id; });
            saveData("lmpResults", rest);
            if (editId === r.id) resetForm();
            render();
            showMessage(message, "Result deleted.", true);
        }

        function publishAll() {
            const results = getData("lmpResults", []);
            const drafts = results.filter(function (r) {
                return r.teacherEmail === myEmail() && r.status === "Draft";
            });
            if (drafts.length === 0) {
                return showMessage(message, "There are no draft results to publish.", false);
            }
            if (!confirm("Publish " + drafts.length + " result(s)?")) return;
            drafts.forEach(function (r) { r.status = "Published"; });
            saveData("lmpResults", results);
            render();
            showMessage(message, drafts.length + " result(s) published.", true);
        }

        function render() {
            const list = getData("lmpResults", []).filter(function (r) {
                return r.teacherEmail === myEmail();
            });
            const tbody = buildTable(table,
                ["SL", "Student Email", "Name", "Course", "Exam", "Marks", "Grade", "Status", "Action"]);
            if (list.length === 0) addEmptyRow(tbody, 9, "No result saved yet.");

            list.forEach(function (r, i) {
                // Use the live exam when it still exists (name / total marks may have been edited)
                const exam = examById(r.examId);
                const total = exam ? exam.marks : (r.examTotal || 100);
                const examName = exam ? exam.name :
                    (r.examName || (r.exam === "final" ? "Final" : r.exam === "midterm" ? "Midterm" : "-"));
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, r.studentEmail);
                addCell(row, r.studentName);
                addCell(row, getCourseTitle(r.course));
                addCell(row, examName);
                addCell(row, r.marks + " / " + total);
                addCell(row, gradeOf(pctOf(r.marks, total)));
                addCell(row, r.status);
                const actions = row.insertCell();
                addButton(actions, "Edit", function () { editResult(r); });
                addButton(actions, "Delete", function () { deleteResult(r); });
            });
            if (note) note.textContent = "Save results as Draft, then click Publish Results to publish them.";
        }

        publishBtn.textContent = "Publish Results";
        saveBtn.addEventListener("click", saveResult);
        publishBtn.addEventListener("click", publishAll);
        cancelBtn.addEventListener("click", function () { resetForm(); message.textContent = ""; });
        courseSelect.addEventListener("change", function () { fillStudents(); fillExams(); updateHint(); });
        examSelect.addEventListener("change", updateHint);
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            saveResult();
        });

        fillStudents();
        fillExams();
        updateHint();
        render();
    }

    // =====================================================
    // ASSIGNMENTS  (Create / Edit / Publish / Delete + feedback)
    // =====================================================
    function initAssignmentsPage() {
        const form = document.querySelector(".assignment-form");
        if (!form) return;

        const titleInput = document.getElementById("assignmentTitle");
        const courseSelect = document.getElementById("assignmentCourse");
        const descInput = document.getElementById("assignmentDescription");
        const deadlineInput = document.getElementById("assignmentDeadline");
        const fileInput = document.getElementById("assignmentFile");
        const saveBtn = form.querySelector("button");
        const tables = document.querySelectorAll(".assignment-table");
        const listTable = tables[0];
        const submissionTable = tables[1];
        form.noValidate = true;

        fillCourseSelect(courseSelect, "Select your Course");
        saveBtn.textContent = "Create Assignment";

        // Status select added with DOM methods
        const statusSelect = document.createElement("select");
        statusSelect.id = "assignmentStatus";
        ["Draft", "Published"].forEach(function (s) {
            const op = document.createElement("option");
            op.value = s;
            op.textContent = s;
            statusSelect.appendChild(op);
        });
        insertField(form, saveBtn, "Status", statusSelect);

        const message = makeMessage(saveBtn);
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = "Cancel Edit";
        cancelBtn.hidden = true;
        form.appendChild(cancelBtn);

        const allowedFiles = ["pdf", "doc", "docx", "txt", "zip", "jpg", "jpeg", "png"];
        let editId = null;

        function resetForm() {
            form.reset();
            editId = null;
            saveBtn.textContent = "Create Assignment";
            cancelBtn.hidden = true;
        }

        function saveAssignment() {
            const item = {
                title: titleInput.value.trim(),
                course: courseSelect.value,
                description: descInput.value.trim(),
                deadline: deadlineInput.value,
                status: statusSelect.value
            };
            const file = fileInput.files[0];
            const list = getData("lmpHomework", []);
            const old = editId ? list.find(function (a) { return a.id === editId; }) : null;

            if (item.title === "") return showMessage(message, "Assignment title is required.", false);
            if (!TEXT_RE.test(item.title)) return showMessage(message, "Title must be 3-80 characters (letters, numbers and . , ' & ( ) - only).", false);
            if (item.course === "") return showMessage(message, "Please select a course.", false);
            if (!isMyCourse(item.course)) return showMessage(message, "This course is not assigned to you.", false);
            if (item.description === "") return showMessage(message, "Instructions are required.", false);
            if (item.description.length < 10) return showMessage(message, "Instructions must be at least 10 characters.", false);
            if (item.description.length > 500) return showMessage(message, "Instructions must be 500 characters or less.", false);
            if (item.deadline === "") return showMessage(message, "Submission deadline is required.", false);
            if (!isValidDate(item.deadline)) return showMessage(message, "Enter a valid deadline date.", false);
            if ((!old || old.deadline !== item.deadline) && item.deadline < todayString()) {
                return showMessage(message, "Deadline cannot be in the past.", false);
            }
            if (item.status !== "Draft" && item.status !== "Published") {
                return showMessage(message, "Select a valid status.", false);
            }
            if (file) {
                const ext = file.name.split(".").pop().toLowerCase();
                if (allowedFiles.indexOf(ext) === -1) {
                    return showMessage(message, "Attachment must be: " + allowedFiles.join(", ") + ".", false);
                }
                if (file.size > 2 * 1024 * 1024) {
                    return showMessage(message, "Attachment must be 2 MB or smaller.", false);
                }
            }

            const duplicate = list.some(function (a) {
                return a.id !== editId && a.teacherEmail === myEmail() && a.course === item.course &&
                    a.title.toLowerCase() === item.title.toLowerCase();
            });
            if (duplicate) return showMessage(message, "An assignment with this title already exists in this course.", false);

            // Only the file name is kept (browser storage cannot hold real files)
            if (old) {
                old.title = item.title;
                old.course = item.course;
                old.description = item.description;
                old.deadline = item.deadline;
                old.status = item.status;
                if (file) old.fileName = file.name;
                showMessage(message, "Assignment updated successfully.", true);
            } else {
                item.id = newId();
                item.teacherEmail = myEmail();
                item.fileName = file ? file.name : "";
                list.push(item);
                showMessage(message, "Assignment created successfully.", true);
            }
            saveData("lmpHomework", list);
            resetForm();
            render();
        }

        function editAssignment(a) {
            editId = a.id;
            titleInput.value = a.title;
            courseSelect.value = a.course;
            descInput.value = a.description;
            deadlineInput.value = a.deadline;
            statusSelect.value = a.status;
            fileInput.value = "";
            saveBtn.textContent = "Update Assignment";
            cancelBtn.hidden = false;
            message.textContent = "";
            form.scrollIntoView({ behavior: "smooth" });
        }

        function toggleStatus(a) {
            const list = getData("lmpHomework", []);
            const item = list.find(function (x) { return x.id === a.id; });
            item.status = item.status === "Published" ? "Draft" : "Published";
            saveData("lmpHomework", list);
            render();
            showMessage(message, "Assignment is now " + item.status + ".", true);
        }

        function deleteAssignment(a) {
            if (!confirm("Delete this assignment and its submissions?")) return;
            saveData("lmpHomework", getData("lmpHomework", []).filter(function (x) { return x.id !== a.id; }));
            saveData("lmpSubmissions", getData("lmpSubmissions", []).filter(function (s) {
                return s.assignmentId !== a.id;
            }));
            if (editId === a.id) resetForm();
            render();
            showMessage(message, "Assignment deleted.", true);
        }

        function giveFeedback(sub) {
            openFeedbackModal("Feedback for " + sub.studentName, sub.feedback || "", function (text) {
                const subs = getData("lmpSubmissions", []);
                const item = subs.find(function (s) { return s.id === sub.id; });
                item.feedback = text;
                saveData("lmpSubmissions", subs);
                render();
                showMessage(message, "Feedback saved.", true);
            });
        }

        function render() {
            const mine = getData("lmpHomework", []).filter(function (a) {
                return a.teacherEmail === myEmail();
            });

            const tbody = buildTable(listTable,
                ["Sl", "Title", "Course", "Deadline", "Attachment", "Status", "Action"]);
            if (mine.length === 0) addEmptyRow(tbody, 7, "No assignment created yet.");
            mine.forEach(function (a, i) {
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, a.title);
                addCell(row, getCourseTitle(a.course));
                addCell(row, a.deadline);
                addCell(row, a.fileName || "-");
                addCell(row, a.status);
                const actions = row.insertCell();
                addButton(actions, "Edit", function () { editAssignment(a); });
                addButton(actions, a.status === "Published" ? "Unpublish" : "Publish", function () { toggleStatus(a); });
                addButton(actions, "Delete", function () { deleteAssignment(a); });
            });

            // Submissions made by students for this teacher's assignments
            const myIds = mine.map(function (a) { return a.id; });
            const subs = getData("lmpSubmissions", []).filter(function (s) {
                return myIds.indexOf(s.assignmentId) !== -1;
            });
            const sbody = buildTable(submissionTable,
                ["Student", "Assignment", "Course", "Submitted", "Feedback", "Action"]);
            if (subs.length === 0) addEmptyRow(sbody, 6, "No student submission yet.");
            subs.forEach(function (s) {
                const a = mine.find(function (x) { return x.id === s.assignmentId; });
                const row = sbody.insertRow();
                addCell(row, s.studentName);
                addCell(row, a.title);
                addCell(row, getCourseTitle(a.course));
                addCell(row, s.submitted ? "Yes" : "No");
                addCell(row, s.feedback || "Pending");
                const actions = row.insertCell();
                addButton(actions, s.feedback ? "Edit Feedback" : "Give Feedback", function () { giveFeedback(s); });
            });
        }

        saveBtn.addEventListener("click", saveAssignment);
        cancelBtn.addEventListener("click", function () { resetForm(); message.textContent = ""; });
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            saveAssignment();
        });

        render();
    }

    // =====================================================
    // MY STUDENTS  (students who enrolled in this teacher's courses)
    // =====================================================
    function initStudentsPage() {
        const table = document.querySelector(".student-table");
        if (!table) return;

        const courseSelect = document.getElementById("studentCourse");
        const searchInput = document.getElementById("studentSearch");
        const note = document.querySelector(".student-note");
        const detail = document.getElementById("studentDetail");

        fillCourseSelect(courseSelect, "All My Courses");

        // One row per student; "courses" lists the teacher's courses the student joined
        function collect() {
            const mine = getMyCourses();
            const chosen = courseSelect.value === "" ? mine : mine.filter(function (c) {
                return c.id === courseSelect.value;
            });
            const map = {};
            const list = [];
            chosen.forEach(function (c) {
                studentsOfCourse(c.id).forEach(function (s) {
                    if (!map[s.email]) {
                        map[s.email] = Object.assign({}, s, { courses: [] });
                        list.push(map[s.email]);
                    }
                    map[s.email].courses.push({
                        id: c.id, title: c.title, label: c.title + " L" + c.level, enrolledOn: s.enrolledOn
                    });
                });
            });
            return list.sort(function (a, b) { return a.name.localeCompare(b.name); });
        }

        function courseIds(s) { return s.courses.map(function (c) { return c.id; }); }
        function courseTitles(s) { return s.courses.map(function (c) { return norm(c.title); }); }

        function quizAverage(attempts) {
            if (attempts.length === 0) return null;
            let sum = 0;
            attempts.forEach(function (r) { sum += pctOf(r.score, r.total); });
            return Math.round(sum / attempts.length);
        }

        function line(parent, label, value) {
            const p = document.createElement("p");
            const b = document.createElement("strong");
            b.textContent = label + ": ";
            p.appendChild(b);
            p.appendChild(document.createTextNode(value || "-"));
            parent.appendChild(p);
        }

        function showDetail(s) {
            detail.innerHTML = "";
            detail.hidden = false;

            const h3 = document.createElement("h3");
            h3.textContent = "Student Details";
            detail.appendChild(h3);
            line(detail, "Name", s.name);
            line(detail, "Email", s.email);
            line(detail, "Mobile", s.mobile);
            line(detail, "Date of Birth", s.dob);
            line(detail, "Gender", s.gender);
            line(detail, "Department", s.department);

            s.courses.forEach(function (c) {
                const att = attendanceStats(s.email, [c.id]);
                const attempts = quizAttemptsFor(s, [norm(c.title)]);
                const p = document.createElement("p");
                const b = document.createElement("strong");
                b.textContent = c.label + ": ";
                p.appendChild(b);
                let text = "enrolled on " + (c.enrolledOn || "-") + " | attendance " +
                    (att.total ? att.pct + "% (" + att.present + "/" + att.total + " days)" : "not taken yet");
                if (attempts.length) {
                    text += " | quiz " + attempts.map(function (r) {
                        return r.score + "/" + r.total + " on " + r.date;
                    }).join(", ");
                } else {
                    text += " | no quiz attempt";
                }
                p.appendChild(document.createTextNode(text));
                detail.appendChild(p);
            });

            const close = document.createElement("button");
            close.type = "button";
            close.textContent = "Close";
            close.addEventListener("click", function () { detail.hidden = true; });
            detail.appendChild(close);
            detail.scrollIntoView({ behavior: "smooth" });
        }

        function render() {
            const q = norm(searchInput.value);
            const list = collect().filter(function (s) {
                return q === "" || norm(s.name).indexOf(q) !== -1 || s.email.indexOf(q) !== -1 ||
                    norm(s.mobile).indexOf(q) !== -1;
            });

            const tbody = buildTable(table,
                ["SL", "Name", "Email", "Mobile", "Department", "Course", "Attendance", "Quiz Avg", "Action"]);
            if (list.length === 0) {
                addEmptyRow(tbody, 9, getMyCourses().length === 0
                    ? "No course is assigned to you yet."
                    : "No enrolled student found.");
            }
            list.forEach(function (s, i) {
                const att = attendanceStats(s.email, courseIds(s));
                const attempts = quizAttemptsFor(s, courseTitles(s));
                const avg = quizAverage(attempts);
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, s.name);
                addCell(row, s.email);
                addCell(row, s.mobile || "-");
                addCell(row, s.department || "-");
                addCell(row, s.courses.map(function (c) { return c.label; }).join(", "));
                addCell(row, att.total ? att.pct + "% (" + att.present + "/" + att.total + ")" : "-");
                addCell(row, avg === null ? "-" : avg + "% (" + attempts.length + ")");
                const actions = row.insertCell();
                addButton(actions, "View", function () { showDetail(s); });
            });
            note.textContent = "Total students: " + list.length;
        }

        courseSelect.addEventListener("change", function () { detail.hidden = true; render(); });
        searchInput.addEventListener("input", render);
        render();
    }

    // =====================================================
    // QUIZ RESULTS  (read-only: quizzes are taken in the Student panel)
    // =====================================================
    function initQuizPage() {
        const table = document.querySelector(".quiz-table");
        if (!table) return;

        const courseSelect = document.getElementById("quizCourseFilter");
        const stats = document.getElementById("quizStats");
        const missingList = document.getElementById("quizMissingList");
        const note = document.querySelector(".quiz-note");

        fillCourseSelect(courseSelect, "All My Courses");

        function render() {
            const mine = getMyCourses();
            const chosen = courseSelect.value === "" ? mine : mine.filter(function (c) {
                return c.id === courseSelect.value;
            });

            const rows = [];
            const missing = [];
            let enrolled = 0;
            chosen.forEach(function (c) {
                const attempts = getQuizResults().filter(function (r) {
                    return norm(r.course) === norm(c.title);
                });
                studentsOfCourse(c.id).forEach(function (s) {
                    enrolled++;
                    const own = attempts.filter(function (r) { return sameStudent(r, s); });
                    if (own.length === 0) missing.push({ student: s, course: c });
                    own.forEach(function (r) { rows.push({ student: s, course: c, result: r }); });
                });
            });
            rows.sort(function (a, b) {
                return a.result.date < b.result.date ? 1 : a.result.date > b.result.date ? -1 : 0;
            });

            let sum = 0;
            let passed = 0;
            rows.forEach(function (x) {
                const p = pctOf(x.result.score, x.result.total);
                sum += p;
                if (p >= 50) passed++;
            });
            renderStats(stats, [
                ["Enrolled Students", enrolled],
                ["Quiz Attempts", rows.length],
                ["Average Score", rows.length ? Math.round(sum / rows.length) + "%" : "-"],
                ["Pass Rate", rows.length ? Math.round(passed / rows.length * 100) + "%" : "-"]
            ]);

            const tbody = buildTable(table,
                ["SL", "Student", "Email", "Course", "Score", "Percentage", "Result", "Date"]);
            if (rows.length === 0) {
                addEmptyRow(tbody, 8, mine.length === 0
                    ? "No course is assigned to you yet."
                    : "No quiz attempt yet.");
            }
            rows.forEach(function (x, i) {
                const p = pctOf(x.result.score, x.result.total);
                const row = tbody.insertRow();
                addCell(row, i + 1);
                addCell(row, x.student.name);
                addCell(row, x.student.email);
                addCell(row, x.course.title + " L" + x.course.level);
                addCell(row, x.result.score + " / " + x.result.total);
                addCell(row, p + "%");
                addCell(row, p >= 50 ? "Pass" : "Fail");
                addCell(row, x.result.date);
            });

            missingList.innerHTML = "";
            if (missing.length === 0) {
                const li = document.createElement("li");
                li.textContent = enrolled === 0 ? "No enrolled student yet." : "Every enrolled student has attempted the quiz.";
                missingList.appendChild(li);
            }
            missing.forEach(function (m) {
                const li = document.createElement("li");
                li.textContent = m.student.name + " (" + m.student.email + ") - " + m.course.title;
                missingList.appendChild(li);
            });
            note.textContent = "Quiz questions are set in the Student panel. Pass mark is 50%.";
        }

        courseSelect.addEventListener("change", render);
        render();
    }

})();
