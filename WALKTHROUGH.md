# LearnFlow AI - Walkthrough

## Overview
LearnFlow AI is a single-page web application designed to help learners and developers understand technology faster. It features a premium, dark-mode UI with glassmorphism effects.

## Features
1. **Smart Explainer Mode**:
   - Paste any concept or code.
   - Select your expertise level.
   - Get a structured, step-by-step explanation.

2. **Learning Path Generator**:
   - Enter a learning goal (e.g., "React").
   - Generate a tailor-made roadmap.

3. **Code Understanding Mode**:
   - Analyze code snippets for logic, purpose, and improvements.

4. **Knowledge Organizer**:
   - Save your favorite explanations and roadmaps locally.

## Development & Usage
- **Tech Stack**: HTML5, Vanilla CSS, Vanilla JavaScript.
- **AI Engine**: Currently uses a simulated local engine for instant, reliable demos without API keys.
- **Run Locally**:
  ```bash
  npm install
  npm run dev
  ```
- Open `http://localhost:5173/` in your browser.

## Customization
- **Theme**: Edit `style.css` variables (`--primary-color`, `--bg-dark`) to change the look.
- **AI Backend**: Connect the `mockGeminiAI` function in `app.js` to a real API endpoint when ready.
