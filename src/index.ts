import * as net from "net";

type TCPConn = {
    socket: net.Socket,
    err: null | Error,
    ended: boolean,
    reader: null | {
        resolve: (value: Buffer) => void,
        reject: (reason: Error) => void,
    }
}

function soInit(socket: net.Socket): TCPConn {
    const conn: TCPConn = {
        socket: socket, reader: null, err: null, ended: false
    }

    socket.on('data', (data: Buffer) => {
        conn.socket.pause();

        conn.reader!.resolve(data);
        conn.reader = null;
    })

    socket.on('end', () => {
        conn.ended = true

        if (conn.reader) {
            conn.reader.resolve(Buffer.from(''));
            conn.reader = null;
        }
    })

    socket.on('error', (error: Error) => {
        conn.err = error;

        if (conn.reader) {
            conn.reader.reject(error);
            conn.reader = null;
        }
    })

    return conn;
}

function soRead(conn: TCPConn): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        if (conn.err) {
            reject(conn.err)
            return;
        }

        if (conn.ended) {
            resolve(Buffer.from(''))
            return;
        }

        conn.reader = { resolve: resolve, reject: reject }
        conn.socket.resume()
    })
}

function soWrite(conn: TCPConn, data: Buffer): Promise<void> {
    return new Promise((resolve, reject) => {
        if (conn.err) {
            reject(conn.err);
            return;
        }

        conn.socket.write(data as Uint8Array, (err?: Error) => {
            if (err) reject(err)
            else resolve()
        })
    })
}

async function newConn(socket: net.Socket): Promise<void> {
    console.log('new connection', socket.remoteAddress, socket.remotePort)

    try {
        await serveClient(socket);
    } catch (exc) {
        console.error('exception: ', exc)
    } finally {
        socket.destroy()
    }
}

async function serveClient(socket: net.Socket): Promise<void> {
    const conn: TCPConn = soInit(socket);

    while (true) {
        const data = await soRead(conn);

        if (data.length == 0) {
            console.log('end connection');
            break;
        }

        console.log('data', data);
        await soWrite(conn, data);
    }
}


let server = net.createServer({ pauseOnConnect: true });
server.on('connection', newConn)

server.listen({ host: '127.0.0.1', port: 1234 })

