import { type Pointer } from "bun:ffi";
/** Pass the buffer itself to FFI so its bytes stay alive while later arguments
 * are evaluated and until the native call returns. A bare ptr(buffer) does not
 * retain the allocation. Native code must copy strings it keeps after return. */
export declare function toCString(value: string, addNullTerminator?: boolean): Uint8Array<ArrayBuffer>;
/** Callback returns cross the ABI as a bare pointer, so keep one buffer per
 * callback. The borrowed pointer remains valid until the next call of that
 * callback; native callers must copy it before then. Never share this slot
 * between callbacks or use it for ordinary FFI arguments. */
export declare class CStringCallbackResult {
    private bytes;
    toPointer(value: string): Pointer;
}
/**
 * Bun 1.4 decodes `FFIType.cstring` callback arguments to JavaScript strings.
 * Cottontail and earlier Bun releases expose the same arguments as pointers.
 */
export type FFICStringCallbackValue = string | Pointer | null;
export declare function ffiCStringToString(value: FFICStringCallbackValue): string;
