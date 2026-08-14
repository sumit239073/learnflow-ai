const fs = require('fs');
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

async function verify() {
    console.log("Testing AI Endpoint...");
    try {
        const response = await fetch('http://localhost:3001/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'explainer',
                input: 'why is sky blue'
            })
        });

        const data = await response.json();

        // Log key details to file
        const output = `Status: ${response.status}\nIs Fallback: ${data.isFallback}\nOutput: ${data.output || data.response}\n`;

        fs.writeFileSync('verification_result.txt', output);
        console.log("Verification written to verification_result.txt");

    } catch (e) {
        fs.writeFileSync('verification_result.txt', `Error: ${e.message}`);
        console.error("Verification Error:", e.message);
    }
}

verify();
