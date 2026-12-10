// =====================================
// TASKBLOOM - JAVASCRIPT
// =====================================

let tasks = JSON.parse(localStorage.getItem("taskBloomTasks")) || [];
let history = JSON.parse(localStorage.getItem("taskBloomHistory")) || [];

let currentFilter = "all";
let currentCategory = null;
let reminderTimers = new Map();

const $ = id => document.getElementById(id);

const priorityOrder = {
    High: 3,
    Medium: 2,
    Low: 1
};

// SAVE DATA

function saveData() {
    localStorage.setItem("taskBloomTasks", JSON.stringify(tasks));
    localStorage.setItem("taskBloomHistory", JSON.stringify(history));
}

// TASK STATUS

function isOverdue(task) {
    return !task.completed && new Date(task.dueDate) < new Date();
}

function getStatus(task) {
    if (task.completed) return "Completed";
    if (isOverdue(task)) return "Overdue";
    return "Pending";
}

// TOAST NOTIFICATION

function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// DATE

function updateDate() {
    $("currentDate").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}

// DASHBOARD STATISTICS

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const overdue = tasks.filter(isOverdue).length;
    const pending = total - completed - overdue;

    $("totalCount").textContent = total;
    $("pendingCount").textContent = pending;
    $("overdueCount").textContent = overdue;
    $("completedCount").textContent = completed;

    const percent = total ? Math.round(completed / total * 100) : 0;

    $("progressPercent").textContent = percent + "%";
    $("progressBar").style.width = percent + "%";

    updateAnalytics();
}

// ADD AND EDIT TASKS

$("taskForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const title = $("taskTitle").value.trim();
    const dueDate = $("taskDate").value;

    if (!title || !dueDate) {
        showToast("Please complete the required fields! 💜");
        return;
    }

    const editId = $("editId").value;

    const taskData = {
        title,
        description: $("taskDescription").value.trim(),
        dueDate,
        priority: $("taskPriority").value,
        category: $("taskCategory").value,
        repeat: $("taskRepeat").value,
        reminder: Number($("taskReminder").value)
    };

    if (editId) {
        const index = tasks.findIndex(t => t.id === editId);

        if (index !== -1) {
            tasks[index] = {
                ...tasks[index],
                ...taskData
            };
        }

        showToast("Task updated successfully! 🌷");
    } else {
        tasks.push({
            id: crypto.randomUUID(),
            ...taskData,
            completed: false,
            createdAt: new Date().toISOString(),
            reminderSent: false
        });

        showToast("New task added! 💜");
    }

    saveData();
    resetForm();
    renderTasks();
});

// RESET FORM

function resetForm() {
    $("taskForm").reset();
    $("editId").value = "";
    $("formTitle").textContent = "✨ Create a New Task";
    $("submitBtn").textContent = "💜 Add Task";
    $("cancelEdit").hidden = true;
}

// CANCEL EDIT

$("cancelEdit").addEventListener("click", resetForm);

// EDIT TASK

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    $("editId").value = task.id;
    $("taskTitle").value = task.title;
    $("taskDescription").value = task.description;
    $("taskDate").value = task.dueDate;
    $("taskPriority").value = task.priority;
    $("taskCategory").value = task.category;
    $("taskRepeat").value = task.repeat;
    $("taskReminder").value = task.reminder;

    $("formTitle").textContent = "✏️ Edit Your Task";
    $("submitBtn").textContent = "💜 Save Changes";
    $("cancelEdit").hidden = false;

    $("taskFormSection").scrollIntoView({
        behavior: "smooth"
    });
}

// DELETE TASK

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(t => t.id !== id);

    saveData();
    renderTasks();
    showToast("Task deleted! 🗑️");
}

// RECURRING TASKS

function createNextOccurrence(task) {
    if (!task.repeat || task.repeat === "none") return;

    const nextDate = new Date(task.dueDate);

    if (task.repeat === "daily") {
        nextDate.setDate(nextDate.getDate() + 1);
    } else if (task.repeat === "weekly") {
        nextDate.setDate(nextDate.getDate() + 7);
    } else if (task.repeat === "monthly") {
        const day = nextDate.getDate();
        nextDate.setDate(1);
        nextDate.setMonth(nextDate.getMonth() + 1);
        const lastDay = new Date(
            nextDate.getFullYear(),
            nextDate.getMonth() + 1,
            0
        ).getDate();
        nextDate.setDate(Math.min(day, lastDay));
    }

    const next = {
        ...task,
        id: crypto.randomUUID(),
        dueDate: nextDate.toISOString().slice(0, 16),
        completed: false,
        createdAt: new Date().toISOString(),
        reminderSent: false
    };

    tasks.push(next);
}

// COMPLETE TASK

function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    if (!task.completed) {
        task.completed = true;
        task.completedAt = new Date().toISOString();

        history.push({
            ...task
        });

        createNextOccurrence(task);

        showToast("Wonderful! Task completed! 🎉");
    } else {
        task.completed = false;
        history = history.filter(h => h.id !== id);
        delete task.completedAt;

        showToast("Task moved back to pending! 📝");
    }

    saveData();
    renderTasks();
}

// DISPLAY TASKS

function renderTasks() {
    const list = $("taskList");
    list.innerHTML = "";

    let filtered = [...tasks];

    if (currentFilter === "pending") {
        filtered = filtered.filter(t =>
            !t.completed && !isOverdue(t)
        );
    }

    if (currentFilter === "overdue") {
        filtered = filtered.filter(isOverdue);
    }

    if (currentFilter === "completed") {
        filtered = filtered.filter(t => t.completed);
    }

    if (currentCategory) {
        filtered = filtered.filter(t =>
            t.category === currentCategory
        );
    }

    const category = $("filterCategory").value;

    if (category !== "all") {
        filtered = filtered.filter(t => t.category === category);
    }

    const search = $("searchInput").value.toLowerCase();

    filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(search) ||
        t.description.toLowerCase().includes(search)
    );

    const sort = $("sortTasks").value;

    if (sort === "date") {
        filtered.sort((a, b) =>
            new Date(a.dueDate) - new Date(b.dueDate)
        );
    } else if (sort === "priority") {
        filtered.sort((a, b) =>
            priorityOrder[b.priority] - priorityOrder[a.priority]
        );
    } else if (sort === "newest") {
        filtered.sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );
    } else if (sort === "alphabetical") {
        filtered.sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    }

    if (!filtered.length) {
        list.innerHTML = `
            <div class="empty-state">
                <span>🐰🌸</span>
                <h3>No tasks found!</h3>
                <p>Everything is looking peaceful here. Add a task to get started!</p>
            </div>
        `;
    }

    filtered.forEach(task => {
        const status = getStatus(task);
        const priorityClass = task.priority.toLowerCase();

        const due = new Date(task.dueDate).toLocaleString();

        const card = document.createElement("div");
        card.className = "task-item";

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = (task.completed ? "✅ " : "🌸 ") + task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "No description added.";

        const details = document.createElement("p");
        details.textContent = "📅 " + due;

        const tags = document.createElement("div");
        tags.className = "task-tags";

        const tagData = [
            [task.priority, priorityClass],
            [task.category, ""],
            [status, ""],
            [task.repeat !== "none" ? "🔁 " + task.repeat : "", ""]
        ];

        tagData.forEach(([value, className]) => {
            if (!value) return;

            const tag = document.createElement("span");
            tag.className = "tag " + className;
            tag.textContent = value;
            tags.appendChild(tag);
        });

        info.append(title, description, details, tags);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        function makeButton(icon, label, callback) {
            const button = document.createElement("button");
            button.className = "action-btn";
            button.textContent = icon;
            button.title = label;
            button.setAttribute("aria-label", label);
            button.addEventListener("click", callback);
            return button;
        }

        actions.append(
            makeButton(
                task.completed ? "↩️" : "✔️",
                task.completed ? "Undo completion" : "Complete",
                () => toggleComplete(task.id)
            ),
            makeButton("✏️", "Edit", () => editTask(task.id)),
            makeButton("🗑️", "Delete", () => deleteTask(task.id))
        );

        card.append(info, actions);
        list.appendChild(card);
    });

    updateDashboard();
}

// FILTERS

document.querySelectorAll("[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;
        currentCategory = null;
        updateActiveButton(button);
        $("listTitle").textContent = button.textContent;
        showMainSection("tasks");
        renderTasks();
    });
});

document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
        currentCategory = button.dataset.category;
        currentFilter = "all";
        updateActiveButton(button);
        $("listTitle").textContent = button.textContent + " Tasks";
        showMainSection("tasks");
        renderTasks();
    });
});

function updateActiveButton(active) {
    document.querySelectorAll(".nav-btn").forEach(btn =>
        btn.classList.remove("active")
    );
    active.classList.add("active");
}

// SEARCH AND SORT

$("searchInput").addEventListener("input", renderTasks);
$("filterCategory").addEventListener("change", renderTasks);
$("sortTasks").addEventListener("change", renderTasks);

// NAVIGATION

function showMainSection(section) {
    $("taskFormSection").hidden = section !== "tasks";
    document.querySelector(".tasks-section").hidden = section !== "tasks";
    $("historySection").hidden = section !== "history";
    $("analyticsSection").hidden = section !== "analytics";
}

$("historyNav").addEventListener("click", () => {
    showMainSection("history");
    renderHistory();
});

$("analyticsNav").addEventListener("click", () => {
    showMainSection("analytics");
    updateAnalytics();
});

// TASK HISTORY

function renderHistory() {
    const list = $("historyList");
    list.innerHTML = "";

    if (!history.length) {
        list.innerHTML = `
            <div class="empty-state">
                <span>📖</span>
                <h3>No history yet!</h3>
                <p>Your completed tasks will appear here.</p>
            </div>
        `;
        return;
    }

    [...history].reverse().forEach(task => {
        const item = document.createElement("div");
        item.className = "history-item";

        const title = document.createElement("strong");
        title.textContent = "🌟 " + task.title;

        const date = document.createElement("p");
        date.textContent = "Completed: " +
            (task.completedAt
                ? new Date(task.completedAt).toLocaleString()
                : "Date unavailable");

        item.append(title, date);
        list.appendChild(item);
    });
}

$("clearHistory").addEventListener("click", () => {
    if (!confirm("Clear all task history?")) return;

    history = [];
    saveData();
    renderHistory();
    showToast("History cleared! 💜");
});

// ANALYTICS

function updateAnalytics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const overdue = tasks.filter(isOverdue).length;
    const pending = total - completed - overdue;

    const rate = total
        ? Math.round(completed / total * 100)
        : 0;

    $("analyticsRate").textContent = rate + "%";
    $("analyticsDone").textContent = completed;
    $("analyticsPending").textContent = pending;

    const values = [
        ["Completed", completed, "#9bd7aa"],
        ["Pending", pending, "#c1a6ec"],
        ["Overdue", overdue, "#f0a2a9"]
    ];

    $("analyticsBars").innerHTML = "";

    values.forEach(([label, count, color]) => {
        const percent = total ? count / total * 100 : 0;

        const row = document.createElement("div");
        row.className = "bar-row";

        const heading = document.createElement("div");
        heading.className = "bar-label";

        const name = document.createElement("span");
        name.textContent = label;

        const number = document.createElement("span");
        number.textContent = count;

        heading.append(name, number);

        const track = document.createElement("div");
        track.className = "bar-track";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.background = color;
        fill.style.width = percent + "%";

        track.appendChild(fill);
        row.append(heading, track);
        $("analyticsBars").appendChild(row);
    });
}

// NOTIFICATIONS

$("notificationBtn").addEventListener("click", async () => {
    if (!("Notification" in window)) {
        showToast("Notifications are not supported by this browser.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        showToast("Reminders enabled! 🔔");
        checkReminders();
    } else {
        showToast("Notification permission was not granted.");
    }
});

// REMINDERS

function checkReminders() {
    if (!("Notification" in window) ||
        Notification.permission !== "granted") return;

    const now = Date.now();

    tasks.forEach(task => {
        if (task.completed || task.reminder < 0 ||
            task.reminderSent) return;

        const due = new Date(task.dueDate).getTime();
        const reminderTime = due - task.reminder * 60000;

        if (now >= reminderTime && now < due + 60000) {
            new Notification("TaskBloom Reminder 🌷", {
                body: task.title + " is due soon!"
            });

            task.reminderSent = true;
            saveData();
        }
    });
}

setInterval(checkReminders, 30000);

// CALENDAR EXPORT

async function exportCalendar() {
    function escapeICS(value) {
        return String(value || "")
            .replace(/\\/g, "\\\\")
            .replace(/\n/g, "\\n")
            .replace(/,/g, "\\,")
            .replace(/;/g, "\\;");
    }

    function formatDate(date) {
        return new Date(date)
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(/\.\d{3}/, "");
    }

    // Skip tasks with missing/invalid dates so one bad task can't crash the export
    const events = tasks
        .filter(task => task.dueDate && !isNaN(new Date(task.dueDate)))
        .map(task => {
            const end = new Date(task.dueDate);
            end.setHours(end.getHours() + 1);

            return [
                "BEGIN:VEVENT",
                "UID:" + task.id + "@taskbloom",
                "DTSTAMP:" + formatDate(new Date()),
                "DTSTART:" + formatDate(task.dueDate),
                "DTEND:" + formatDate(end),
                "SUMMARY:" + escapeICS(task.title),
                "DESCRIPTION:" + escapeICS(task.description),
                "CATEGORIES:" + escapeICS(task.category),
                "STATUS:" + (task.completed ? "COMPLETED" : "CONFIRMED"),
                "END:VEVENT"
            ].join("\r\n");
        });

    if (!events.length) {
        showToast("No tasks with valid dates to export.");
        return;
    }

    const calendar = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//TaskBloom//Task Manager//EN",
        ...events,
        "END:VCALENDAR"
    ].join("\r\n");

    const fileName = "TaskBloom-Calendar.ics";
    const file = new File([calendar], fileName, { type: "text/calendar" });

    // Mobile: native share sheet (Save to Files / Calendar / etc.)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: "TaskBloom Calendar" });
            showToast("Calendar exported! 📅");
        } catch (err) {
            if (err.name !== "AbortError") {
                showToast("Export failed 😢");
            }
        }
        return;
    }

    // Desktop / fallback: classic download
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();

    // Revoke later so mobile browsers have time to read the file
    setTimeout(() => {
        URL.revokeObjectURL(url);
        link.remove();
    }, 1000);

    showToast("Calendar exported! 📅");
}

$("exportBtn").addEventListener("click", exportCalendar);

// INITIALIZE

updateDate();
renderTasks();
checkReminders();
