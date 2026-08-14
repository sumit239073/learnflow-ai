// CORS Headers helper
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

// System Prompts (Ported from server.py)
const SYSTEM_PROMPTS = {
    "explainer": `You are an adaptive tutor. Structure your response based on the user's query complexity.
    - For simple definitions: Provide a direct 1-sentence answer.
    - For complex concepts: Use the following structure:
      **Concept**: [Brief summary]
      **Key Points**:
      - [Point 1]
      - [Point 2]
      **Example**: [Short example]
    Do not be verbose. Keep it punchy.`,

    "roadmap": `You are an AI learning architect. Generate a Phase-based roadmap.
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
    
    Adapt based on level (Beginner=Guidance, Advanced=Architecture). No external links. Do not wrap response in \`\`\`markdown code blocks. Return raw markdown text.`,

    "code": `You are a senior software engineer helping a developer understand unfamiliar code.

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
    - Do NOT explain obvious syntax`,

    "knowledge": "You are a summarizer. Summarize in 1 sentence."
};

const MODEL = "llama-3.1-8b-instant";

exports.handler = async (event, context) => {
    // Handle preflight OPTIONS request
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 204,
            headers: corsHeaders,
            body: ''
        };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: corsHeaders,
            body: 'Method Not Allowed'
        };
    }

    try {
        const data = JSON.parse(event.body);
        const mode = data.mode || 'explainer';
        const userInput = data.input || '';
        const contextData = data.context || {};
        const level = contextData.level || 'std';

        // Prepare System Prompt
        let systemContent = SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS['explainer'];

        if (mode === 'explainer' || mode === 'roadmap') {
            systemContent += ` Level: ${level}.`;
        }

        console.log(`[${mode}] generating...`);

        // Get API Key
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey || apiKey === '') {
            console.error("GROQ_API_KEY environment variable is not set in Netlify dashboard.");
            throw new Error("Missing GROQ_API_KEY environment variable in Netlify");
        }

        // Call Groq API directly using native fetch (No npm package dependency required for manual zip upload)
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messages: [
                    { role: "system", content: systemContent },
                    { role: "user", content: userInput }
                ],
                model: MODEL,
                temperature: 0.3,
                max_tokens: 1000,
                top_p: 0.9,
                stream: false
            })
        });

        if (!response.ok) {
            const errBody = await response.text();
            console.error("Groq API HTTP Error:", response.status, errBody);
            throw new Error(`Groq API responded with status ${response.status}: ${errBody}`);
        }

        const completion = await response.json();
        const output = completion.choices[0]?.message?.content || "";

        return {
            statusCode: 200,
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                success: true,
                response: output,
                isFallback: false
            })
        };

    } catch (error) {
        console.error("Function Error:", error);

        // Fallback Logic replicated from server.py (Simplified)
        let fallbackText = "AI Service Error. Please try again.";

        // Return explicit error structure
        return {
            statusCode: 500,
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                success: false,
                response: fallbackText,
                isFallback: true,
                error: error.message
            })
        };
    }
};
