import { Socket } from 'socket.io';
import { nanoid } from 'nanoid';
import { RoomManager } from '../domain/RoomManager';
import { ChatMessage } from '../types';

interface SocketData {
  roomCode?: string;
  userId?: string;
}

const MAX_MESSAGE_LENGTH = 500;

// Chat is available to every participant (no role gate — unlike playback).
// A message is only accepted from a socket that is actually joined to a room,
// so the sender's identity (userId/username) is taken from the server-side
// Participant, never trusted from the client payload.
export function registerChatHandlers(socket: Socket, roomManager: RoomManager): void {
  socket.on('send_message', ({ text }: { text: string }) => {
    const data = socket.data as SocketData;
    if (!data.roomCode || !data.userId) return;

    const room = roomManager.getRoom(data.roomCode);
    if (!room) return;

    const participant = room.getParticipant(data.userId);
    if (!participant) return;

    if (typeof text !== 'string') return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const message: ChatMessage = {
      id: nanoid(12),
      userId: participant.userId,
      username: participant.username,
      text: trimmed.slice(0, MAX_MESSAGE_LENGTH),
      timestamp: Date.now(),
    };

    room.addMessage(message);
    room.broadcast('chat_message', message);
  });
}
