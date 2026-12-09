import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CryptoService {
  private keyPair: CryptoKeyPair | null = null;
  private sharedAesKey: CryptoKey | null = null;

  async generarParDeLlaves(): Promise<string> {
    this.sharedAesKey = null;
    this.keyPair = await window.crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveKey']
    );

    const rawPublicKey = await window.crypto.subtle.exportKey('raw', this.keyPair.publicKey);
    return this.arrayBufferToBase64(rawPublicKey);
  }

  async derivarClaveCompartida(remotePublicKeyBase64: string): Promise<void> {
    if (!this.keyPair) {
      throw new Error('El par de llaves local no fue inicializado.');
    }

    const remoteKeyBuffer = this.base64ToArrayBuffer(remotePublicKeyBase64);
    const importedRemoteKey = await window.crypto.subtle.importKey(
      'raw',
      remoteKeyBuffer,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      []
    );

    this.sharedAesKey = await window.crypto.subtle.deriveKey(
      { name: 'ECDH', public: importedRemoteKey },
      this.keyPair.privateKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  tieneClaveCompartida(): boolean {
    return this.sharedAesKey !== null;
  }

  async cifrarMensaje(textoPlano: string): Promise<{ ciphertext: string; iv: string }> {
    if (!this.sharedAesKey) {
      throw new Error('Handshake incompleto: no hay clave compartida.');
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(textoPlano);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    const encryptedBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      this.sharedAesKey,
      data
    );

    return {
      ciphertext: this.arrayBufferToBase64(encryptedBuffer),
      iv: this.arrayBufferToBase64(iv.buffer)
    };
  }

  async descifrarMensaje(ciphertextBase64: string, ivBase64: string): Promise<string> {
    if (!this.sharedAesKey) {
      throw new Error('No se puede descifrar sin clave compartida.');
    }

    const encryptedBuffer = this.base64ToArrayBuffer(ciphertextBase64);
    const iv = new Uint8Array(this.base64ToArrayBuffer(ivBase64));

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      this.sharedAesKey,
      encryptedBuffer
    );

    const decoder = new TextDecoder();
    return decoder.decode(decryptedBuffer);
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
