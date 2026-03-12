import type { Credential } from './types';

const STORAGE_KEY = 'blockinity_credentials';

function loadAll(): Credential[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(credentials: Credential[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
}

export function saveCredential(credential: Credential): void {
  const all = loadAll();
  const idx = all.findIndex(c => c.id === credential.id);
  if (idx >= 0) {
    all[idx] = credential;
  } else {
    all.push(credential);
  }
  saveAll(all);
}

export function getCredentials(wallet: string): Credential[] {
  return loadAll().filter(c => c.wallet === wallet);
}

export function getAllCredentials(): Credential[] {
  return loadAll();
}

export function removeCredential(id: string): void {
  const all = loadAll().filter(c => c.id !== id);
  saveAll(all);
}
