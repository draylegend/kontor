import type { AppRpc } from '@kontor/rpc';
import { Electroview } from 'electrobun/view';

const rpc = Electroview.defineRPC<AppRpc>({ handlers: {} });
// oxlint-disable-next-line no-new -- Electroview wires the transport into rpc and keeps it
new Electroview({ rpc });

/** The only way apps/web reaches apps/desktop. */
export default rpc;
