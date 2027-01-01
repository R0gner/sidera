/** Works out a surface beside the page, so that no picture waits for it: a name comes in, its pixels go out */
import { surfaceOf, type SurfaceName } from './surfaces.ts';

const here = self as unknown as { onmessage: (e: MessageEvent<SurfaceName>) => void; postMessage: (what: unknown, give: Transferable[]) => void };
here.onmessage = ({ data: name }) => {
  const making = surfaceOf(name);
  let now = making.next();
  while (!now.done) now = making.next();
  const { rgba, over, rise } = now.value;
  here.postMessage({ name, surface: now.value }, [rgba.buffer, ...(over ? [over.buffer] : []), ...(rise ? [rise.buffer] : [])]);
};
