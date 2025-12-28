import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {IdentityManager} from '../core/identity/IdentityManager';
import {P2PManager} from '../core/network/P2PManager';
import {IPFSManager} from '../core/storage/IPFSManager';

interface OnboardingScreenProps {
  navigation: any;
}

export default function OnboardingScreen({navigation}: OnboardingScreenProps) {
  const [step, setStep] = useState<'welcome' | 'create' | 'restore' | 'seed' | 'loading'>('welcome');
  const [displayName, setDisplayName] = useState('');
  const [seedPhrase, setSeedPhrase] = useState('');
  const [restoreSeed, setRestoreSeed] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateAccount = async () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter a display name');
      return;
    }

    setIsLoading(true);
    try {
      const identityManager = IdentityManager.getInstance();
      const {seedPhrase: generatedSeed} = await identityManager.generateIdentity(displayName);
      
      setSeedPhrase(generatedSeed);
      setStep('seed');
      
      // Initialize P2P and IPFS
      const p2pManager = P2PManager.getInstance();
      await p2pManager.initialize();
      
      const ipfsManager = IPFSManager.getInstance();
      await ipfsManager.initialize();
    } catch (error) {
      Alert.alert('Error', 'Failed to create account');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestoreAccount = async () => {
    if (!restoreSeed.trim()) {
      Alert.alert('Error', 'Please enter your seed phrase');
      return;
    }

    setIsLoading(true);
    try {
      const identityManager = IdentityManager.getInstance();
      await identityManager.restoreFromSeedPhrase(restoreSeed.trim());
      
      // Initialize P2P and IPFS
      const p2pManager = P2PManager.getInstance();
      await p2pManager.initialize();
      
      const ipfsManager = IPFSManager.getInstance();
      await ipfsManager.initialize();
      
      // Navigate to main app
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Error', 'Invalid seed phrase');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = () => {
    navigation.replace('Main');
  };

  if (step === 'welcome') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Welcome to Cazy</Text>
          <Text style={styles.subtitle}>
            Decentralized messaging and social network
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setStep('create')}>
            <Text style={styles.buttonText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={() => setStep('restore')}>
            <Text style={[styles.buttonText, styles.secondaryButtonText]}>
              Restore Account
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (step === 'create') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Choose your display name</Text>

          <TextInput
            style={styles.input}
            placeholder="Display Name"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
          />

          {isLoading ? (
            <ActivityIndicator size="large" color="#007AFF" />
          ) : (
            <TouchableOpacity
              style={styles.button}
              onPress={handleCreateAccount}>
              <Text style={styles.buttonText}>Create</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep('welcome')}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (step === 'seed') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Your Seed Phrase</Text>
          <Text style={styles.warning}>
            ⚠️ Write this down and keep it safe! You'll need it to restore your account.
          </Text>

          <View style={styles.seedContainer}>
            <Text style={styles.seedPhrase}>{seedPhrase}</Text>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleContinue}>
            <Text style={styles.buttonText}>I've Saved It</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (step === 'restore') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Restore Account</Text>
          <Text style={styles.subtitle}>Enter your seed phrase</Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Enter your 12-word seed phrase"
            value={restoreSeed}
            onChangeText={setRestoreSeed}
            multiline
            numberOfLines={4}
            autoCapitalize="none"
          />

          {isLoading ? (
            <ActivityIndicator size="large" color="#007AFF" />
          ) : (
            <TouchableOpacity
              style={styles.button}
              onPress={handleRestoreAccount}>
              <Text style={styles.buttonText}>Restore</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep('welcome')}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 20,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
  backButton: {
    padding: 15,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  seedContainer: {
    backgroundColor: '#f5f5f5',
    padding: 20,
    borderRadius: 8,
    marginBottom: 20,
  },
  seedPhrase: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  warning: {
    color: '#ff9500',
    marginBottom: 20,
    textAlign: 'center',
  },
});

