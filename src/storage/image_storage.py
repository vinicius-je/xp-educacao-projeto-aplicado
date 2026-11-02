import uuid
from pathlib import Path
from typing import Protocol


class ImageStoragePort(Protocol):
    def salvar(self, conteudo: bytes, extensao: str) -> str: ...


class LocalImageStorage:
    """Guarda a imagem original em disco. Trocar por MinIO/R2 implementando a mesma porta."""

    def __init__(self, base_dir: Path):
        self._base_dir = Path(base_dir)

    def salvar(self, conteudo: bytes, extensao: str) -> str:
        self._base_dir.mkdir(parents=True, exist_ok=True)
        imagem_id = f'{uuid.uuid4().hex}{extensao}'
        (self._base_dir / imagem_id).write_bytes(conteudo)
        return imagem_id
