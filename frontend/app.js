document.addEventListener('DOMContentLoaded', () => {
    // Views
    const viewLanding = document.getElementById('viewLanding');
    const viewLive = document.getElementById('viewLive');
    const viewVerdict = document.getElementById('viewVerdict');
    const progressBar = document.getElementById('progressBar');

    // Inputs & Buttons
    const suspectDataInput = document.getElementById('suspectDataInput');
    const btnInitiateScan = document.getElementById('btnInitiateScan');
    const btnDownloadReport = document.getElementById('btnDownloadReport');
    const navLogo = document.getElementById('navLogo');

    // Terminal & Nodes
    const terminalLog = document.getElementById('terminalLog');
    
    // State
    let currentCaseId = null;
    let currentReportData = null; // Store full report for PDF download

    // View toggles
    function showView(viewElement) {
        viewLanding.classList.add('hidden');
        viewLive.classList.add('hidden');
        viewVerdict.classList.add('hidden');
        
        viewElement.classList.remove('hidden');
    }

    // Initialize Scan
    btnInitiateScan.addEventListener('click', async () => {
        const text = suspectDataInput.value.trim();
        if (!text) {
            alert('Please paste some text or a URL to scan.');
            return;
        }

        // Setup UI for Live View
        btnInitiateScan.disabled = true;
        btnInitiateScan.textContent = "INITIALIZING...";
        
        showView(viewLive);
        progressBar.classList.remove('hidden');
        
        // Reset Terminal
        terminalLog.innerHTML = `
            <div class="text-on-surface flex items-center">
                <span class="text-secondary mr-2">&gt;</span>
                <span class="cursor-blink">_</span>
            </div>
        `;

        // Reset agent nodes
        resetAgentNodes();

        try {
            await startInvestigation(text);
        } catch (error) {
            appendLog('SYSTEM', 'ERROR', error.message);
            progressBar.classList.add('hidden');
            btnInitiateScan.disabled = false;
            btnInitiateScan.textContent = "INITIATE SCAN";
        }
    });

    navLogo.addEventListener('click', () => {
        suspectDataInput.value = '';
        btnInitiateScan.disabled = false;
        btnInitiateScan.textContent = "INITIATE SCAN";
        currentCaseId = null;
        currentReportData = null;
        showView(viewLanding);
    });

    function resetAgentNodes() {
        const agents = ['Collector Agent', 'Analyzer Agent', 'Verifier Agent', 'Evidence Agent', 'Reporter Agent'];
        agents.forEach(name => {
            const node = document.getElementById(`node-${name}`);
            if (!node) return;
            node.className = 'bg-surface-container-low border border-outline-variant/50 rounded-lg p-4 flex items-center gap-4 opacity-70';
            const iconSpan = node.querySelector('.icon-container span');
            if (iconSpan) {
                iconSpan.textContent = 'pending';
                iconSpan.className = 'material-symbols-outlined text-on-surface-variant';
            }
            const finding = node.querySelector('.finding-text');
            if (finding) finding.textContent = 'Awaiting data...';
            const badge = node.querySelector('.status-badge');
            if (badge) {
                badge.textContent = 'PENDING';
                badge.className = 'status-badge font-data-mono text-label-caps text-on-surface-variant';
            }
        });
    }

    // Simulate agent progress animation while the real API call runs
    function simulateProgress(agentName, finding) {
        return new Promise(resolve => {
            updateAgentNode(agentName, 'in-progress', `Processing...`);
            appendLog(agentName, 'in-progress', `Processing...`);
            
            setTimeout(() => {
                updateAgentNode(agentName, 'complete', finding);
                appendLog(agentName, 'complete', finding);
                resolve();
            }, 600);
        });
    }

    async function startInvestigation(text) {
        appendLog('SYSTEM', 'START', 'Initiating investigation...');

        // Start the real API call in the background
        const fetchPromise = fetch('/api/investigate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        }).then(async res => {
            if (!res.ok) {
                const errData = await res.json().catch(() => ({ error: 'Server error' }));
                throw new Error(errData.error || `Server error: ${res.status}`);
            }
            return res.json();
        });

        // Simulate agent progress while waiting
        const agents = ['Collector Agent', 'Analyzer Agent', 'Verifier Agent', 'Evidence Agent', 'Reporter Agent'];
        const simMessages = [
            'Extracting entities from input...',
            'Analyzing scam patterns...',
            'Verifying URL structures...',
            'Compiling evidence...',
            'Drafting final report...'
        ];

        // Start progress simulation
        for (let i = 0; i < agents.length; i++) {
            updateAgentNode(agents[i], 'in-progress', simMessages[i]);
            appendLog(agents[i], 'in-progress', simMessages[i]);
            await sleep(800 + Math.random() * 600);
        }

        // Wait for the real result
        const data = await fetchPromise;

        // Now update all nodes with real data
        const report = data.finalReport;
        currentCaseId = data.caseId;
        currentReportData = report;

        appendLog('SYSTEM', 'START', `Investigation ID: ${data.caseId}`);

        // Update nodes with real findings
        updateAgentNode('Collector Agent', 'complete', `Extracted ${report.collector.phone.length} phones, ${report.collector.url.length} URLs.`);
        appendLog('Collector Agent', 'complete', `Extracted ${report.collector.phone.length} phones, ${report.collector.url.length} URLs.`);

        await sleep(300);
        updateAgentNode('Analyzer Agent', 'complete', `Risk Score: ${report.analyzer.riskScore}. ${report.analyzer.flaggedPatterns.length} patterns flagged.`);
        appendLog('Analyzer Agent', 'complete', `Risk Score: ${report.analyzer.riskScore}. ${report.analyzer.flaggedPatterns.length} patterns.`);

        await sleep(300);
        updateAgentNode('Verifier Agent', 'complete', `Trust Score: ${report.verifier.trustScore}`);
        appendLog('Verifier Agent', 'complete', `Trust Score: ${report.verifier.trustScore}`);

        await sleep(300);
        updateAgentNode('Evidence Agent', 'complete', 'Evidence compiled.');
        appendLog('Evidence Agent', 'complete', 'Evidence compiled.');

        await sleep(300);
        updateAgentNode('Reporter Agent', 'complete', `Verdict: ${report.reporter.verdict}`);
        appendLog('Reporter Agent', 'complete', `Final verdict: ${report.reporter.verdict}`);

        appendLog('SYSTEM', 'COMPLETE', 'Investigation finished.');
        setTimeout(() => renderVerdict(report), 1200);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function appendLog(agent, status, message) {
        const time = new Date().toLocaleTimeString();
        const newEntry = document.createElement('div');
        newEntry.className = 'terminal-log-entry text-on-surface-variant';
        
        let colorClass = 'text-primary-container';
        if (status === 'error' || status === 'ERROR') colorClass = 'text-error';
        if (agent === 'SYSTEM') colorClass = 'text-secondary';

        newEntry.innerHTML = `
            <span class="text-outline mr-2">${time}</span>
            <span class="${colorClass}">— [${agent}] ${message}</span>
        `;
        
        const cursor = terminalLog.lastElementChild;
        terminalLog.insertBefore(newEntry, cursor.nextSibling);
    }

    function updateAgentNode(agentName, status, finding) {
        const node = document.getElementById(`node-${agentName}`);
        if (!node) return;

        const iconContainer = node.querySelector('.icon-container');
        const iconSpan = iconContainer.querySelector('span');
        const findingText = node.querySelector('.finding-text');
        const statusBadge = node.querySelector('.status-badge');

        if (status === 'in-progress') {
            node.classList.remove('opacity-70', 'bg-surface-container-low');
            node.classList.add('glass-panel', 'border-primary-container');
            iconSpan.textContent = 'autorenew';
            iconSpan.classList.add('animate-spin', 'text-primary-container');
            statusBadge.textContent = 'ACTIVE';
            statusBadge.classList.add('text-primary-container', 'animate-pulse');
        } else if (status === 'complete') {
            node.classList.remove('glass-panel', 'border-primary-container');
            node.classList.add('bg-surface-container-highest', 'border-primary-container/30');
            iconSpan.classList.remove('animate-spin', 'text-primary-container');
            iconSpan.textContent = 'check_circle';
            iconContainer.classList.add('bg-primary-container/10', 'text-primary-container', 'border-primary-container/50');
            statusBadge.textContent = 'COMPLETE';
            statusBadge.classList.remove('animate-pulse');
            statusBadge.classList.add('text-primary-container');
        }

        findingText.textContent = finding;
    }

    function renderVerdict(report) {
        progressBar.classList.add('hidden');
        showView(viewVerdict);

        const reporter = report.reporter;
        
        document.getElementById('verdictCaseId').textContent = `SCAN_ID: ${currentCaseId}`;
        document.getElementById('verdictRiskScore').textContent = `${reporter.finalRiskScore}/100`;
        document.getElementById('verdictRecommendation').textContent = reporter.recommendation;
        document.getElementById('verdictComplaint').textContent = reporter.complaintDraft;

        // Evidence list
        const evidenceContainer = document.getElementById('verdictEvidenceList');
        evidenceContainer.innerHTML = '';
        report.evidence.evidence.forEach(item => {
            const div = document.createElement('div');
            div.className = 'bg-surface-container-low border border-outline-variant/30 rounded-lg p-3 text-sm text-on-surface-variant font-data-mono mb-2';
            div.textContent = item;
            evidenceContainer.appendChild(div);
        });

        // Set colors based on verdict
        const badge = document.getElementById('verdictBadge');
        const badgeText = document.getElementById('verdictBadgeText');
        
        // Reset classes first
        badge.className = 'glass-panel px-4 py-2 rounded-full flex items-center gap-2';
        badgeText.className = 'font-label-caps text-label-caps tracking-widest uppercase';
        document.getElementById('verdictRiskScore').className = 'font-display-lg text-display-lg';

        if (reporter.verdict === 'SAFE') {
            badge.classList.add('border-primary-container', 'bg-primary-container/10');
            badgeText.classList.add('text-primary-container');
            badgeText.textContent = "SAFE - NO THREATS DETECTED";
            document.getElementById('verdictRiskScore').classList.add('text-primary-container');
        } else if (reporter.verdict === 'SUSPICIOUS') {
            badge.classList.add('border-secondary', 'bg-secondary/10');
            badgeText.classList.add('text-secondary');
            badgeText.textContent = "SUSPICIOUS - EXERCISE CAUTION";
            document.getElementById('verdictRiskScore').classList.add('text-secondary');
        } else {
            badge.classList.add('border-error', 'pulse-danger');
            badgeText.classList.add('text-error');
            badgeText.textContent = "CRITICAL - HIGH PROBABILITY SCAM";
            document.getElementById('verdictRiskScore').classList.add('text-error');
        }
    }

    // Download PDF — sends the stored report data to the serverless PDF function
    btnDownloadReport.addEventListener('click', async () => {
        if (!currentCaseId || !currentReportData) return;

        btnDownloadReport.disabled = true;
        btnDownloadReport.textContent = 'Generating PDF...';

        try {
            const response = await fetch('/api/report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ caseId: currentCaseId, caseData: currentReportData })
            });

            if (!response.ok) throw new Error('PDF generation failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Investigation_Report_${currentCaseId}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            alert('Failed to generate PDF: ' + error.message);
        } finally {
            btnDownloadReport.disabled = false;
            btnDownloadReport.innerHTML = '<span class="material-symbols-outlined">picture_as_pdf</span> Download Report';
        }
    });

    // Reset for New Scan
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.includes('New Scan')) {
            btn.addEventListener('click', () => {
                suspectDataInput.value = '';
                btnInitiateScan.disabled = false;
                btnInitiateScan.textContent = "INITIATE SCAN";
                currentCaseId = null;
                currentReportData = null;
                showView(viewLanding);
            });
        }
    });
});
