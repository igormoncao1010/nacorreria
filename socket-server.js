import {createHash} from 'node:crypto';

const limit = 4096;
const guid = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const decoder = new TextDecoder('utf-8',{fatal:true});
function frame(op,payload) {
  const bytes = Buffer.from(payload);
  const header = Buffer.alloc(bytes.length<126 ? 2 : 4);
  header[0]=128|op;
  header[1]=bytes.length<126 ? bytes.length : 126;
  if (header.length===4) header.writeUInt16BE(bytes.length,2);
  return Buffer.concat([header,bytes]);
}

export function attachSockets(server,onMessage) {
  const clients=new Set();
  server.on('upgrade',(req,socket,head)=>{
    const key=req.headers['sec-websocket-key'];
    let origin;
    try { origin=req.headers.origin && new URL(req.headers.origin).host; }
    catch { socket.destroy(); return; }
    if (req.url!=='/api/socket' || req.headers.upgrade?.toLowerCase()!=='websocket' ||
        req.headers['sec-websocket-version']!=='13' || !/^[A-Za-z0-9+/]{22}==$/.test(key || '') ||
        (origin && origin!==req.headers.host) || clients.size>=256) {
      socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return;
    }
    const accept=createHash('sha1').update(key+guid).digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
    clients.add(socket);
    socket.setTimeout(25000,()=>socket.destroy());
    socket.on('error',()=>socket.destroy());
    socket.on('close',()=>clients.delete(socket));
    let queue=Buffer.alloc(0), fragments=[], count=0, fragmented=false;
    function receive(chunk) {
      queue=Buffer.concat([queue,chunk]);
      while(queue.length>=2) {
        const fin=!!(queue[0]&128), op=queue[0]&15;
        if ((queue[0]&112) || !(queue[1]&128) || ![0,1,8,9,10].includes(op)) return socket.destroy();
        let size=queue[1]&127, offset=2;
        if (size===127 || (op>=8 && (!fin || size>125))) return socket.destroy();
        if (size===126) {
          if (queue.length<4) return;
          size=queue.readUInt16BE(2); offset=4;
        }
        if (size>limit) return socket.destroy();
        if (queue.length<offset+4+size) return;
        const mask=queue.subarray(offset,offset+4);
        const payload=queue.subarray(offset+4,offset+4+size);
        queue=queue.subarray(offset+4+size);
        for(let i=0;i<size;i++) payload[i]^=mask[i%4];
        if (op===8) { socket.end(frame(8,payload));return; }
        if (op===9) { socket.write(frame(10,payload));continue; }
        if (op===10) continue;
        if ((op===0)!==fragmented || count+size>limit || fragments.length>=32) return socket.destroy();
        fragments.push(payload); count+=size; fragmented=!fin;
        if (!fin) continue;
        let packet;
        try { packet=JSON.parse(decoder.decode(Buffer.concat(fragments))); }
        catch { return socket.destroy(); }
        fragments=[];count=0;
        if (!packet || !Number.isSafeInteger(packet.seq) || !['sync','action'].includes(packet.route) ||
          typeof packet.token!=='string' || !packet.data || typeof packet.data!=='object') return socket.destroy();
        let result;
        try {
          result={seq:packet.seq,status:200,body:onMessage(packet,req)};
        } catch (e) {
          result={seq:packet.seq,status:e.status||500,body:{error:e.status ? e.message : 'Falha no servidor.'}};
        }
        if (socket.writableLength>32768) return socket.destroy();
        socket.write(frame(1,JSON.stringify(result)));
      }
    }
    socket.on('data',receive);
    if (head.length) receive(head);
  });
  return ()=>{ for(const socket of clients) socket.destroy(); };
}
