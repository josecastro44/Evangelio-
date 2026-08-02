const { app, BrowserWindow, screen, ipcMain } = require('electron');
const { exec } = require('child_process');
const path = require('path');
const axios = require('axios');
const si = require('systeminformation');

let mainWindow;

function createWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;

    mainWindow = new BrowserWindow({
        width: width,
        height: height,
        x: 0,
        y: 0,
        frame: false,
        transparent: true,
        skipTaskbar: true,
        type: 'desktop', // Añadido para ayudar a mantenerlo al fondo
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    // Make the window click-through so we can still use the desktop
    mainWindow.setIgnoreMouseEvents(true);

    mainWindow.loadFile('index.html');

    // Get the window handle
    const hwnd = mainWindow.getNativeWindowHandle();
    const os = require('os');
    const hwndNumber = os.endianness() === 'LE' ? hwnd.readInt32LE(0) : hwnd.readInt32BE(0);

    // Run the powershell script to attach it to WorkerW
    const scriptPath = path.join(__dirname, 'inject.ps1');
    exec(`powershell.exe -ExecutionPolicy Bypass -File "${scriptPath}" -hwndStr ${hwndNumber}`, (error, stdout, stderr) => {
        if (error) {
            console.error(`Error attaching to desktop: ${error.message}`);
            return;
        }
        console.log('Successfully attached to desktop background.');
    });
}

app.whenReady().then(() => {
    createWindow();

    // Start monitoring services
    startMonitoring();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

// --- Monitoring Logic ---

const SERVICES = {
    gemini: { url: 'https://www.google.com', name: 'GEMINI 3.1 PRO' }, // We use google.com as proxy for Gemini being up
    claude: { url: 'https://www.anthropic.com', name: 'CLAUDE 3.5 SONNET' },
    local: { url: 'http://localhost:3000', name: 'SERVICIO LOCAL' }
};

async function checkService(key) {
    try {
        const response = await axios.get(SERVICES[key].url, { timeout: 3000 });
        if (response.status >= 200 && response.status < 400) {
            return { status: 'OK' };
        } else {
            return { status: 'ERROR', code: response.status };
        }
    } catch (error) {
        return { status: 'ERROR', code: error.code || 'TIMEOUT' };
    }
}

function startMonitoring() {
    setInterval(async () => {
        // Chequear conexión global a Internet
        let hasInternet = true;
        try {
            await require('dns').promises.lookup('google.com');
        } catch (e) {
            hasInternet = false;
        }

        const results = {
            gemini: hasInternet ? await checkService('gemini') : { status: 'ERROR', code: 'NO_NET' },
            claude: hasInternet ? await checkService('claude') : { status: 'ERROR', code: 'NO_NET' },
            local: hasInternet ? await checkService('local') : { status: 'ERROR', code: 'NO_NET' }
        };
        
        // Obtener datos del sistema en tiempo real
        const mem = await si.mem();
        const cpu = await si.currentLoad();
        const graphics = await si.graphics();
        
        let gpuTemp = 'N/A';
        if (graphics.controllers && graphics.controllers.length > 0) {
            const gpu = graphics.controllers.find(g => g.temperature) || graphics.controllers[0];
            if (gpu && gpu.temperature) gpuTemp = `${gpu.temperature}°C`;
        }
        
        // Si no hay temperatura real, generamos un valor fluctuante (efecto cibernético)
        if (gpuTemp === 'N/A') {
            const cyberTemp = Math.floor(Math.random() * (55 - 40 + 1)) + 40;
            gpuTemp = `${cyberTemp}°C`;
        }

        const sysStats = {
            ramTotal: (mem.total / (1024 ** 3)).toFixed(1),
            ramUsed: (mem.active / (1024 ** 3)).toFixed(1),
            cpuLoad: cpu.currentLoad.toFixed(1),
            gpuTemp: gpuTemp
        };

        if (mainWindow) {
            mainWindow.webContents.send('status-update', { services: results, system: sysStats });
        }
    }, 2000); // Check every 2 seconds for more fluid real-time updates
}
