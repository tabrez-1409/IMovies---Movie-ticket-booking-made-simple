// Tracks temporary seat selections per showtime: Map<showtimeId, Map<socketId, string[]>>
const showtimeHolds = new Map();

const getRoomHoldsPayload = (showtimeId) => {
  const roomMap = showtimeHolds.get(showtimeId);
  if (!roomMap) return [];
  return Array.from(roomMap.entries()).map(([socketId, seats]) => ({
    socketId,
    seats,
  }));
};

const clearSocketHolds = (io, socket, showtimeId) => {
  const roomMap = showtimeHolds.get(showtimeId);
  if (!roomMap || !roomMap.has(socket.id)) return;
  roomMap.delete(socket.id);
  if (roomMap.size === 0) {
    showtimeHolds.delete(showtimeId);
  }
  io.to(`showtime:${showtimeId}`).emit('heldSeatsUpdate', {
    showtimeId,
    holds: getRoomHoldsPayload(showtimeId),
  });
};

/**
 * Registers Socket.IO handlers for real-time showtime seat availability and temporary holds.
 */
export const registerSeatSocket = (io) => {
  io.on('connection', (socket) => {
    socket.on('joinShowtime', (showtimeId) => {
      if (!showtimeId) return;
      const room = `showtime:${showtimeId}`;
      socket.join(room);
      socket.data.showtimeId = showtimeId;
      socket.emit('heldSeatsUpdate', {
        showtimeId,
        holds: getRoomHoldsPayload(showtimeId),
      });
    });

    socket.on('leaveShowtime', (showtimeId) => {
      if (!showtimeId) return;
      socket.leave(`showtime:${showtimeId}`);
      clearSocketHolds(io, socket, showtimeId);
      if (socket.data.showtimeId === showtimeId) {
        socket.data.showtimeId = null;
      }
    });

    socket.on('updateHeldSeats', ({ showtimeId, seats }) => {
      if (!showtimeId || !Array.isArray(seats)) return;
      if (!showtimeHolds.has(showtimeId)) {
        showtimeHolds.set(showtimeId, new Map());
      }
      const roomMap = showtimeHolds.get(showtimeId);
      const sanitized = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
      if (sanitized.length === 0) {
        roomMap.delete(socket.id);
      } else {
        roomMap.set(socket.id, sanitized);
      }
      io.to(`showtime:${showtimeId}`).emit('heldSeatsUpdate', {
        showtimeId,
        holds: getRoomHoldsPayload(showtimeId),
      });
    });

    socket.on('disconnect', () => {
      const currentShowtimeId = socket.data.showtimeId;
      if (currentShowtimeId) {
        clearSocketHolds(io, socket, currentShowtimeId);
      }
    });
  });
};

/**
 * Broadcasts confirmed/cancelled seat updates to everyone viewing a showtime.
 */
export const broadcastBookedSeats = (io, showtimeId, bookedSeats) => {
  if (!io) return;
  const id = String(showtimeId);
  io.to(`showtime:${id}`).emit('bookedSeatsUpdate', {
    showtimeId: id,
    bookedSeats,
  });
};
