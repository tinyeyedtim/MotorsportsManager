/** Makes sounds in the background. Ask with { id, fx } or { id, kind, rev }. */
import { engineLoop, makeFx } from './synth';
onmessage = (e: MessageEvent) => { const q = e.data, x: Float32Array = q.fx ? makeFx(q.fx) : engineLoop(q.kind, q.rev); (postMessage as any)({ id: q.id, x }, [x.buffer]); };
