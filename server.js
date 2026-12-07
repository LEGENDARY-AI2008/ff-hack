/**
 * FF Proxy Relay Server
 * Acts as an HTTP CONNECT proxy + TCP relay
 * Low-latency, optimised for mobile game traffic (Free Fire / Garena)
 */

const net = require('net');
const http = require('http');

const PORT = process.env.PORT || 3000;
const PROXY_PORT = process.env.PROXY_PORT || 8080;

// --- HTTP CONNECT proxy (what Happs VPN / HTTP Injector uses) ---
const proxyServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('FF Relay OK');
});

proxyServer.on('connect', (req, clientSocket, head) => {
  const [host, portStr] = req.url.split(':');
  const port = parseInt(portStr, 10) || 443;

  console.log(`CONNECT ${host}:${port} from ${clientSocket.remoteAddress}`);

  const serverSocket = net.connect(port, host, () => {
    clientSocket.write(
      'HTTP/1.1 200 Connection Established\r\n' +
      'Proxy-Agent: FF-Relay/1.0\r\n' +
      '\r\n'
    );

    if (head && head.length) serverSocket.write(head);

    // Pipe both ways
    serverSocket.pipe(clientSocket);
    clientSocket.pipe(serverSocket);
  });

  serverSocket.on('error', (err) => {
    console.error(`Server socket error: ${err.message}`);
    clientSocket.destroy();
  });

  clientSocket.on('error', (err) => {
    console.error(`Client socket error: ${err.message}`);
    serverSocket.destroy();
  });

  serverSocket.setNoDelay(true);
  clientSocket.setNoDelay(true);
  serverSocket.setKeepAlive(true, 5000);
  clientSocket.setKeepAlive(true, 5000);
});

proxyServer.listen(PROXY_PORT, '0.0.0.0', () => {
  console.log(`[FF-Relay] HTTP CONNECT proxy listening on port ${PROXY_PORT}`);
});

// --- Health check server (Railway needs this) ---
const healthServer = http.createServer((req, res) => {
  res.writeHead(200);
  res.end(JSON.stringify({ status: 'ok', relay: 'active', port: PROXY_PORT }));
});

healthServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[FF-Relay] Health check listening on port ${PORT}`);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
