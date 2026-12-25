/** Test hooks, development build only. */
import * as app from './ui/app'; import * as db from './game/db'; import { nav } from './ui/screens/menu'; import { settings, saveSettings } from './ui/settings'; import * as hub from './ui/screens/hub'; import * as career from './game/career';
(window as any).mm = { app, db, nav, settings, saveSettings, hub, career };
