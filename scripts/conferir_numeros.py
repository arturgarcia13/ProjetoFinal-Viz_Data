"""Recalcula, sem usar o código do site, os números citados no README.

Uso: python scripts/conferir_numeros.py
"""

import json
from collections import defaultdict
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent / "data" / "analytical_base.json"


def pct(parte: float, total: float) -> str:
    return f"{100 * parte / total:.1f}%".replace(".", ",")


def main() -> None:
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    campos = dados["meta"]["schema"]
    candidaturas = [dict(zip(campos, linha)) for linha in dados["candidates"]]

    for ano in (2022, 2026):
        registradas = [c for c in candidaturas if c["y"] == ano and c["g"] in "FM"]
        aptas = [c for c in registradas if c["apto"]]
        mulheres = [c for c in aptas if c["g"] == "F"]
        eleitas = [c for c in aptas if c["el"]]
        fundo = sum(c["fefc"] + c["fp"] for c in aptas)
        print(f"\n{ano}: {len(aptas)} candidaturas aptas")
        print("  mulheres entre candidaturas:", pct(len(mulheres), len(aptas)))
        print("  fundo publico para mulheres:", pct(sum(c["fefc"] + c["fp"] for c in mulheres), fundo))
        print("  mulheres entre eleitos:", pct(sum(c["g"] == "F" for c in eleitas), len(eleitas)))

        chapas = defaultdict(list)
        for c in registradas:
            chapas[(c["chapa"], c["uf"], c["cargo"])].append(c)
        # O site chama de "33%" o limite de um terco, com folga para arredondamento.
        faixas = {"de 30% a 1/3": [], "acima de 1/3": []}
        for membros in chapas.values():
            if len(membros) < 4:
                continue
            fatia = sum(c["g"] == "F" for c in membros) / len(membros)
            if fatia > 0.3334:
                faixas["acima de 1/3"].append(membros)
            elif fatia >= 0.30:
                faixas["de 30% a 1/3"].append(membros)
        for nome, lista in faixas.items():
            eleitos = [c for membros in lista for c in membros if c["el"] and c["apto"]]
            print(f"  chapas {nome}: {len(lista)}, mulheres entre eleitos:",
                  pct(sum(c["g"] == "F" for c in eleitos), len(eleitos)))
        comparar_dentro_da_sigla(faixas)


def comparar_dentro_da_sigla(faixas: dict) -> None:
    """Compara as faixas so em siglas com 10 ou mais eleitos em cada uma."""
    siglas = defaultdict(lambda: [[], []])
    for i, lista in enumerate(faixas.values()):
        for membros in lista:
            siglas[membros[0]["chapa"]][i] += [c["g"] == "F" for c in membros if c["el"] and c["apto"]]
    pares = [(a, b) for a, b in siglas.values() if len(a) >= 10 and len(b) >= 10]
    pesos = [min(len(a), len(b)) for a, b in pares]
    dif = [sum(b) / len(b) - sum(a) / len(a) for a, b in pares]
    media = 100 * sum(d * p for d, p in zip(dif, pesos)) / sum(pesos)
    print(f"  mesma sigla: {len(pares)} comparadas, maior acima de 1/3 em {sum(d > 0 for d in dif)},",
          f"diferenca media {media:.1f} pontos".replace(".", ","))


if __name__ == "__main__":
    main()
