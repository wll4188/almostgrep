"""Rebuild the compact table from the two upstream files in a supplied folder.

No network calls. Only this conversion needs Python and numpy.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np


def read_checked(path, expected):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Unexpected file revision: {path.name}")
    return data


def pack(folder):
    source = read_checked(folder / "model.safetensors",
                          "f65d0f325faadc1e121c319e2faa41170d3fa07d8c89abd48ca5358d9a223de2")
    tokenizer = read_checked(folder / "tokenizer.json",
                             "e67e803f624fb4d67dea1c730d06e1067e1b14d830e2c2202569e3ef0f70bb50")
    vocab = json.loads(tokenizer)["model"]["vocab"]
    words = sorted(vocab, key=vocab.get)
    size = int.from_bytes(source[:8], "little")
    tensor = json.loads(source[8:8 + size])["embeddings"]
    if tensor["dtype"] != "F32" or tensor["shape"] != [len(words), 256]:
        raise ValueError("Expected a 256-dimensional embedding per wordpiece")
    vectors = np.frombuffer(source, dtype="<f4", offset=8 + size + tensor["data_offsets"][0])
    matrix = vectors.reshape(len(words), 256)

    # Each row needs its own scale. A global maximum discards useful detail
    # from low-amplitude tokens, especially in longer queries.
    scale = np.max(np.abs(matrix), axis=1) / 127
    divisor = np.where(scale == 0, 1, scale)
    codes = np.rint(matrix / divisor[:, None]).clip(-127, 127).astype("i1")
    with Path(__file__).with_name("potion.bin").open("wb") as output:
        output.write(scale.astype("<f4").tobytes())
        output.write(codes.tobytes())
        output.write(json.dumps(words, ensure_ascii=False, separators=(",", ":")).encode())


if __name__ == "__main__":
    pack(Path(sys.argv[1]))
