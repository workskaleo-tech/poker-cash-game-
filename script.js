let sessions = JSON.parse(localStorage.getItem('pokerNL10')) || [];
const START_BR = 500.00; 
const GOAL_BR = 1000.00;
const BIG_BLIND = 0.10; 

function setTodayDate() {
    const inputDate = document.getElementById('input-date');
    if(inputDate) {
        const today = new Date();
        inputDate.value = today.toISOString().split('T')[0];
    }
}

function addSession() {
    const dateInput = document.getElementById('input-date');
    const handsInput = document.getElementById('input-hands');
    const gainInput = document.getElementById('input-gain');
    
    const hands = parseInt(handsInput.value);
    const gain = parseFloat(gainInput.value);
    const rawDate = dateInput.value;

    if (isNaN(hands) || isNaN(gain) || !rawDate) {
        alert("Merci de remplir tous les champs !");
        return;
    }

    const [year, month, day] = rawDate.split('-');
    const formattedDate = `${day}/${month}`;

    sessions.push({ 
        date: formattedDate, 
        fullDate: rawDate,
        hands, 
        gain 
    });

    const brDisplay = document.getElementById('total-br');
    if(brDisplay) {
        brDisplay.classList.add('profit-up');
        setTimeout(() => brDisplay.classList.remove('profit-up'), 500);
    }

    saveAndRefresh();
    handsInput.value = '';
    gainInput.value = '';
    setTodayDate();
}

function deleteSession(index) {
    if(confirm("Supprimer cette session ?")) {
        sessions.splice(index, 1);
        saveAndRefresh();
    }
}

function saveAndRefresh() {
    localStorage.setItem('pokerNL10', JSON.stringify(sessions));
    updateUI();
}

function updateUI() {
    let handsLabels = [0]; 
    let profitsNet = [0];  
    let totalHands = 0;
    let currentProfitNet = 0;
    let winningSessions = 0;
    
    const historyBody = document.getElementById('history-list');

    if(historyBody) {
        historyBody.innerHTML = sessions.map((s, index) => {
            totalHands += s.hands;
            currentProfitNet += s.gain;
            if (s.gain > 0) winningSessions++;
            
            handsLabels.push(totalHands);
            profitsNet.push(parseFloat(currentProfitNet.toFixed(2)));

            return `
                <tr>
                    <td style="color: #888;">${s.date}</td>
                    <td>${s.hands.toLocaleString()}</td>
                    <td style="color: ${s.gain >= 0 ? '#4ade80' : '#ff5555'}">${s.gain.toFixed(2)}€</td>
                    <td><button class="btn-delete" onclick="deleteSession(${index})">✕</button></td>
                </tr>
            `;
        }).join('');
    }

    let winrate = totalHands > 0 ? (currentProfitNet / BIG_BLIND) / (totalHands / 100) : 0;
    let successRate = sessions.length > 0 ? (winningSessions / sessions.length) * 100 : 0;
    
    let totalToGain = GOAL_BR - START_BR;
    let progression = (currentProfitNet / totalToGain) * 100;
    let safeProgression = Math.min(100, Math.max(0, progression));

    const brElem = document.getElementById('total-br');
    if(brElem) brElem.innerText = (START_BR + currentProfitNet).toFixed(2) + "€";
    
    const volumeElem = document.getElementById('total-volume');
    if (volumeElem) volumeElem.innerText = totalHands.toLocaleString();
    
    const winrateElem = document.getElementById('winrate');
    if(winrateElem) {
        winrateElem.innerText = (winrate >= 0 ? '+' : '') + winrate.toFixed(2) + " bb/100";
        winrateElem.style.color = winrate >= 0 ? '#4ade80' : '#ff5555';
    }

    const successElem = document.getElementById('success-rate');
    if(successElem) {
        successElem.innerText = successRate.toFixed(1) + "%";
        successElem.style.color = successRate >= 50 ? '#4ade80' : '#ffbb33';
    }

    const progTextElem = document.getElementById('br-progression-text');
    if (progTextElem) progTextElem.innerText = safeProgression.toFixed(1) + "%";
    
    const barFill = document.getElementById('progress-bar-fill');
    if(barFill) barFill.style.width = safeProgression + "%";

    renderChart(handsLabels, profitsNet);
}

function renderChart(labels, values) {
    const canvas = document.getElementById('myChart');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.4)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

    if (window.pokerChart) window.pokerChart.destroy();

    window.pokerChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Profit Net',
                data: values,
                borderColor: '#3b82f6',
                borderWidth: 4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#121212',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                backgroundColor: gradient,
                tension: 0.4 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 2000, easing: 'easeInOutQuart' },
            scales: {
                y: { 
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#888', callback: (v) => v + '€' } 
                },
                x: { 
                    type: 'linear',
                    grid: { display: false },
                    ticks: { color: '#888', callback: (v) => v >= 1000 ? (v/1000) + 'k' : v } 
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1e1e1e',
                    titleColor: '#3b82f6',
                    bodyColor: '#fff',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false
                }
            }
        }
    });
}

const bgCanvas = document.getElementById('bg-canvas');
if(bgCanvas) {
    const bgCtx = bgCanvas.getContext('2d');
    let particles = [];
    function initBg() {
        bgCanvas.width = window.innerWidth; bgCanvas.height = window.innerHeight;
        particles = [];
        for (let i = 0; i < 50; i++) {
            particles.push({ 
                x: Math.random()*bgCanvas.width, 
                y: Math.random()*bgCanvas.height, 
                sx: (Math.random()-0.5)*0.5, 
                sy: (Math.random()-0.5)*0.5 
            });
        }
    }
    function animateBg() {
        bgCtx.clearRect(0,0,bgCanvas.width,bgCanvas.height);
        bgCtx.fillStyle = "rgba(59, 130, 246, 0.2)";
        particles.forEach(p => {
            p.x+=p.sx; p.y+=p.sy;
            if(p.x<0||p.x>bgCanvas.width) p.sx*=-1; if(p.y<0||p.y>bgCanvas.height) p.sy*=-1;
            bgCtx.beginPath(); bgCtx.arc(p.x,p.y,2,0,Math.PI*2); bgCtx.fill();
        });
        requestAnimationFrame(animateBg);
    }
    window.addEventListener('resize', initBg);
    initBg(); animateBg();
}

function exportData() {
    const dataStr = JSON.stringify(sessions);
    const blob = new Blob([dataStr], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'poker-stats-export.json';
    link.click();
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ".json";
    input.onchange = e => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = event => {
            try {
                sessions = JSON.parse(event.target.result);
                saveAndRefresh();
            } catch (err) {
                alert("Fichier invalide !");
            }
        }
        reader.readAsText(file);
    }
    input.click();
}

function resetData() {
    if(confirm("Attention : cela va supprimer TOUTES vos sessions. Continuer ?")) {
        sessions = [];
        saveAndRefresh();
    }
}

setTodayDate();
updateUI();