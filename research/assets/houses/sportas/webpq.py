# re-encode the WebP images inside a GLB at a lower quality (blendkit exports at 88): python3 webpq.py in.glb out.glb quality
import io, json, struct, sys
from PIL import Image

src, dst, q = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, "rb").read()
jl = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + jl]); bin0 = 20 + jl + 8
views = [b[bin0 + v.get("byteOffset", 0): bin0 + v.get("byteOffset", 0) + v["byteLength"]] for v in J["bufferViews"]]
for im in J.get("images", []):
    if im.get("mimeType") == "image/webp":
        o = io.BytesIO(); Image.open(io.BytesIO(views[im["bufferView"]])).save(o, "WEBP", quality=q, method=6); views[im["bufferView"]] = o.getvalue()
out = b""
for v, d in zip(J["bufferViews"], views):
    out += b"\0" * (-len(out) % 4); v["byteOffset"] = len(out); v["byteLength"] = len(d); out += d
out += b"\0" * (-len(out) % 4); J["buffers"][0]["byteLength"] = len(out)
js = json.dumps(J, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
open(dst, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack("<I4s", len(js), b"JSON") + js
                      + struct.pack("<I4s", len(out), b"BIN\0") + out)
print("webpq", src, len(b), "->", dst, 28 + len(js) + len(out))
