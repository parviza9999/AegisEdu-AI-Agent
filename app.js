/**
 * Main Application Coordinator - Manages UI, routing, quiz state, and markdown parsing
 * For AegisEdu Capstone Project
 */

document.addEventListener('DOMContentLoaded', () => {
    // Application state
    const state = {
        studentName: 'Alex',
        selectedTheme: 'space',
        currentQuestionIndex: 0,
        quizData: null,
        userAnswers: [], // Array of indices selected
        sandboxInstance: null,
        sandboxFullInstance: null
    };

    // Instantiate Agents
    const agents = new AgentOrchestrator();

    // DOM Cache
    const views = document.querySelectorAll('.app-view');
    const navButtons = document.querySelectorAll('.nav-btn');
    const btnStartEvaluation = document.getElementById('btn-start-evaluation');
    const btnGenerateLesson = document.getElementById('btn-generate-lesson');
    const btnSettings = document.getElementById('btn-settings');
    const modalSettings = document.getElementById('modal-settings');
    const modalCloseSettings = document.getElementById('modal-close-settings');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const inputApiKey = document.getElementById('input-api-key');
    const modelSelect = document.getElementById('model-select');
    const settingsSaveAlert = document.getElementById('settings-save-alert');
    const testQuestionContainer = document.getElementById('test-question-container');
    const evaluationProgress = document.getElementById('evaluation-progress');
    const assessorChat = document.getElementById('assessor-chat');
    const tutorChat = document.getElementById('tutor-chat');
    const lessonPlanBody = document.getElementById('lesson-plan-body');
    const btnClearSandbox = document.getElementById('btn-clear-sandbox');

    // Initialize Settings inputs
    inputApiKey.value = agents.apiKey;
    modelSelect.value = agents.model;

    // --- VIEW ROUTING ---
    function loadView(viewId) {
        views.forEach(v => {
            v.classList.remove('active');
            v.style.display = 'none';
        });
        
        const targetView = document.getElementById(viewId);
        if (targetView) {
            targetView.style.display = 'block';
            // Force reflow for CSS transition
            targetView.offsetHeight;
            targetView.classList.add('active');
        }

        // Manage active nav buttons
        navButtons.forEach(btn => {
            if (btn.getAttribute('data-target') === viewId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Initialize Canvas sandboxes if switching to corresponding views
        if (viewId === 'view-sandbox-full') {
            setTimeout(() => {
                if (!state.sandboxFullInstance) {
                    state.sandboxFullInstance = new VectorSandbox('sandbox-canvas', updateSandboxMetrics);
                } else {
                    state.sandboxFullInstance.resize();
                    state.sandboxFullInstance.draw();
                }
            }, 50);
        }
    }

    // Connect Navigation links
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            loadView(target);
        });
    });

    // --- SETTINGS MODAL ---
    btnSettings.addEventListener('click', () => {
        modalSettings.classList.add('open');
    });

    modalCloseSettings.addEventListener('click', () => {
        modalSettings.classList.remove('open');
        settingsSaveAlert.classList.add('d-none');
    });

    btnSaveSettings.addEventListener('click', () => {
        agents.setCredentials(inputApiKey.value, modelSelect.value);
        settingsSaveAlert.classList.remove('d-none');
        setTimeout(() => {
            modalSettings.classList.remove('open');
            settingsSaveAlert.classList.add('d-none');
        }, 1200);
    });

    // --- SETUP FLOW ---
    // Handle theme card clicks
    const themeOptions = document.querySelectorAll('.theme-option');
    themeOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            themeOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            state.selectedTheme = opt.getAttribute('data-theme');
        });
    });

    // --- AGENT CHAT UTILITIES ---
    function addChatBubble(container, type, message) {
        const bubble = document.createElement('div');
        bubble.className = `chat-msg ${type}`;
        
        if (type === 'thinking') {
            bubble.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${message}</span>`;
        } else {
            bubble.innerText = message;
        }
        
        container.appendChild(bubble);
        container.scrollTop = container.scrollHeight;
        return bubble;
    }

    // --- EVALUATION CONTROLLER ---
    btnStartEvaluation.addEventListener('click', async () => {
        const nameInput = document.getElementById('student-name').value.trim();
        state.studentName = nameInput || 'Alex';
        
        loadView('view-evaluation');
        
        // Reset quiz state
        state.currentQuestionIndex = 0;
        state.userAnswers = [];
        assessorChat.innerHTML = '';
        testQuestionContainer.innerHTML = '';
        evaluationProgress.style.width = '0%';

        // Simulate Assessor Agent startup logs
        addChatBubble(assessorChat, 'system', 'AssessorAgent initialized.');
        await sleep(500);
        
        const thinkingBubble = addChatBubble(assessorChat, 'thinking', 'Synthesizing customized assessment...');

        try {
            // Call Agent Orchestrator to generate test
            state.quizData = await agents.generateTest(
                state.studentName, 
                state.selectedTheme,
                (statusType, msg) => {
                    if (thinkingBubble) {
                        thinkingBubble.querySelector('span').innerText = msg;
                    }
                }
            );

            thinkingBubble.remove();
            
            // Welcome from agent
            addChatBubble(assessorChat, 'agent', state.quizData.intro);
            await sleep(800);
            
            // Present first question
            renderQuestion();

        } catch (err) {
            thinkingBubble.remove();
            addChatBubble(assessorChat, 'agent', `Error starting assessment: ${err.message}`);
        }
    });

    function renderQuestion() {
        if (!state.quizData || state.currentQuestionIndex >= state.quizData.questions.length) {
            finishQuiz();
            return;
        }

        const q = state.quizData.questions[state.currentQuestionIndex];
        
        // Update progress bar
        const progressPercent = ((state.currentQuestionIndex) / state.quizData.questions.length) * 100;
        evaluationProgress.style.width = `${progressPercent}%`;

        // Update Agent sidebar
        addChatBubble(assessorChat, 'system', `Evaluating capability domain: [${q.category.toUpperCase()}]`);

        // Render HTML for question card
        testQuestionContainer.innerHTML = `
            <div class="question-header-info">
                Question ${state.currentQuestionIndex + 1} of ${state.quizData.questions.length}
            </div>
            <div class="question-text">${q.text}</div>
            <div class="options-list">
                ${q.options.map((opt, idx) => `
                    <button class="option-btn" data-index="${idx}">
                        ${opt}
                    </button>
                `).join('')}
            </div>
        `;

        // Event listeners for options
        const optionBtns = testQuestionContainer.querySelectorAll('.option-btn');
        optionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                optionBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                
                const selectedIdx = parseInt(btn.getAttribute('data-index'));
                
                // Advance after short delay for visual selection feedback
                setTimeout(() => {
                    state.userAnswers.push(selectedIdx);
                    state.currentQuestionIndex++;
                    renderQuestion();
                }, 400);
            });
        });
    }

    function finishQuiz() {
        evaluationProgress.style.width = '100%';
        addChatBubble(assessorChat, 'system', 'Assessment complete. Processing diagnostics...');
        
        setTimeout(() => {
            generateDiagnosticReport();
        }, 800);
    }

    // --- DIAGNOSTIC REPORT BUILDER ---
    function generateDiagnosticReport() {
        loadView('view-diagnostic');
        
        const questions = state.quizData.questions;
        const answers = state.userAnswers;
        
        let scoreCount = 0;
        let scalarCount = 0, scalarTotal = 0;
        let vectorCount = 0, vectorTotal = 0;
        let directionCount = 0, directionTotal = 0;

        const resultsSummary = [];

        questions.forEach((q, idx) => {
            const isCorrect = (answers[idx] === q.answer);
            if (isCorrect) scoreCount++;

            resultsSummary.push({
                category: q.category,
                correct: isCorrect,
                studentAnswer: q.options[answers[idx]],
                correctAnswer: q.options[q.answer],
                explanation: q.explanation
            });

            // Group by skill domain
            if (q.category === 'scalar') {
                scalarTotal++;
                if (isCorrect) scalarCount++;
            } else if (q.category === 'vector') {
                vectorTotal++;
                if (isCorrect) vectorCount++;
            } else {
                directionTotal++;
                if (isCorrect) directionCount++;
            }
        });

        // Set scores
        const finalScore = Math.round((scoreCount / questions.length) * 100);
        document.getElementById('report-score').innerText = `${finalScore}%`;

        // Mastery fills
        const scalarPercent = scalarTotal > 0 ? Math.round((scalarCount / scalarTotal) * 100) : 100;
        const vectorPercent = vectorTotal > 0 ? Math.round((vectorCount / vectorTotal) * 100) : 100;
        const directionPercent = directionTotal > 0 ? Math.round((directionCount / directionTotal) * 100) : 100;

        animateProgress('mastery-scalar', 'mastery-scalar-text', scalarPercent);
        animateProgress('mastery-vector', 'mastery-vector-text', vectorPercent);
        animateProgress('mastery-direction', 'mastery-direction-text', directionPercent);

        // Analysis Summary paragraph
        let feedbackHTML = `<p>Cadet <strong>${state.studentName}</strong> completed the Kinematics Diagnostic test under the <strong>${state.selectedTheme}</strong> theme configuration.</p>`;
        
        if (finalScore === 100) {
            feedbackHTML += `<p class="alert alert-success">🏅 <strong>Exceptional Performance!</strong> The student demonstrated perfect conceptual mastery of vector magnitude, spatial coordinates, scalar bounds, and head-to-tail geometry. Ready for advanced kinematics!</p>`;
        } else if (finalScore >= 50) {
            feedbackHTML += `<p class="alert alert-success">👍 <strong>Solid Foundation.</strong> The student understands basic dimensions but experienced minor mathematical logic slips. A targeted visual session will consolidate their learning.</p>`;
        } else {
            feedbackHTML += `<p class="alert alert-success" style="background: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.3); color: #fda4af;">⚠️ <strong>Core Re-instruction Recommended.</strong> The student is experiencing difficulty distinguishing direction-dependent vectors from basic scalars. Recommend concrete coordinate exercises.</p>`;
        }

        feedbackHTML += `<p style="margin-top:14px; font-size:13px; color:var(--text-secondary);">The assessor agent has packaged this structural map. Click below to command the Tutor Agent to construct a customized physics syllabus.</p>`;

        document.getElementById('assessor-analysis-text').innerHTML = feedbackHTML;
        
        // Save results to state for the Tutor Agent
        state.testResultsMap = resultsSummary;
    }

    function animateProgress(elementId, textId, percent) {
        const fill = document.getElementById(elementId);
        const text = document.getElementById(textId);
        
        fill.style.width = '0%';
        text.innerText = '0%';

        setTimeout(() => {
            fill.style.width = `${percent}%`;
            
            // Count up text
            let current = 0;
            const timer = setInterval(() => {
                if (current >= percent) {
                    text.innerText = `${percent}%`;
                    clearInterval(timer);
                } else {
                    current += 5;
                    if (current > percent) current = percent;
                    text.innerText = `${current}%`;
                }
            }, 30);
        }, 100);
    }

    // --- TUTOR LESSON PLAN CONTROLLER ---
    btnGenerateLesson.addEventListener('click', async () => {
        loadView('view-lesson');
        
        tutorChat.innerHTML = '';
        lessonPlanBody.innerHTML = `
            <div class="loading-state">
                <i class="fa-solid fa-circle-notch fa-spin"></i>
                <p>Tutor Agent is synthesizing your lesson plan. Please wait...</p>
            </div>
        `;

        addChatBubble(tutorChat, 'system', 'TutorAgent initialized.');
        await sleep(500);

        const thinkingBubble = addChatBubble(tutorChat, 'thinking', 'Analyzing diagnostic records...');

        try {
            // Request lesson plan markdown
            const lessonMarkdown = await agents.generateLessonPlan(
                state.studentName,
                state.selectedTheme,
                state.testResultsMap,
                (statusType, msg) => {
                    if (thinkingBubble) {
                        thinkingBubble.querySelector('span').innerText = msg;
                    }
                }
            );

            thinkingBubble.remove();
            addChatBubble(tutorChat, 'agent', `Hi ${state.studentName}! I have built your Vector lab. Let's study below. Scroll down and try the interactive canvas activities!`);

            // Parse and render markdown in workspace panel
            lessonPlanBody.innerHTML = `<div class="lesson-markdown">${parseMarkdown(lessonMarkdown)}</div>`;
            
            // If the lesson mentions vectors, render an embed sandbox in the lesson plan!
            // This is a premium touch - embedding a mini canvas right in the lesson plan body!
            const embedDiv = document.createElement('div');
            embedDiv.className = 'lesson-callout';
            embedDiv.innerHTML = `
                <h4>🛠️ Quick Embed Lab Grid</h4>
                <p>Test vector movements here. Endpoints are draggable!</p>
                <div class="canvas-container" style="height:250px; margin-top:12px;">
                    <canvas id="embed-sandbox-canvas"></canvas>
                </div>
            `;
            lessonPlanBody.querySelector('.lesson-markdown').appendChild(embedDiv);
            
            // Instantiate embedded canvas
            setTimeout(() => {
                state.sandboxInstance = new VectorSandbox('embed-sandbox-canvas', null);
            }, 100);

        } catch (err) {
            thinkingBubble.remove();
            addChatBubble(tutorChat, 'agent', `Error constructing lesson: ${err.message}`);
        }
    });

    // --- FULL SANDBOX SYNC ---
    function updateSandboxMetrics(data) {
        document.getElementById('vec-a-val').innerHTML = `X: ${data.vecA.x}, Y: ${data.vecA.y} <br> <strong>Magnitude: ${data.vecA.magnitude} units | Angle: ${data.vecA.angle}°</strong>`;
        document.getElementById('vec-b-val').innerHTML = `X: ${data.vecB.x}, Y: ${data.vecB.y} <br> <strong>Magnitude: ${data.vecB.magnitude} units | Angle: ${data.vecB.angle}°</strong>`;
        document.getElementById('vec-sum-val').innerHTML = `X: ${data.vecSum.x}, Y: ${data.vecSum.y} <br> <strong>Magnitude: ${data.vecSum.magnitude} units | Angle: ${data.vecSum.angle}°</strong>`;
    }

    btnClearSandbox.addEventListener('click', () => {
        if (state.sandboxFullInstance) {
            state.sandboxFullInstance.reset();
        }
    });

    // --- LIGHTWEIGHT MARKDOWN & LATEX RENDERER ---
    function parseMarkdown(md) {
        let html = md;

        // Escape HTML
        html = html
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Parse LaTeX blocks (double backslash or double dollar)
        // Match block math: \[ math \] or $$ math $$
        html = html.replace(/\\\[([\s\S]*?)\\\]/g, '<div class="math-block" style="text-align:center; margin:16px 0; font-family:Times, serif; font-size:16px; font-style:italic;">$1</div>');
        html = html.replace(/\$\$([\s\S]*?)\$\$/g, '<div class="math-block" style="text-align:center; margin:16px 0; font-family:Times, serif; font-size:16px; font-style:italic;">$1</div>');

        // Match inline math: \( math \)
        html = html.replace(/\\\(([\s\S]*?)\\\)/g, '<span class="math-inline" style="font-family:Times, serif; font-style:italic;">$1</span>');

        // Parse Headers
        html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');
        html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
        html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');

        // Parse Callout boxes
        html = html.replace(/<div class="lesson-callout">([\s\S]*?)<\/div>/g, '<div class="lesson-callout">$1</div>');

        // Tables
        const lines = html.split('\n');
        let inTable = false;
        let tableRows = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('|') && line.endsWith('|')) {
                if (!inTable) {
                    inTable = true;
                    tableRows = [];
                }
                // Skip separator rows like |---|---|
                if (line.includes('---')) continue;
                
                const cells = line.split('|').slice(1, -1).map(c => c.trim());
                tableRows.push(cells);
                lines[i] = ''; // remove line
            } else {
                if (inTable) {
                    inTable = false;
                    // Build HTML Table
                    let tableHTML = '<table>';
                    tableRows.forEach((row, rIdx) => {
                        tableHTML += '<tr>';
                        row.forEach(cell => {
                            const tag = rIdx === 0 ? 'th' : 'td';
                            tableHTML += `<${tag}>${cell}</${tag}>`;
                        });
                        tableHTML += '</tr>';
                    });
                    tableHTML += '</table>';
                    lines[i] = tableHTML + '\n' + lines[i];
                }
            }
        }
        html = lines.join('\n');

        // Bold
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Inline code
        html = html.replace(/`(.*?)`/g, '<code>$1</code>');

        // Bullet lists
        html = html.replace(/^\* (.*?)$/gm, '<li>$1</li>');
        html = html.replace(/^- (.*?)$/gm, '<li>$1</li>');
        
        // Wrap <li> sequences in <ul>
        // Very basic wrapper:
        html = html.replace(/(<li>.*?<\/li>\n?)+/gs, '<ul>$&</ul>');

        // Numbers lists
        html = html.replace(/^\d+\. (.*?)$/gm, '<li class="num-li">$1</li>');
        html = html.replace(/(<li class="num-li">.*?<\/li>\n?)+/gs, '<ol>$&</ol>');
        html = html.replace(/class="num-li"/g, ''); // cleanup

        // Paragraphs (double lines to paragraph)
        html = html.replace(/\n\n/g, '</p><p>');
        html = '<p>' + html + '</p>';
        
        // Clean up empty paragraphs
        html = html.replace(/<p>\s*<\/p>/g, '');
        html = html.replace(/<p><ul>/g, '<ul>').replace(/<\/ul><\/p>/g, '</ul>');
        html = html.replace(/<p><table>/g, '<table>').replace(/<\/table><\/p>/g, '</table>');
        html = html.replace(/<p><h1>/g, '<h1>').replace(/<\/h1><\/p>/g, '</h1>');
        html = html.replace(/<p><h2>/g, '<h2>').replace(/<\/h2><\/p>/g, '</h2>');
        html = html.replace(/<p><h3>/g, '<h3>').replace(/<\/h3><\/p>/g, '</h3>');
        
        return html;
    }

    // Helper functions
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
});
