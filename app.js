// ===== CLASS-JS-21: TEACHER LIST START (ADD) =====
const teacherTableBody = document.getElementById("teacherTableBody");
const teacherListMessage = document.getElementById("teacherListMessage");

if (teacherTableBody) {
    let teachers = JSON.parse(localStorage.getItem("lmpTeachers") || "[]");
    let editTeacherIndex = -1;

    function displayTeachers() {
        teacherTableBody.innerHTML = "";
        teacherListMessage.textContent = "";

        if (teachers.length === 0) {
            teacherListMessage.textContent = "No teacher found.";
            return;
        }

        teachers.forEach(function(teacher, index) {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${index + 1}</td>
                <td></td><td></td><td></td><td></td>
                <td>
                    <button type="button" onclick="viewTeacher(${index})">View</button>
                    <button type="button" onclick="editTeacher(${index})">Edit</button>
                    <button type="button" onclick="deleteTeacher(${index})">Delete</button>
                </td>`;
            row.children[1].textContent = teacher.name;
            row.children[2].textContent = teacher.email;
            row.children[3].textContent = teacher.expertise;
            row.children[4].textContent = teacher.status || "Pending";
            teacherTableBody.appendChild(row);
        });
    }

    window.viewTeacher = function(index) {
        const teacher = teachers[index];
        if (!teacher) return;
        document.getElementById("teacherViewText").textContent =
            "Name: " + teacher.name +
            " | Mobile: " + teacher.mobile +
            " | Email: " + teacher.email +
            " | Expertise: " + teacher.expertise +
            " | Status: " + (teacher.status || "Pending");
        document.getElementById("teacherViewModal").hidden = false;
    };

    window.closeTeacherView = function() {
        document.getElementById("teacherViewModal").hidden = true;
    };

    window.editTeacher = function(index) {
        const teacher = teachers[index];
        if (!teacher) return;
        editTeacherIndex = index;
        document.getElementById("editTeacherName").value = teacher.name;
        document.getElementById("editTeacherMobile").value = teacher.mobile;
        document.getElementById("editTeacherEmail").value = teacher.email;
        document.getElementById("editTeacherExpertise").value = teacher.expertise;
        document.getElementById("teacherEditModal").hidden = false;
    };

    window.closeTeacherEdit = function() {
        document.getElementById("teacherEditModal").hidden = true;
        editTeacherIndex = -1;
    };

    document.getElementById("teacherEditForm").addEventListener(
        "submit", function(event) {
            event.preventDefault();
            if (!this.checkValidity()) {
                this.reportValidity();
                return;
            }
            if (editTeacherIndex < 0) return;

            const email = document.getElementById("editTeacherEmail")
                .value.trim().toLowerCase();
            const duplicate = teachers.some(function(teacher, index) {
                return index !== editTeacherIndex && teacher.email === email;
            });
            if (duplicate) {
                alert("Email already registered!");
                return;
            }

            const teacher = teachers[editTeacherIndex];
            teacher.name = document.getElementById("editTeacherName").value.trim();
            teacher.mobile = document.getElementById("editTeacherMobile").value.trim();
            teacher.email = email;
            teacher.expertise = document.getElementById("editTeacherExpertise").value;
            localStorage.setItem("lmpTeachers", JSON.stringify(teachers));
            closeTeacherEdit();
            displayTeachers();
            alert("Teacher updated!");
        }
    );

    window.deleteTeacher = function(index) {
        if (!confirm("Delete this teacher?")) return;
        teachers = teachers.filter(function(teacher, i) {
            return i !== index;
        });
        localStorage.setItem("lmpTeachers", JSON.stringify(teachers));
        displayTeachers();
    };

    displayTeachers();
}

// ===== CLASS-JS-21: TEACHER LIST END =====

// ===== CLASS-JS-20: SAVE TEACHER END =====
// ===== CLASS-JS-22: TEACHER LOGIN START (ADD) =====
const teacherLoginForm = document.getElementById("teacherLoginForm");
const teacherLoginMessage = document.getElementById("teacherLoginMessage");

if (teacherLoginForm) {
    teacherLoginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        if (!teacherLoginForm.checkValidity()) {
            teacherLoginForm.reportValidity();
            return;
        }

        const email = document.getElementById("teacherEmail")
            .value.trim().toLowerCase();
        const password = document.getElementById("teacherPassword").value;

        const teachers = JSON.parse(
            localStorage.getItem("lmpTeachers") || "[]"
        );

        const teacher = teachers.find(function(item) {
            return item.email === email && item.password === password;
        });

        if (!teacher) {
            teacherLoginMessage.textContent = "Invalid email or password!";
            return;
        }

        // JS-20-এর নতুন শিক্ষক status Pending;
        // JS-21-এ Approval নেই, তাই এই demo-তে Pending-ও Login করতে পারবেন।
        sessionStorage.setItem("lmpTeacherLogin", "true");
        sessionStorage.setItem("lmpTeacherEmail", teacher.email);

        window.location.href = "teacher-dashboard.html";
    });
}
// ===== CLASS-JS-22: TEACHER LOGIN END =====
// ===== CLASS-JS-24: TEACHER WELCOME & LOGOUT START (ADD) =====
const teacherLogoutBtn = document.getElementById("teacherLogoutBtn");

if (teacherLogoutBtn) {
    const teacherWelcome = document.getElementById("teacherWelcome");
    const teacherEmail = sessionStorage.getItem("lmpTeacherEmail");
    const savedTeachers = JSON.parse(
        localStorage.getItem("lmpTeachers") || "[]"
    );

    const loggedTeacher = savedTeachers.find(function(teacher) {
        return teacher.email === teacherEmail;
    });

    if (loggedTeacher) {
        teacherWelcome.textContent = "Welcome, " + loggedTeacher.name + "!";
    } else {
        sessionStorage.removeItem("lmpTeacherLogin");
        sessionStorage.removeItem("lmpTeacherEmail");
        window.location.replace("teacher-login.html");
    }

    teacherLogoutBtn.addEventListener("click", function() {
        sessionStorage.removeItem("lmpTeacherLogin");
        sessionStorage.removeItem("lmpTeacherEmail");
        window.location.replace("teacher-login.html");
    });
}
// ===== CLASS-JS-24: TEACHER WELCOME & LOGOUT END =====

// ===== CLASS-JS-23: SHOW TEACHER PROFILE START (ADD) =====
const profileTeacherName = document.getElementById("profileTeacherName");

if (profileTeacherName) {
    const loginEmail = sessionStorage.getItem("lmpTeacherEmail");
    const teachers = JSON.parse(localStorage.getItem("lmpTeachers") || "[]");

    const teacher = teachers.find(function(item) {
        return item.email === loginEmail;
    });

    if (teacher) {
        document.getElementById("profileTeacherName").textContent = teacher.name;
        document.getElementById("profileTeacherMobile").textContent = teacher.mobile;
        document.getElementById("profileTeacherEmail").textContent = teacher.email;
        document.getElementById("profileTeacherExpertise").textContent = teacher.expertise;
        document.getElementById("profileTeacherStatus").textContent =
            teacher.status || "Pending";
    } else {
        sessionStorage.removeItem("lmpTeacherLogin");
        sessionStorage.removeItem("lmpTeacherEmail");
        window.location.replace("teacher-login.html");
    }
}
// ===== CLASS-JS-23: SHOW TEACHER PROFILE END =====



