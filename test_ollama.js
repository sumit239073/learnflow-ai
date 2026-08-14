const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

async function checkOllama() {
    console.log("Checking Ollama Connection...");
    try {
        // 1. Check Tags
        console.log("Fetching tags...");
        const response = await fetch('http://127.0.0.1:11434/api/tags');
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const data = await response.json();
        console.log("Models available:", data.models.map(m => m.name));

        // 2. Try simple chat with llama3.1
        console.log("\nAttempting Chat with llama3.1...");
        const chatRes = await fetch('http://127.0.0.1:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'llama3.1',
                messages: [{ role: 'user', content: 'hi' }],
                stream: false
            })
        });

        if (!chatRes.ok) {
            const errText = await chatRes.text();
            throw new Error(`Chat Status ${chatRes.status} - ${errText}`);
        }

        const chatData = await chatRes.json();
        console.log("Chat Success! Response:", chatData.message.content);

    } catch (e) {
        console.error("OLLAMA CHECK FAILED:", e.message);
        if (e.cause) console.error("Cause:", e.cause);
    }
}

checkOllama();
