export interface MicrosoftAuthConfig {
  clientId: string;
  tenantId: string;
  redirectUri: string;
  scopes: string[];
}

export interface AuthResponse {
  access_token: string;
  user: any;
}
