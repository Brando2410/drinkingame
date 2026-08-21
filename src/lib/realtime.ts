import Pusher, { PresenceChannel } from 'pusher-js';
import { GameState, Player, Card, GameLobby } from '../types/game';

export type NetworkMessage =
  | { type: 'JOIN_LOBBY'; player: Player }
  | { type: 'PLAYER_LEAVE'; playerId: string }
  | { type: 'TOGGLE_READY'; playerId: string }
  | { type: 'UPDATE_PROFILE'; playerId: string; name: string; avatarColor: string }
  | { type: 'REQUEST_SYNC' }
  | { type: 'SYNC_STATE'; state: GameState }
  | { type: 'PLAY_CARD'; playerId: string; cardIds: string[]; targetId?: string }
  | { type: 'DRAW_CARD'; playerId: string }
  | { type: 'DEFUSE_KITTEN'; playerId: string; insertPosition: number }
  | { type: 'RESPOND_FAVOR'; playerId: string; cardId: string }
  | { type: 'CLOSE_SEE_FUTURE'; playerId: string }
  | { type: 'REORDER_ALTER_FUTURE'; playerId: string; cards: Card[] }
  | { type: 'CLOSE_TREASURY'; playerId: string }
  | { type: 'PLAY_NOPE'; playerId: string; nopeCardId: string }
  | { type: 'PASS_NOPE'; playerId: string }
  | { type: 'CLEAR_RECEIVED_FAVOR'; playerId: string }
  | { type: 'ACKNOWLEDGE_ELIMINATION'; playerId: string }
  | { type: 'QUIT_GAME'; playerId: string }
  | { type: 'PAUSE_GAME'; playerName: string }
  | { type: 'RESUME_GAME'; playerName: string };

type MessageHandler = (msg: NetworkMessage, senderId: string) => void;
type LobbyListHandler = (lobbies: GameLobby[]) => void;

const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY;
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER;

const PUBLIC_LOBBIES_CHANNEL = 'presence-public-lobbies';

// Pusher client events cap out at ~10KB; stay safely under that per chunk.
const CHUNK_SIZE = 8000;

interface LobbyMemberInfo {
  kind: 'lobby' | 'watcher';
  lobby?: GameLobby;
}

interface MessageChunk {
  requestId: string;
  chunkIndex: number;
  totalChunks: number;
  data: string;
}

class RealtimeEngine {
  private pusher: Pusher | null = null;
  private roomId: string | null = null;
  private localPlayerId: string | null = null;
  private isHost: boolean = false;
  private roomChannel: PresenceChannel | null = null;
  private lobbiesChannel: PresenceChannel | null = null;
  private authContext: Map<string, { user_id: string; user_info: unknown }> = new Map();
  private messageListeners: Set<MessageHandler> = new Set();
  private lobbyListListeners: Set<LobbyListHandler> = new Set();
  private lastKnownLobbies: Map<string, GameLobby> = new Map();
  private pendingChunks: Map<string, Map<number, string>> = new Map();
  // Messages sent right after initRoom() (e.g. reconnect flow) can race the
  // presence channel's own subscribe handshake — queue them until it's ready.
  private outbox: NetworkMessage[] = [];

  private ensurePusher(): Pusher {
    if (this.pusher) return this.pusher;

    if (!PUSHER_KEY || !PUSHER_CLUSTER) {
      console.warn('[Realtime] Missing VITE_PUSHER_KEY / VITE_PUSHER_CLUSTER env vars — realtime features are disabled.');
    }

    this.pusher = new Pusher(PUSHER_KEY || '', {
      cluster: PUSHER_CLUSTER || 'eu',
      channelAuthorization: {
        endpoint: '/api/pusher-auth',
        transport: 'ajax',
        customHandler: ({ socketId, channelName }, callback) => {
          const ctx = this.authContext.get(channelName);
          fetch('/api/pusher-auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              socket_id: socketId,
              channel_name: channelName,
              user_id: ctx?.user_id,
              user_info: ctx?.user_info
            })
          })
            .then((r) => {
              if (!r.ok) throw new Error(`Auth failed with status ${r.status}`);
              return r.json();
            })
            .then((data) => callback(null, data))
            .catch((err) => callback(err, null));
        }
      }
    });

    return this.pusher;
  }

  private notifyLobbyListeners() {
    const list = Array.from(this.lastKnownLobbies.values());
    this.lobbyListListeners.forEach((handler) => handler(list));
  }

  /**
   * Open the connection and start tracking the public lobby list.
   * Safe to call multiple times; only sets up once.
   */
  public connect() {
    if (this.lobbiesChannel) return;

    // Anonymous watcher identity for browsing the public lobby list.
    const watcherId = `watcher_${Math.random().toString(36).slice(2, 10)}`;
    this.subscribeToLobbiesChannel({
      user_id: watcherId,
      user_info: { kind: 'watcher' } as LobbyMemberInfo
    });
  }

  private subscribeToLobbiesChannel(auth: { user_id: string; user_info: LobbyMemberInfo }) {
    this.authContext.set(PUBLIC_LOBBIES_CHANNEL, auth);

    if (this.lobbiesChannel) {
      this.ensurePusher().unsubscribe(PUBLIC_LOBBIES_CHANNEL);
      this.lobbiesChannel = null;
    }

    const channel = this.ensurePusher().subscribe(PUBLIC_LOBBIES_CHANNEL) as PresenceChannel;
    this.lobbiesChannel = channel;

    channel.bind('pusher:subscription_succeeded', () => {
      this.lastKnownLobbies.clear();
      channel.members.each((member: { info: LobbyMemberInfo }) => {
        if (member.info?.kind === 'lobby' && member.info.lobby) {
          this.lastKnownLobbies.set(member.info.lobby.id, member.info.lobby);
        }
      });
      this.notifyLobbyListeners();
    });

    channel.bind('pusher:member_added', (member: { info: LobbyMemberInfo }) => {
      if (member.info?.kind === 'lobby' && member.info.lobby) {
        this.lastKnownLobbies.set(member.info.lobby.id, member.info.lobby);
        this.notifyLobbyListeners();
      }
    });

    channel.bind('pusher:member_removed', (member: { info: LobbyMemberInfo }) => {
      if (member.info?.kind === 'lobby' && member.info.lobby) {
        this.lastKnownLobbies.delete(member.info.lobby.id);
        this.notifyLobbyListeners();
      }
    });

    channel.bind('client-lobby-meta-update', (lobby: GameLobby) => {
      if (this.lastKnownLobbies.has(lobby.id)) {
        this.lastKnownLobbies.set(lobby.id, lobby);
        this.notifyLobbyListeners();
      }
    });
  }

  /**
   * Re-emit the last known lobby snapshot (e.g. when the Join modal opens).
   */
  public requestLobbyList() {
    this.notifyLobbyListeners();
  }

  public onLobbyListUpdate(handler: LobbyListHandler) {
    this.lobbyListListeners.add(handler);
    return () => {
      this.lobbyListListeners.delete(handler);
    };
  }

  /**
   * Publish a lobby to the public "Join Lobby" list (host only). Re-subscribes
   * this client's presence membership on the lobbies channel carrying the
   * lobby metadata as member info.
   */
  public registerLobby(lobby: GameLobby) {
    this.subscribeToLobbiesChannel({
      user_id: lobby.id,
      user_info: { kind: 'lobby', lobby } as LobbyMemberInfo
    });
  }

  /**
   * Patch a previously registered lobby's metadata (player count, deck, ...).
   */
  public updateLobby(roomId: string, patch: Partial<GameLobby>) {
    const existing = this.lastKnownLobbies.get(roomId);
    if (!existing || !this.lobbiesChannel) return;

    const updated: GameLobby = { ...existing, ...patch };
    this.lastKnownLobbies.set(roomId, updated);
    this.notifyLobbyListeners();

    try {
      this.lobbiesChannel.trigger('client-lobby-meta-update', updated);
    } catch (e) {
      console.warn('[Realtime] Failed to broadcast lobby update:', e);
    }
  }

  /**
   * Remove a lobby from the public list (game started / host closed it).
   */
  public unregisterLobby(roomId: string) {
    if (this.lobbiesChannel && this.lastKnownLobbies.has(roomId)) {
      this.ensurePusher().unsubscribe(PUBLIC_LOBBIES_CHANNEL);
      this.lobbiesChannel = null;
      this.lastKnownLobbies.delete(roomId);
      this.notifyLobbyListeners();
      // Re-subscribe as a plain watcher so the list keeps updating live.
      this.connect();
    }
  }

  /**
   * Join a room's realtime channel (game lobby + in-match relay).
   */
  public initRoom(roomId: string, player: Player, isHost: boolean) {
    this.roomId = roomId;
    this.localPlayerId = player.id;
    this.isHost = isHost;
    this.outbox = [];

    const channelName = `presence-room-${roomId}`;
    // The newcomer's full Player object travels as presence member info so
    // existing members (the host) can add it to the authoritative player list
    // as soon as the subscription completes — no extra round trip needed.
    this.authContext.set(channelName, {
      user_id: player.id,
      user_info: player
    });

    if (this.roomChannel) {
      this.ensurePusher().unsubscribe(this.roomChannel.name);
    }

    const channel = this.ensurePusher().subscribe(channelName) as PresenceChannel;
    this.roomChannel = channel;

    channel.bind('client-game-chunk', (chunk: MessageChunk) => {
      this.handleIncomingChunk(chunk);
    });

    channel.bind('pusher:member_added', (member: { id: string; info: Player }) => {
      if (member.id !== this.localPlayerId) {
        this.notifyListeners({ type: 'JOIN_LOBBY', player: member.info }, member.id);
      }
    });

    // Subscribing (auth round trip) is async — anything sent before this
    // fires would be silently dropped by Pusher, so flush the outbox here.
    channel.bind('pusher:subscription_succeeded', () => {
      this.flushOutbox();
    });
  }

  /**
   * Broadcast message to all room members. Pusher client events cap out at
   * ~10KB, but a mid-game GameState (full deck + every hand) regularly
   * exceeds that — so large payloads are split into ordered chunks and
   * reassembled on the receiving end (see handleIncomingChunk).
   */
  public send(msg: NetworkMessage) {
    if (!this.localPlayerId || !this.roomChannel) return;

    if (!this.roomChannel.subscribed) {
      // Subscription (and its auth handshake) hasn't completed yet —
      // queue it, pusher:subscription_succeeded will flush it shortly.
      this.outbox.push(msg);
      return;
    }

    this.sendNow(msg);
  }

  private flushOutbox() {
    if (this.outbox.length === 0) return;
    const queued = this.outbox;
    this.outbox = [];
    queued.forEach(msg => this.sendNow(msg));
  }

  private sendNow(msg: NetworkMessage) {
    if (!this.localPlayerId || !this.roomChannel) return;

    const payload = JSON.stringify({ msg, senderId: this.localPlayerId });
    const requestId = `${this.localPlayerId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const totalChunks = Math.max(1, Math.ceil(payload.length / CHUNK_SIZE));

    for (let i = 0; i < totalChunks; i++) {
      const chunk: MessageChunk = {
        requestId,
        chunkIndex: i,
        totalChunks,
        data: payload.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
      };
      try {
        this.roomChannel.trigger('client-game-chunk', chunk);
      } catch (e) {
        console.warn('[Realtime] Send error:', e);
      }
    }
  }

  private handleIncomingChunk(chunk: MessageChunk) {
    if (chunk.totalChunks <= 1) {
      this.deliverAssembledPayload(chunk.data);
      return;
    }

    let parts = this.pendingChunks.get(chunk.requestId);
    if (!parts) {
      parts = new Map();
      this.pendingChunks.set(chunk.requestId, parts);
    }
    parts.set(chunk.chunkIndex, chunk.data);

    if (parts.size === chunk.totalChunks) {
      this.pendingChunks.delete(chunk.requestId);
      const assembled: string[] = [];
      for (let i = 0; i < chunk.totalChunks; i++) {
        assembled.push(parts.get(i) ?? '');
      }
      this.deliverAssembledPayload(assembled.join(''));
    }
  }

  private deliverAssembledPayload(json: string) {
    try {
      const { msg, senderId } = JSON.parse(json) as { msg: NetworkMessage; senderId: string };
      if (senderId !== this.localPlayerId) {
        this.notifyListeners(msg, senderId);
      }
    } catch (e) {
      console.warn('[Realtime] Failed to parse reassembled message:', e);
    }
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
    if (this.roomChannel) {
      this.ensurePusher().unsubscribe(this.roomChannel.name);
      this.roomChannel = null;
    }
    this.roomId = null;
    this.localPlayerId = null;
    this.isHost = false;
    this.messageListeners.clear();
    this.pendingChunks.clear();
    this.outbox = [];
  }
}

export const realtime = new RealtimeEngine();
