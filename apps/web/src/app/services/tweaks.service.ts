import { Injectable, signal, effect } from '@angular/core';

export interface Tweaks {
  dark: boolean;
  accent: 'neo' | 'jade' | 'mint' | 'aqua';
  fontPairing: 'fraunces' | 'instrument' | 'newsreader' | 'mono';
  ragLayout: 'sidebar' | 'modal' | 'inline';
}

const DEFAULTS: Tweaks = {
  dark: false,
  accent: 'neo',
  fontPairing: 'newsreader',
  ragLayout: 'modal',
};

@Injectable({ providedIn: 'root' })
export class TweaksService {
  readonly tweaks = signal<Tweaks>({ ...DEFAULTS });

  /** Edit-mode panel visibility (driven by host postMessage). */
  readonly panelOpen = signal(false);

  constructor() {
    // Apply theme/accent/font on root <html>
    effect(() => {
      const t = this.tweaks();
      const r = document.documentElement;
      r.dataset['theme'] = t.dark ? 'dark' : 'light';
      r.dataset['accent'] = t.accent;
      r.dataset['fp'] = t.fontPairing;
    });

    // Host protocol: register listener BEFORE announcing availability
    window.addEventListener('message', (e: MessageEvent) => {
      const type = (e?.data as { type?: string })?.type;
      if (type === '__activate_edit_mode') this.panelOpen.set(true);
      else if (type === '__deactivate_edit_mode') this.panelOpen.set(false);
    });
    window.parent?.postMessage({ type: '__edit_mode_available' }, '*');
  }

  set<K extends keyof Tweaks>(key: K, value: Tweaks[K]): void {
    this.tweaks.update((t) => ({ ...t, [key]: value }));
    window.parent?.postMessage(
      { type: '__edit_mode_set_keys', edits: { [key]: value } },
      '*'
    );
  }

  dismissPanel(): void {
    this.panelOpen.set(false);
    window.parent?.postMessage({ type: '__edit_mode_dismissed' }, '*');
  }
}
