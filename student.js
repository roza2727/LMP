/* ===== CLASS-3: REGISTRATION VALIDATION START ===== */

function validate(form) {

    const fullname = form.fullname.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const phone = form.phone.value.trim();
    const dob = form.dob.value;
    const gender = form.gender.value;
    const department = form.department.value;
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    const err1 = document.getElementById("err1");
    const err2 = document.getElementById("err2");
    const err3 = document.getElementById("err3");
    const err4 = document.getElementById("err4");
    const err5 = document.getElementById("err5");
    const err6 = document.getElementById("err6");
    const err7 = document.getElementById("err7");
    const err8 = document.getElementById("err8");
    const msg = document.getElementById("msg");

    clearMessages();

    let flag = true;

    // Full Name Validation
    if (fullname === "") {
        err1.innerHTML = "Please enter your full name";
        flag = false;
    }
    else if (fullname.length < 5) {
        err1.innerHTML = "Name must be at least 5 characters";
        flag = false;
    }

    // Email Validation
    if (email === "") {
        err2.innerHTML = "Please enter your email";
        flag = false;
    }
    else if (!email.includes("@") ||
             !email.includes(".")) {
        err2.innerHTML = "Invalid Email";
        flag = false;
    }

    // Phone Validation
    if (phone === "") {
        err3.innerHTML = "Please enter phone number";
        flag = false;
    }
    else if (!/^01[0-9]{9}$/.test(phone)) {
        err3.innerHTML = "Enter valid 11 digit mobile";
        flag = false;
    }

    // Date of Birth Validation
    /* ===== CLASS-12: DOB VALIDATION START (REPLACE) ===== */

const todayDate = new Date().toLocaleDateString("en-CA");

if (dob === "") {
    err4.innerHTML = "Please select date of birth";
    flag = false;
}
else if (dob > todayDate) {
    err4.innerHTML = "Future date is not allowed";
    flag = false;
}

/* ===== CLASS-12: DOB VALIDATION END ===== */

    // Gender Validation
    if (gender === "") {
        err5.innerHTML = "Please select gender";
        flag = false;
    }

    // Department Validation
    if (department === "") {
        err6.innerHTML = "Please select department";
        flag = false;
    }

    // Password Validation
    if (password === "") {
        err7.innerHTML = "Please enter password";
        flag = false;
    }
    else if (password.length < 6) {
        err7.innerHTML = "Minimum 6 characters required";
        flag = false;
    }

    // Confirm Password Validation
    if (confirmPassword === "") {
        err8.innerHTML = "Please confirm password";
        flag = false;
    }
    else if (password !== confirmPassword) {
        err8.innerHTML = "Passwords do not match";
        flag = false;
    }

    // Duplicate Email Check
    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    const existingStudent = students.find(
        function(student) {
            return student.email === email;
        }
    );

    if (existingStudent) {
        err2.innerHTML = "Email already registered";
        flag = false;
    }

    // Final Validation and Save
    if (flag === true) {

        const student = {
            id: Date.now(),
            fullname: fullname,
            email: email,
            phone: phone,
            dob: dob,
            gender: gender,
            department: department,
            password: password
        };

        students.push(student);

        localStorage.setItem(
            "spStudents",
            JSON.stringify(students)
        );

        // FIX: form.reset() আগে করতে হবে, নইলে reset এর clearMessages() সফল মেসেজ মুছে ফেলে
        form.reset();

        // Classroom demo only: password plain text e save hocche.
        msg.innerHTML = "Registration Successful!";
        msg.style.color = "green";
    }
    else {
        msg.innerHTML = "Registration Unsuccessful!";
        msg.style.color = "red";
    }

    return false;
}

/* ===== CLASS-3: REGISTRATION VALIDATION END ===== */


/* ===== CLASS-3: RESET MESSAGES START ===== */

function clearMessages() {

    for (let i = 1; i <= 8; i++) {
        document.getElementById(
            "err" + i
        ).innerHTML = "";
    }

    document.getElementById("msg").innerHTML = "";
}

/* ===== CLASS-3: RESET MESSAGES END ===== */

/* ===== CLASS-4: LOGIN VALIDATION START (ADD) ===== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();

        const password = document.getElementById("loginPassword")
            .value;

        const err1 = document.getElementById("loginErr1");
        const err2 = document.getElementById("loginErr2");
        const msg = document.getElementById("loginMsg");

        err1.innerHTML = "";
        err2.innerHTML = "";
        msg.innerHTML = "";

        let flag = true;

        // Email Validation
        if (email === "") {
            err1.innerHTML = "Please enter your email";
            flag = false;
        }
        else if (!email.includes("@") ||
                 !email.includes(".")) {
            err1.innerHTML = "Invalid Email";
            flag = false;
        }

        // Password Validation
       if (flag === true) {

    // Registered student khuje ber kora
    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    const found = students.find(function(st) {
        return st.email.toLowerCase() === email;
    });

    if (!found) {
        err1.innerHTML = "Email not registered";
        flag = false;
    }
    else if (found.password !== password) {
        err2.innerHTML = "Wrong password";
        flag = false;
    }
    else {
        // Profile page ei student er info dekhabe
        localStorage.setItem("spDemoStudent", JSON.stringify(found));
        localStorage.removeItem("spDemoDeleted");

        msg.innerHTML = "Login successful.";
        msg.style.color = "green";

        setTimeout(function() {
            window.location.href = "dashboard.html";
        }, 1000);
    }

}

        if (flag === true) {

            // Password verification requires a backend.
            msg.innerHTML =
                "Validation successful. " +
                "Backend login is not connected yet.";

            msg.style.color = "green";

        }
        else {
            msg.innerHTML = "Validation Unsuccessful!";
            msg.style.color = "red";
        }

    });

    loginForm.addEventListener("reset", function() {
        document.getElementById("loginErr1").innerHTML = "";
        document.getElementById("loginErr2").innerHTML = "";
        document.getElementById("loginMsg").innerHTML = "";
    });

}

/* ===== CLASS-4: LOGIN VALIDATION END ===== */
/* ===== CLASS-5: READ STUDENTS START (ADD) ===== */

const savedStudents = JSON.parse(
    localStorage.getItem("spStudents") || "[]"
);

console.log("Registered Students:", savedStudents);

// Student data display practice
savedStudents.forEach(function(student, index) {
    console.log(index + 1, student.fullname);
});

/* ===== CLASS-5: READ STUDENTS END ===== */


/* ===== CLASS-5: DASHBOARD START (ADD) ===== */

const dashName = document.getElementById("dashName");

if (dashName) {

    document.getElementById("dashMsg").innerHTML =
        "Student login verification is pending.";

}

/* ===== CLASS-5: DASHBOARD END ===== */


/* ===== CLASS-5: PROFILE START (ADD) ===== */

const profileName =
    document.getElementById("profileName");

if (profileName) {

    document.getElementById("profileMsg").innerHTML =
        "Profile access requires student login.";

}

/* ===== CLASS-5: PROFILE END ===== */
/* ===== CLASS-6: PROFILE EDIT DELETE START ===== */

// FIX: এই if ব্লক আর let student যোগ করা হয়েছে (শেষের } এর জোড়া)
if (profileName) {

let student = JSON.parse(
    localStorage.getItem("spDemoStudent") || "null"
);

/* ===== CLASS-12: DEMO DELETE FIX START ===== */

const demoDeleted =
    localStorage.getItem("spDemoDeleted");

if (!student && demoDeleted !== "true") {

    student = {
        id: 1,
        fullname: "Rahim Ahmed",
        email: "demo@example.com",
        phone: "01712345678",
        dob: "2005-06-15",
        gender: "Male",
        department: "Computer"
    };

    localStorage.setItem(
        "spDemoStudent",
        JSON.stringify(student)
    );
}

if (!student) {
    document.querySelector(".student-card").hidden = true;
    document.getElementById("profileMsg").innerHTML =
        "Demo Profile Deleted!";
}

/* ===== CLASS-12: DEMO DELETE FIX END ===== */


    // Display Profile
    function showProfile() {

        student = JSON.parse(
            localStorage.getItem("spDemoStudent") || "null"
        );

        if (!student) {
            return;
        }

        document.getElementById("profileName")
            .textContent = student.fullname;

        document.getElementById("profileEmail")
            .textContent = student.email;

        document.getElementById("profilePhone")
            .textContent = student.phone;

        document.getElementById("profileDob")
            .textContent = student.dob;

        document.getElementById("profileGender")
            .textContent = student.gender;

        document.getElementById("profileDepartment")
            .textContent = student.department;
    }

    showProfile();

    // Edit Button
    document.getElementById("editProfileBtn")
        .addEventListener("click", function() {

            document.getElementById("editProfileBox")
                .hidden = false;

            document.getElementById("editName")
                .value = student.fullname;

            document.getElementById("editEmail")
                .value = student.email;

            document.getElementById("editPhone")
                .value = student.phone;

            document.getElementById("editDob")
                .value = student.dob;

            document.getElementById("editGender")
                .value = student.gender;

            document.getElementById("editDepartment")
                .value = student.department;
        });

    // Update Profile
    document.getElementById("editProfileForm")
        .addEventListener("submit", function(event) {

            event.preventDefault();

            const name = document.getElementById("editName")
                .value.trim();

            const phone = document.getElementById("editPhone")
                .value.trim();

            const err1 = document.getElementById("editErr1");
            const err2 = document.getElementById("editErr2");

            err1.innerHTML = "";
            err2.innerHTML = "";

            let flag = true;

            if (name.length < 5) {
                err1.innerHTML =
                    "Name must be at least 5 characters";
                flag = false;
            }

            if (!/^01[0-9]{9}$/.test(phone)) {
                err2.innerHTML =
                    "Enter valid 11 digit mobile";
                flag = false;
            }

            if (flag === true) {

                student.fullname = name;
                student.phone = phone;
                student.dob =
                    document.getElementById("editDob").value;

                student.gender =
                    document.getElementById("editGender").value;

                student.department =
                    document.getElementById("editDepartment").value;

                localStorage.setItem(
                    "spDemoStudent",
                    JSON.stringify(student)
                );

                showProfile();

                document.getElementById("editProfileBox")
                    .hidden = true;

                document.getElementById("profileMsg")
                    .innerHTML = "Profile Updated Successfully!";
            }

        });

    // Cancel Edit
    document.getElementById("cancelEditBtn")
        .addEventListener("click", function() {

            document.getElementById("editProfileBox")
                .hidden = true;
        });

    // Delete Demo Profile
    document.getElementById("deleteProfileBtn")
        .addEventListener("click", function() {

            const answer = confirm(
                "Do you want to delete this demo profile?"
            );

            if (answer === true) {

                localStorage.removeItem("spDemoStudent");

                // FIX: রিলোড দিলে demo profile যেন ফিরে না আসে
                localStorage.setItem("spDemoDeleted", "true");

                document.querySelector(".student-card")
                    .hidden = true;

                document.getElementById("editProfileBox")
                    .hidden = true;

                document.getElementById("profileMsg")
                    .innerHTML = "Demo Profile Deleted!";

            }
        });

}

/* ===== CLASS-6: PROFILE EDIT DELETE END ===== */
/* ===== CLASS-7: CHANGE PASSWORD START (ADD) ===== */

const changePasswordForm =
    document.getElementById("changePasswordForm");

if (changePasswordForm) {

    changePasswordForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();

            const oldPassword =
                document.getElementById("oldPassword").value;

            const newPassword =
                document.getElementById("newPassword").value;

            const confirmPassword =
                document.getElementById("confirmNewPassword").value;

            const err1 = document.getElementById("passErr1");
            const err2 = document.getElementById("passErr2");
            const err3 = document.getElementById("passErr3");
            const msg = document.getElementById("passMsg");

            err1.innerHTML = "";
            err2.innerHTML = "";
            err3.innerHTML = "";
            msg.innerHTML = "";

            let flag = true;

            // Old Password Validation
            if (oldPassword === "") {
                err1.innerHTML =
                    "Please enter old password";
                flag = false;
            }

            // New Password Validation
            if (newPassword === "") {
                err2.innerHTML =
                    "Please enter new password";
                flag = false;
            }
            else if (newPassword.length < 8) {
                err2.innerHTML =
                    "Password must be at least 8 characters";
                flag = false;
            }
            else if (newPassword === oldPassword) {
                err2.innerHTML =
                    "New password must be different";
                flag = false;
            }

            // Confirm Password Validation
            if (confirmPassword === "") {
                err3.innerHTML =
                    "Please confirm new password";
                flag = false;
            }
            else if (newPassword !== confirmPassword) {
                err3.innerHTML =
                    "Passwords do not match";
                flag = false;
            }

            // Logged in student er old password check ar update
            if (flag === true) {

                const current = JSON.parse(
                    localStorage.getItem("spDemoStudent") || "null"
                );

                const students = JSON.parse(
                    localStorage.getItem("spStudents") || "[]"
                );

                const index = current
                    ? students.findIndex(function(st) {
                        return st.id === current.id;
                    })
                    : -1;

                if (index === -1) {
                    err1.innerHTML = "Please login first";
                    flag = false;
                }
                else if (students[index].password !== oldPassword) {
                    err1.innerHTML = "Old password is incorrect";
                    flag = false;
                }
                else {
                    students[index].password = newPassword;
                    localStorage.setItem(
                        "spStudents",
                        JSON.stringify(students)
                    );

                    current.password = newPassword;
                    localStorage.setItem(
                        "spDemoStudent",
                        JSON.stringify(current)
                    );
                }
            }

            // Final Message
            if (flag === true) {

                msg.innerHTML = "Password Changed Successfully!";

                msg.style.color = "green";

                changePasswordForm.reset();

            }
            else {

                msg.innerHTML =
                    "Password Validation Unsuccessful!";

                msg.style.color = "red";
            }

        }
    );

    // Reset Error Messages
    changePasswordForm.addEventListener(
        "reset",
        function() {

            document.getElementById("passErr1")
                .innerHTML = "";

            document.getElementById("passErr2")
                .innerHTML = "";

            document.getElementById("passErr3")
                .innerHTML = "";

            document.getElementById("passMsg")
                .innerHTML = "";

        }
    );

}

/* ===== CLASS-7: CHANGE PASSWORD END ===== */

/* ===== CLASS-8: ENROLLMENT START (ADD) ===== */

const enrollmentForm =
    document.getElementById("enrollmentForm");

if (enrollmentForm) {

    // Read Registered Students
    const students = JSON.parse(
        localStorage.getItem("spStudents") || "[]"
    );

    const enrollEmail =
        document.getElementById("enrollEmail");

    // Display Registered Students in Dropdown
    students.forEach(function(student) {

        const option = document.createElement("option");

        option.value = student.email;
        option.textContent =
            student.fullname + " (" + student.email + ")";

        enrollEmail.appendChild(option);
    });

    // Enrollment Date
    /* ===== CLASS-12: LOCAL DATE START (REPLACE) ===== */

const now = new Date();

const today =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");

/* ===== CLASS-12: LOCAL DATE END ===== */

    // FIX: enrollDate আগে declare করা হয়নি, তাই যোগ করা হলো
    const enrollDate = document.getElementById("enrollDate");
    enrollDate.value = today;

    // Enrollment Form Submit
    enrollmentForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();

            const email = enrollEmail.value;

            const course =
                document.getElementById("enrollCourse").value;

            const date = enrollDate.value;

            const err1 =
                document.getElementById("enrollErr1");

            const err2 =
                document.getElementById("enrollErr2");

            const err3 =
                document.getElementById("enrollErr3");

            const msg =
                document.getElementById("enrollMsg");

            err1.innerHTML = "";
            err2.innerHTML = "";
            err3.innerHTML = "";
            msg.innerHTML = "";

            let flag = true;

            // Student Validation
            if (email === "") {
                err1.innerHTML =
                    "Please select a registered student";
                flag = false;
            }

            // Course Validation
            if (course === "") {
                err2.innerHTML =
                    "Please select a course";
                flag = false;
            }

            // Date Validation
            if (date === "") {
                err3.innerHTML =
                    "Please select enrollment date";
                flag = false;
            }
            else if (date > today) {
                err3.innerHTML =
                    "Future date is not allowed";
                flag = false;
            }

            // Find Registered Student
            const student = students.find(
                function(item) {
                    return item.email === email;
                }
            );

            if (email !== "" && !student) {
                err1.innerHTML =
                    "Registered student not found";
                flag = false;
            }

            // Read Saved Enrollments
            const enrollments = JSON.parse(
                localStorage.getItem("spEnrollments") || "[]"
            );

            // Duplicate Enrollment Check
            const existing = enrollments.find(
                function(item) {
                    return item.email === email &&
                           item.course === course;
                }
            );

            if (existing) {
                err2.innerHTML =
                    "Already enrolled in this course";
                flag = false;
            }

            // Final Save
            if (flag === true) {

                const enrollment = {
                    id: Date.now(),
                    studentId: student.id,
                    email: student.email,
                    course: course,
                    date: date,
                    status: "Enrolled"
                };

                enrollments.push(enrollment);

                localStorage.setItem(
                    "spEnrollments",
                    JSON.stringify(enrollments)
                );

                msg.innerHTML =
                    "Enrollment Successful!";

                msg.style.color = "green";

                enrollmentForm.reset();
                enrollDate.value = today;

            }
            else {

                msg.innerHTML =
                    "Enrollment Unsuccessful!";

                msg.style.color = "red";
            }

        }
    );

    // Reset Error Messages
    enrollmentForm.addEventListener(
        "reset",
        function() {

            document.getElementById("enrollErr1")
                .innerHTML = "";

            document.getElementById("enrollErr2")
                .innerHTML = "";

            document.getElementById("enrollErr3")
                .innerHTML = "";

            document.getElementById("enrollMsg")
                .innerHTML = "";
        }
    );

}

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
