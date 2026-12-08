export function connectRoom(onMessage, onDisconnect) {
  let socket;
  let connecting;
  let sentAt;
  let offset = 0;
  let pingTimer;

  function send(message) {
    if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 64_000) {
      socket.send(JSON.stringify(message));
      return true;
    }
    return false;
  }

  function ping() {
    sentAt = Date.now();
    send({ type: "ping" });
  }

  function connect() {
    if (socket?.readyState === WebSocket.OPEN) return Promise.resolve();
    if (connecting) return connecting;
    const url = new URL("race-socket", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    connecting = new Promise((resolve, reject) => {
      const connection = new WebSocket(url);
      socket = connection;
      const timeout = setTimeout(() => connection.close(), 5000);
      let opened = false;
      connection.addEventListener("open", () => {
        opened = true;
        clearTimeout(timeout);
        connecting = undefined;
        ping();
        pingTimer = setInterval(ping, 12_000);
        resolve();
      });
      connection.addEventListener("message", event => {
        const message = JSON.parse(event.data);
        if (message.type === "pong") {
          offset = message.serverTime - (sentAt + Date.now()) / 2;
          return;
        }
        onMessage(message);
      });
      connection.addEventListener("close", () => {
        clearTimeout(timeout);
        clearInterval(pingTimer);
        connecting = undefined;
        if (socket === connection) socket = undefined;
        if (!opened) reject(new Error("Could not connect to the race server."));
        else onDisconnect();
      });
    });
    return connecting;
  }

  return { connect, send, now: () => Date.now() + offset };
}
