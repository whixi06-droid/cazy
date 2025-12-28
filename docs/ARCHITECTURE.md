# Architecture Specification

## 1. Decentralization Model

### 1.1 Architecture Type: **Hybrid Decentralized**

- **Client Nodes**: Fully decentralized, no backend required
- **Infrastructure Nodes**: Optional relay/bootstrap nodes for network health
- **No Central Authority**: No single point of control or failure

### 1.2 Node Types

#### Bootstrap Nodes
- **Purpose**: Initial peer discovery entry points
- **Trust Model**: Hardcoded in client, can be overridden by user
- **Responsibilities**:
  - Provide initial DHT bootstrap
  - Maintain stable network addresses
  - Do NOT store or relay user data
  - Do NOT have access to message content

#### Relay Nodes
- **Purpose**: Assist with NAT traversal and offline message delivery
- **Trust Model**: Untrusted (messages encrypted end-to-end)
- **Responsibilities**:
  - Relay encrypted messages between peers
  - Store encrypted messages temporarily for offline peers
  - **CANNOT**: Decrypt, modify, or access message content
  - **CANNOT**: Store messages indefinitely (TTL: 7 days)
  - **CANNOT**: Log or track user behavior
- **Incentive**: Optional payment or community-run

#### Index Nodes (Optional)
- **Purpose**: Provide search and discovery services
- **Trust Model**: Untrusted (privacy-preserving indexes)
- **Responsibilities**:
  - Maintain encrypted search indexes
  - Provide content discovery
  - **CANNOT**: Access actual content
  - **CANNOT**: Track individual users

### 1.3 Data Flow End-to-End

```
User A → Encrypt → P2P Network → Relay (if needed) → P2P Network → Decrypt → User B
         (E2E)                    (encrypted)                      (E2E)
```

**Message Path:**
1. User A creates message
2. Client encrypts with User B's public key (or group key)
3. Client signs message with User A's private key
4. Client routes via P2P (direct or via relay)
5. Relay stores encrypted message if User B offline
6. User B receives encrypted message
7. Client decrypts with User B's private key
8. Client verifies signature with User A's public key

### 1.4 Network Split Handling

- **Strategy**: Eventual consistency with conflict resolution
- **Conflict Resolution**: Last-write-wins with timestamp + signature verification
- **Offline Support**: Messages queued locally, synced when online
- **Split Detection**: DHT health checks, fallback to relay nodes

### 1.5 DHT Failure Strategy

- **Primary**: libp2p DHT for peer discovery
- **Fallback 1**: Hardcoded bootstrap nodes
- **Fallback 2**: Relay node directory
- **Fallback 3**: Manual peer entry (QR code, link sharing)

### 1.6 Trust Boundaries

- **Client is Source of Truth**: All data validated locally
- **No Trust in Network**: All network data verified cryptographically
- **Trust in Code**: Open source, reproducible builds
- **Trust in User**: User controls keys and data

## 2. Protocol Governance

### 2.1 Protocol Ownership
- **Open Source**: MIT License
- **Community Driven**: RFC-style proposals
- **Versioning**: Semantic versioning (major.minor.patch)
- **Breaking Changes**: 6-month deprecation period

### 2.2 Upgrade Strategy
- **Backward Compatibility**: Support N-1 version
- **Feature Flags**: Gradual rollout
- **Migration Path**: Automatic data migration

## 3. Client Architecture

### 3.1 Core Principles
- **Offline-First**: All operations work offline
- **Local-First**: Data stored locally, synced to network
- **Privacy-First**: Minimal metadata, encryption by default
- **User Control**: User owns all data and keys

### 3.2 Component Layers

```
┌─────────────────────────────────────┐
│         UI Layer (React Native)      │
├─────────────────────────────────────┤
│      Business Logic Layer            │
│  (Chat, Feed, Identity Managers)     │
├─────────────────────────────────────┤
│      Crypto Layer                    │
│  (Encryption, Signing, Key Mgmt)     │
├─────────────────────────────────────┤
│      Network Layer (libp2p)          │
│  (P2P, DHT, Relay)                    │
├─────────────────────────────────────┤
│      Storage Layer                   │
│  (SQLite, IPFS, Local Cache)         │
└─────────────────────────────────────┘
```

## 4. Security Model

### 4.1 Threat Model
- **Adversaries**: Malicious peers, relay nodes, network attackers
- **Assumptions**: 
  - Client software is trusted (open source)
  - User device is secure
  - Cryptographic primitives are secure

### 4.2 Security Guarantees
- **Confidentiality**: E2E encryption, relay cannot read
- **Integrity**: Cryptographic signatures
- **Authenticity**: Public key identity
- **Forward Secrecy**: Session key rotation
- **Deniability**: No proof of message origin (optional)

## 5. Scalability Considerations

### 5.1 Peer Limits
- **Direct Connections**: Max 50 concurrent
- **DHT Nodes**: Unlimited (participate in DHT)
- **Group Size**: Max 1000 members (larger groups use channels)

### 5.2 Bandwidth Control
- **Message Rate**: 10 messages/second per conversation
- **Media Upload**: Chunked, resumable
- **Sync Throttle**: Adaptive based on battery/network

### 5.3 Battery Optimization
- **Background Sync**: Every 5 minutes (configurable)
- **DHT Participation**: Light mode (reduced queries)
- **Wake Lock**: Only during active messaging

## 6. Data Retention

### 6.1 Local Storage
- **Messages**: User configurable (default: forever)
- **Media Cache**: 30 days, then re-fetch from IPFS
- **Indexes**: Rebuilt on app start if needed

### 6.2 Relay Storage
- **TTL**: 7 days for offline messages
- **Auto-delete**: After delivery or expiry
- **No Logs**: Relay nodes don't log content

### 6.3 IPFS Pinning
- **User Content**: User decides to pin
- **Public Content**: Community pins (optional)
- **Garbage Collection**: Unpinned content may be garbage collected

## 7. Network Protocol

### 7.1 Message Format
```json
{
  "id": "message-id",
  "type": "message|ack|sync|key_exchange",
  "from": "user-id",
  "to": "user-id|group-id",
  "timestamp": 1234567890,
  "payload": {
    "encrypted": true,
    "ciphertext": "...",
    "nonce": "..."
  },
  "signature": "...",
  "version": 1
}
```

### 7.2 Protocol Versioning
- **Version Field**: All messages include protocol version
- **Negotiation**: Clients negotiate during handshake
- **Deprecation**: Old versions supported for 6 months

## 8. Deployment

### 8.1 Bootstrap Node Deployment
- **Requirements**: Stable IP, high availability
- **Governance**: Community-maintained list
- **Update Process**: Client updates include new bootstrap list

### 8.2 Relay Node Deployment
- **Requirements**: Storage, bandwidth
- **Incentive Model**: Optional payment or volunteer
- **Monitoring**: Public health checks

## 9. Future Roadmap

### Phase 1 (Current)
- Basic P2P messaging
- Social feed
- E2E encryption

### Phase 2
- Advanced group features
- Search and discovery
- Reputation system

### Phase 3
- Mobile mesh networking
- Offline mesh sync
- Advanced privacy features

