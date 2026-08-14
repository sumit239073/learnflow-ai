import Groq from "groq-sdk";

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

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

export default async function handler(req, res) {
    // Vercel handles CORS automatically if configured in vercel.json, 
    // but for debugging purposes in simple functions:
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { mode = 'explainer', input = '', context = {} } = req.body;
        const level = context.level || 'std';

        // 1. Prepare Prompt
        let systemContent = SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS['explainer'];
        if (mode === 'explainer' || mode === 'roadmap') {
            systemContent += ` Level: ${level}.`;
        }

        console.log(`[${mode}] Processing request via Groq...`);

        // 2. Call Groq
        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: systemContent },
                { role: "user", content: input }
            ],
            model: "llama-3.1-8b-instant",
            temperature: 0.3,
            max_tokens: 500,
            top_p: 0.9,
            stream: false
        });

        const aiText = completion.choices[0]?.message?.content || "";

        if (!aiText) {
            throw new Error("Empty response from Groq");
        }

        // 3. Return JSON
        return res.status(200).json({
            success: true,
            output: aiText,
            response: aiText,
            isFallback: false
        });

    } catch (error) {
        console.error("Groq API Error:", error);

        let fallbackText = "AI service interaction failed. Please check connection.";
        // Simple fallback logic similar to Netlify version
        if (req.body && req.body.mode === 'roadmap') {
            fallbackText = JSON.stringify([{ title: "Error", desc: "Could not generate roadmap (Fallback)." }]);
        }

        return res.status(200).json({
            success: true,
            output: fallbackText,
            response: fallbackText,
            isFallback: true
        });
    }
}
