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
<<<<<<< HEAD
=======

/* ===== CLASS-8: ENROLLMENT END ===== */
/* ===== CLASS-9: MY COURSES START (ADD) ===== */

const courseStudent =
    document.getElementById("courseStudent");

if (courseStudent) {

    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    // Registered Students Dropdown
    students.forEach(function(student) {

        const option = document.createElement("option");

        option.value = student.id;

        option.textContent =
            student.fullname + " (" + student.email + ")";

        courseStudent.appendChild(option);
    });

    // Student Selection
    courseStudent.addEventListener("change", function() {

        const studentId = courseStudent.value;

        const tableBody =
            document.getElementById("myCoursesBody");

        const msg =
            document.getElementById("courseMsg");

        tableBody.innerHTML = "";
        msg.innerHTML = "";

        if (studentId === "") {
            msg.innerHTML = "Please select a student";
            return;
        }

        // Read Enrollment Data
        const enrollments = JSON.parse(
            localStorage.getItem("spEnrollments") || "[]"
        );

        // Find Selected Student's Courses
        const myCourses = enrollments.filter(
            function(item) {
                return String(item.studentId) === studentId;
            }
        );

        // Empty Message
        if (myCourses.length === 0) {
            msg.innerHTML = "No enrolled courses found";
            return;
        }

        // Display Courses
        myCourses.forEach(function(course, index) {

            const row = document.createElement("tr");

            [
                index + 1,
                course.course,
                course.date,
                course.status
            ].forEach(function(value) {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            tableBody.appendChild(row);

        });

        msg.innerHTML =
            "Total Enrolled Courses: " + myCourses.length;

    });

}

/* ===== CLASS-9: MY COURSES END ===== */


/* ===== CLASS-10: ACTIVITY QUIZ START (ADD) ===== */

const quizStudent =
    document.getElementById("quizStudent");

if (quizStudent) {

    const quizCourse =
        document.getElementById("quizCourse");

    const quizForm =
        document.getElementById("quizForm");

    const quizQuestions =
        document.getElementById("quizQuestions");

    const submitQuizBtn =
        document.getElementById("submitQuizBtn");

    const quizMsg =
        document.getElementById("quizMsg");

    // Course-wise MCQ Questions
    const quizData = {

        "Web Development": [
            {
                question: "HTML stands for?",
                options: [
                    "Hyper Text Markup Language",
                    "High Text Machine Language",
                    "Hyper Tool Markup Language"
                ],
                answer: 0
            },
            {
                question: "Which language is used for styling?",
                options: ["HTML", "CSS", "SQL"],
                answer: 1
            },
            {
                question: "JavaScript is used for?",
                options: [
                    "Page Interaction",
                    "Database Server Only",
                    "Image Editing Only"
                ],
                answer: 0
            }
        ],

        "Graphic Design": [
            {
                question: "RGB is mainly used for?",
                options: ["Screen", "Printing", "Audio"],
                answer: 0
            },
            {
                question: "Which is an image file format?",
                options: ["MP3", "PNG", "DOCX"],
                answer: 1
            },
            {
                question: "Which software is used for design?",
                options: [
                    "Photoshop",
                    "MySQL",
                    "PostgreSQL"
                ],
                answer: 0
            }
        ],

        "Digital Marketing": [
            {
                question: "SEO stands for?",
                options: [
                    "Search Engine Optimization",
                    "Social Email Operation",
                    "Search Email Output"
                ],
                answer: 0
            },
            {
                question: "Which is a social media platform?",
                options: ["Facebook", "Excel", "Notepad"],
                answer: 0
            },
            {
                question: "Email Marketing uses?",
                options: [
                    "Email",
                    "Printer",
                    "Scanner"
                ],
                answer: 0
            }
        ]
    };

    // Read Registered Students
    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    students.forEach(function(student) {

        const option = document.createElement("option");

        option.value = student.id;

        option.textContent =
            student.fullname + " (" + student.email + ")";

        quizStudent.appendChild(option);
    });

    // Student Selection
    quizStudent.addEventListener("change", function() {

        const studentId = quizStudent.value;

        quizCourse.innerHTML =
            '<option value="">Select Course</option>';

        quizQuestions.innerHTML = "";
        quizMsg.innerHTML = "";
        submitQuizBtn.disabled = true;

        if (studentId === "") {
            return;
        }

        const enrollments = JSON.parse(
            localStorage.getItem("spEnrollments") || "[]"
        );

        const myCourses = enrollments.filter(
            function(item) {
                return String(item.studentId) === studentId &&
                       item.status === "Enrolled";
            }
        );

        myCourses.forEach(function(item) {

            if (quizData[item.course]) {

                const option =
                    document.createElement("option");

                option.value = item.course;
                option.textContent = item.course;

                quizCourse.appendChild(option);
            }
        });

        if (quizCourse.options.length === 1) {
            quizMsg.innerHTML =
                "No enrolled courses found";
            quizMsg.style.color = "red";
        }
    });

    // Course Selection
    quizCourse.addEventListener("change", function() {

        const course = quizCourse.value;

        quizQuestions.innerHTML = "";
        quizMsg.innerHTML = "";
        submitQuizBtn.disabled = true;

        if (course === "") {
            return;
        }

        const questions = quizData[course];

        if (!questions) {
            return;
        }

        questions.forEach(function(item, index) {

            const box = document.createElement("div");
            box.className = "quiz-question";

            const heading = document.createElement("h3");
            heading.textContent =
                (index + 1) + ". " + item.question;

            box.appendChild(heading);

            item.options.forEach(function(option, i) {

                const label =
                    document.createElement("label");

                const radio =
                    document.createElement("input");

                radio.type = "radio";
                radio.name = "question" + index;
                radio.value = i;

                label.appendChild(radio);
                label.appendChild(
                    document.createTextNode(option)
                );

                box.appendChild(label);
            });

            quizQuestions.appendChild(box);
        });

        submitQuizBtn.disabled = false;
    });

    // Quiz Submit
    quizForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const studentId = quizStudent.value;
        const course = quizCourse.value;

        const err1 =
            document.getElementById("quizErr1");

        const err2 =
            document.getElementById("quizErr2");

        const err3 =
            document.getElementById("quizErr3");

        err1.innerHTML = "";
        err2.innerHTML = "";
        err3.innerHTML = "";
        quizMsg.innerHTML = "";

        let flag = true;

        if (studentId === "") {
            err1.innerHTML = "Please select student";
            flag = false;
        }

        if (course === "") {
            err2.innerHTML = "Please select course";
            flag = false;
        }

        // Recheck Enrollment Before Saving
        const enrollments = JSON.parse(
            localStorage.getItem("spEnrollments") || "[]"
        );

        const enrolled = enrollments.find(
            function(item) {
                return String(item.studentId) === studentId &&
                       item.course === course &&
                       item.status === "Enrolled";
            }
        );

        if (!enrolled) {
            err2.innerHTML = "Course enrollment required";
            flag = false;
        }

        const questions = quizData[course];

        if (!questions) {
            flag = false;
        }

        if (flag === false) {
            return;
        }

        let score = 0;
        const answers = [];

        questions.forEach(function(item, index) {

            const selected = document.querySelector(
                'input[name="question' + index + '"]:checked'
            );

            if (!selected) {
                flag = false;
            }
            else {

                const answer = Number(selected.value);
                answers.push(answer);

                if (answer === item.answer) {
                    score++;
                }
            }
        });

        if (flag === false) {
            err3.innerHTML =
                "Please answer all questions";
            return;
        }

        // Read Previous Quiz Results
        const results = JSON.parse(
            localStorage.getItem("spQuizResults") || "[]"
        );

        // Save Quiz Result
        const result = {
            id: Date.now(),
            studentId: enrolled.studentId,
            email: enrolled.email,
            course: course,
            answers: answers,
            score: score,
            total: questions.length,
            date: new Date().toISOString().slice(0, 10)
        };

        results.push(result);

        localStorage.setItem(
            "spQuizResults",
            JSON.stringify(results)
        );

        quizMsg.innerHTML =
            "Quiz Submitted Successfully!";

        quizMsg.style.color = "green";

        submitQuizBtn.disabled = true;

        // Class-11 will display saved results.
    });

    // Reset Messages
    quizForm.addEventListener("reset", function() {

        document.getElementById("quizErr3")
            .innerHTML = "";

        quizMsg.innerHTML = "";
    });

}

/* ===== CLASS-10: ACTIVITY QUIZ END ===== */
/* ===== CLASS-11: QUIZ RESULT START (ADD) ===== */

const resultStudent =
    document.getElementById("resultStudent");

if (resultStudent) {

    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    // Student Dropdown
    students.forEach(function(student) {

        const option = document.createElement("option");

        option.value = student.id;
        option.textContent =
            student.fullname + " (" + student.email + ")";

        resultStudent.appendChild(option);
    });

    // Student Selection
    resultStudent.addEventListener("change", function() {

        const studentId = resultStudent.value;

        const tableBody =
            document.getElementById("quizResultBody");

        const msg =
            document.getElementById("resultMsg");

        tableBody.innerHTML = "";
        msg.innerHTML = "";

        if (studentId === "") {
            msg.innerHTML = "Please select a student";
            return;
        }

        // Read Saved Quiz Results
        const results = JSON.parse(
            localStorage.getItem("spQuizResults") || "[]"
        );

        // Filter Student Results
        const myResults = results.filter(
            function(item) {
                return String(item.studentId) === studentId;
            }
        );

        if (myResults.length === 0) {
            msg.innerHTML = "No quiz results found";
            return;
        }

        // Display Results
        myResults.forEach(function(item, index) {

            const percentage =
                Math.round((item.score / item.total) * 100);

            const status =
                percentage >= 50 ? "Pass" : "Fail";

            const row = document.createElement("tr");

            const values = [
                index + 1,
                item.course,
                item.score + " / " + item.total,
                percentage + "%",
                status,
                item.date
            ];

            values.forEach(function(value) {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });

        msg.innerHTML =
            "Total Quiz Attempts: " + myResults.length;

    });

}

/* ===== CLASS-11: DASHBOARD SUMMARY START (ADD) ===== */

const dashStudent =
    document.getElementById("dashStudent");

if (dashStudent) {

    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    students.forEach(function(student) {

        const option = document.createElement("option");

        option.value = student.id;
        option.textContent =
            student.fullname + " (" + student.email + ")";

        dashStudent.appendChild(option);
    });

    dashStudent.addEventListener("change", function() {

        const studentId = dashStudent.value;

        const enrollments = JSON.parse(
            localStorage.getItem("spEnrollments") || "[]"
        );

        const results = JSON.parse(
            localStorage.getItem("spQuizResults") || "[]"
        );

        // Student Courses
        const myCourses = enrollments.filter(
            function(item) {
                return String(item.studentId) === studentId &&
                       item.status === "Enrolled";
            }
        );

        // Student Quiz Results
        const myResults = results.filter(
            function(item) {
                return String(item.studentId) === studentId;
            }
        );

        // Total Courses
        document.getElementById("totalCourses")
            .innerHTML = studentId ? myCourses.length : 0;

        // Total Quiz Attempts
        document.getElementById("totalQuiz")
            .innerHTML = studentId ? myResults.length : 0;

        // Average Percentage
        let totalPercentage = 0;

        myResults.forEach(function(item) {

            if (item.total > 0) {
                totalPercentage +=
                    (item.score / item.total) * 100;
            }
        });

        let average = 0;

        if (myResults.length > 0) {
            average = Math.round(
                totalPercentage / myResults.length
            );
        }

        document.getElementById("averageScore")
            .innerHTML = average + "%";

    });

}

/* ===== CLASS-11: DASHBOARD SUMMARY END ===== */


/* ===== CLASS-13: FORGOT PASSWORD + DASHBOARD ACCOUNT START (ADD) ===== */

(function () {

    function readStudents() {
        return JSON.parse(localStorage.getItem("spStudents") || "[]");
    }

    function readCurrent() {
        return JSON.parse(localStorage.getItem("spDemoStudent") || "null");
    }

    function setText(id, text) {
        const box = document.getElementById(id);
        if (box) box.innerHTML = text;
    }

    // Same rule as the Change Password page: minimum 8 characters
    function newPasswordError(newPassword, oldPassword) {
        if (newPassword === "") return "Please enter new password";
        if (newPassword.length < 8) return "Password must be at least 8 characters";
        if (oldPassword !== undefined && newPassword === oldPassword) {
            return "New password must be different";
        }
        return "";
    }

    /* ----- Forgot password (student-login.html) ----- */
    const forgotLink = document.getElementById("forgotLink");
    const resetForm = document.getElementById("resetPasswordForm");

    if (forgotLink && resetForm) {

        function clearResetMessages() {
            for (let i = 1; i <= 4; i++) setText("resetErr" + i, "");
            setText("resetMsg", "");
        }

        forgotLink.addEventListener("click", function (event) {
            event.preventDefault();
            resetForm.hidden = !resetForm.hidden;
        });

        document.getElementById("cancelResetBtn")
            .addEventListener("click", function () {
                resetForm.reset();
                clearResetMessages();
                resetForm.hidden = true;
            });

        resetForm.addEventListener("submit", function (event) {

            event.preventDefault();
            clearResetMessages();

            const email = document.getElementById("resetEmail")
                .value.trim().toLowerCase();
            const phone = document.getElementById("resetPhone").value.trim();
            const newPassword = document.getElementById("resetNew").value;
            const confirmPassword = document.getElementById("resetConfirm").value;

            let flag = true;

            if (email === "") {
                setText("resetErr1", "Please enter your email");
                flag = false;
            }
            else if (!email.includes("@") || !email.includes(".")) {
                setText("resetErr1", "Invalid Email");
                flag = false;
            }

            if (phone === "") {
                setText("resetErr2", "Please enter your mobile number");
                flag = false;
            }
            else if (!/^01[0-9]{9}$/.test(phone)) {
                setText("resetErr2", "Enter valid 11 digit mobile");
                flag = false;
            }

            const pwError = newPasswordError(newPassword);
            if (pwError) {
                setText("resetErr3", pwError);
                flag = false;
            }

            if (confirmPassword === "") {
                setText("resetErr4", "Please confirm new password");
                flag = false;
            }
            else if (newPassword !== confirmPassword) {
                setText("resetErr4", "Passwords do not match");
                flag = false;
            }

            const msg = document.getElementById("resetMsg");

            if (flag === true) {

                // Identity check: registered email + registered mobile
                const students = readStudents();
                const index = students.findIndex(function (st) {
                    return st.email.toLowerCase() === email &&
                           (st.phone || st.mobile) === phone;
                });

                if (index === -1) {
                    msg.innerHTML = "No account matches this email and mobile number.";
                    msg.style.color = "red";
                    return;
                }

                if (students[index].password === newPassword) {
                    setText("resetErr3", "New password must be different");
                    return;
                }

                students[index].password = newPassword;
                localStorage.setItem("spStudents", JSON.stringify(students));

                // keep the logged-in copy (if any) in step
                const current = readCurrent();
                if (current && current.id === students[index].id) {
                    current.password = newPassword;
                    localStorage.setItem("spDemoStudent", JSON.stringify(current));
                }

                resetForm.reset();
                resetForm.hidden = true;

                const loginMsg = document.getElementById("loginMsg");
                loginMsg.innerHTML =
                    "Password reset successful. Please login with your new password.";
                loginMsg.style.color = "green";
            }
            else {
                msg.innerHTML = "Password reset unsuccessful!";
                msg.style.color = "red";
            }
        });
    }

    /* ----- Dashboard: update password + logout (dashboard.html) ----- */
    const logoutBtn = document.getElementById("logoutBtn");
    const dashChangeBtn = document.getElementById("dashChangeBtn");
    const dashForm = document.getElementById("dashPasswordForm");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", function () {
            localStorage.removeItem("spDemoStudent");
            // stops the profile page from showing the built-in demo student
            localStorage.setItem("spDemoDeleted", "true");
            window.location.href = "student-login.html";
        });
    }

    if (dashChangeBtn && dashForm) {

        function clearDashMessages() {
            for (let i = 1; i <= 3; i++) setText("dashErr" + i, "");
            setText("dashPassMsg", "");
        }

        dashChangeBtn.addEventListener("click", function () {
            dashForm.hidden = !dashForm.hidden;
        });

        document.getElementById("dashCancelBtn")
            .addEventListener("click", function () {
                dashForm.reset();
                clearDashMessages();
                dashForm.hidden = true;
            });

        dashForm.addEventListener("submit", function (event) {

            event.preventDefault();
            clearDashMessages();

            const oldPassword = document.getElementById("dashOld").value;
            const newPassword = document.getElementById("dashNew").value;
            const confirmPassword = document.getElementById("dashConfirm").value;
            const msg = document.getElementById("dashPassMsg");

            let flag = true;

            if (oldPassword === "") {
                setText("dashErr1", "Please enter current password");
                flag = false;
            }

            const pwError = newPasswordError(newPassword, oldPassword);
            if (pwError) {
                setText("dashErr2", pwError);
                flag = false;
            }

            if (confirmPassword === "") {
                setText("dashErr3", "Please confirm new password");
                flag = false;
            }
            else if (newPassword !== confirmPassword) {
                setText("dashErr3", "Passwords do not match");
                flag = false;
            }

            if (flag === true) {

                const current = readCurrent();
                const students = readStudents();
                const index = current
                    ? students.findIndex(function (st) { return st.id === current.id; })
                    : -1;

                if (index === -1) {
                    setText("dashErr1", "Please login first");
                    flag = false;
                }
                else if (students[index].password !== oldPassword) {
                    setText("dashErr1", "Current password is incorrect");
                    flag = false;
                }
                else {
                    students[index].password = newPassword;
                    localStorage.setItem("spStudents", JSON.stringify(students));

                    current.password = newPassword;
                    localStorage.setItem("spDemoStudent", JSON.stringify(current));
                }
            }

            if (flag === true) {
                msg.innerHTML = "Password Updated Successfully!";
                msg.style.color = "green";
                dashForm.reset();
            }
            else {
                msg.innerHTML = "Password Update Unsuccessful!";
                msg.style.color = "red";
            }
        });
    }

})();

/* ===== CLASS-13: FORGOT PASSWORD + DASHBOARD ACCOUNT END ===== */
>>>>>>> 929ee0bd98a60d971a3c14cde184c89afdae6d3b
