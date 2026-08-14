// --- LANDING PAGE LOGIC (Global & Reliable) ---
// Defined immediately so onclick works even before DOMContentLoaded
console.log('App.js executing top-level');

window.launchApp = function () {
    // Debug log only
    console.log('Launch App Triggered [Global Top-Level]');

    const landingView = document.getElementById('landing-view');
    const appView = document.getElementById('app-view');

    if (!landingView || !appView) {
        console.error('Views not found - DOM might not be ready yet');
        // If called too early, try again after small delay
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', window.launchApp);
        }
        return;
    }

    document.body.style.cursor = 'wait';

    // Force transition
    appView.style.display = 'block';
    appView.classList.remove('hidden');
    landingView.style.opacity = '0';
    landingView.style.transition = 'opacity 0.5s ease';

    setTimeout(() => {
        landingView.style.display = 'none';
        document.body.style.cursor = 'default';
        appView.style.opacity = '1';
    }, 500);
};

document.addEventListener('DOMContentLoaded', () => {
    // START: State & Config
    const state = {
        savedItems: JSON.parse(localStorage.getItem('learnflow_knowledge')) || [],
        currentUserLevel: 'intermediate',
        currentMode: 'explainer'
    };

    // DOM Elements - Navigation
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    const pageTitle = document.getElementById('page-title');

    // DOM Elements - Explainer
    const btnExplain = document.getElementById('btn-explain');
    const inputExplain = document.getElementById('explainer-input');
    const levelExplain = document.getElementById('explainer-level');
    const outputExplainer = document.getElementById('explainer-output');

    // DOM Elements - Roadmap
    const btnGeneratePath = document.getElementById('btn-generate-path');
    const inputGoal = document.getElementById('roadmap-goal');
    const outputRoadmap = document.getElementById('roadmap-output');
    const levelSegments = document.querySelectorAll('.segment-control .segment');

    // DOM Elements - Code
    const btnAnalyzeCode = document.getElementById('btn-analyze-code');
    const inputCode = document.getElementById('code-input');
    const outputCode = document.getElementById('code-analysis-output');

    // DOM Elements - Knowledge
    const gridKnowledge = document.getElementById('knowledge-grid');
    const emptyKnowledge = document.getElementById('knowledge-empty');

    // --- NAVIGATION LOGIC ---
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Update Nav UI
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Update View
            const targetMode = item.dataset.mode;
            state.currentMode = targetMode;

            views.forEach(v => {
                v.classList.remove('active-view');
                if (v.id === `view-${targetMode}`) {
                    v.classList.add('active-view');
                }
            });

            // Update Title
            const titleMap = {
                'explainer': 'Smart Explainer',
                'roadmap': 'Learning Path Generator',
                'code': 'Code Understanding',
                'knowledge': 'Knowledge Organizer'
            };
            pageTitle.textContent = titleMap[targetMode];

            // Refresh specific views if needed
            if (targetMode === 'knowledge') renderKnowledge();
        });
    });

    // --- LANDING PAGE LOGIC (Global definition moved to top) ---
    // See top of file for window.launchApp definition

    // Keep delegation as backup
    document.addEventListener('click', (e) => {
        const target = e.target;
        // Scroll Handler only
        if (target.matches('#btn-how-it-works') || target.closest('#btn-how-it-works')) {
            const previewSection = document.getElementById('preview');
            if (previewSection) previewSection.scrollIntoView({ behavior: 'smooth' });
        }
    });
    const generateAIResponse = async (task, content, context) => {
        try {
            // Map frontend Task names to Backend Modes
            const modeMap = {
                'explain': 'explainer',
                'roadmap': 'roadmap',
                'analyze': 'code',
                'summarize': 'knowledge'
            };

            const mode = modeMap[task] || 'explainer';

            const response = await fetch('/api/ai', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    mode: mode,
                    input: content,
                    context: context
                })
            });

            if (!response.ok) {
                // If backend returns 500 or any error, THROW to catch block
                // which will return the safe fallback
                throw new Error("Backend Error");
            }

            const data = await response.json();

            if (data.isFallback) {
                showFallbackNotification();
            }

            // Handle Roadmap specifically to ensure it allows loose JSON
            if (task === 'roadmap') {
                return data.response;
            }

            return data.response;

        } catch (error) {
            console.error("AI Request Failed (Client Side Catch):", error);

            // STRICT REQUIREMENT: NEVER SHOW ERROR MESSAGE
            showFallbackNotification(); // Show the toast

            // Return a safe fallback string immediately so UI doesn't break
            // We duplicate the simple fallback text here in case backend is totally dead

            if (task === 'roadmap') {
                return JSON.stringify([
                    { title: "Standard Learning Path (Basic Mode)", desc: "Starting with a fundamental overview." },
                    { title: "Core Concepts", desc: "Focusing on key syntax and structure." },
                    { title: "Advanced Topics", desc: "Exploring best practices and optimization." }
                ]);
            }

            // New "Basic Mode" explanation - NO "Service Alert"
            return `### Basic Explanation\n\nI am currently operating in basic mode.\n\n**Topic:** ${content}\n\n1.  **Overview**: This is a fundamental concept.\n2.  **Key Point**: Focus on the core logic.\n3.  **Advice**: Practice with simple examples first.`;
        }
    };

    // --- INTERACTION HANDLERS ---

    // 1. Smart Explainer
    btnExplain.addEventListener('click', async () => {
        const text = inputExplain.value.trim();
        if (!text) return;

        // UI Loading State
        outputExplainer.classList.remove('hidden');
        const loader = outputExplainer.querySelector('.loading-indicator');
        const content = outputExplainer.querySelector('.result-content');
        const actions = outputExplainer.querySelector('.result-actions');

        loader.classList.remove('hidden');
        content.innerHTML = '';
        actions.classList.add('hidden');

        // Call AI
        const result = await generateAIResponse('explain', text, { level: levelExplain.value });

        // Render Result
        loader.classList.add('hidden');
        content.innerHTML = parseMarkdown(result);
        actions.classList.remove('hidden');

        // Setup Save Button
        const saveBtn = actions.querySelector('.save-btn');
        saveBtn.onclick = () => saveToKnowledge('Explanation', text.substring(0, 30) + '...', result);

        // Smart Actions Logic
        document.getElementById('btn-simplify').onclick = async () => {
            loader.classList.remove('hidden');
            content.innerHTML = '';
            const newContext = { level: 'beginner', modifier: 'simplify', context: result };
            const simplified = await generateAIResponse('explain', `Simplify this explanation: ${text}`, newContext);
            loader.classList.add('hidden');
            content.innerHTML = parseMarkdown(simplified);
        };

        document.getElementById('btn-deepen').onclick = async () => {
            loader.classList.remove('hidden');
            content.innerHTML = '';
            const newContext = { level: 'expert', modifier: 'deepen', context: result };
            const deepened = await generateAIResponse('explain', `Deep dive into: ${text}`, newContext);
            loader.classList.add('hidden');
            content.innerHTML = parseMarkdown(deepened);
        };
    });



    // 2. Learning Path Generator
    // Segment Control Logic
    levelSegments.forEach(seg => {
        seg.addEventListener('click', () => {
            levelSegments.forEach(s => s.classList.remove('active'));
            seg.classList.add('active');
        });
    });

    btnGeneratePath.addEventListener('click', async () => {
        const goal = inputGoal.value.trim();
        if (!goal) return;

        // UI setup
        outputRoadmap.classList.remove('hidden');
        const timelineContainer = outputRoadmap.querySelector('.timeline-container');
        timelineContainer.innerHTML = '<div class="loading-indicator"><span>Generating Roadmap...</span></div>';

        // Call AI
        const activeLevel = document.querySelector('.segment-control .segment.active').dataset.value;
        const resultMarkdown = await generateAIResponse('roadmap', goal, { level: activeLevel });

        // Render Result (Markdown)
        // We reuse the timeline-container but inject markdown content
        timelineContainer.innerHTML = `<div class="markdown-body">${parseMarkdown(resultMarkdown)}</div>`;

        // Setup Save Button
        const saveBtn = outputRoadmap.querySelector('.save-btn');
        saveBtn.onclick = () => saveToKnowledge('Roadmap', `Roadmap: ${goal}`, resultMarkdown);
    });

    // 3. Code Understanding
    btnAnalyzeCode.addEventListener('click', async () => {
        const code = inputCode.value.trim();
        if (!code) return;

        const outputDiv = document.getElementById('code-analysis-output');
        outputDiv.innerHTML = `
             <div class="loading-indicator" style="height:100px">
                <div class="spinner"></div>
                <span>Analyzing Logic...</span>
            </div>
        `;

        const result = await generateAIResponse('analyze', code, {});
        outputDiv.innerHTML = `<div class="markdown-body">${parseMarkdown(result)}</div>`;

        // Enable Save
        const saveBtn = document.querySelector('#view-code .save-btn');
        saveBtn.disabled = false;
        saveBtn.onclick = () => saveToKnowledge('Code Analysis', 'Code Snippet Analysis', result);
    });


    // --- UTILITIES ---

    // --- UTILITIES ---

    function saveToKnowledge(type, title, content) {
        const newItem = {
            id: Date.now(),
            type,
            title,
            content,
            date: new Date().toLocaleDateString()
        };
        state.savedItems.unshift(newItem);
        localStorage.setItem('learnflow_knowledge', JSON.stringify(state.savedItems));

        // Visual Feedback
        const btn = document.activeElement;
        const originalText = btn.textContent;
        btn.textContent = 'Saved!';
        setTimeout(() => btn.textContent = originalText, 2000);

        // If in knowledge view, refresh
        if (state.currentMode === 'knowledge') {
            renderKnowledgeList();
        }
    }

    // --- KNOWLEDGE BASE LOGIC ---

    // DOM Elements for Knowledge Base
    const kbList = document.getElementById('knowledge-list');
    const kbDetail = document.getElementById('knowledge-detail');
    const kbSearch = document.getElementById('kb-search');
    const emptyState = document.getElementById('knowledge-empty-state');
    const detailContent = document.getElementById('detail-content-area');

    // Detail Elements
    const detailTitle = document.getElementById('detail-title');
    const detailBody = document.getElementById('detail-body');
    const detailType = document.getElementById('detail-type');
    const detailDate = document.getElementById('detail-date');
    const btnDelete = document.getElementById('btn-delete');
    const btnCopy = document.getElementById('btn-copy');

    let selectedItemId = null;

    // Search Handler
    if (kbSearch) {
        kbSearch.addEventListener('input', (e) => {
            renderKnowledgeList(e.target.value);
        });
    }

    // Delete Handler
    if (btnDelete) {
        btnDelete.addEventListener('click', () => {
            if (!selectedItemId) return;
            state.savedItems = state.savedItems.filter(i => i.id !== selectedItemId);
            localStorage.setItem('learnflow_knowledge', JSON.stringify(state.savedItems));

            selectedItemId = null;
            renderKnowledgeList(kbSearch.value);
            renderKnowledgeDetail(null);
        });
    }

    // Copy Handler
    if (btnCopy) {
        btnCopy.addEventListener('click', () => {
            const item = state.savedItems.find(i => i.id === selectedItemId);
            if (item) {
                navigator.clipboard.writeText(item.content)
                    .then(() => alert('Copied to clipboard!')); // Simple feedback
            }
        });
    }

    function renderKnowledge() {
        // Initial render entry point
        renderKnowledgeList();
        // Reset detail view
        renderKnowledgeDetail(null);
    }

    function renderKnowledgeList(searchTerm = '') {
        kbList.innerHTML = '';

        const filtered = state.savedItems.filter(item =>
            item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.content.toLowerCase().includes(searchTerm.toLowerCase())
        );

        if (filtered.length === 0) {
            kbList.innerHTML = '<div style="padding:20px; color:var(--text-muted); text-align:center;">No items found</div>';
            return;
        }

        filtered.forEach(item => {
            const el = document.createElement('div');
            el.className = `kb-item ${selectedItemId === item.id ? 'active' : ''}`;
            el.onclick = () => {
                selectedItemId = item.id;
                renderKnowledgeList(kbSearch.value); // Re-render to update active state
                renderKnowledgeDetail(item);
            };
            el.innerHTML = `
                <div class="item-title">${item.title}</div>
                <div class="item-date">${item.date} • ${item.type}</div>
            `;
            kbList.appendChild(el);
        });
    }

    function renderKnowledgeDetail(item) {
        if (!item) {
            emptyState.classList.remove('hidden');
            detailContent.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        detailContent.classList.remove('hidden');

        detailTitle.textContent = item.title;
        detailType.textContent = item.type;
        detailDate.textContent = item.date;
        detailBody.innerHTML = parseMarkdown(item.content);
    }

    // Improved Markdown Parser
    function parseMarkdown(text) {
        if (!text) return '';

        // 1. Clean outer code blocks/JSON wrappers if present
        let html = text.replace(/^```(markdown|json)?\s*[\n\r]|```\s*$/g, '');

        // 2. Escape HTML to prevent injection (basic)
        html = html
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        html = html
            // H1
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            // H2
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            // H3
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            // Bold
            .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
            // Italic
            .replace(/\*(.*?)\*/gim, '<em>$1</em>')
            // Ordered Lists (Basic support - naive but functional for this use case)
            .replace(/^\d+\.\s+(.*)/gm, '<ol><li>$1</li></ol>')
            // Unordered Lists
            .replace(/^\s*-\s+(.*)/gm, '<ul><li>$1</li></ul>')
            // Code Blocks
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            // Inline Code
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            // Line breaks (Simple)
            .replace(/\n/g, '<br>');

        // Cleanup lists (merge adjacent ul/ol)
        // This is a simple regex-based approach to merge adjacent lists
        html = html.replace(/<\/ol><br><ol>/g, '');
        html = html.replace(/<\/ul><br><ul>/g, '');
        html = html.replace(/<\/ol>\s*<ol>/g, '');
        html = html.replace(/<\/ul>\s*<ul>/g, '');

        return html;
    }

    function showFallbackNotification() {
        // specific check to avoid duplicates
        if (document.getElementById('fallback-toast')) return;

        const toast = document.createElement('div');
        toast.id = 'fallback-toast';
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(255, 165, 0, 0.9);
            color: #fff;
            padding: 12px 20px;
            border-radius: 8px;
            font-family: sans-serif;
            font-size: 0.9rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 9999;
            pointer-events: none;
            opacity: 0;
            transform: translateY(10px);
            transition: opacity 0.3s, transform 0.3s;
        `;
        toast.textContent = "⚠️ AI is running in fallback mode";
        document.body.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        // Hide after 5 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    // --- MOBILE MENU LOGIC ---
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const sidebar = document.querySelector('.sidebar');

    if (btnMobileMenu && sidebar) {
        btnMobileMenu.addEventListener('click', () => {
            console.log('Mobile menu clicked');
            sidebar.classList.toggle('mobile-open');
        });

        // Close sidebar when clicking a nav item (on mobile)
        const navItemsMobile = document.querySelectorAll('.nav-item');
        navItemsMobile.forEach(item => {
            item.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('mobile-open');
                }
            });
        });

        // Simple close on click outside logic
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                sidebar.classList.contains('mobile-open') &&
                !sidebar.contains(e.target) &&
                !btnMobileMenu.contains(e.target)) {
                sidebar.classList.remove('mobile-open');
            }
        });
    }
});
