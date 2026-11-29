// =====================================================
// student.js  -  IIST LMP  (Student role)
// Storage keys: lmpStudents, lmpCourses
// Session keys: lmpStudentLogin, lmpStudentEmail
// =====================================================

// ---------- Validation rules ----------
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{2,49}$/;
const MOBILE_RE = /^01[0-9]{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function passwordError(pw) {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
        return "Password must contain at least one letter and one number.";
    }
    return "";
}

// ---------- Storage helpers ----------
function getData(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value || fallback;
    } catch (e) {
        return fallback;
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// Courses that exist even if the admin has never opened the course page
const DEFAULT_COURSES = [
    { id: "wd-l3", title: "Web Development", level: "3", status: "Active" },
    { id: "dm-l3", title: "Digital Marketing", level: "3", status: "Active" },
    { id: "gd-l3", title: "Graphic Design", level: "3", status: "Active" }
];

function getCourses() {
    return getData("lmpCourses", DEFAULT_COURSES);
}

function findCourse(id) {
    return getCourses().find(function (c) { return c.id === id; });
}

function getCourseTitle(id) {
    const c = findCourse(id);
    return c ? c.title + " - Level " + c.level : (id || "-");
}

// ---------- DOM helpers ----------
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

// Builds a small form with labeled inputs + a message line.
// fields = [{id, label, type, placeholder}]
// onSubmit(values) must return {ok: true/false, text: "..."}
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
        if (result.ok) {
            form.reset();
        }
    });
    return form;
}

function isStudentLoggedIn() {
    return sessionStorage.getItem("lmpStudentLogin") === "true";
}

function getLoggedStudent() {
    const email = sessionStorage.getItem("lmpStudentEmail");
    return getData("lmpStudents", []).find(function (s) { return s.email === email; });
}

function studentLogout() {
    sessionStorage.removeItem("lmpStudentLogin");
    sessionStorage.removeItem("lmpStudentEmail");
    window.location.replace("student-login.html");
}

// =====================================================
// PAGE SETUP
// =====================================================
document.addEventListener("DOMContentLoaded", function () {
    const page = location.pathname.split("/").pop();
    const protectedPages = ["student-profile.html", "enrollment.html"];

    if (protectedPages.indexOf(page) !== -1) {
        if (!isStudentLoggedIn() || !getLoggedStudent()) {
            sessionStorage.removeItem("lmpStudentLogin");
            sessionStorage.removeItem("lmpStudentEmail");
            window.location.replace("student-login.html");
            return;
        }
    }

    addLogoutLink();
    initRegistration();
    initStudentLogin();
    initStudentProfile();
});

// Adds a Logout link to the navbar while a student is logged in
function addLogoutLink() {
    if (!isStudentLoggedIn()) return;
    const nav = document.querySelector("nav");
    if (!nav) return;
    nav.appendChild(document.createTextNode(" | "));
    const a = document.createElement("a");
    a.href = "#";
    a.textContent = "Logout";
    a.addEventListener("click", function (e) {
        e.preventDefault();
        studentLogout();
    });
    nav.appendChild(a);
}

// =====================================================
// STUDENT REGISTRATION
// =====================================================
function initRegistration() {
    const form = document.getElementById("registrationForm");
    if (!form) return;

    const courseInput = document.getElementById("selectedCourse");
    const message = document.getElementById("registrationMessage");
    form.noValidate = true; // we show our own messages

    // Fill the selected course from ?course=wd-l3
    const courseId = new URLSearchParams(window.location.search).get("course");
    const course = courseId ? findCourse(courseId) : null;
    if (course && course.status !== "Inactive") {
        courseInput.value = course.title + " - Level " + course.level;
        courseInput.dataset.courseId = course.id;
    }

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const name = document.getElementById("studentName").value.trim();
        const mobile = document.getElementById("studentMobile").value.trim();
        const email = document.getElementById("studentEmail").value.trim().toLowerCase();
        const password = document.getElementById("studentPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const selectedCourse = courseInput.dataset.courseId || "";

        if (selectedCourse === "") {
            return showMessage(message, "Please choose a course from the Course Details page first.", false);
        }
        if (name === "") return showMessage(message, "Full name is required.", false);
        if (!NAME_RE.test(name)) {
            return showMessage(message, "Name must be 3-50 characters (letters, spaces, . ' - only).", false);
        }
        if (mobile === "") return showMessage(message, "Mobile number is required.", false);
        if (!MOBILE_RE.test(mobile)) {
            return showMessage(message, "Mobile must be 11 digits and start with 01.", false);
        }
        if (email === "") return showMessage(message, "Email is required.", false);
        if (!EMAIL_RE.test(email)) return showMessage(message, "Enter a valid email address.", false);
        if (password === "") return showMessage(message, "Password is required.", false);
        const pErr = passwordError(password);
        if (pErr) return showMessage(message, pErr, false);
        if (confirmPassword === "") return showMessage(message, "Please confirm your password.", false);
        if (password !== confirmPassword) return showMessage(message, "Passwords do not match.", false);

        const students = getData("lmpStudents", []);
        if (students.some(function (s) { return s.email === email; })) {
            return showMessage(message, "Email already registered!", false);
        }
        if (students.some(function (s) { return s.mobile === mobile; })) {
            return showMessage(message, "Mobile number already registered!", false);
        }

        students.push({
            name: name,
            mobile: mobile,
            email: email,
            password: password,
            course: selectedCourse,
            status: "Pending"
        });
        saveData("lmpStudents", students);

        showMessage(message, "Registration successful! Redirecting to login...", true);
        form.reset();
        setTimeout(function () {
            window.location.href = "student-login.html";
        }, 1500);
    });
}

// =====================================================
// STUDENT LOGIN + FORGOT / RESET PASSWORD
// =====================================================
function initStudentLogin() {
    const section = document.querySelector(".login-section");
    const emailInput = document.getElementById("loginEmail");
    const passInput = document.getElementById("loginPassword");
    if (!section || !emailInput || !passInput) return;

    const form = emailInput.form;
    const button = form.querySelector("button");
    const message = makeMessage(form);
    form.noValidate = true;

    function login() {
        const email = emailInput.value.trim().toLowerCase();
        const password = passInput.value;

        if (email === "") return showMessage(message, "Email is required.", false);
        if (!EMAIL_RE.test(email)) return showMessage(message, "Enter a valid email address.", false);
        if (password === "") return showMessage(message, "Password is required.", false);

        const student = getData("lmpStudents", []).find(function (s) {
            return s.email === email && s.password === password;
        });
        if (!student) return showMessage(message, "Invalid email or password!", false);
        if (student.status === "Rejected") {
            return showMessage(message, "Your registration was rejected. Please contact the administration.", false);
        }

        sessionStorage.setItem("lmpStudentLogin", "true");
        sessionStorage.setItem("lmpStudentEmail", student.email);
        window.location.href = "student-profile.html";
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

    // Identity is checked with email + registered mobile number
    const resetForm = createSmallForm("Reset Password", [
        { id: "resetEmail", label: "Registered Email", type: "email", placeholder: "Enter your email" },
        { id: "resetMobile", label: "Registered Mobile", type: "tel", placeholder: "01XXXXXXXXX" },
        { id: "resetNew", label: "New Password", type: "password", placeholder: "Minimum 8 characters" },
        { id: "resetConfirm", label: "Confirm New Password", type: "password" }
    ], "Reset Password", function (v) {
        const email = v.resetEmail.trim().toLowerCase();
        const mobile = v.resetMobile.trim();

        if (!EMAIL_RE.test(email)) return { ok: false, text: "Enter a valid email address." };
        if (!MOBILE_RE.test(mobile)) return { ok: false, text: "Mobile must be 11 digits and start with 01." };

        const students = getData("lmpStudents", []);
        const student = students.find(function (s) {
            return s.email === email && s.mobile === mobile;
        });
        if (!student) return { ok: false, text: "No account matches this email and mobile number." };

        const pErr = passwordError(v.resetNew);
        if (pErr) return { ok: false, text: pErr };
        if (v.resetNew !== v.resetConfirm) return { ok: false, text: "Passwords do not match." };
        if (v.resetNew === student.password) {
            return { ok: false, text: "New password must be different from the old one." };
        }

        student.password = v.resetNew;
        saveData("lmpStudents", students);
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
// STUDENT PROFILE (+ change password, logout)
// =====================================================
function initStudentProfile() {
    const card = document.querySelector(".profile-card");
    if (!card) return;

    const student = getLoggedStudent();
    if (!student) return; // guard already redirected

    // Remove the sample paragraphs, keep the note and the link
    card.querySelectorAll("p").forEach(function (p) {
        if (!p.classList.contains("profile-note")) p.remove();
    });
    const note = card.querySelector(".profile-note");
    if (note) note.textContent = "Your student information";
    const link = card.querySelector(".profile-link");

    const rows = [
        ["Name", student.name],
        ["Mobile", student.mobile],
        ["Email", student.email],
        ["Course", getCourseTitle(student.course)],
        ["Enrollment Status", student.status || "Pending"]
    ];
    rows.forEach(function (r) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = r[0] + ": ";
        p.appendChild(strong);
        p.appendChild(document.createTextNode(r[1]));
        card.insertBefore(p, link);
    });

    // Change password form
    const changeForm = createSmallForm("Change Password", [
        { id: "currentPassword", label: "Current Password", type: "password" },
        { id: "newPassword", label: "New Password", type: "password", placeholder: "Minimum 8 characters" },
        { id: "newConfirm", label: "Confirm New Password", type: "password" }
    ], "Update Password", function (v) {
        const students = getData("lmpStudents", []);
        const me = students.find(function (s) { return s.email === student.email; });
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
        saveData("lmpStudents", students);
        return { ok: true, text: "Password updated successfully." };
    });
    changeForm.hidden = true;

    const changeBtn = document.createElement("button");
    changeBtn.type = "button";
    changeBtn.textContent = "Change Password";
    changeBtn.style.marginRight = "8px";
    changeBtn.addEventListener("click", function () {
        changeForm.hidden = !changeForm.hidden;
    });

    const logoutBtn = document.createElement("button");
    logoutBtn.type = "button";
    logoutBtn.textContent = "Logout";
    logoutBtn.addEventListener("click", studentLogout);

    const btnWrap = document.createElement("p");
    btnWrap.appendChild(changeBtn);
    btnWrap.appendChild(logoutBtn);

    card.appendChild(btnWrap);
    card.appendChild(changeForm);
}
