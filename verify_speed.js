const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

async function checkSpeed() {
    const uniqueInput = `Define velocity ${Math.random()}`; // Random input to bypass cache

    console.log(`⏱️  Testing Fresh Request (Input: "${uniqueInput}")...`);
    const start = Date.now();

    try {
        const response = await fetch('http://127.0.0.1:3001/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'explainer',
                input: uniqueInput
            })
        });

        const data = await response.json();
        const duration = Date.now() - start;

        if (data.isFallback) {
            console.log(`⚠️  FALLBACK RECEIVED (Not AI)`);
        } else {
            console.log(`✅ AI Response: ${duration}ms`);
            console.log(`   Output: "${data.output.substring(0, 50)}..."`);
        }

        // Test Cache Hit
        console.log(`\n⏱️  Testing Cache Hit (Same Input)...`);
        const start2 = Date.now();
        await fetch('http://127.0.0.1:3001/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'explainer',
                input: uniqueInput
            })
        });
        const duration2 = Date.now() - start2;
        console.log(`⚡ Cache Response: ${duration2}ms`);

    } catch (e) {
        console.error("❌ Request Failed:", e.message);
    }
}

checkSpeed();
