const { ipcRenderer } = require('electron');

ipcRenderer.on('status-update', (event, data) => {
    // Actualizar servicios
    updatePanel('gemini', data.services.gemini);
    updatePanel('claude', data.services.claude);
    updatePanel('local', data.services.local);

    // Actualizar stats del sistema
    document.getElementById('sys-cpu').innerText = `CPU LOAD : ${data.system.cpuLoad}%`;
    document.getElementById('sys-ram').innerText = `RAM USAGE: ${data.system.ramUsed}GB / ${data.system.ramTotal}GB`;
    document.getElementById('sys-gpu').innerText = `SYS TEMP : ${data.system.gpuTemp}`;
    // Chequear paneles individuales para pintar la línea correspondiente de rojo
    const errGemini = data.services.gemini.status === 'ERROR';
    const errClaude = data.services.claude.status === 'ERROR';
    const errLocal = data.services.local.status === 'ERROR';
    const anyError = errGemini || errClaude || errLocal;

    const lineGemini = document.getElementById('magi-line-gemini');
    const lineClaude = document.getElementById('magi-line-claude');
    const lineLocal = document.getElementById('magi-line-local');
    const magiCenterText = document.getElementById('magi-center-text');
    const magiCircle = document.getElementById('magi-circle-center');
    
    // Puntos del EVA-01 Scanner
    const evaGemini = document.getElementById('eva-fail-gemini');
    const evaClaude = document.getElementById('eva-fail-claude');
    const evaLocal = document.getElementById('eva-fail-local');
    
    // Asignar clase a cada línea según su estado
    if (errGemini) {
        lineGemini.classList.add('magi-error-line');
        evaGemini.classList.add('eva-dot-error');
    } else {
        lineGemini.classList.remove('magi-error-line');
        evaGemini.classList.remove('eva-dot-error');
    }

    if (errClaude) {
        lineClaude.classList.add('magi-error-line');
        evaClaude.classList.add('eva-dot-error');
    } else {
        lineClaude.classList.remove('magi-error-line');
        evaClaude.classList.remove('eva-dot-error');
    }

    if (errLocal) {
        lineLocal.classList.add('magi-error-line');
        evaLocal.classList.add('eva-dot-error');
    } else {
        lineLocal.classList.remove('magi-error-line');
        evaLocal.classList.remove('eva-dot-error');
    }

    // Si CUALQUIERA falla, parpadear también el círculo y el texto MAGI
    if (anyError) {
        magiCircle.classList.add('magi-error-fill');
        magiCenterText.classList.add('magi-error-text');
    } else {
        magiCircle.classList.remove('magi-error-fill');
        magiCenterText.classList.remove('magi-error-text');
    }

    // Chequear si es un fallo global de internet (NO_NET)
    const isNoNet = data.services.gemini.code === 'NO_NET';
    const emergencyOverlay = document.getElementById('emergency-overlay');
    
    if (isNoNet) {
        if (emergencyOverlay.classList.contains('hidden')) {
            emergencyOverlay.classList.remove('hidden');
            startEmergencyCountdown(5 * 60 * 1000); // 5 minutos
        }
    } else {
        emergencyOverlay.classList.add('hidden');
        clearInterval(emergencyInterval);
    }
});

let emergencyInterval;
let emergencyEndTime;

function startEmergencyCountdown(duration) {
    emergencyEndTime = Date.now() + duration;
    clearInterval(emergencyInterval);
    
    emergencyInterval = setInterval(() => {
        const now = Date.now();
        const diff = emergencyEndTime - now;
        
        if (diff <= 0) {
            clearInterval(emergencyInterval);
            document.getElementById('countdown').innerText = "00:00:000";
            return;
        }
        
        const minutes = Math.floor(diff / 60000).toString().padStart(2, '0');
        const seconds = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        const ms = (diff % 1000).toString().padStart(3, '0');
        
        document.getElementById('countdown').innerText = `${minutes}:${seconds}:${ms}`;
    }, 16); // ~60fps para actualización fluida de milisegundos
}

function updatePanel(serviceId, data) {
    const panel = document.getElementById(`panel-${serviceId}`);
    if (!panel) return;

    const statusTextEl = panel.querySelector('.status-text');

    if (data.status === 'OK') {
        panel.classList.remove('status-error');
        panel.classList.add('status-ok');
        statusTextEl.innerText = 'ONLINE (ESTADO: OK)';
    } else {
        panel.classList.remove('status-ok');
        panel.classList.add('status-error');
        
        // Efecto épico de error MAGI
        statusTextEl.innerHTML = `¡FALLO DE CONEXIÓN!<br>ERROR ${data.code}<br>(RED PARPADEANTE)`;
    }
}
