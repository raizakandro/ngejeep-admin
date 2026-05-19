import { io, type Socket } from 'socket.io-client';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

let socket: Socket | null = null;

export function connectAdminSocket(): Socket {
  if (socket?.connected) return socket;
  socket = io(BASE_URL);
  socket.on('connect', () => {
    console.log('[socket] connected, joining admin room');
    socket!.emit('admin:join');
  });
  socket.on('connect_error', (err) => console.error('[socket] connect error:', err.message));
  socket.on('driver:status-changed', (data) => console.log('[socket] driver:status-changed', data));
  return socket;
}

export function getAdminSocket(): Socket {
  return socket ?? connectAdminSocket();
}

export function disconnectAdminSocket(): void {
  socket?.disconnect();
  socket = null;
}
