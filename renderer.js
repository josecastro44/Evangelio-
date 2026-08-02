const { ipcRenderer } = require('electron');

ipcRenderer.on('status-update', (event, data) => {
    updatePanel('gemini', data.gemini);
    updatePanel('claude', data.claude);
    updatePanel('local', data.local);
});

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
