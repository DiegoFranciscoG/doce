"""Builds the two models the app carries: downloads the public weights, exports them at the size the app uses and makes them small."""

import hashlib
import shutil
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "models"
CACHE = HERE / ".cache"
STORE = "https://storage.googleapis.com/rfdetr/"

# name: weights, sha256 of the weights, side of the picture the model reads
MODELS = {
    "detector": ("nano_coco/checkpoint_best_regular.pth", "d8d6b9ee57d4d0ed2b1f305163624712a0532cb7bce0c747317984fc5457440d", 384),
    # 384 and not the 576 it was trained with: 2.3 times faster, and joints move 0.8 % of the height of the player.
    "pose": ("rf-detr-keypoint-preview-xlarge.pth", "2b70ddf51d2b9e026b340030c7d9bd2cdca2532d081ec16fce8d1695b0ce6d98", 384),
}


def weights(path: str, expected: str) -> Path:
    file = CACHE / Path(path).name
    if not file.exists():
        CACHE.mkdir(exist_ok=True)
        half = file.with_suffix(".part")
        with urllib.request.urlopen(STORE + path) as net, half.open("wb") as disk:
            shutil.copyfileobj(net, disk, 1 << 20)
        half.rename(file)
    found = hashlib.file_digest(file.open("rb"), "sha256").hexdigest()
    if found != expected:
        sys.exit(f"{file.name} is not the file this was made with (sha256 {found})")
    return file


def build(name: str) -> None:
    from onnxruntime.quantization import QuantType, quantize_dynamic
    from rfdetr import RFDETRKeypointPreview, RFDETRNano

    path, digest, side = MODELS[name]
    kind = RFDETRNano if name == "detector" else RFDETRKeypointPreview
    folder = CACHE / name
    kind(pretrain_weights=str(weights(path, digest)), resolution=side).export(output_dir=str(folder))
    full = next(folder.glob("*.onnx"))
    # Only the products with fixed weights go to 8 bits. Convolutions stay as they are: they are few and lose the most.
    OUT.mkdir(exist_ok=True)
    quantize_dynamic(
        full,
        OUT / f"{name}.onnx",
        weight_type=QuantType.QInt8,
        op_types_to_quantize=["MatMul", "Gemm"],
        per_channel=True,
        extra_options={"MatMulConstBOnly": True},
    )
    shutil.rmtree(folder)
    print(f"{name}.onnx {(OUT / f'{name}.onnx').stat().st_size / 1e6:.0f} MB")


for wanted in sys.argv[1:] or MODELS:
    build(wanted)
