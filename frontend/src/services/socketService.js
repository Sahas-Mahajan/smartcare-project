import { io } from 'socket.io-client';

const rawApiUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const SOCKET_SERVER_URL = rawApiUrl.replace(/\/api\/?$/, '');

class SocketService {
  constructor() {
    this.socket = null;
    this.activeDevice = null;
    this.listeners = new Map();
  }

  connect() {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    if (!this.socket) {
      this.socket = io(SOCKET_SERVER_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
        autoConnect: true,
      });

      this.socket.on('connect', () => {
        console.log(`[SocketService] Connected to SmartCare WebSocket server (ID: ${this.socket.id})`);
        if (this.activeDevice) {
          this.joinDevice(this.activeDevice);
        }
        this._dispatch('connection_change', { connected: true, id: this.socket.id });
      });

      this.socket.on('disconnect', (reason) => {
        console.log(`[SocketService] Disconnected from WebSocket server: ${reason}`);
        this._dispatch('connection_change', { connected: false, reason });
      });

      this.socket.on('connect_error', (error) => {
        console.warn(`[SocketService] Connection error:`, error.message);
        this._dispatch('connection_error', error);
      });

      // Stream events
      this.socket.on('sensor:data', (data) => {
        this._dispatch('sensor:data', data);
      });

      this.socket.on('vitals:update', (data) => {
        this._dispatch('vitals:update', data);
      });

      this.socket.on('fall:alert', (data) => {
        this._dispatch('fall:alert', data);
      });

      this.socket.on('fall:detected', (data) => {
        this._dispatch('fall:detected', data);
      });

      this.socket.on('alert:new', (data) => {
        this._dispatch('alert:new', data);
      });

      this.socket.on('gps:update', (data) => {
        this._dispatch('gps:update', data);
      });

      this.socket.on('device:status', (data) => {
        this._dispatch('device:status', data);
      });
    } else if (!this.socket.connected) {
      this.socket.connect();
    }

    return this.socket;
  }

  joinDevice(deviceId, user = null) {
    this.activeDevice = deviceId;
    if (user) {
      this.currentUser = user;
    }
    if (this.socket && this.socket.connected && deviceId) {
      const payload = this.currentUser
        ? {
            deviceId,
            userEmail: this.currentUser.email,
            userName: this.currentUser.name,
            role: this.currentUser.role,
            userId: this.currentUser._id,
          }
        : deviceId;
      this.socket.emit('join:device', payload);
    }
  }

  leaveDevice(deviceId) {
    if (this.socket && this.socket.connected && deviceId) {
      this.socket.emit('leave:device', { deviceId });
    }
  }

  subscribe(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      const set = this.listeners.get(event);
      if (set) {
        set.delete(callback);
        if (set.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  _dispatch(event, data) {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((callback) => {
        try {
          callback(data);
        } catch (err) {
          console.error(`[SocketService] Error in handler for event "${event}":`, err);
        }
      });
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected() {
    return !!(this.socket && this.socket.connected);
  }
}

export const socketService = new SocketService();
export default socketService;
