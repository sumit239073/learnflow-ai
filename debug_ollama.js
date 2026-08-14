const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

async function diagnose() {
    console.log("--- Ollama Diagnostic ---");
    const baseURL = 'http://127.0.0.1:11434';

    // 1. Check Root
    try {
        console.log(`1. Pinging ${baseURL}...`);
        const res = await fetch(baseURL);
        if (res.ok) console.log("   [PASS] Service is UP.");
        else console.log(`   [FAIL] Service responding with status ${res.status}`);
    } catch (e) {
        console.log(`   [FAIL] Connection Error: ${e.message}`);
        return; // Stop if down
    }

    // 2. Check Models
    try {
        console.log(`2. Checking models at ${baseURL}/api/tags...`);
        const res = await fetch(`${baseURL}/api/tags`);
        const data = await res.json();
        const models = data.models || [];
        console.log(`   Found ${models.length} models:`, models.map(m => m.name));

        const hasLlama3 = models.some(m => m.name.includes('llama3'));
        if (hasLlama3) console.log("   [PASS] llama3 found.");
        else console.log("   [FAIL] llama3 NOT found. (You need to run 'ollama pull llama3')");

    } catch (e) {
        console.log(`   [FAIL] Model check error: ${e.message}`);
    }

    // 3. Test Generation
    try {
        console.log(`3. Testing Generation (tiny prompt)...`);
        const res = await fetch(`${baseURL}/api/generate`, {
            method: 'POST',
            body: JSON.stringify({
                model: 'llama3',
                prompt: 'hi',
                stream: false
            })
        });
        const json = await res.json();
        console.log(`   [PASS] Response: ${json.response}`);
    } catch (e) {
        console.log(`   [FAIL] Generation error: ${e.message}`);
    }

    console.log("-------------------------");
}

diagnose();
