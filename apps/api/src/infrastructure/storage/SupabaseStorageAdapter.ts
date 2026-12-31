import crypto from 'crypto';
import path from 'path';
import { StoragePort, StorageUploadInput } from '../../domain/ports/services';
import { getSupabaseAdmin } from '../persistence/supabaseClient';

export class SupabaseStorageAdapter implements StoragePort {
  async uploadPublicFile(input: StorageUploadInput): Promise<string> {
    const db = getSupabaseAdmin();
    const ext = path.extname(input.filename || '').toLowerCase() || '.png';
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

    const { error } = await db.storage.from(input.bucket).upload(safeName, input.buffer, {
      contentType: input.mimeType,
      upsert: false,
    });

    if (error) {
      throw new Error(`Error subiendo archivo a Storage (${input.bucket}): ${error.message}`);
    }

    const { data } = db.storage.from(input.bucket).getPublicUrl(safeName);
    return data.publicUrl;
  }
}
