// ========== GAME STATE ==========
let QUESTION_BANK = null;
let currentCoverage = null;
let currentQuestions = [];
let currentIndex = 0;
let score = 0;
let answered = false;
let selectedAnswerIdx = null;
let currentSolution = "";
let playerName = "";

// DOM Elements
const welcomeScreen = document.getElementById("welcomeScreen");
const coverageScreen = document.getElementById("coverageScreen");
const examScreen = document.getElementById("examScreen");
const coverageNameDisplay = document.getElementById("coverageNameDisplay");
const categoryTag = document.getElementById("categoryTag");
const questionTextEl = document.getElementById("questionText");
const optionsContainer = document.getElementById("optionsContainer");
const qCounterSpan = document.getElementById("qCounter");
const totalQSpan = document.getElementById("totalQ");
const scoreValueSpan = document.getElementById("scoreValue");
const timerDisplay = document.getElementById("timerDisplay");
const feedbackMsgDiv = document.getElementById("feedbackMsg");
const nextBtn = document.getElementById("nextBtn");
const dateTimeDisplay = document.getElementById("dateTimeDisplay");
const dateTimeExamDisplay = document.getElementById("dateTimeExamDisplay");

// Welcome screen elements
const playerNameInput = document.getElementById("playerName");
const startBtn = document.getElementById("startBtn");
const playerNameDisplay = document.getElementById("playerNameDisplay");

// Logout button
const logoutBtnGlobal = document.getElementById("logoutBtnGlobal");
const backBtnExam = document.getElementById("backBtnExam");

let timerInterval = null;
let timeRemaining = 60;

// ========== WELCOME SCREEN LOGIC ==========
function initializeWelcomeScreen() {
    // Check if user name exists in localStorage
    const savedName = localStorage.getItem("csc_player_name");
    if (savedName) {
        playerName = savedName;
        playerNameInput.value = savedName;
        startBtn.disabled = false;
    }
    
    // Enable start button when name is entered
    playerNameInput.addEventListener("input", function() {
        const name = this.value.trim();
        startBtn.disabled = name.length === 0;
    });
    
    // Start button click
    startBtn.addEventListener("click", function() {
        const name = playerNameInput.value.trim();
        if (name.length > 0) {
            playerName = name;
            localStorage.setItem("csc_player_name", playerName);
            loadQuestionBank(); // Load questions then show dashboard
        }
    });
    
    // Enter key press
    playerNameInput.addEventListener("keypress", function(e) {
        if (e.key === "Enter" && startBtn.disabled === false) {
            startBtn.click();
        }
    });
}

// ========== LOAD JSON FILE ==========
async function loadQuestionBank() {
    try {
        showLoading(true);
        console.log("Attempting to load question_bank.json...");
        
        const response = await fetch('question_bank.json');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        QUESTION_BANK = await response.json();
        console.log("✅ Question bank loaded successfully!");
        
        showLoading(false);
        showDashboard();
        
    } catch (error) {
        console.error("❌ Error loading question bank:", error);
        showLoading(false);
        
        // Show error on welcome screen
        const welcomeContainer = document.querySelector(".welcome-container");
        if (welcomeContainer) {
            welcomeContainer.innerHTML = `
                <div class="error-message" style="text-align: center; padding: 20px; background: #f8d7da; border-radius: 12px; color: #721c24;">
                    <h3>⚠️ Error Loading Questions</h3>
                    <p>${error.message}</p>
                    <p style="margin-top: 10px;">Make sure you are using a local server (Live Server, not double-click)</p>
                    <button onclick="location.reload()" style="margin-top: 20px; padding: 10px 20px; background: #dc3545; color: white; border: none; border-radius: 5px; cursor: pointer;">
                        🔄 Try Again
                    </button>
                </div>
            `;
        }
    }
}

function showLoading(show) {
    const loader = document.getElementById("loadingIndicator");
    if (loader) {
        loader.style.display = show ? "flex" : "none";
    }
}

function updateTimerDisplay() {
    if (timerDisplay) {
        timerDisplay.textContent = timeRemaining;
        if (timeRemaining <= 10) {
            timerDisplay.classList.add('timer-warning');
        } else {
            timerDisplay.classList.remove('timer-warning');
        }
    }
}

function formatTwoDigits(value) {
    return value.toString().padStart(2, '0');
}

function updateDateTime() {
    const now = new Date();
    const dateOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    const dateText = now.toLocaleDateString(undefined, dateOptions);
    const timeText = `${formatTwoDigits(now.getHours())}:${formatTwoDigits(now.getMinutes())}:${formatTwoDigits(now.getSeconds())}`;
    const fullText = `${dateText} • ${timeText}`;

    if (dateTimeDisplay) {
        dateTimeDisplay.textContent = fullText;
    }
    if (dateTimeExamDisplay) {
        dateTimeExamDisplay.textContent = fullText;
    }
}

function initializeDateTime() {
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function startTimer() {
    stopTimer();
    timeRemaining = 60;
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        timeRemaining -= 1;
        updateTimerDisplay();

        if (timeRemaining <= 0) {
            stopTimer();
            feedbackMsgDiv.innerHTML = "⏰ TIME'S UP! Moving to next question...";
            answered = true;
            setTimeout(() => {
                if (currentIndex + 1 >= currentQuestions.length) {
                    showResultModal();
                } else {
                    currentIndex++;
                    renderCurrentQuestion();
                }
            }, 1200);
        }
    }, 1000);
}

function showDashboard() {
    // Update greeting with player name
    playerNameDisplay.textContent = playerName;
    
    // Hide welcome screen, show coverage screen
    welcomeScreen.style.display = "none";
    coverageScreen.style.display = "block";
    examScreen.style.display = "none";
    
    // Show the external logout button
    logoutBtnGlobal.classList.remove('hidden');
    
    // Setup coverage selection
    setupCoverageSelection();
}

// ========== LOGOUT FUNCTION ==========
function logout() {
    // Clear stored name
    localStorage.removeItem("csc_player_name");
    playerName = "";
    
    // Reset all states
    currentCoverage = null;
    currentQuestions = [];
    currentIndex = 0;
    score = 0;
    answered = false;
    
    // Reset welcome screen input
    playerNameInput.value = "";
    startBtn.disabled = true;
    
    // Show welcome screen
    welcomeScreen.style.display = "flex";
    coverageScreen.style.display = "none";
    examScreen.style.display = "none";
    logoutBtnGlobal.classList.add('hidden');
}

// ========== COVERAGE SELECTION ==========
function setupCoverageSelection() {
    const coverageCards = document.querySelectorAll(".coverage-card");
    coverageCards.forEach(card => {
        const selectBtn = card.querySelector(".select-coverage-btn");
        const coverageType = card.getAttribute("data-coverage");
        
        // Remove old event listeners by cloning
        const newBtn = selectBtn.cloneNode(true);
        selectBtn.parentNode.replaceChild(newBtn, selectBtn);
        
        newBtn.addEventListener("click", () => {
            if (QUESTION_BANK && QUESTION_BANK[coverageType]) {
                startExam(coverageType);
            } else {
                alert("Questions not loaded yet. Please wait or refresh the page.");
            }
        });
    });
}

function startExam(coverageType) {
    if (!QUESTION_BANK || !QUESTION_BANK[coverageType]) {
        console.error("Question bank not loaded or coverage not found!");
        return;
    }
    
    currentCoverage = coverageType;
    const bank = QUESTION_BANK[coverageType];
    
    currentQuestions = [...bank.questions];
    currentIndex = 0;
    score = 0;
    answered = false;
    selectedAnswerIdx = null;
    
    // Update header with player name
    coverageNameDisplay.innerHTML = `${bank.icon} ${bank.name} Coverage | 👤 ${playerName}`;
    
    // Hide coverage screen, show exam screen
    coverageScreen.style.display = "none";
    examScreen.style.display = "block";
    logoutBtnGlobal.classList.remove('hidden');
    
    // Render first question
    renderCurrentQuestion();
}

// ========== EXAM RENDERING & LOGIC ==========
function updateUIStats() {
    scoreValueSpan.textContent = score;
    qCounterSpan.textContent = currentIndex + 1;
    totalQSpan.textContent = currentQuestions.length;
}

function renderCurrentQuestion() {
    answered = false;
    selectedAnswerIdx = null;
    nextBtn.disabled = true;
    
    startTimer();
    
    const q = currentQuestions[currentIndex];
    if (!q) return;
    
    currentSolution = q.solution || "No solution provided for this question.";
    
    // Update category with subtopic
    categoryTag.innerHTML = `${QUESTION_BANK[currentCoverage].icon} ${q.subtopic || QUESTION_BANK[currentCoverage].name}`;
    questionTextEl.textContent = q.text;
    
    // Generate option buttons
    optionsContainer.innerHTML = "";
    const letters = ["A", "B", "C", "D"];
    q.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.setAttribute("data-opt-index", idx);
        const prefixSpan = document.createElement("span");
        prefixSpan.className = "option-prefix";
        prefixSpan.textContent = letters[idx];
        const textSpan = document.createElement("span");
        textSpan.textContent = opt;
        btn.appendChild(prefixSpan);
        btn.appendChild(textSpan);
        
        btn.addEventListener("click", () => {
            if (answered) {
                feedbackMsgDiv.innerHTML = "⚠️ You already answered this question. Click NEXT to proceed.";
                return;
            }
            handleAnswer(idx, btn);
        });
        optionsContainer.appendChild(btn);
    });
    
    feedbackMsgDiv.innerHTML = "📌 Select an answer. After answering, a detailed solution will appear.";
    updateUIStats();
}

function handleAnswer(selectedIdx, btnElement) {
    if (answered) return;
    stopTimer();
    const currentQ = currentQuestions[currentIndex];
    const isCorrect = (selectedIdx === currentQ.correct);
    
    answered = true;
    selectedAnswerIdx = selectedIdx;
    
    if (isCorrect) {
        score++;
        updateUIStats();
        feedbackMsgDiv.innerHTML = `✅ CORRECT! +1 point<br>📖 SOLUTION: ${currentSolution}`;
    } else {
        const correctLetter = String.fromCharCode(65 + currentQ.correct);
        const correctText = currentQ.options[currentQ.correct];
        feedbackMsgDiv.innerHTML = `❌ INCORRECT. The correct answer is ${correctLetter}. ${correctText}\n\n📖 SOLUTION: ${currentSolution}`;
    }
    
    // Visual feedback on all options
    const allOptions = document.querySelectorAll(".option-btn");
    allOptions.forEach((btn, idx) => {
        btn.disabled = true;
        btn.style.cursor = "default";
        if (idx === currentQ.correct) {
            btn.style.background = "#cbe5c4";
            btn.style.borderColor = "#2f6b2f";
            const prefix = btn.querySelector(".option-prefix");
            if(prefix) prefix.style.background = "#2e7d32";
            if(prefix) prefix.style.color = "white";
        }
        if (idx === selectedIdx && idx !== currentQ.correct) {
            btn.style.background = "#f9cfcd";
            btn.style.borderColor = "#b3413a";
            const prefix = btn.querySelector(".option-prefix");
            if(prefix) prefix.style.background = "#bc544b";
            if(prefix) prefix.style.color = "white";
        }
    });
    
    nextBtn.disabled = false;
}

function goToNext() {
    if (!answered) {
        feedbackMsgDiv.innerHTML = "❗ Please answer the current question before proceeding.";
        return;
    }
    stopTimer();
    
    if (currentIndex + 1 >= currentQuestions.length) {
        showResultModal();
    } else {
        currentIndex++;
        renderCurrentQuestion();
    }
}

function showResultModal() {
    const total = currentQuestions.length;
    const percentage = (score / total) * 100;
    const passingRate = 80;
    const isPassed = percentage >= passingRate;
    
    const overlay = document.createElement("div");
    overlay.className = "result-overlay";
    
    const resultCard = document.createElement("div");
    resultCard.className = "result-card";
    
    let titleText = isPassed ? "🎉 CONGRATULATIONS!" : "📘 STUDY HARDER";
    let verdictMsg = isPassed ? `Good job, ${playerName}! You PASSED the Civil Service Exam Simulator!` : `Sorry, ${playerName}. You did not pass this time. Review the solutions and try again!`;
    let verdictColor = isPassed ? "#2c5e3a" : "#b33b2c";
    
    resultCard.innerHTML = `
        <h2>${titleText}</h2>
        <div class="score-circle">
            <span class="score-number">${score}/${total}</span>
            <span style="font-size:0.9rem;">correct</span>
        </div>
        <div class="verdict" style="color: ${verdictColor};">${verdictMsg}</div>
        <p style="margin-bottom: 16px;">Your rating: ${percentage.toFixed(1)}% ${isPassed ? '✅ PASSING' : '❌ BELOW 80%'}</p>
        <button class="restart-btn" id="restartExamBtn">🔄 BACK TO COVERAGE</button>
    `;
    
    overlay.appendChild(resultCard);
    document.body.appendChild(overlay);
    
    const restartBtn = document.getElementById("restartExamBtn");
    restartBtn.addEventListener("click", () => {
        overlay.remove();
        resetToCoverageScreen();
    });
    
    const logoutResultBtn = document.getElementById("logoutResultBtn");
    if (logoutResultBtn) {
        logoutResultBtn.addEventListener("click", () => {
            overlay.remove();
            logout();
        });
    }
    
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
            resetToCoverageScreen();
            overlay.remove();
        }
    });
}

function resetToCoverageScreen() {
    stopTimer();
    currentCoverage = null;
    currentQuestions = [];
    currentIndex = 0;
    score = 0;
    answered = false;
    
    coverageScreen.style.display = "block";
    examScreen.style.display = "none";
    
    // Update greeting
    playerNameDisplay.textContent = playerName;
}

// ========== LOGOUT CONFIRMATION ==========
function showConfirmDialog(title, message, confirmText, cancelText, onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'logout-confirm-overlay';
    overlay.innerHTML = `
        <div class="logout-confirm-card">
            <h2>${title}</h2>
            <p>${message}</p>
            <div class="confirm-btns">
                <button id="confirmActionBtn" class="confirm-btn confirm-yes-btn">${confirmText}</button>
                <button id="cancelActionBtn" class="confirm-btn confirm-no-btn">${cancelText}</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const confirmBtn = document.getElementById('confirmActionBtn');
    const cancelBtn = document.getElementById('cancelActionBtn');

    confirmBtn.addEventListener('click', () => {
        overlay.remove();
        onConfirm();
    });

    cancelBtn.addEventListener('click', () => {
        overlay.remove();
    });

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.remove();
        }
    });
}

function showLogoutConfirmation() {
    showConfirmDialog(
        'Confirm Logout',
        'Are you sure you want to log out? Your current progress will be lost.',
        'Yes, logout',
        'No, stay',
        logout
    );
}

function showQuitExamConfirmation() {
    showConfirmDialog(
        'Quit Exam?',
        'Do you want to quit this exam and choose another coverage?',
        'Yes, choose another',
        'Continue exam',
        resetToCoverageScreen
    );
}

// ========== INITIALIZATION ==========
nextBtn.addEventListener("click", goToNext);

// Logout button listeners
if (logoutBtnGlobal) {
    logoutBtnGlobal.addEventListener("click", showLogoutConfirmation);
}
if (backBtnExam) {
    backBtnExam.addEventListener("click", showQuitExamConfirmation);
}

initializeDateTime();
initializeWelcomeScreen();