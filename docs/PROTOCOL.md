# Protocol Specification

## 1. Message Ordering

### 1.1 Ordering Rules
- **Primary**: Timestamp (Unix milliseconds)
- **Secondary**: Message ID (lexicographic) for conflicts
- **Sequence Numbers**: Optional per-conversation sequence

### 1.2 Conflict Resolution
- **Same Timestamp**: Resolve by message ID (deterministic)
- **Network Split**: Last-write-wins with signature verification
- **Offline Sync**: Merge by timestamp, resolve conflicts

## 2. Duplicate Message Handling

### 2.1 Detection
- **Message ID**: Unique per message, stored in seen set
- **Sliding Window**: Keep last 10,000 message IDs
- **Validation**: Reject duplicate message IDs

### 2.2 Prevention
- **Idempotency**: Operations are idempotent
- **ACK System**: Acknowledge received messages
- **Retry Logic**: Exponential backoff on failure

## 3. Offline-First Strategy

### 3.1 Local Storage
- **All Data**: Stored locally in SQLite
- **Queue**: Outgoing messages queued when offline
- **Sync**: Automatic sync when online

### 3.2 Sync Strategy
- **Incremental**: Only sync new messages
- **Conflict Resolution**: Timestamp-based merge
- **Bandwidth**: Throttled based on connection quality

## 4. Message Size Limits

### 4.1 Limits
- **Text Message**: 10,000 characters
- **Media File**: 100 MB per file
- **Total Message**: 100 MB (including all attachments)

### 4.2 Enforcement
- **Client-Side**: Validate before sending
- **Network**: Reject oversized messages
- **Error**: Return error to sender

## 5. Media Chunking

### 5.1 Chunk Strategy
- **Chunk Size**: 1 MB per chunk
- **Protocol**: Send chunks sequentially
- **Reassembly**: Client reassembles on receipt

### 5.2 Chunk Format
```json
{
  "type": "media_chunk",
  "messageId": "...",
  "chunkIndex": 0,
  "totalChunks": 10,
  "data": "...",
  "hash": "..."
}
```

## 6. Retry & Backoff Policy

### 6.1 Retry Strategy
- **Max Retries**: 5 attempts
- **Backoff**: Exponential (1s, 2s, 4s, 8s, 16s)
- **Timeout**: 30 seconds per attempt

### 6.2 Failure Handling
- **Network Error**: Retry with backoff
- **Peer Offline**: Queue for later delivery
- **Permanent Failure**: Notify user after max retries

## 7. Privacy Settings

### 7.1 Typing Indicator Privacy
- **Default**: Enabled
- **Options**: 
  - Always show
  - Show only to contacts
  - Never show

### 7.2 Read Receipt Privacy
- **Default**: Enabled
- **Options**:
  - Always send
  - Send only to contacts
  - Never send

## 8. Ephemeral Messages

### 8.1 Specification
- **Expiry**: Configurable (1 hour to 1 week)
- **Auto-Delete**: Deleted after expiry
- **Relay**: Not stored on relay nodes

### 8.2 Implementation
```typescript
interface EphemeralMessage extends Message {
  expiresAt: number;
  autoDelete: boolean;
}
```

## 9. Group & Channel Rules

### 9.1 Group Ownership
- **Creator**: Initial owner
- **Transfer**: Owner can transfer ownership
- **Multi-Owner**: Optional, requires consensus

### 9.2 Group Key Rotation
- **Trigger**: Member add/remove, periodic (7 days)
- **Process**: 
  1. Generate new key
  2. Encrypt to all members
  3. Broadcast key update
  4. Old key valid for 24h grace period

### 9.3 Member Sync Rules
- **Add Member**: Requires admin approval (if enabled)
- **Remove Member**: Admin or owner only
- **Sync**: All members receive member list updates

### 9.4 Invite Link Security
- **Format**: `cazy://invite/{group-id}?key={encrypted-key}`
- **Expiry**: 7 days
- **Single Use**: Optional, can be disabled
- **Encryption**: Invite key encrypted with group key

### 9.5 Sybil Resistance in Groups
- **Verification**: Optional member verification
- **Reputation**: Check member reputation
- **Rate Limit**: Limit invites per member

### 9.6 Channel Post Authentication
- **Signature**: All posts signed by author
- **Verification**: Clients verify signatures
- **Rejection**: Invalid signatures rejected

### 9.7 Admin Abuse Prevention
- **Multi-Admin**: Require multiple admins for critical actions
- **Audit Log**: Log all admin actions
- **Appeal**: Members can appeal admin decisions

### 9.8 Group Fork Handling
- **Trigger**: Admin conflict or split
- **Process**: Members choose which group to follow
- **Data**: Forked group gets copy of messages

## 10. Social Feed Rules

### 10.1 Post Immutability
- **Default**: Immutable (edit creates new version)
- **Option**: Mutable posts (with edit history)

### 10.2 Edit History
- **Storage**: Store all versions
- **Display**: Show "edited" indicator
- **Access**: Users can view edit history

### 10.3 Delete Behavior
- **Local Delete**: Hide from user's feed
- **Network Delete**: Broadcast delete message
- **IPFS**: Content may remain if pinned by others

### 10.4 Content Versioning
- **Version Number**: Increment on edit
- **Parent Link**: Link to previous version
- **Chain**: Maintain version chain

### 10.5 Pagination Rules
- **Page Size**: 20 posts per page
- **Cursor**: Use timestamp + post ID as cursor
- **Direction**: Forward/backward pagination

### 10.6 Spam Propagation Control
- **Rate Limit**: Max 10 posts per hour
- **Reputation Check**: Low reputation users throttled
- **Network Filter**: Relay nodes can filter spam

### 10.7 Content Authenticity
- **Signature**: All content signed
- **Verification**: Clients verify signatures
- **Tampering**: Tampered content rejected

### 10.8 Hashtag Handling
- **Format**: `#hashtag` (alphanumeric + underscore)
- **Collision**: Not prevented (same hashtag = same topic)
- **Indexing**: Local full-text search index

### 10.9 Feed Cache Strategy
- **Local Cache**: Cache last 100 posts
- **Refresh**: Pull-to-refresh updates cache
- **Invalidation**: Invalidate on new posts

## 11. Search & Discovery

### 11.1 Search Scope
- **Local**: Search local database only
- **Network**: Optional network search (privacy-preserving)
- **IPFS**: Search IPFS content (if indexed)

### 11.2 Index Sharing Rules
- **Privacy**: Indexes encrypted, no user data
- **Voluntary**: Users opt-in to share indexes
- **Anonymization**: User IDs hashed in indexes

### 11.3 Privacy-Preserving Search
- **Encrypted Queries**: Queries encrypted before sending
- **Blind Index**: Server cannot see search terms
- **Results**: Encrypted results, decrypted client-side

### 11.4 Discovery Rate Limits
- **New Users**: Max 10 discovery requests per hour
- **Existing Users**: Max 50 per hour
- **Throttling**: Exponential backoff on rate limit

### 11.5 Trending Manipulation Prevention
- **Reputation Weight**: Trending weighted by reputation
- **Time Decay**: Recent activity weighted higher
- **Sybil Detection**: Filter out Sybil accounts

