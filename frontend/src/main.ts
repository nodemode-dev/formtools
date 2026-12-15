import { bootScale } from './ui/ui-scale';
import { startApp } from './app';
import { applyPlatform } from './io/android';
import { loadWindowKey } from './io/window-key';

applyPlatform();
bootScale();
void loadWindowKey().then(startApp);
