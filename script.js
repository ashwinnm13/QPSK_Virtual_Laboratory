document.addEventListener("DOMContentLoaded", () => {
    // --- 1. NAVIGATION LOGIC ---
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.page-content');

    navButtons.forEach(btn => {
        btn.onclick = () => {
            const pageId = btn.getAttribute('data-page');
            navButtons.forEach(b => b.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(pageId).classList.add('active');
        };
    });

    // --- 2. QUIZ DATA & LOGIC ---
    const preQuestions = [
        { q: "What does 'Quadrature' imply in QPSK?", options: ["4 phases", "90° phase difference", "2 bits per symbol", "All of the above"], correct: 3 },
        { q: "In QPSK, if the bit rate is Rb, what is the symbol rate?", options: ["Rb", "2Rb", "Rb/2", "Rb/4"], correct: 2 }
    ];

    const postQuestions = [
        { q: "Which component is associated with the Sine carrier?", options: ["In-phase (I)", "Quadrature (Q)", "Amplitude", "Frequency"], correct: 1 },
        { q: "The constellation points in QPSK are usually located at which angles?", options: ["0, 90, 180, 270", "45, 135, 225, 315", "0, 45, 90, 135", "30, 60, 90, 120"], correct: 1 }
    ];

    function renderQuiz(containerId, questions) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        questions.forEach((item, qIdx) => {
            let qDiv = document.createElement('div');
            qDiv.className = 'quiz-item';
            qDiv.innerHTML = `<span class="quiz-q">${qIdx + 1}. ${item.q}</span><div class="quiz-options"></div>`;
            let optContainer = qDiv.querySelector('.quiz-options');
            
            item.options.forEach((opt, oIdx) => {
                let btn = document.createElement('button');
                btn.className = 'opt-btn';
                btn.innerText = opt;
                btn.onclick = () => {
                    const allOpts = optContainer.querySelectorAll('.opt-btn');
                    allOpts.forEach(b => b.style.pointerEvents = 'none'); // Lock question
                    if (oIdx === item.correct) {
                        btn.classList.add('correct');
                    } else {
                        btn.classList.add('wrong');
                        allOpts[item.correct].classList.add('correct');
                    }
                };
                optContainer.appendChild(btn);
            });
            container.appendChild(qDiv);
        });
    }
    renderQuiz('pretest-container', preQuestions);
    renderQuiz('posttest-container', postQuestions);

    // --- 3. INTERACTIVE BLOCK DIAGRAM ---
    let step = 1;
    const blocks = document.querySelectorAll('.diagram-block');
    const labArea = document.getElementById('labArea');

    blocks.forEach(block => {
        block.onclick = () => {
            if (parseInt(block.dataset.order) === step) {
                block.classList.add('completed');
                step++;
                if (step > blocks.length) {
                    labArea.classList.remove('lab-hidden');
                    labArea.classList.add('lab-visible');
                    drawScope();
                }
            }
        };
    });

    // --- 4. OSCILLOSCOPE CONTROLS ---
    let activeChannel = 1;
    const timeKnob = document.getElementById('timeKnob');
    const voltKnob = document.getElementById('voltKnob');
    const freqInput = document.getElementById('freqInput');
    const ampInput = document.getElementById('ampInput');

    // Knob event listeners
    [timeKnob, voltKnob, freqInput, ampInput].forEach(ctrl => {
        ctrl.oninput = () => {
            document.getElementById('timeVal').innerText = timeKnob.value + "x";
            document.getElementById('voltVal').innerText = voltKnob.value + "x";
            drawScope();
        };
    });

    document.querySelectorAll('.ch-tab').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.ch-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeChannel = parseInt(btn.dataset.ch);
            drawScope();
        };
    });

    // --- 5. SIGNAL PROCESSING & DRAWING ---
    function drawScope() {
        const bitStr = document.getElementById('bitInput').value.trim();
        const f_carrier = parseFloat(freqInput.value);
        const A_carrier = parseFloat(ampInput.value);
        const tScale = parseFloat(timeKnob.value);
        const vScale = parseFloat(voltKnob.value);

        if (!/^[01]+$/.test(bitStr) || bitStr.length === 0) return;

        const samples = 1000;
        const bitLen = bitStr.length;
        let t = [], inputNRZ = [], iBits = [], qBits = [];
        let carrI = [], carrQ = [], qpsk = [];

        for (let i = 0; i < samples; i++) {
            let time = (i / samples) * bitLen;
            t.push(time);

            // Channel 1: Serial Input
            let idx = Math.floor(time);
            inputNRZ.push(bitStr[idx] === '1' ? 1 : -1);

            // Channel 2: I & Q Splitting
            let symbolIdx = Math.floor(time / 2) * 2;
            let iVal = bitStr[symbolIdx] === '1' ? 1 : -1;
            let qVal = (symbolIdx + 1 < bitLen) ? (bitStr[symbolIdx + 1] === '1' ? 1 : -1) : 0;
            iBits.push(iVal);
            qBits.push(qVal);

            // Modulation
            let phase = (i / samples) * (bitLen / 2) * 2 * Math.PI * f_carrier;
            let ci = A_carrier * Math.cos(phase);
            let cq = A_carrier * Math.sin(phase);
            carrI.push(ci);
            carrQ.push(cq);
            qpsk.push((iVal * ci) - (qVal * cq));
        }

        let traces = [];
        let layout = {
            paper_bgcolor: 'black', plot_bgcolor: 'black',
            font: { color: '#00f0ff', size: 10 },
            margin: { t: 40, b: 40, l: 60, r: 40 },
            xaxis: { title: "Bit Intervals", range: [0, bitLen / tScale], gridcolor: '#1a2a4a' },
            yaxis: { gridcolor: '#1a2a4a', range: [-6 / vScale, 6 / vScale], title: "Amplitude (V)" }
        };

        if (activeChannel === 1) {
            traces.push({ x: t, y: inputNRZ, line: { color: 'yellow', shape: 'hv', width: 3 }, name: 'Input' });
        } 
        else if (activeChannel === 2) {
            // SEPARATED I & Q SUBPLOTS
            traces.push({ x: t, y: iBits, line: { color: '#00f0ff', shape: 'hv' }, name: 'I-Channel', yaxis: 'y' });
            traces.push({ x: t, y: qBits, line: { color: '#ff00ff', shape: 'hv' }, name: 'Q-Channel', yaxis: 'y2' });
            layout.grid = { rows: 2, columns: 1, pattern: 'independent' };
            layout.yaxis = { domain: [0.55, 1], range: [-1.5 / vScale, 1.5 / vScale], title: "I (Even)" };
            layout.yaxis2 = { domain: [0, 0.45], range: [-1.5 / vScale, 1.5 / vScale], title: "Q (Odd)" };
        }
        else if (activeChannel === 3) {
            traces.push({ x: t, y: carrI, line: { color: '#00f0ff' }, name: 'Cos Carrier' });
            traces.push({ x: t, y: carrQ, line: { color: '#ff00ff', dash: 'dot' }, name: 'Sin Carrier' });
        }
        else if (activeChannel === 4) {
            traces.push({ x: t, y: qpsk, line: { color: '#00ff99', width: 2 }, name: 'QPSK Out' });
            // Dynamic scaling for modulated wave
            let maxRange = (A_carrier * 1.5) / vScale;
            layout.yaxis.range = [-maxRange * 1.5, maxRange * 1.5];
        }
        else if (activeChannel === 5) {
            // CONSTELLATION MAP
            traces.push({ 
                x: [A_carrier, -A_carrier, -A_carrier, A_carrier], 
                y: [A_carrier, A_carrier, -A_carrier, -A_carrier], 
                mode: 'markers+text', text: ['11', '01', '00', '10'],
                textposition: 'top center', marker: { size: 12, color: '#ff00ff' },
                name: 'Symbols'
            });
            layout.xaxis = { title: "In-Phase", range: [-6, 6], gridcolor: '#1a2a4a' };
            layout.yaxis = { title: "Quadrature", range: [-6, 6], gridcolor: '#1a2a4a' };
        }

        Plotly.newPlot('scope', traces, layout, { responsive: true });
    }

    document.getElementById('runBtn').onclick = drawScope;

    document.querySelector('.glass-container').scrollTop = 0;
});

/**
 * Generic Quiz Submission Handler
 * @param {string} formId - The ID of the form being submitted
 * @param {number} total - Total number of questions
 */
function submitTest(formId, total) {
    const form = document.getElementById(formId);
    const data = new FormData(form);
    let score = 0;
    let answeredCount = 0;

    // Iterate through form data to calculate score
    for (let entry of data.entries()) {
        score += parseInt(entry[1]);
        answeredCount++;
    }

    // Validation: Ensure all questions are answered
    if (answeredCount < total) {
        alert(`Attention!\nPlease answer all ${total} questions before submitting.`);
        return;
    }

    // Percentage Calculation
    const percentage = (score / total) * 100;
    let message = "";

    // Professional Feedback Messages
    if (percentage === 100) message = "Excellent! You have a perfect grasp of QPSK concepts.";
    else if (percentage >= 60) message = "Good job! You have a solid understanding.";
    else message = "Review the Theory and Procedure sections to improve your understanding.";

    alert(`Quiz Result\n----------------\nScore: ${score} / ${total}\nGrade: ${percentage}%\n\n${message}`);
}

function generateResultsTable(bitstream) {
    const container = document.getElementById('dynamic-results-table');
    
    // Split bitstream into dibits (pairs)
    let dibits = bitstream.match(/.{1,2}/g);
    
    let tableHTML = `
        <table class="results-table">
            <thead>
                <tr>
                    <th>Dibit (Pair)</th>
                    <th>I-Component</th>
                    <th>Q-Component</th>
                    <th>Resultant Phase</th>
                </tr>
            </thead>
            <tbody>`;

    dibits.forEach(pair => {
        let i, q, phase;
        // Logic for mapping (Gray Coded)
        if(pair === "11") { i = "+1"; q = "+1"; phase = "45°"; }
        else if(pair === "01") { i = "-1"; q = "+1"; phase = "135°"; }
        else if(pair === "00") { i = "-1"; q = "-1"; phase = "225°"; }
        else if(pair === "10") { i = "+1"; q = "-1"; phase = "315°"; }
        else { i = "N/A"; q = "N/A"; phase = "N/A"; } // Handle odd bits

        tableHTML += `
            <tr>
                <td><strong>${pair}</strong></td>
                <td>${i}</td>
                <td>${q}</td>
                <td style="color: #00f2fe;">${phase}</td>
            </tr>`;
    });

    tableHTML += `</tbody></table>`;
    container.innerHTML = tableHTML;
}

// Example integration with your existing Run Button:
document.getElementById('runBtn').addEventListener('click', () => {
    const bits = document.getElementById('bitInput').value;
    if(bits.length % 2 !== 0) {
        alert("Please enter an even number of bits for QPSK (e.g., 8 bits).");
        return;
    }
    generateResultsTable(bits);
});