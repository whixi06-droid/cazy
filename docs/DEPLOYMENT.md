# Deployment Guide

## 1. Bootstrap Node Deployment

### 1.1 Requirements
- **Server**: VPS or dedicated server
- **OS**: Linux (Ubuntu 20.04+ recommended)
- **Resources**: 
  - CPU: 2+ cores
  - RAM: 4GB+
  - Bandwidth: 100Mbps+
  - Storage: 10GB+ (for logs only, no data storage)

### 1.2 Installation
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install dependencies
npm install -g libp2p-bootstrap-server

# Configure
mkdir -p /opt/cazy-bootstrap
cd /opt/cazy-bootstrap
```

### 1.3 Configuration
```json
{
  "port": 4001,
  "host": "0.0.0.0",
  "protocol": "/cazy/bootstrap/1.0.0",
  "maxConnections": 1000,
  "logLevel": "info"
}
```

### 1.4 Running
```bash
# Using systemd
sudo systemctl enable cazy-bootstrap
sudo systemctl start cazy-bootstrap
```

### 1.5 Monitoring
- **Health Check**: HTTP endpoint `/health`
- **Metrics**: Optional metrics endpoint
- **Logs**: Rotate logs daily

## 2. Relay Node Deployment

### 2.1 Requirements
- **Server**: VPS or dedicated server
- **Resources**:
  - CPU: 4+ cores
  - RAM: 8GB+
  - Bandwidth: 1Gbps+ (important for relay)
  - Storage: 100GB+ (for temporary message storage)

### 2.2 Installation
```bash
# Similar to bootstrap node
npm install -g cazy-relay-server
```

### 2.3 Configuration
```json
{
  "port": 4002,
  "host": "0.0.0.0",
  "messageTTL": 604800,  // 7 days in seconds
  "maxStorage": 100000000000,  // 100GB in bytes
  "encryption": true,  // Messages already encrypted, but verify
  "noLogging": true  // Never log message content
}
```

### 2.4 Security
- **Firewall**: Only allow necessary ports
- **Rate Limiting**: Limit connections per IP
- **DDoS Protection**: Use Cloudflare or similar
- **No Data Access**: Relay cannot decrypt messages

## 3. Client App Deployment

### 3.1 iOS Deployment

#### Build for App Store
```bash
cd ios
pod install
xcodebuild -workspace CazyApp.xcworkspace \
  -scheme CazyApp \
  -configuration Release \
  -archivePath build/CazyApp.xcarchive \
  archive
```

#### TestFlight
- Upload archive to App Store Connect
- Submit for TestFlight beta testing
- Release to App Store after approval

### 3.2 Android Deployment

#### Build APK
```bash
cd android
./gradlew assembleRelease
```

#### Build AAB (for Play Store)
```bash
./gradlew bundleRelease
```

#### Signing
- Use release keystore
- Store keystore securely
- Never commit keystore to git

## 4. Protocol Versioning Strategy

### 4.1 Version Management
- **Client Version**: Tracked in app
- **Protocol Version**: Negotiated during handshake
- **Compatibility**: Support N-1 versions

### 4.2 Upgrade Process
1. **Announcement**: Announce new version
2. **Deprecation**: Mark old version as deprecated
3. **Migration**: Provide migration path
4. **Removal**: Remove support after 6 months

## 5. Feature Flags

### 5.1 Implementation
```typescript
interface FeatureFlags {
  experimentalFeatures: boolean;
  betaFeatures: boolean;
  enableNewProtocol: boolean;
}
```

### 5.2 Remote Configuration
- **Optional**: Can use remote config service
- **Privacy**: No user tracking
- **Fallback**: Default flags if remote unavailable

## 6. Monitoring & Observability

### 6.1 Node Monitoring
- **Uptime**: Monitor node availability
- **Performance**: Track response times
- **Errors**: Log and alert on errors

### 6.2 Client Monitoring
- **Crash Reports**: Privacy-safe crash reporting
- **Performance**: Track app performance
- **Usage**: Anonymous usage statistics (opt-in)

## 7. Security Best Practices

### 7.1 Node Security
- **Firewall**: Restrict access
- **Updates**: Keep system updated
- **Monitoring**: Monitor for attacks
- **Backups**: Backup configuration (not user data)

### 7.2 Client Security
- **Code Signing**: Sign all binaries
- **Updates**: Secure update mechanism
- **Verification**: Verify updates before install

## 8. Scaling Considerations

### 8.1 Horizontal Scaling
- **Multiple Nodes**: Deploy multiple bootstrap/relay nodes
- **Load Balancing**: Use load balancer
- **Geographic Distribution**: Deploy in multiple regions

### 8.2 Vertical Scaling
- **Resources**: Increase server resources as needed
- **Optimization**: Optimize code for performance
- **Caching**: Use caching where appropriate

## 9. Backup & Recovery

### 9.1 Node Backup
- **Configuration**: Backup node configuration
- **No User Data**: Nodes don't store user data
- **Recovery**: Restore from configuration backup

### 9.2 Client Backup
- **User Responsibility**: Users backup their seed phrase
- **Export**: Optional account export feature
- **Recovery**: Restore from seed phrase

## 10. Troubleshooting

### 10.1 Common Issues
- **Connection Issues**: Check firewall and network
- **Performance**: Monitor resource usage
- **Errors**: Check logs for error messages

### 10.2 Support
- **Documentation**: Comprehensive documentation
- **Community**: Community support channels
- **Issues**: GitHub issues for bug reports

