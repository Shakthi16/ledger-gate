# Common Ground farm scene

Static files, no build step. Serve the folder (`python3 -m http.server`) and open `index.html?test=1`.
Opening `index.html` straight from disk will not work, because browsers block modules on file://.

## Runtime API
    CommonGround.emit('consent:requested', { bed: 'B2' })
    CommonGround.emit('policy:blocked',    { bed: 'B2', flag: 'gold' })
    CommonGround.emit('spray:approved',    { bed: 'B2' })
    CommonGround.emit('crop:state',        { bed: 'A1', state: 'healthy|warn|bloom|sprayed|blocked' })
    CommonGround.emit('conflict:detected', { a: 'blue', b: 'rust' })
    CommonGround.emit('conflict:resolved', { winner: 'blue' })
    CommonGround.emit('week:replay',       { t: 0.5, events })   // events optional: [[name, payload], ...]
    CommonGround.onPick(({ bed }) => ...)                        // user clicked a bed

Wait for `window.__SCENE_READY` or the `scene:ready` event before emitting.
The scene only displays. Consent buttons belong to your app.

## Swapping in generated GLBs
Put files in `assets/models/` and name them in `layout.json`:

    "models": { "beehive": "./assets/models/beehive.glb" }

Keys: plot-bed, tomato-stage1, tomato-stage2, tomato-stage3, brassica, channel, gate, beehive,
sprayer, tree, flags-blue, flags-gold, flags-rust, dome. Each is scaled to `modelSize` and set on
the ground. A file that fails to load falls back to the built-in model. For rotation or size,
edit `props` and `modelSize`. Draco is tested; the KTX2 path is wired up but untested.

The 2D map shows only when WebGL is unavailable or the context is lost. Add ?force2d to force it; ?force3d overrides a WebGL failure.
