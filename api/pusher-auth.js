// Vercel serverless function — authorizes clients to subscribe to Pusher
// private/presence channels. This is the only "server" the app needs:
// Pusher itself hosts the actual persistent realtime connections, so this
// function only ever does a quick synchronous signing operation per request.
import Pusher from 'pusher';

let pusherServer = null;

function getPusherServer() {
  if (pusherServer) return pusherServer;

  pusherServer = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY || process.env.VITE_PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER || process.env.VITE_PUSHER_CLUSTER,
    useTLS: true
  });

  return pusherServer;
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { socket_id, channel_name, user_id, user_info } = req.body || {};

  if (!socket_id || !channel_name) {
    res.status(400).json({ error: 'Missing socket_id or channel_name' });
    return;
  }

  // Only these two channel prefixes are ever used by the client — reject
  // anything else so this endpoint can't be used to sign arbitrary channels.
  const isPresenceLobbies = channel_name === 'presence-public-lobbies';
  const isPresenceRoom = /^presence-room-[A-Za-z0-9_-]+$/.test(channel_name);

  if (!isPresenceLobbies && !isPresenceRoom) {
    res.status(403).json({ error: 'Channel not allowed' });
    return;
  }

  try {
    const presenceData = {
      user_id: String(user_id || `guest_${Math.random().toString(36).slice(2, 10)}`),
      user_info: user_info || {}
    };
    const authResponse = getPusherServer().authorizeChannel(socket_id, channel_name, presenceData);
    res.status(200).json(authResponse);
  } catch (err) {
    console.error('[pusher-auth] error:', err);
    res.status(500).json({ error: 'Auth failed' });
  }
}
