import { bootScale } from './ui/ui-scale';
import { startApp } from './app';
import { loadWindowKey } from './io/window-key';

bootScale();
void loadWindowKey().then(startApp);
