# Identity & Account Management Specification

## 1. Account Lifecycle

### 1.1 Account Creation
1. Generate Ed25519 keypair
2. Derive user ID from public key
3. Generate BIP39 seed phrase (12 words)
4. Encrypt and store keypair locally
5. Display seed phrase for backup
6. User confirms backup completion

### 1.2 Account States
- **Uninitialized**: No account exists
- **Initialized**: Account created, seed backed up
- **Active**: Account in use
- **Recovered**: Account restored from seed
- **Revoked**: Account keys compromised (requires new account)

### 1.3 Login/Logout

**Login**: 
- Automatic on app start if identity exists
- No password required (key-based authentication)
- Device unlock (biometric/PIN) required to access keys

**Logout**:
- Clear keys from memory (zeroize)
- Keep encrypted storage
- Require device unlock to re-login

## 2. Seed Phrase Recovery

### 2.1 Recovery Process
1. User enters 12-word seed phrase
2. Derive keypair from seed
3. Verify by checking derived user ID
4. Restore encrypted data from network/IPFS
5. Re-sync messages and posts

### 2.2 Recovery Limitations
- **Cannot recover if seed lost**: Account permanently lost
- **No central recovery**: No password reset
- **User responsibility**: Seed phrase is only backup

## 3. Device Management

### 3.1 Device Binding
- Each device has unique device ID
- Device ID stored encrypted with master key
- Multi-device sync via encrypted key exchange

### 3.2 Device Trust Model
- **First Device**: Trusted by default
- **New Devices**: Require approval from existing device
- **Trust Levels**:
  - **Full Trust**: Can access all data
  - **Limited Trust**: Can only send/receive, no key management
  - **Untrusted**: Blocked

### 3.3 Device Revocation
- **Process**: Revoke from any trusted device
- **Effect**: Revoked device cannot decrypt new messages
- **Recovery**: Device can be re-authorized with seed phrase

## 4. Key Management

### 4.1 Key Types
- **Master Key**: Derived from seed phrase
- **Identity Key**: Ed25519 signing key
- **Encryption Keys**: Per-conversation keys
- **Group Keys**: Shared group encryption keys

### 4.2 Key Derivation
```
Seed Phrase → BIP39 → Master Seed
Master Seed → BIP32 Path → Identity Key
Identity Key → ECDH → Encryption Keys
```

### 4.3 Key Rotation

**Identity Key Rotation**:
- Generate new keypair
- Sign new key with old key
- Broadcast key rotation message
- Old key valid for 30 days (grace period)

**Encryption Key Rotation**:
- Automatic on forward secrecy boundaries
- Manual rotation available
- Old keys retained for decryption

### 4.4 Key Compromise Response

**If Private Key Leaked**:
1. Immediately rotate identity key
2. Revoke all device authorizations
3. Create new account (recommended)
4. Notify contacts of key change

**If Seed Phrase Leaked**:
1. Create new account immediately
2. Export data to new account
3. Old account considered compromised

## 5. Username & Identity

### 5.1 Username Policy
- **Optional**: Username not required
- **Format**: Alphanumeric, 3-20 characters
- **Uniqueness**: Not enforced (pseudonymous)
- **Display**: User ID used if no username

### 5.2 Identity Display
- **Primary**: User ID (derived from public key)
- **Secondary**: Username (if set)
- **Tertiary**: Display name (changeable)

### 5.3 Pseudonymous Mode
- **Default**: Pseudonymous (user ID visible)
- **Anonymous**: Optional, requires special setup
- **Verification**: Optional verified identity (future)

## 6. Account Export/Import

### 6.1 Export Format
```json
{
  "version": 1,
  "exportedAt": 1234567890,
  "identity": {
    "userId": "...",
    "publicKey": "...",
    "displayName": "..."
  },
  "encryptedData": {
    "ciphertext": "...",
    "nonce": "..."
  }
}
```

### 6.2 Export Process
1. User initiates export
2. Encrypt all data with export password
3. Generate export file
4. User saves file securely

### 6.3 Import Process
1. User selects export file
2. Enter export password
3. Decrypt and verify data
4. Restore to new device

## 7. Account Deletion

### 7.1 Deletion Process
1. User confirms deletion
2. Delete local data
3. Broadcast account deletion message
4. Request IPFS unpin (if applicable)
5. Zeroize all keys in memory

### 7.2 Data Retention After Deletion
- **Local**: Immediately deleted
- **Network**: Messages remain on other devices
- **IPFS**: Content may remain (if pinned by others)
- **No Central Deletion**: Cannot force deletion from network

## 8. Multi-Device Sync

### 8.1 Sync Strategy
- **Encrypted Sync**: All sync data encrypted
- **Selective Sync**: User chooses what to sync
- **Conflict Resolution**: Last-write-wins with timestamp

### 8.2 Sync Data
- Messages (encrypted)
- Contacts
- Group memberships
- Settings (encrypted)

### 8.3 Sync Protocol
1. Device A initiates sync
2. Device B authenticates Device A
3. Device B sends encrypted data
4. Device A decrypts and merges
5. Both devices update

## 9. Privacy Considerations

### 9.1 Identity Privacy
- **User ID**: Public, derived from public key
- **Username**: Optional, can be changed
- **Display Name**: Changeable, not unique
- **No Email/Phone**: No PII required

### 9.2 Metadata Privacy
- **Minimal Metadata**: Only necessary fields
- **No Tracking**: No analytics or tracking
- **Local First**: Data stays local when possible

