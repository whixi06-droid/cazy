import {MediaItem} from '../../types';

const CHUNK_SIZE = 1024 * 1024; // 1 MB per chunk

export interface MediaChunk {
  messageId: string;
  chunkIndex: number;
  totalChunks: number;
  data: Uint8Array;
  hash: string;
}

export class MediaChunking {
  private static instance: MediaChunking;

  private constructor() {}

  static getInstance(): MediaChunking {
    if (!MediaChunking.instance) {
      MediaChunking.instance = new MediaChunking();
    }
    return MediaChunking.instance;
  }

  /**
   * Chunk media file
   */
  async chunkMedia(
    messageId: string,
    mediaData: Uint8Array
  ): Promise<MediaChunk[]> {
    const totalChunks = Math.ceil(mediaData.length / CHUNK_SIZE);
    const chunks: MediaChunk[] = [];

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, mediaData.length);
      const chunkData = mediaData.slice(start, end);
      
      // Calculate hash (simplified, use proper hash in production)
      const hash = await this.calculateHash(chunkData);

      chunks.push({
        messageId,
        chunkIndex: i,
        totalChunks,
        data: chunkData,
        hash,
      });
    }

    return chunks;
  }

  /**
   * Reassemble media from chunks
   */
  async reassembleMedia(chunks: MediaChunk[]): Promise<Uint8Array> {
    // Sort chunks by index
    const sorted = chunks.sort((a, b) => a.chunkIndex - b.chunkIndex);

    // Verify all chunks present
    if (sorted.length !== sorted[0].totalChunks) {
      throw new Error('Missing chunks');
    }

    // Verify chunk hashes
    for (const chunk of sorted) {
      const hash = await this.calculateHash(chunk.data);
      if (hash !== chunk.hash) {
        throw new Error(`Chunk ${chunk.chunkIndex} hash mismatch`);
      }
    }

    // Reassemble
    const totalSize = sorted.reduce((sum, chunk) => sum + chunk.data.length, 0);
    const result = new Uint8Array(totalSize);
    let offset = 0;

    for (const chunk of sorted) {
      result.set(chunk.data, offset);
      offset += chunk.data.length;
    }

    return result;
  }

  /**
   * Calculate hash (simplified)
   */
  private async calculateHash(data: Uint8Array): Promise<string> {
    // In production, use proper hash function (SHA-256)
    // For now, use simple hash
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash) + data[i];
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  }

  /**
   * Validate media size
   */
  validateMediaSize(size: number): {valid: boolean; error?: string} {
    const MAX_SIZE = 100 * 1024 * 1024; // 100 MB

    if (size > MAX_SIZE) {
      return {
        valid: false,
        error: `Media file too large. Maximum size is ${MAX_SIZE / 1024 / 1024}MB`,
      };
    }

    return {valid: true};
  }
}

