const http = require('http');

const port = 3000;

const server = http.createServer((req, res) => {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Servidor Local Funcionando OK\n');
});

server.listen(port, () => {
    console.log(`\n======================================================`);
    console.log(`[MAGI SYSTEM] Servidor Local de Prueba Iniciado.`);
    console.log(`Escuchando en http://localhost:${port}`);
    console.log(`\n¡PARA SIMULAR UN FALLO (Y VER EL PANEL ROJO),`);
    console.log(`PRESIONA "Ctrl + C" PARA DETENER ESTE SERVIDOR!`);
    console.log(`======================================================\n`);
});
