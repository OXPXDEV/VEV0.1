export interface PixProvider {
  createCharge(id: string, cents: number, customer: { name: string; taxID: string }): Promise<unknown>;
  getCharge(id: string): Promise<unknown>;
  requestPayout(id: string, cents: number, pixKey: string): Promise<unknown>;
}
export class WooviProvider implements PixProvider {
  constructor(private appId: string, private sandbox = true) {}
  private async call(path: string, method = 'GET', body?: unknown) {
    if (!this.appId) throw new Error('Provedor Pix ainda não configurado.');
    const response = await fetch(`https://api.woovi${this.sandbox ? '-sandbox' : ''}.com/api/v1/${path}`, {
      method, headers: { Authorization: this.appId, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new Error('O provedor Pix não confirmou a operação. Consulte o histórico antes de tentar novamente.');
    return response.json();
  }
  createCharge(id: string, cents: number, customer: { name: string; taxID: string }) {
    return this.call('charge', 'POST', { correlationID: id, value: cents, customer, expiresIn: 3600 });
  }
  getCharge(id: string) { return this.call(`charge/${encodeURIComponent(id)}`); }
  requestPayout(id: string, cents: number, pixKey: string) {
    // Creates a request, deliberately never calls payment/approve automatically.
    return this.call('payment', 'POST', { correlationID: id, value: cents, type: 'PIX_KEY', destinationAlias: pixKey });
  }
}
export async function verifyWebhook(raw: string, signature: string, secret: string) {
  if (!secret || !signature) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  try { return await crypto.subtle.verify('HMAC', key, Uint8Array.from(atob(signature), c => c.charCodeAt(0)), new TextEncoder().encode(raw)); }
  catch { return false; }
}
export const PAYMENT_POLICY = { realm: 'test', realEnabled: false, lumitaPerBRL: 100, minDeposit: 1000, minWithdrawal: 2000 } as const;
