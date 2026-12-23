import { hideBrowserMenu } from './ui/browser-menu';
import { bootScale } from './ui/ui-scale';
import { startApp } from './app';
import { applyPlatform } from './io/android';
import { loadWindowKey } from './io/window-key';

if (!document.documentElement.hasAttribute('data-demo')) hideBrowserMenu();
applyPlatform();
bootScale();
void loadWindowKey().then(startApp);
