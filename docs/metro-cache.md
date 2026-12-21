# Recovering Metro's development cache

`Error while reading cache ... Unable to deserialize cloned data` comes from Metro reading its saved file index through Node's V8 deserializer. Metro falls back to scanning files. This warning alone does not identify a bug in application code or the database.

Stop the Metro instance for this project with Ctrl+C in its terminal, then run:

```powershell
npm.cmd run start:clear -- --port 8082
```

This uses Expo's supported `expo start --clear` option. The first startup rebuilds caches and can take longer. Subsequent ordinary starts can use `npm.cmd start -- --port 8082`. Avoid running multiple Metro servers for this project while recovering the cache. Use the same Node runtime when restarting development; a stale or incompatible serialized cache can require another reset.

For the physical Android phone over USB, keep `API_URL=http://localhost:8001` and forward the chosen Metro port with `adb -d reverse tcp:8082 tcp:8082`, alongside API port 8001.

Reference: https://docs.expo.dev/troubleshooting/clear-cache-windows/

Verified recovery: Metro started on port 8082 after clearing the cache, advertised the physical-phone API address, and compiled the Android bundle successfully (5,529 modules). Its saved file-map caches were readable with the current Node runtime. The separate typecheck still reports three routing test matcher errors; lint still fails on the ESLint/react-plugin `getFilename` incompatibility.
