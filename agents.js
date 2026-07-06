/**
 * Agents Module - Handles the Assessor and Tutor Agents logic and Gemini API calls
 * For AegisEdu Capstone Project
 */

class AgentOrchestrator {
    constructor() {
        this.apiKey = localStorage.getItem('gemini_api_key') || '';
        this.model = localStorage.getItem('gemini_model') || 'gemini-1.5-flash';
    }

    setCredentials(apiKey, model) {
        this.apiKey = apiKey;
        this.model = model;
        localStorage.setItem('gemini_api_key', apiKey);
        localStorage.setItem('gemini_model', model);
    }

    hasKey() {
        return this.apiKey && this.apiKey.trim().length > 0;
    }

    // Call Google's Gemini API directly from browser
    async callGemini(systemInstruction, prompt, isJson = false) {
        if (!this.hasKey()) {
            throw new Error("No API key configured");
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
        
        const requestBody = {
            contents: [
                {
                    parts: [
                        { text: prompt }
                    ]
                }
            ],
            systemInstruction: {
                parts: [
                    { text: systemInstruction }
                ]
            }
        };

        if (isJson) {
            requestBody.generationConfig = {
                responseMimeType: "application/json"
            };
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg = errData.error?.message || `HTTP ${response.status}`;
            throw new Error(errMsg);
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }

    /**
     * Assessor Agent: Generates custom assessment based on student profile & theme
     */
    async generateTest(studentName, theme, onProgress) {
        const systemPrompt = `You are the Assessor Agent, a specialist in math & physics pedagogy for middle schoolers (Grade 8).
Your goal is to evaluate the student's understanding of:
1. Scalars (magnitude only, e.g., speed, distance, mass, temperature)
2. Vectors (magnitude and direction, e.g., velocity, displacement, force)
3. The real-world difference (e.g. speed vs velocity, distance vs displacement)
4. Vector addition conceptually.

You must design a customized 4-question multiple-choice quiz.
The theme of the quiz must be: "${theme}". Customize the questions, answers, and context around this theme to make it fun for an 8th grader.
Return ONLY a valid JSON object matching this structure:
{
  "themeName": "Title of the assessment",
  "intro": "A short introductory story setting up the theme",
  "questions": [
    {
      "id": 1,
      "category": "scalar", // scalar, vector, displacement, or addition
      "text": "Question text...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0, // index of correct answer in the options array (0-3)
      "explanation": "Why this answer is correct in simple terms for an 8th grader."
    }
  ]
}`;

        const prompt = `Generate a customized 8th-grade Vector vs Scalar quiz for a student named "${studentName}" who loves the theme "${theme}". Make it engaging!`;

        onProgress("thinking", "Assessor Agent is drafting questions themed around " + theme + "...");

        if (!this.hasKey()) {
            // High fidelity mock fallback
            await new Promise(resolve => setTimeout(resolve, 1500));
            onProgress("status", "Analyzing theme context & structural standards...");
            await new Promise(resolve => setTimeout(resolve, 1000));
            return this.getMockTest(studentName, theme);
        }

        try {
            const resultText = await this.callGemini(systemPrompt, prompt, true);
            return JSON.parse(resultText);
        } catch (e) {
            console.error("Gemini API error, falling back to mock:", e);
            onProgress("error", "Failed to reach Gemini API. Activating local companion engine...");
            await new Promise(resolve => setTimeout(resolve, 1500));
            return this.getMockTest(studentName, theme);
        }
    }

    /**
     * Tutor Agent: Analyzes test results and creates a custom lesson plan
     */
    async generateLessonPlan(studentName, theme, testResults, onProgress) {
        const systemPrompt = `You are the Tutor Agent, an encouraging and highly visual Grade 8 physics/math tutor.
Your job is to analyze the student's quiz responses, identify conceptual gaps, and present a highly personalized lesson plan in Markdown format.

The lesson plan should include:
1. **Diagnosis**: Address the student (${studentName}) by name, tell them what they did great, and identify exactly where they got confused (e.g. mixing up speed and velocity, or neglecting direction).
2. **Concept Explanations**: Teach Scalar vs. Vector using the theme "${theme}". Provide concrete analogies (e.g., GPS directions for vectors, thermometer for scalars).
3. **Dynamic Sandbox Tasks**: Challenge the student to open the "Vector Sandbox" and perform a specific action (e.g. 'Drag Vector A to 5 units North and Vector B to 5 units East to see the resulting force').
4. **Summary Table**: Create a markdown comparison table of Vector vs. Scalar.

Keep the tone fun, supportive, and perfect for an 8th grader. Use bold text, bullet points, tables, and callouts to make it visually striking.`;

        const resultsJson = JSON.stringify(testResults);
        const prompt = `Create a custom lesson plan for ${studentName} based on these quiz results: ${resultsJson}. The theme was ${theme}.`;

        onProgress("thinking", "Tutor Agent is analyzing assessment data...");
        await new Promise(resolve => setTimeout(resolve, 1200));
        onProgress("thinking", "Tutor Agent is building visual explanation models...");

        if (!this.hasKey()) {
            await new Promise(resolve => setTimeout(resolve, 1500));
            return this.getMockLesson(studentName, theme, testResults);
        }

        try {
            return await this.callGemini(systemPrompt, prompt, false);
        } catch (e) {
            console.error("Gemini API error, falling back to mock:", e);
            onProgress("error", "API connection issue. Tutor Agent is falling back to local curriculum repository...");
            await new Promise(resolve => setTimeout(resolve, 1500));
            return this.getMockLesson(studentName, theme, testResults);
        }
    }

    // High fidelity mock database for local demo
    getMockTest(name, theme) {
        if (theme === 'space') {
            return {
                themeName: "Cosmic Odyssey Assessment",
                intro: `Welcome to the Space Operations Deck, Cadet ${name}! To clear the ship for launch, our onboard diagnostic computer needs to test your sensor-reading capabilities in kinematics. Let's analyze motion and direction!`,
                questions: [
                    {
                        id: 1,
                        category: "scalar",
                        text: "Your spaceship is traveling at a constant rate of 40,000 kilometers per hour. Is this speed a Scalar or Vector quantity?",
                        options: [
                            "Scalar (because it only has a size/amount, no direction)",
                            "Vector (because space travel always goes in a direction)",
                            "Scalar (because it has both speed and acceleration)",
                            "Vector (because ships have a massive cargo weight)"
                        ],
                        answer: 0,
                        explanation: "Speed is a scalar quantity. It tells us 'how fast' something is moving, but doesn't tell us 'which way'. It only has size (magnitude)."
                    },
                    {
                        id: 2,
                        category: "vector",
                        text: "To avoid space debris, the pilot fires the maneuvering thrusters due North with a force of 1200 Newtons. Why is this thruster force classified as a Vector?",
                        options: [
                            "Because it is very strong",
                            "Because it is applied in outer space",
                            "Because it has both size (1200 Newtons) and direction (due North)",
                            "Because it represents the fuel mass consumed"
                        ],
                        answer: 2,
                        explanation: "Force is a vector! To describe force completely, you must state both how hard you push/pull (magnitude) and which way you are pushing/pulling (direction)."
                    },
                    {
                        id: 3,
                        category: "displacement",
                        text: "Your spacecraft sails 8 lightyears North, then makes a sharp turn and sails 6 lightyears West. What is your total distance traveled vs your displacement?",
                        options: [
                            "Distance is 14 lightyears, Displacement is 10 lightyears North-West",
                            "Distance is 10 lightyears, Displacement is 14 lightyears North-West",
                            "Distance is 2 lightyears, Displacement is 10 lightyears North",
                            "Both are 14 lightyears, because direction doesn't matter"
                        ],
                        answer: 0,
                        explanation: "Distance is the total path length (8 + 6 = 14 lightyears). Displacement is a vector representing the straight-line shortcut from start to finish (forming a right triangle: 8² + 6² = 64 + 36 = 100, which has a square root of 10)."
                    },
                    {
                        id: 4,
                        category: "addition",
                        text: "If solar winds push your cargo capsule East with a velocity vector of 3 units, and your booster rocket accelerates it East with 4 units, what is the combined resultant velocity vector?",
                        options: [
                            "1 unit East (they fight each other)",
                            "5 units North-East",
                            "7 units East (they add together directly)",
                            "12 units East (they multiply together)"
                        ],
                        answer: 2,
                        explanation: "Since both vectors point in the exact same direction (East), we can add their magnitudes directly: 3 + 4 = 7 units East!"
                    }
                ]
            };
        } else if (theme === 'superhero') {
            return {
                themeName: "Superhero Academy Entrance Exam",
                intro: `Greetings, Recruit ${name}! Welcome to the Hero Training Center. Let's see if you can calculate velocities and forces to save the city from falling structures!`,
                questions: [
                    {
                        id: 1,
                        category: "scalar",
                        text: "Windstorm flies around the city skyscrapers at a speed of 250 miles per hour. Is speed a scalar or vector quantity?",
                        options: [
                            "Vector (because superheroes fly fast)",
                            "Scalar (because it has magnitude but no direction)",
                            "Vector (because skyscrapers have high coordinates)",
                            "Scalar (because it has direction but no magnitude)"
                        ],
                        answer: 1,
                        explanation: "Speed is scalar. It tells us how fast a hero moves but does not specify a compass direction."
                    },
                    {
                        id: 2,
                        category: "vector",
                        text: "Gravity pulls a falling bus downward with a force of 20,000 Newtons. Why is this force a Vector?",
                        options: [
                            "Because it has a size (20,000 Newtons) and a specific direction (downward)",
                            "Because it is destructive",
                            "Because gravity has no mass",
                            "Because the bus is static"
                        ],
                        answer: 0,
                        explanation: "Forces are vectors. Gravity pulls objects with a specific magnitude in a specific direction (straight down)."
                    },
                    {
                        id: 3,
                        category: "displacement",
                        text: "A speedster runs 4 blocks East to grab a citizen, then turns around and runs 4 blocks West back to the center. What is their total distance vs total displacement?",
                        options: [
                            "Distance: 8 blocks, Displacement: 8 blocks West",
                            "Distance: 8 blocks, Displacement: 0 blocks (returned to start)",
                            "Distance: 0 blocks, Displacement: 8 blocks East",
                            "Distance: 4 blocks, Displacement: 4 blocks East"
                        ],
                        answer: 1,
                        explanation: "Distance is total steps taken (4 + 4 = 8 blocks). Displacement is the final change in position. Since the speedster started and ended at the same spot, displacement is 0 blocks!"
                    },
                    {
                        id: 4,
                        category: "addition",
                        text: "Lumina flies 8 meters North, then flies 6 meters East. What is her resulting displacement from her starting point?",
                        options: [
                            "14 meters North-East",
                            "2 meters West",
                            "10 meters North-East (using the Pythagorean theorem)",
                            "48 meters North-East"
                        ],
                        answer: 2,
                        explanation: "Displacement is the hypotenuse shortcut from start to finish. North and East form a 90° angle. A² + B² = C² (8² + 6² = 64 + 36 = 100. √100 = 10 meters)."
                    }
                ]
            };
        } else {
            return {
                themeName: "Sports Kinematics Assessment",
                intro: `Hello Coach ${name}! Let's examine the dynamics of ball trajectories and wind vectors. Understanding forces is the key to planning winning plays!`,
                questions: [
                    {
                        id: 1,
                        category: "scalar",
                        text: "A tennis ball is clocked on radar at 110 miles per hour. Is this speed scalar or vector?",
                        options: [
                            "Vector (tennis balls curve)",
                            "Scalar (it specifies how fast, but not which direction)",
                            "Vector (because it crossed the net)",
                            "Scalar (because temperature was hot)"
                        ],
                        answer: 1,
                        explanation: "Speed is scalar because it has magnitude (110 mph) but no direction. If we said '110 mph North-East', it would be velocity (a vector)."
                    },
                    {
                        id: 2,
                        category: "vector",
                        text: "A golfer swings and hits a ball. The wind exerts a force of 15 Newtons due West on the ball in mid-air. Why is this wind force a Vector?",
                        options: [
                            "Because it is variable",
                            "Because it has both size (15 Newtons) and a specified direction (West)",
                            "Because it slows the ball down",
                            "Because West is cold"
                        ],
                        answer: 1,
                        explanation: "Wind force has direction (West) and magnitude (15 Newtons), which makes it a vector."
                    },
                    {
                        id: 3,
                        category: "displacement",
                        text: "A baseball player hits a home run and runs all the way around the square diamond (360 feet total) back to home plate. What is their distance and displacement?",
                        options: [
                            "Distance: 360 feet, Displacement: 0 feet (since home plate is the starting position)",
                            "Distance: 0 feet, Displacement: 360 feet",
                            "Distance: 90 feet, Displacement: 90 feet",
                            "Both are 360 feet"
                        ],
                        answer: 0,
                        explanation: "Distance traveled is the path length (360 feet). Displacement measures how far the player ended up from home plate. Since they returned to home plate, displacement is 0 feet!"
                    },
                    {
                        id: 4,
                        category: "addition",
                        text: "A swimmer crosses a river. They swim due East with a velocity vector of 4 units, but the river current flows due South with a velocity vector of 3 units. What is the swimmer's actual resultant speed?",
                        options: [
                            "7 units (straight adding)",
                            "1 unit (subtracting)",
                            "5 units (adding vectors head-to-tail, forming a 3-4-5 right triangle)",
                            "12 units"
                        ],
                        answer: 2,
                        explanation: "Because East and South are perpendicular, the vectors form a right triangle. Resultant magnitude is √(4² + 3²) = √(16 + 9) = √25 = 5 units."
                    }
                ]
            };
        }
    }

    getMockLesson(name, theme, results) {
        // Evaluate the answers to draft a highly realistic diagnosed report
        const totalCorrect = results.filter(r => r.correct).length;
        const gotScalarWrong = !results.find(r => r.category === 'scalar')?.correct;
        const gotVectorWrong = !results.find(r => r.category === 'vector')?.correct;
        const gotDispWrong = !results.find(r => r.category === 'displacement')?.correct;
        const gotAddWrong = !results.find(r => r.category === 'addition')?.correct;

        let themeIcon = "🚀";
        let themeAnalogy = "Spaceships navigating stars";
        if (theme === 'superhero') {
            themeIcon = "🦸";
            themeAnalogy = "Superheroes sprinting and lifting buildings";
        } else if (theme === 'sports') {
            themeIcon = "⚽";
            themeAnalogy = "Soccer balls kicked across fields";
        }

        let diagnosisText = "";
        if (totalCorrect === 4) {
            diagnosisText = `**Awesome job, ${name}! You scored 100%!** You have fully mastered the distinction between vectors and scalars. Our focus today will be to reinforce your vector addition skills and explore high-level vector diagrams.`;
        } else {
            diagnosisText = `**Great effort, ${name}! You answered ${totalCorrect} out of 4 questions correctly.** 
            
            Let's break down where you succeeded and where we have room to learn:
            ${gotScalarWrong ? `- **Scalars**: You had some trouble distinguishing values that *only* have a size from vectors. Remember, speed does *not* care about direction!` : `- **Scalars**: Spot-on! You understand that scalar values like speed and mass do not have directions.`}
            ${gotVectorWrong ? `- **Vectors**: You were slightly confused about forces. Remember: a push or pull is always in a direction, so force is always a vector!` : `- **Vectors**: Excellent! You correctly identified that forces are vectors.`}
            ${gotDispWrong ? `- **Distance vs Displacement**: You got tripped up on the path vs. change of position. If you start and end at the same point, your displacement is *always* zero, no matter how far you walked!` : `- **Distance vs Displacement**: You nailed it! You understand that displacement is a straight-line shortcut with direction.`}
            ${gotAddWrong ? `- **Vector Addition**: The math for perpendicular vectors was a bit tricky. We will visual this on the canvas sandbox now!` : `- **Vector Addition**: Great job adding vectors using geometry.`}`;
        }

        return `
# Vector vs. Scalar: Personalized Learning Lab for ${name} ${themeIcon}

## 1. Diagnostic Summary
${diagnosisText}

---

## 2. Vectors vs. Scalars: The Core Rules

In mathematics and physics, physical quantities are grouped into two categories:

| Feature | **Scalar** | **Vector** |
|:---|:---|:---|
| **What is it?** | Only has size (magnitude). | Has **both** size (magnitude) and **direction**. |
| **Simple Question** | *"How much?"* | *"How much, and in what direction?"* |
| **Examples** | Distance, Speed, Mass, Temp, Time | Displacement, Velocity, Force, Acceleration |
| **Visual representation** | A single number (e.g. 25°C) | An arrow pointing in space |

### ${themeIcon} The ${theme.charAt(0).toUpperCase() + theme.slice(1)} Analogy:
* **Scalar**: The temperature of your thrusters is \`500°C\` (only a size, no direction). The speed of your ship is \`50 mph\` (no direction).
* **Vector**: To dock, you apply a force of \`500 Newtons downward\` (magnitude is 500, direction is downward). Your velocity is \`50 mph North\` (magnitude is 50, direction is North).

---

## 3. Interactive Lab: Visualizing Vector Addition

A major stumbling block in math is adding vectors. When you add scalars, you just add numbers: \`3kg + 4kg = 7kg\`. 
But when you add vectors, direction matters! 

### 📐 Let's perform head-to-tail addition:
1. Lay down **Vector A** starting at origin.
2. Put the tail of **Vector B** at the tip of **Vector A**.
3. Draw the gold arrow (**Resultant**) from the start of A to the end of B.

<div class="lesson-callout">
    <h4>🔬 Dynamic Laboratory Challenge:</h4>
    <p>Go to the **Vector Sandbox** on the top menu. Drag the blue handle for **Vector A** to coordinates (4, 3) (which has a magnitude of 5 units). Next, drag the purple handle of **Vector B** to (-2, 4). Observe how the gold vector (Resultant A+B) automatically shifts!</p>
</div>

### ❓ Self-Check Challenge:
If you walk 4 units East (Vector A) and then 3 units North (Vector B), your total distance is **7 units** (scalar). But your straight-line displacement (resultant vector) forms a right triangle:
\\[A^2 + B^2 = C^2\\]
\\[4^2 + 3^2 = 16 + 9 = 25\\]
\\[\\text{Displacement} = \\sqrt{25} = 5 \\text{ units North-East}\\]
`;
    }
}
