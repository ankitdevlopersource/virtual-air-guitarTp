import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export function useAndroidNative(onBackButton: () => void) {
  const backHandlerRef = useRef(onBackButton);
  backHandlerRef.current = onBackButton;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    void StatusBar.setBackgroundColor({ color: '#060911' }).catch(() => undefined);
    void SplashScreen.hide().catch(() => undefined);

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    void CapApp.addListener('backButton', () => {
      backHandlerRef.current();
    }).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      if (listenerHandle) {
        void listenerHandle.remove();
      }
    };
  }, []);
}

export async function exitNativeApp(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await CapApp.exitApp();
  }
}
