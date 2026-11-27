export const APP_NAME = 'Insaniquarium! Deluxe';
export const APP_SLUG = 'insaniquarium';
export const APP_VERSION = '1.0.0';

export interface AppSettings {
  soundEnabled: boolean;
  unlockAll: boolean;
  coinVacuum: boolean;
  parentWebhookUrl: string;
  parentEmail: string;
  parentPin: string;
}

export const APP_DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  unlockAll: false,
  coinVacuum: true,
  parentWebhookUrl: import.meta.env.VITE_PARENT_WEBHOOK_URL || '',
  parentEmail: import.meta.env.VITE_PARENT_EMAIL || '',
  parentPin: import.meta.env.VITE_PARENT_PIN || '1234'
};
