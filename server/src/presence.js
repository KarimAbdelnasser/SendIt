const sockets = new Map(); // userId -> Set<socketId>

function add(userId, socketId) {
  if (!sockets.has(userId)) sockets.set(userId, new Set());
  sockets.get(userId).add(socketId);
}

function remove(userId, socketId) {
  const set = sockets.get(userId);
  if (!set) return false;
  set.delete(socketId);
  if (set.size === 0) {
    sockets.delete(userId);
    return true;
  }
  return false;
}

function presenceOf(userId) {
  return sockets.has(String(userId));
}

function onlineUserIds() {
  return [...sockets.keys()];
}

module.exports = { add, remove, presenceOf, onlineUserIds };
