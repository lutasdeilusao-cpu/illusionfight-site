import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const arteDir = resolve(dirname(fileURLToPath(import.meta.url)), '../src/pages/games/TopTrumps/arte');

const pillowWorker = String.raw`
import io
import os
import sys
import tempfile
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1])
files = sorted(path for path in root.rglob("*.webp") if path.is_file())
errors = []
changed = 0
unchanged = 0
before_bytes = 0
after_bytes = 0

def has_alpha(image):
    return "A" in image.getbands() or "transparency" in image.info

def fit_size(width, height, max_width, max_height):
    scale = min(1, max_width / width, max_height / height)
    return max(1, int(width * scale)), max(1, int(height * scale))

def settings(path, width, height):
    name = path.stem.lower()
    relative = path.relative_to(root)
    folders = relative.parts[:-1]

    if "poses" in folders:
        return (512, 768, 80, 70_000)
    if "ui" in folders:
        return (1024, 1024, 80, None)
    if name.startswith("retrato-"):
        return (480, 720, 78, 60_000)
    if name.startswith(("molde-", "gema-", "fundo-")):
        return (600, 100_000, 80, None)
    if name.endswith("_h"):
        return (1280, 720, 80, 140_000)
    if name.endswith("_v"):
        return (720, 1280, 80, 120_000)

    scene_asset = (
        any(folder in {"mesas", "torres", "cenas", "cenarios"} for folder in folders)
        or name.startswith(("mesa_", "torre_"))
        or path.parent.name in {"cenas", "cenarios"}
    )
    if scene_asset:
        if width >= height:
            return (1280, 720, 80, 140_000)
        return (720, 1280, 80, 120_000)
    return (1280, 1280, 78, None)

def encode(image, quality, alpha):
    output = io.BytesIO()
    options = {
        "format": "WEBP",
        "quality": quality,
        "method": 6,
        "lossless": False,
    }
    if alpha:
        options["alpha_quality"] = 100
    image.save(
        output,
        **options,
    )
    return output.getvalue()

for path in files:
    original = path.read_bytes()
    before_bytes += len(original)
    try:
        with Image.open(io.BytesIO(original)) as source:
            source.load()
            width, height = source.size
            alpha = has_alpha(source)
            max_width, max_height, base_quality, byte_limit = settings(path, width, height)
            target_size = fit_size(width, height, max_width, max_height)
            image = source.convert("RGBA" if alpha else "RGB")

        candidate = None
        candidate_size = target_size
        while candidate is None:
            resized = image.resize(candidate_size, Image.Resampling.LANCZOS) if candidate_size != image.size else image
            qualities = list(range(base_quality, 19, -4))
            if qualities[-1] != 20:
                qualities.append(20)
            for quality in qualities:
                encoded = encode(resized, quality, alpha)
                if len(encoded) <= len(original) and (byte_limit is None or len(encoded) <= byte_limit):
                    candidate = encoded
                    break

            if candidate is not None:
                break

            if candidate_size == (1, 1):
                raise RuntimeError("não foi possível cumprir os limites sem aumentar o arquivo")
            candidate_size = fit_size(
                width,
                height,
                max(1, int(candidate_size[0] * 0.9)),
                max(1, int(candidate_size[1] * 0.9)),
            )

        if candidate_size == (width, height) and candidate == original:
            unchanged += 1
        else:
            with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".webp.tmp", delete=False) as temporary:
                temporary.write(candidate)
                temporary_path = Path(temporary.name)
            try:
                os.replace(temporary_path, path)
            finally:
                if temporary_path.exists():
                    temporary_path.unlink()
            changed += 1
        after_bytes += len(candidate)
        print(f"{path.relative_to(root)}: {width}x{height} -> {candidate_size[0]}x{candidate_size[1]}, {len(original)} -> {len(candidate)} bytes")
    except Exception as error:
        after_bytes += len(original)
        errors.append(f"{path.relative_to(root)}: {error}")
        print(f"ERRO {path.relative_to(root)}: {error}", file=sys.stderr)

print(f"RESUMO arquivos={len(files)} alterados={changed} inalterados={unchanged} bytes_antes={before_bytes} bytes_depois={after_bytes}")
if errors:
    sys.exit(1)
`;

const result = spawnSync('python3', ['-c', pillowWorker, arteDir], {
  stdio: 'inherit',
});

if (result.error) {
  console.error(`Falha ao iniciar o processamento com Pillow: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
