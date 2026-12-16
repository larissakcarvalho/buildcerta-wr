#!/usr/bin/env python3
"""Gera src/data/icones.json mapeando campeões/itens do Wild Rift para ícones
oficiais da Riot: retratos de campeão da página oficial do Wild Rift
(wildrift.leagueoflegends.com, imagens em cmsassets.rgpub.io) e ícones de
item do Data Dragon (CDN público da Riot), por nome normalizado em pt-BR.

Uso: python3 scripts/gerar-icones.py
Não baixa nenhuma arte: o app faz hotlink ao CDN oficial e o service worker
cacheia as imagens já vistas. Sem correspondência confiável, o campeão/item
fica fora do mapa e a interface usa o fallback (inicial em losango).
"""
import json
import re
import unicodedata
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

# Apelidos conferidos manualmente: mesmo campeão/item, nome diferente no
# Wild Rift (pt-BR) e no LoL PC (pt-BR). Nunca adicione palpite aqui.
APELIDOS_CAMPEAO = {
    "bard": "Bard",            # "Bardo" no LoL PC
    "nunu-willump": "Nunu",    # "Nunu e Willump" no LoL PC
}
APELIDOS_ITEM = {
    "botas-do-feiticeiro": "3020",      # "Sapatos do Feiticeiro"
    "botas-galvanizadas": "3047",       # "Botas Galvanizadas de Aço"
    "lembrancas-de-dominik": "3036",    # "Lembranças do Lorde Dominik"
    "cinzas-predestinadas": "2508",     # Fated Ashes / "Cinzas do Destino" no PC
}
# Slug da página oficial do WR -> id nosso, quando difere.
APELIDOS_SLUG_WR = {"nunu-and-willump": "nunu-willump"}
PAGINA_CAMPEOES_WR = "https://wildrift.leagueoflegends.com/en-gb/champions/"


def normalizar(texto):
    texto = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", texto.lower())


def baixar_json(url):
    with urllib.request.urlopen(url, timeout=30) as resposta:
        return json.load(resposta)


def retratos_wild_rift():
    """Retratos oficiais de campeão da página do Wild Rift (144 campeões,
    incluindo exclusivos como a Norra), via __NEXT_DATA__ da página."""
    requisicao = urllib.request.Request(PAGINA_CAMPEOES_WR, headers={"User-Agent": "Mozilla/5.0"})
    html = urllib.request.urlopen(requisicao, timeout=30).read().decode()
    dados_pagina = json.loads(re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S).group(1))
    retratos = {}
    for blade in dados_pagina["props"]["pageProps"]["page"]["blades"]:
        for item in blade.get("items", []):
            url_pagina = item.get("action", {}).get("payload", {}).get("url", "")
            media = item.get("media", {})
            if "/champions/" in url_pagina and media.get("url"):
                slug = url_pagina.strip("/").split("/")[-1]
                retratos[APELIDOS_SLUG_WR.get(slug, slug)] = media["url"]
    return retratos


def main():
    dados = json.loads((RAIZ / "src/data/patch-7.3h.json").read_text())
    versao = baixar_json("https://ddragon.leagueoflegends.com/api/versions.json")[0]
    base = f"https://ddragon.leagueoflegends.com/cdn/{versao}"
    campeoes_dd = baixar_json(f"{base}/data/pt_BR/champion.json")["data"]
    itens_dd = baixar_json(f"{base}/data/pt_BR/item.json")["data"]

    por_nome = {normalizar(c["name"]): c["id"] for c in campeoes_dd.values()}
    retratos = retratos_wild_rift()
    por_slug = {normalizar(slug): url for slug, url in retratos.items()}
    campeoes, sem_icone_c = {}, []
    for campeao in dados["campeoes"]:
        # Retrato oficial do Wild Rift primeiro (cobre exclusivos, ex. Norra);
        # Data Dragon do PC só como reserva.
        url = por_slug.get(normalizar(campeao["id"]))
        if not url:
            dd_id = APELIDOS_CAMPEAO.get(campeao["id"]) or por_nome.get(normalizar(campeao["nome"]))
            if dd_id and dd_id in campeoes_dd:
                url = f"{base}/img/champion/{campeoes_dd[dd_id]['image']['full']}"
        if url:
            campeoes[campeao["id"]] = url
        else:
            sem_icone_c.append(campeao["nome"])

    # Mesmo item aparece em vários modos; prefere o id do Summoner's Rift
    # (mapa 11) e, entre eles, o mais curto (id canônico).
    candidatos = {}
    for item_id, item in itens_dd.items():
        candidatos.setdefault(normalizar(item["name"]), []).append((item_id, item))
    itens, sem_icone_i = {}, []
    for item_id, item in dados["itens"].items():
        escolhido = APELIDOS_ITEM.get(item_id)
        if not escolhido:
            opcoes = candidatos.get(normalizar(item["nome"]), [])
            opcoes.sort(key=lambda op: (not op[1].get("maps", {}).get("11"), len(op[0]), op[0]))
            escolhido = opcoes[0][0] if opcoes else None
        if escolhido and escolhido in itens_dd:
            itens[item_id] = f"{base}/img/item/{itens_dd[escolhido]['image']['full']}"
        else:
            sem_icone_i.append(item["nome"])

    # Compras de emergência ("perdendo a lane") com componente único e
    # correspondência conferida; as demais são genéricas e ficam sem ícone.
    emergencia = {
        "muito-ap": f"{base}/img/item/{itens_dd['1057']['image']['full']}",   # Manto/Capa Negatron
        "muito-cc": f"{base}/img/item/{itens_dd['1001']['image']['full']}",   # Botas básicas
    }

    saida = {
        "fonte": "Retratos de campeão da página oficial do Wild Rift (cmsassets.rgpub.io) e ícones de item do Data Dragon (ddragon.leagueoflegends.com), hotlink aos CDNs oficiais da Riot — nenhuma arte é redistribuída neste repositório.",
        "versaoDataDragon": versao,
        "campeoes": campeoes,
        "itens": itens,
        "emergencia": emergencia,
        "semIcone": {"campeoes": sem_icone_c, "itens": sem_icone_i},
    }
    destino = RAIZ / "src/data/icones.json"
    destino.write_text(json.dumps(saida, ensure_ascii=False, indent=1, sort_keys=True) + "\n")
    print(f"Data Dragon {versao}")
    print(f"Campeões com ícone: {len(campeoes)}/{len(dados['campeoes'])} — fallback: {sem_icone_c}")
    print(f"Itens com ícone: {len(itens)}/{len(dados['itens'])} — fallback: {sem_icone_i}")


if __name__ == "__main__":
    main()
