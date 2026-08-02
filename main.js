const { app, BrowserWindow, screen, ipcMain } = require('electron');
const { exec } = require('child_process');
const path = require('path');
const axios = require('axios');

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
    // Electron returns a Buffer. We need the integer value for the PowerShell script.
    // The handle is usually 4 bytes on 32-bit and 8 bytes on 64-bit. We can read it as a pointer.
    const hwndStr = hwnd.readInt32LE(0).toString();

    // Run the powershell script to attach it to WorkerW
    const scriptPath = path.join(__dirname, 'inject.ps1');
    exec(`powershell.exe -ExecutionPolicy Bypass -File "${scriptPath}" -hwndStr ${hwndStr}`, (error, stdout, stderr) => {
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
        const results = {
            gemini: await checkService('gemini'),
            claude: await checkService('claude'),
            local: await checkService('local')
        };
        
        if (mainWindow) {
            mainWindow.webContents.send('status-update', results);
        }
    }, 5000); // Check every 5 seconds
}
