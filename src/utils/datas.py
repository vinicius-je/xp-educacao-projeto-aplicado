import re
from datetime import date
from typing import Optional

_DATA_BR = re.compile(r'(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)')
_DATA_ISO = re.compile(r'(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)')


def _montar(ano: int, mes: int, dia: int) -> Optional[date]:
    if ano < 100:
        ano += 2000
    try:
        return date(ano, mes, dia)
    except ValueError:
        return None


def parse_data_br(valor: Optional[str]) -> Optional[date]:
    """Converte 'DD/MM/AAAA' (com ou sem hora, separador / . ou -) ou ISO em date."""
    if not valor:
        return None

    iso = _DATA_ISO.search(valor)
    if iso:
        return _montar(int(iso.group(1)), int(iso.group(2)), int(iso.group(3)))

    br = _DATA_BR.search(valor)
    if br:
        return _montar(int(br.group(3)), int(br.group(2)), int(br.group(1)))

    return None


def extrair_data_texto(texto: Optional[str]) -> Optional[date]:
    """Primeira data válida encontrada no texto do OCR."""
    if not texto:
        return None

    for match in _DATA_BR.finditer(texto):
        data = _montar(int(match.group(3)), int(match.group(2)), int(match.group(1)))
        if data:
            return data
    return None


def formatar_data_br(valor: date) -> str:
    return valor.strftime('%d/%m/%Y')
