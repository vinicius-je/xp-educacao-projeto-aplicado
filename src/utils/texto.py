"""Normalização determinística de nomes de produto.

Gera só uma representação textual para comparar nomes: não usa IA nem comparação aproximada,
e não cadastra, mescla ou exclui produtos. O nome original deve ser guardado à parte.
"""

import re
import unicodedata
from collections.abc import Mapping
from typing import Optional

from utils.abreviacoes import ABREVIACOES

# Vírgula ou ponto entre dígitos é separador decimal: "1,5L" e "1.5L" viram "1.5l"
_SEPARADOR_DECIMAL = re.compile(r'(?<=\d)[.,](?=\d)')
# Pontuação vira espaço; o ponto decimal e o "%" ("0%") são preservados à parte
_PONTUACAO = re.compile(r'[^\w\s.%]|_')
_PONTO_FORA_DE_NUMERO = re.compile(r'(?<!\d)\.|\.(?!\d)')
_ESPACOS = re.compile(r'\s+')


def normalizar_nome_produto(
    nome: Optional[str],
    abreviacoes: Mapping[str, str] = ABREVIACOES,
) -> str:
    """'BISC. CHOC  Ação' -> 'biscoito chocolate acao'. Nulo ou vazio -> ''.

    Ordem fixa: minúsculas, sem acentos, pontuação vira espaço, espaços normalizados,
    abreviações expandidas e espaços normalizados de novo.
    """
    if not nome:
        return ''

    texto = _sem_acentos(nome.lower())
    texto = _sem_pontuacao(texto)
    texto = _normalizar_espacos(texto)
    texto = _expandir_abreviacoes(texto, abreviacoes)
    return _normalizar_espacos(texto)


def _sem_acentos(texto: str) -> str:
    # NFKD separa a letra do acento ("á" -> "a" + "´"); as marcas de acento são descartadas
    decomposto = unicodedata.normalize('NFKD', texto)
    return ''.join(c for c in decomposto if not unicodedata.combining(c))


def _sem_pontuacao(texto: str) -> str:
    texto = _SEPARADOR_DECIMAL.sub('.', texto)
    texto = _PONTUACAO.sub(' ', texto)
    return _PONTO_FORA_DE_NUMERO.sub(' ', texto)


def _normalizar_espacos(texto: str) -> str:
    return _ESPACOS.sub(' ', texto).strip()


def _expandir_abreviacoes(texto: str, abreviacoes: Mapping[str, str]) -> str:
    """Troca palavras inteiras (ou sequências) do dicionário, a mais longa primeiro.

    Uma única passada da esquerda para a direita: o resultado de uma troca não é trocado de
    novo, então a saída não depende da ordem das chaves no dicionário.
    """
    if not texto or not abreviacoes:
        return texto

    por_palavras = {tuple(chave.split()): valor for chave, valor in abreviacoes.items()}
    maior = max(len(chave) for chave in por_palavras)
    palavras = texto.split(' ')
    saida: list[str] = []
    i = 0
    while i < len(palavras):
        for tamanho in range(min(maior, len(palavras) - i), 0, -1):
            trecho = tuple(palavras[i:i + tamanho])
            if trecho in por_palavras:
                saida.append(por_palavras[trecho])
                i += tamanho
                break
        else:
            saida.append(palavras[i])
            i += 1
    return ' '.join(saida)
