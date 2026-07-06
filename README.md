# AegisEdu: Agentic Educational Companion
### 5-Day AI Agents Capstone Project Submission

AegisEdu is an educational platform powered by cooperative AI Agents designed to improve a student's learning capabilities. By dynamically assessing knowledge levels and tailoring custom interactive curriculum plans, AegisEdu aims to resolve the societal challenge of educational inequity and passive rote learning.

This repository implements the eighth-grade physics/math unit: **Vectors vs. Scalars and Vector Addition**.

---

## 🛠️ The Architecture: Multi-Agent System

AegisEdu splits the pedagogy workflow between two distinct, specialized agents that communicate to optimize the learning pipeline:

1. **Assessor Agent**:
   - **Role**: Kinematics Assessment & Diagnostics Specialist.
   - **Task**: Gathers the student's profile (name and interest theme like Space, Superheroes, or Sports) and synthesizes a fun, themed 4-question diagnostic quiz.
   - **Output**: Formulates questions in a structured format assessing scalar bounds, direction vectors, distance/displacement, and geometric addition. Analyzes student submissions and formats a diagnostic breakdown across skill dimensions.

2. **Tutor Agent**:
   - **Role**: Visual Physics & Math Pedagogy Tutor.
   - **Task**: Takes the Assessor Agent's diagnostic breakdown, reviews incorrect responses, and generates a personalized lesson plan in Markdown/LaTeX.
   - **Output**: Prescribes targeted analogies (themed after the student's interest), self-check exercises, and triggers interactive coordinate actions inside the Visual Vector Sandbox.

---

## 🎨 Interactive Visual Sandbox Playground

A custom HTML5 Canvas module is embedded directly within the tutor plan and the primary workspace.
- Students can drag the heads of **Vector A** (Blue) or **Vector B** (Purple) around a coordinate system.
- The engine dynamically maps **head-to-tail addition**, displaying the resulting **Vector A+B** (Gold) with real-time magnitude (size) and direction (angles in degrees).
- This bridge between abstract numbers and tangible shapes solves a primary bottleneck in middle-school math education.

---

## 🚀 Getting Started

Since AegisEdu is written using clean, client-side HTML, CSS, and Javascript, it runs directly in any modern browser without complex compilation dependencies.

### Running Locally
To launch AegisEdu, simple host the directory using any local web server.
For example, if you have Python installed, run this command in your terminal:
```bash
python -m http.server 8000
```
Then open your browser and navigate to:
`http://localhost:8000`

### Setup Gemini API Integration
1. Click the **Gear Icon** (Settings) in the top-right corner of the AegisEdu dashboard.
2. Enter your Gemini API key (you can generate a free key instantly in [Google AI Studio](https://ai.google.dev/)).
3. Select your model (`gemini-1.5-flash` or `gemini-1.5-pro`).
4. Click **Save Settings**. 

*If no API key is specified, AegisEdu automatically runs in high-fidelity simulation mode using local pre-engineered curriculum sets, making it fully functional out-of-the-box!*
