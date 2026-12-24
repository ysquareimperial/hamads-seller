// Short link codes. An id is a 36-character UUID; the same 128 bits fit in 22 URL-safe characters.
// No lookup table is needed: the code decodes straight back to the id (the website does the same).
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** "3ad9b609-adb1-424f-ace5-92aaaeb0149f" -> "Otm2Ca2xQk-s5ZKqrrAUnw". Anything that isn't a UUID is returned as is. */
export function encodeId(uuid) {
    const hex = String(uuid).replace(/-/g, '');
    if (!/^[0-9a-f]{32}$/i.test(hex))
        return String(uuid);
    let out = '';
    let acc = 0;
    let bits = 0;
    for (let i = 0; i < 16; i += 1) {
        acc = (acc << 8) | parseInt(hex.slice(i * 2, i * 2 + 2), 16);
        bits += 8;
        while (bits >= 6) {
            bits -= 6;
            out += A[(acc >> bits) & 63];
        }
        acc &= (1 << bits) - 1;
    }
    if (bits > 0)
        out += A[(acc << (6 - bits)) & 63];
    return out;
}
