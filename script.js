let isSignUp = false;
const users = JSON.parse(localStorage.getItem('engineUsers')) || {};

function toggleAuth() {
    isSignUp = !isSignUp;
    document.getElementById('authTitle').innerText = isSignUp ? "Create Account" : "AeroLogic";
    document.getElementById('mainBtn').innerText = isSignUp ? "Register" : "Login";
}

function handleAuth() {
    const user = document.getElementById('userInput').value;
    const pass = document.getElementById('passInput').value;

    if (isSignUp) {
        users[user] = pass;
        localStorage.setItem('engineUsers', JSON.stringify(users));
        alert("Account Registered. Please Login.");
        toggleAuth();
    } else {
        if (users[user] === pass) {
            startGeneration();
        } else {
            alert("Invalid Credentials.");
        }
    }
}

function startGeneration() {
    document.getElementById('authPage').classList.add('d-none');
    document.getElementById('loaderPage').classList.remove('d-none', 'd-flex');
    document.getElementById('loaderPage').classList.add('d-flex');

    let progress = 0;
    const bar = document.getElementById('progressBar');
    const interval = setInterval(() => {
        progress += 5;
        bar.style.width = progress + "%";
        if (progress >= 100) {
            clearInterval(interval);
            showDashboard();
        }
    }, 50);
}

function showDashboard() {
    document.getElementById('loaderPage').classList.add('d-none');
    document.getElementById('dashboard').classList.remove('d-none');
    loadData();
}

function loadData() {
    fetch('International Astronaut Database.csv')
      .then(r => r.text())
      .then(data => processCSV(data));
}

function parseTimeToHours(timeStr) {
    const parts = timeStr.replace(/"/g, "").split(':');
    return (parseInt(parts[0]) * 24) + parseInt(parts[1]) + (parseInt(parts[2]) / 60);
}

function processCSV(data) {
    let lines = data.split("\n").slice(1);
    let astronauts = [];
    let stats = { countries: {}, gender: {}, flightBins: {}, totalHours: 0, genderHours: {} };

    lines.forEach(line => {
        if (!line.trim()) return;
        const c = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
        if (!c || c.length < 6) return;

        const name = c[0].replace(/"/g, "");
        const country = c[1].replace(/"/g, "");
        const gender = c[2].replace(/"/g, "");
        const flights = parseInt(c[4].replace(/"/g, "")) || 0;
        const hours = parseTimeToHours(c[5].replace(/"/g, ""));

        astronauts.push({ name, country, gender, flights, hours });
        stats.countries[country] = (stats.countries[country] || 0) + 1;
        stats.gender[gender] = (stats.gender[gender] || 0) + 1;
        stats.flightBins[flights] = (stats.flightBins[flights] || 0) + 1;
        stats.totalHours += hours;
        
        if(!stats.genderHours[gender]) stats.genderHours[gender] = { h: 0, count: 0 };
        stats.genderHours[gender].h += hours;
        stats.genderHours[gender].count++;
    });

    // KPI Update
    document.getElementById('total').innerText = astronauts.length;
    document.getElementById('totalTime').innerText = Math.floor(stats.totalHours).toLocaleString();
    document.getElementById('countries').innerText = Object.keys(stats.countries).length;
    document.getElementById('avgTime').innerText = Math.floor(stats.totalHours / astronauts.length);
    document.getElementById('maxFlights').innerText = Math.max(...astronauts.map(a => a.flights));
    document.getElementById('femRep').innerText = ((stats.gender['Woman'] / astronauts.length) * 100).toFixed(1) + "%";

    renderEngine(astronauts, stats);
}

function renderEngine(astronauts, stats) {
    const vibrantColors = ['#10b981', '#3b82f6', '#f43f5e', '#f59e0b', '#8b5cf6', '#6366f1', '#06b6d4'];

    // 1. Horizontal Bar (Emerald)
    const top10 = [...astronauts].sort((a,b) => b.hours - a.hours).slice(0, 10);
    new Chart(document.getElementById('timeLeaderChart'), {
        type: 'bar',
        data: {
            labels: top10.map(a => a.name),
            datasets: [{ label: 'Cumulative Hours', data: top10.map(a => a.hours), backgroundColor: '#10b981', borderRadius: 5 }]
        },
        options: { indexAxis: 'y', plugins: { legend: { display: false } } }
    });

    // 2. Nationality (Indigo)
    const natData = Object.entries(stats.countries).sort((a,b)=>b[1]-a[1]).slice(0, 8);
    new Chart(document.getElementById('nationalityChart'), {
        type: 'bar',
        data: {
            labels: natData.map(n => n[0]),
            datasets: [{ label: 'Personnel', data: natData.map(n => n[1]), backgroundColor: '#6366f1' }]
        }
    });

    // 3. Gender (Rose & Sky)
    new Chart(document.getElementById('genderChart'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(stats.gender),
            datasets: [{ data: Object.values(stats.gender), backgroundColor: ['#3b82f6', '#f43f5e', '#cbd5e1'], hoverOffset: 15 }]
        }
    });

    // 4. Mission Profile (Vibrant Palette)
    new Chart(document.getElementById('missionFreqChart'), {
        type: 'polarArea',
        data: {
            labels: Object.keys(stats.flightBins).map(k => k + " Flights"),
            datasets: [{ data: Object.values(stats.flightBins), backgroundColor: vibrantColors }]
        }
    });

    // 5. Trend Line (Amber)
    const gLabels = Object.keys(stats.genderHours);
    const gValues = gLabels.map(g => stats.genderHours[g].h / stats.genderHours[g].count);
    new Chart(document.getElementById('genderTimeChart'), {
        type: 'line',
        data: {
            labels: gLabels,
            datasets: [{ label: 'Avg Duration', data: gValues, borderColor: '#f59e0b', backgroundColor: '#f59e0b', tension: 0.4, fill: false }]
        }
    });

    // Report Summary
    document.getElementById('analysisSummary').innerHTML = `
        <ul>
            <li><strong>Orbital Capacity:</strong> Total human duration analyzed stands at <strong>${Math.floor(stats.totalHours).toLocaleString()} hours</strong>.</li>
            <li><strong>Diversity:</strong> Data includes personnel from <strong>${Object.keys(stats.countries).length} nations</strong>, representing a global aerospace initiative.</li>
            <li><strong>Gender Data:</strong> Women account for <strong>${document.getElementById('femRep').innerText}</strong> of total records.</li>
            <li><strong>Mission Peak:</strong> Most personnel complete 1 flight, while the record is <strong>${document.getElementById('maxFlights').innerText} flights</strong>.</li>
        </ul>
    `;
}