import { io, type Socket } from 'socket.io-client';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

let socket: Socket | null = null;

export function connectAdminSocket(): Socket {
  if (socket?.connected) return socket;
  socket = io(BASE_URL, { transports: ['websocket'] });
  socket.on('connect', () => socket!.emit('admin:join'));
  return socket;
}

export function getAdminSocket(): Socket {
  return socket ?? connectAdminSocket();
}

export function disconnectAdminSocket(): void {
  socket?.disconnect();
  socket = null;
}
