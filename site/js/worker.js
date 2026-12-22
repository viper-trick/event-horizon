import { kernel } from './kernel.js';
const K = kernel();
onmessage = e => {
  const m = e.data;
  if (m.sky) { K.init(m); postMessage(0); return; }
  const o = K.frame(m);
  postMessage(o, [o.px.buffer, o.bl.buffer]);
};
