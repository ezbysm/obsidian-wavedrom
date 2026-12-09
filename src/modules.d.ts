declare module '*/wavedrom/lib/render-any.js' {
    export default function renderAny(
        index: number,
        source: Record<string, unknown>,
        waveSkin: Record<string, unknown[]>,
        notFirstSignal?: boolean,
        notFirstAssign?: boolean
    ): unknown[];
}

declare module '*/onml/stringify.js' {
    export default function stringify(node: unknown[], indentation?: number): string;
}

declare module 'wavedrom/skins/*.js' {
    const skins: Record<string, unknown[]>;
    export default skins;
}
