/**
 * SOCKET: the Unix socket to listen on. Without it PORT (8091) of this computer.
 * PAGE: the folder with the page. Left out with SOCKET: the web server in front hands out the files.
 */
import { startServer } from './server.mjs';

const BUILD = '__BUILD__'; // deploy/release.mjs puts it in
const { SOCKET, PORT, PAGE } = process.env;

const { port } = await startServer({ at: SOCKET ?? Number(PORT ?? 8091), build: BUILD, page: PAGE ?? (SOCKET ? null : 'dist') });
console.log(`Sidera server ${BUILD}, ${SOCKET ?? `http://localhost:${port}`}`);
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => process.exit(0));
