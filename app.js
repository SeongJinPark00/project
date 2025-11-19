const state = {
  entries: JSON.parse(localStorage.getItem("autumn-diaries") || "[]"),
  view: (() => {
    const today = new Date();
    return { year: today.getFullYear(), month: today.getMonth() };
  })(),
  selectedDate: (() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  })(),
  composeType: "diary",
  editingEntryId: null,
};

state.entries = state.entries.map((entry) => ({
  ...entry,
  type: entry.type || "diary",
}));

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

const calendarGrid = document.getElementById("calendarGrid");
const calendarTitle = document.getElementById("calendarTitle");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const todayLabel = document.getElementById("todayLabel");
const entryList = document.getElementById("entryList");
const emptyState = document.getElementById("emptyState");

const entryModal = document.getElementById("entryModal");
const modalContent = entryModal.querySelector(".modal-content");
const entryForm = document.getElementById("entryForm");
const entryDateInput = document.getElementById("entryDate");
const entryTitleInput = document.getElementById("entryTitle");
const entryBodyInput = document.getElementById("entryBody");
const submitBtn = entryForm.querySelector("button[type='submit']");
const fabToggle = document.getElementById("fabToggle");
const fabMenu = document.getElementById("fabMenu");
const modalTitle = document.getElementById("modalTitle");
const modalSub = document.getElementById("modalSub");
const modalChip = document.getElementById("modalChip");
const closeModalBtn = document.getElementById("closeModal");

const composeCopy = {
  diary: {
    chip: "일기",
    title: "새 일기 쓰기",
    sub: "오늘 느낀 감정을 기록해보세요",
    titlePlaceholder: "오늘의 한마디",
    bodyPlaceholder: "낙엽처럼 차분한 마음을 적어보세요",
    button: "기록하기",
  },
  memo: {
    chip: "메모",
    title: "새 메모 남기기",
    sub: "떠오른 생각이나 아이디어를 빠르게 남겨보세요",
    titlePlaceholder: "메모 제목",
    bodyPlaceholder: "기억하고 싶은 문장, 할 일 등을 적어주세요",
    button: "메모 저장",
  },
};

const updateSubmitLabel = () => {
  const copy = composeCopy[state.composeType];
  submitBtn.textContent = state.editingEntryId ? "수정 완료" : copy.button;
};

const setComposeType = (type) => {
  state.composeType = type;
  const copy = composeCopy[type];
  modalChip.textContent = copy.chip;
  modalChip.classList.toggle("memo", type === "memo");
  modalTitle.textContent = copy.title;
  modalSub.textContent = copy.sub;
  entryTitleInput.placeholder = copy.titlePlaceholder;
  entryBodyInput.placeholder = copy.bodyPlaceholder;
  modalContent.classList.toggle("memo", type === "memo");
  updateSubmitLabel();
};

const resetComposeForm = () => {
  state.editingEntryId = null;
  entryForm.reset();
  entryDateInput.value = toDateKey(state.selectedDate);
  updateSubmitLabel();
};

const toggleFabMenu = (force) => {
  const shouldShow =
    typeof force === "boolean" ? force : !fabMenu.classList.contains("show");
  fabMenu.classList.toggle("show", shouldShow);
  fabMenu.setAttribute("aria-hidden", shouldShow ? "false" : "true");
};

const fillFormWithEntry = (entry) => {
  state.editingEntryId = entry.id;
  setComposeType(entry.type);
  entryDateInput.value = entry.date;
  entryTitleInput.value = entry.title;
  entryBodyInput.value = entry.body;
  updateSubmitLabel();
};

const startEditingEntry = (entryId) => {
  const entry = state.entries.find((item) => item.id === entryId);
  if (!entry) return;
  fillFormWithEntry(entry);
  openModal();
};

const deleteEntry = (entryId) => {
  const targetIndex = state.entries.findIndex((entry) => entry.id === entryId);
  if (targetIndex === -1) return;
  const entry = state.entries[targetIndex];
  const label = entry.type === "memo" ? "메모" : "일기";
  const shouldDelete = confirm(`${label}를 삭제할까요?`);
  if (!shouldDelete) return;

  const wasEditing = state.editingEntryId === entryId;
  state.entries.splice(targetIndex, 1);
  saveEntries();

  if (wasEditing && entryModal.classList.contains("show")) {
    closeModal();
  }

  renderEntries();
  renderCalendar();
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateKey = (key) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const formatFullDate = (date) => {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${
    weekdays[date.getDay()]
  }요일`;
};

const saveEntries = () => {
  localStorage.setItem("autumn-diaries", JSON.stringify(state.entries));
};

const hasEntryOnDate = (date) => {
  const key = toDateKey(date);
  return state.entries.some((entry) => entry.date === key);
};

const renderCalendar = () => {
  calendarGrid.innerHTML = "";
  weekdays.forEach((day) => {
    const label = document.createElement("div");
    label.textContent = day;
    label.className = "weekday";
    calendarGrid.appendChild(label);
  });

  const { year, month } = state.view;
  calendarTitle.textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  for (let i = startWeekday - 1; i >= 0; i--) {
    const date = new Date(year, month - 1, prevMonthDays - i);
    calendarGrid.appendChild(createDayButton(date, true));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    calendarGrid.appendChild(createDayButton(date, false));
  }

  const totalCells = document.querySelectorAll(".calendar-grid button").length;
  const requiredCells = 42;
  const remaining = requiredCells - totalCells;
  for (let i = 1; i <= remaining; i++) {
    const date = new Date(year, month + 1, i);
    calendarGrid.appendChild(createDayButton(date, true));
  }
};

const createDayButton = (date, muted) => {
  const key = toDateKey(date);
  const btn = document.createElement("button");
  btn.textContent = date.getDate();
  if (muted) btn.classList.add("muted");
  if (hasEntryOnDate(date)) btn.classList.add("has-entry");
  if (toDateKey(state.selectedDate) === key) btn.classList.add("selected");
  btn.addEventListener("click", () => {
    state.selectedDate = new Date(date);
    state.view = { year: date.getFullYear(), month: date.getMonth() };
    renderSelectedDate();
    renderEntries();
    renderCalendar();
  });
  return btn;
};

const renderSelectedDate = () => {
  selectedDateLabel.textContent = formatFullDate(state.selectedDate);
  entryDateInput.value = toDateKey(state.selectedDate);
  todayLabel.textContent = formatFullDate(new Date());
};

const renderEntries = () => {
  const key = toDateKey(state.selectedDate);
  const entries = state.entries
    .filter((entry) => entry.date === key)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  entryList.innerHTML = "";
  if (!entries.length) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  entries.forEach((entry) => {
    const li = document.createElement("li");
    const typeLabel = entry.type === "memo" ? "메모" : "일기";
    const timeStamp = new Date(entry.createdAt).toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const editedLabel = entry.updatedAt ? " · 수정됨" : "";
    li.className = "entry-card" + (entry.type === "memo" ? " memo" : "");
    li.innerHTML = `
      <div class="entry-header">
        <h3>${entry.title}</h3>
        <span class="type-pill">${typeLabel}</span>
      </div>
      <p>${entry.body.replace(/\n/g, "<br />")}</p>
      <div class="entry-meta">
        <span>${timeStamp} 기록${editedLabel}</span>
        <div class="entry-actions">
          <button
            class="entry-action entry-edit-btn"
            type="button"
            data-id="${entry.id}"
            aria-label="${typeLabel} 수정하기"
          >
            ✏️ 수정
          </button>
          <button
            class="entry-action entry-delete-btn"
            type="button"
            data-id="${entry.id}"
            aria-label="${typeLabel} 삭제하기"
          >
            🗑 삭제
          </button>
        </div>
      </div>
    `;
    entryList.appendChild(li);
  });
};

const openModal = () => {
  entryModal.classList.add("show");
  entryModal.setAttribute("aria-hidden", "false");
  entryTitleInput.focus();
  toggleFabMenu(false);
};

const closeModal = () => {
  entryModal.classList.remove("show");
  entryModal.setAttribute("aria-hidden", "true");
  resetComposeForm();
};

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = entryDateInput.value;
  const title = entryTitleInput.value.trim();
  const body = entryBodyInput.value.trim();
  if (!date || !title || !body) return;

  if (state.editingEntryId) {
    const targetIndex = state.entries.findIndex(
      (entry) => entry.id === state.editingEntryId,
    );
    if (targetIndex !== -1) {
      state.entries[targetIndex] = {
        ...state.entries[targetIndex],
        type: state.composeType,
        date,
        title,
        body,
        updatedAt: new Date().toISOString(),
      };
    }
  } else {
    const newEntry = {
      id: crypto.randomUUID(),
      type: state.composeType,
      date,
      title,
      body,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    };
    state.entries.push(newEntry);
  }

  saveEntries();
  state.selectedDate = parseDateKey(date);
  closeModal();
  renderSelectedDate();
  renderEntries();
  renderCalendar();
});

fabToggle.addEventListener("click", () => {
  toggleFabMenu();
});

fabMenu.addEventListener("click", (event) => {
  const option = event.target.closest("button[data-type]");
  if (!option) return;
  setComposeType(option.dataset.type);
  resetComposeForm();
  openModal();
});

entryList.addEventListener("click", (event) => {
  const editBtn = event.target.closest(".entry-edit-btn");
  if (editBtn) {
    startEditingEntry(editBtn.dataset.id);
    return;
  }

  const deleteBtn = event.target.closest(".entry-delete-btn");
  if (deleteBtn) {
    deleteEntry(deleteBtn.dataset.id);
  }
});

document.addEventListener("click", (event) => {
  const isFab = fabToggle.contains(event.target);
  const isMenu = fabMenu.contains(event.target);
  if (!isFab && !isMenu) {
    toggleFabMenu(false);
  }
});

closeModalBtn.addEventListener("click", closeModal);
entryModal.addEventListener("click", (event) => {
  if (event.target === entryModal) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (entryModal.classList.contains("show")) {
    closeModal();
    return;
  }
  if (fabMenu.classList.contains("show")) {
    toggleFabMenu(false);
  }
});

document.getElementById("prevMonth").addEventListener("click", () => {
  const { year, month } = state.view;
  const date = new Date(year, month - 1, 1);
  state.view = { year: date.getFullYear(), month: date.getMonth() };
  renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
  const { year, month } = state.view;
  const date = new Date(year, month + 1, 1);
  state.view = { year: date.getFullYear(), month: date.getMonth() };
  renderCalendar();
});

const init = () => {
  todayLabel.textContent = formatFullDate(new Date());
  renderSelectedDate();
  renderEntries();
  renderCalendar();
};

setComposeType(state.composeType);
resetComposeForm();
init();

