import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tictactoe.dag',
  appName: 'Tic-Tac-Toe AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
