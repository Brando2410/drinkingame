import { GameState, Player, Card, CardType } from '../types/game';

export type NetworkMessage =
  | { type: 'JOIN_LOBBY'; player: Player }
  | { type: 'TOGGLE_READY'; playerId: string }
  | { type: 'TOGGLE_DRINKING_MODE'; enabled: boolean }
  | { type: 'START_GAME' }
  | { type: 'SYNC_STATE'; state: GameState }
  | { type: 'PLAY_CARD'; playerId: string; cardIds: string[]; targetId?: string }
  | { type: 'DRAW_CARD'; playerId: string }
  | { type: 'DEFUSE_KITTEN'; playerId: string; insertPosition: number }
  | { type: 'RESPOND_FAVOR'; playerId: string; cardId: string }
  | { type: 'CLOSE_SEE_FUTURE'; playerId: string }
  | { type: 'PLAYER_LEAVE'; playerId: string }
  | { type: 'PAUSE_GAME'; playerName: string }
  | { type: 'RESUME_GAME'; playerName: string };

type MessageHandler = (msg: NetworkMessage, senderId: string) => void;

class RealtimeEngine {
  private roomId: string | null = null;
  private localPlayerId: string | null = null;
  private isHost: boolean = false;
  private broadcastChannel: BroadcastChannel | null = null;
  private messageListeners: Set<MessageHandler> = new Set();
  private peer: unknown = null;
  private connections: Map<string, unknown> = new Map();

  /**
   * Initialize a room connection
   */
  public initRoom(roomId: string, player: Player, isHost: boolean) {
    this.roomId = roomId;
    this.localPlayerId = player.id;
    this.isHost = isHost;

    // 1. Setup local BroadcastChannel for multi-tab / local testing
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      if (this.broadcastChannel) {
        this.broadcastChannel.close();
      }
      this.broadcastChannel = new BroadcastChannel(`boozy_kitten_room_${roomId}`);
      this.broadcastChannel.onmessage = (event) => {
        const { msg, senderId } = event.data;
        if (senderId !== this.localPlayerId) {
          this.notifyListeners(msg, senderId);
        }
      };
    }

    // 2. Setup WebRTC / PeerJS for cross-device online multiplayer
    this.setupPeerJS(roomId, player.id, isHost);
  }

  private setupPeerJS(roomId: string, playerId: string, isHost: boolean) {
    if (typeof window === 'undefined') return;

    // Dynamically import PeerJS if available
    import('peerjs')
      .then(({ Peer }) => {
        const peerId = isHost ? `bk_host_${roomId}` : `bk_player_${playerId}`;
        
        try {
          const peerInstance = new Peer(peerId, {
            debug: 1,
            config: {
              iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
              ]
            }
          });

          this.peer = peerInstance;

          peerInstance.on('open', (id) => {
            console.log('[Realtime] Peer connection active with ID:', id);

            // If player (not host), connect to host peer
            if (!isHost) {
              const hostPeerId = `bk_host_${roomId}`;
              const conn = peerInstance.connect(hostPeerId, { reliable: true });

              conn.on('open', () => {
                console.log('[Realtime] Connected to Host:', hostPeerId);
                this.connections.set('host', conn);
              });

              conn.on('data', (data) => {
                const { msg, senderId } = data as { msg: NetworkMessage; senderId: string };
                this.notifyListeners(msg, senderId);
              });
            }
          });

          // If Host, listen for incoming player connections
          if (isHost) {
            peerInstance.on('connection', (conn) => {
              console.log('[Realtime] Incoming connection from player peer');

              conn.on('data', (data) => {
                const { msg, senderId } = data as { msg: NetworkMessage; senderId: string };
                this.notifyListeners(msg, senderId);
              });

              conn.on('close', () => {
                console.log('[Realtime] Connection closed');
              });
            });
          }

          peerInstance.on('error', (err) => {
            console.warn('[Realtime] PeerJS info:', err.type);
          });
        } catch (err) {
          console.warn('[Realtime] PeerJS initialization fallback active', err);
        }
      })
      .catch((err) => {
        console.warn('[Realtime] PeerJS module fallback active', err);
      });
  }

  /**
   * Broadcast message to all room members
   */
  public send(msg: NetworkMessage) {
    if (!this.localPlayerId) return;

    // 1. Broadcast via local channel
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({
        msg,
        senderId: this.localPlayerId
      });
    }

    // 2. Broadcast via PeerJS connections
    this.connections.forEach((conn) => {
      try {
        (conn as { send: (data: unknown) => void }).send({
          msg,
          senderId: this.localPlayerId
        });
      } catch (e) {
        console.warn('[Realtime] Send error:', e);
      }
    });
  }

  /**
   * Register listener for network messages
   */
  public onMessage(handler: MessageHandler) {
    this.messageListeners.add(handler);
    return () => {
      this.messageListeners.delete(handler);
    };
  }

  private notifyListeners(msg: NetworkMessage, senderId: string) {
    this.messageListeners.forEach((handler) => handler(msg, senderId));
  }

  public leave() {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    this.connections.clear();
    this.messageListeners.clear();
  }
}

export const realtime = new RealtimeEngine();
