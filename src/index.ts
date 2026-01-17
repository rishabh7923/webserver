import * as net from "net";

function newConnection(socket: net.Socket): void {
    console.log('new connection', socket.remoteAddress, socket.remotePort)

    socket.on('end', () => {
        console.log('EOF.')
    })

    socket.on('data', (data: Buffer) => {
        console.log('data: ', data);
        socket.write(data as Uint8Array);

        if (data.includes('q')) {
            console.log('closing.')
            socket.end()
        }
    })
}


let server = net.createServer();
server.on('connection', newConnection)

server.listen({ host: '127.0.0.1', port: 1234 })

