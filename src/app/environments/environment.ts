export const environment = {
  isDevelopment: true,
  environment: 'dev',
  apiUrl: 'http://localhost:8080',
  api: 'http://localhost:8080',
  authApiUrl: 'https://localhost:8080/Auth',
  appName: 'Put an app name in the environment.ts',
  client: 'http://localhost:4200',
  microsoftAuth: {
    clientId: '4161339c-3dce-4e2e-b70b-5882e0628a45',
    tenantId: '4612596d-8c51-4743-96bf-396e4fcfbfa4',
    redirectUri: 'http://localhost:4200/auth/login/callback',
  },
  use_mfa: false,
  backend:'python',
};
