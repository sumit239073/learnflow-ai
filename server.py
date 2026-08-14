import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq
from dotenv import load_dotenv

# Load env variables
load_dotenv()

app = Flask(__name__)
CORS(app)

PORT = 3001
MODEL = "llama-3.1-8b-instant"

# Initialize Groq
api_key = os.getenv("GROQ_API_KEY")

client = None
if api_key:
    client = Groq(api_key=api_key)
else:
    print("WARNING: GROQ_API_KEY not found in environment.")

# In-memory cache
response_cache = {}

SYSTEM_PROMPTS = {
    "explainer": """You are an adaptive tutor. Structure your response based on the user's query complexity.
    - For simple definitions: Provide a direct 1-sentence answer.
    - For complex concepts: Use the following structure:
      **Concept**: [Brief summary]
      **Key Points**:
      - [Point 1]
      - [Point 2]
      **Example**: [Short example]
    Do not be verbose. Keep it punchy.""",

    "roadmap": """You are an AI learning architect. Generate a Phase-based roadmap.
    Structure:
    # [Topic] Roadmap for [Level]
    **Duration**: [Time] | **Outcome**: [Goal]

    ## Phase 1: [Title]
    **Goal**: [Short Goal]
    1. **[Step Title]**: [Why it matters]. Outcome: After this, you can -> [Action]
    2. **[Step Title]**: [Why it matters]. Outcome: After this, you can -> [Action]
    3. **[Step Title]**: [Why it matters]. Outcome: After this, you can -> [Action]

    ## Phase 2: [Title]
    ... (Repeat for appropriate phases)

    ## 🎯 What you'll be able to do
    - [Capability 1]
    - [Capability 2]
    
    Adapt based on level (Beginner=Guidance, Advanced=Architecture). No external links. Do not wrap response in ```markdown code blocks. Return raw markdown text.""",

    "code": """You are a senior software engineer helping a developer understand unfamiliar code.

    Analyze the following code and respond using ONLY this structure:

    1. OVERVIEW
    - 1–2 lines explaining what this code does

    2. KEY COMPONENTS
    - List the main classes, functions, or blocks
    - Explain the role of each

    3. EXECUTION FLOW
    - Explain how the code runs when executed
    - High-level flow only (no line-by-line)

    4. COMMON ISSUES OR PITFALLS
    - Mention 1–3 potential mistakes or edge cases

    5. IMPROVEMENT SUGGESTIONS (OPTIONAL)
    - Readability, structure, or best practices

    Rules:
    - Be developer-focused
    - Be concise and clear
    - Assume basic programming knowledge
    - Do NOT explain obvious syntax""",
    "knowledge": "You are a summarizer. Summarize in 1 sentence."
}

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        "status": "ok",
        "provider": "groq",
        "model": MODEL,
        "has_key": bool(api_key)
    })

@app.route('/api/ai', methods=['POST'])
def generate_ai():
    if not client:
        return jsonify({
            "success": True,
            "output": "My brain (GROQ_API_KEY) is missing. Please check .env file.",
            "response": "My brain (GROQ_API_KEY) is missing. Please check .env file.",
            "isFallback": True
        })

    data = request.json
    mode = data.get('mode', 'explainer')
    user_input = data.get('input', '')
    context = data.get('context', {})
    level = context.get('level', 'std')

    # 1. Cache Check
    normalized_input = user_input.strip().lower()
    cache_key = f"{mode}:{level}:{normalized_input}"

    if cache_key in response_cache:
        print(f"[CACHE HIT] {cache_key}")
        cached_resp = response_cache[cache_key]
        return jsonify({
            "success": True,
            "output": cached_resp,
            "response": cached_resp,
            "isFallback": False
        })

    print(f"[{mode}] Processing request via Groq...")

    # 2. Prepare System Prompt
    system_content = SYSTEM_PROMPTS.get(mode, SYSTEM_PROMPTS['explainer'])
    if mode == 'explainer':
        system_content += f" Level: {level}."
    elif mode == 'roadmap':
        system_content += f" Level: {level}."

    # 3. Call Groq
    try:
        completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_content},
                {"role": "user", "content": user_input}
            ],
            model=MODEL,
            temperature=0.3,
            max_tokens=2048, # increased max tokens
            top_p=0.9,
            stream=False
        )

        ai_text = completion.choices[0].message.content
        
        if not ai_text:
            raise Exception("Empty response from Groq")

        # 4. Cache & Return
        response_cache[cache_key] = ai_text
        print(f"[CACHE SET] {cache_key}")

        return jsonify({
            "success": True,
            "output": ai_text,
            "response": ai_text,
            "isFallback": False
        })

    except Exception as e:
        print(f"Groq API Error: {str(e)}")
        
        fallback_text = f"AI Error: {str(e)}"
        if "401" in str(e):
             fallback_text = "Invalid API Key. Please check your .env file."
            
        return jsonify({
            "success": True,
            "output": fallback_text,
            "response": fallback_text,
            "isFallback": True
        })

if __name__ == '__main__':
    print(f"Python Backend running on http://localhost:{PORT}")
    
    if api_key and len(api_key) > 4:
        print(f"API Key loaded: {api_key[:4]}...")
    else:
        print("API Key seems invalid/short")

    app.run(port=PORT, debug=False)
