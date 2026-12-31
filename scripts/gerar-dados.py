#!/usr/bin/env python3
"""Gera src/data/patch-7.3i.json — todos os campeões/rotas do Wild Rift.

Lista de campeões e rotas: WildRift Alpha (patch 7.3h, 144 campeões),
conferida em 2026-12-16; balanceamento atualizado para o patch 7.3i
(notas oficiais Riot, 2026-12-23), sem campeão novo. Builds núcleo por arquétipo/classe (não por
campeão, salvo a pool ADC da Larissa) — tudo marcado "a validar" no
cliente do jogo. Rode: python3 scripts/gerar-dados.py
"""
import json, re, unicodedata
from pathlib import Path

# nome | rotas (B=Barão J=Selva M=Meio D=Dragão S=Suporte) | arquétipo | dano | traços
# traços: cura, escudo, cc, tanque, explosao, poke
C = """
Aatrox|BJ|lutador-ad|fisico|cura
Ahri|MS|mago-explosao|magico|cc,explosao
Akali|MB|assassino-ap|magico|explosao
Akshan|MJ|atirador|fisico|explosao
Alistar|SM|suporte-tanque|magico|cc,tanque,cura
Ambessa|BJ|lutador-ad|fisico|escudo,cc
Amumu|J|tanque|magico|cc,tanque
Annie|M|mago-explosao|magico|cc,explosao
Ashe|DSB|atirador|fisico|cc,poke
Aurelion Sol|M|mago-continuo|magico|poke
Aurora|BMJ|mago-explosao|magico|explosao,cc
Bard|S|suporte-encantador|magico|cc,cura
Blitzcrank|S|suporte-tanque|magico|cc,tanque,escudo
Brand|MSJ|mago-continuo|magico|poke,cc
Braum|S|suporte-tanque|fisico|cc,tanque,escudo
Caitlyn|D|atirador|fisico|poke,cc
Camille|BJ|lutador-ad|fisico|cc,escudo
Cho'Gath|BJ|tanque|magico|cc,tanque,cura
Corki|DMJB|atirador|misto|poke
Darius|BJ|lutador-ad|fisico|cura
Diana|MJ|lutador-ap|magico|escudo,explosao
Dr. Mundo|BJ|tanque|fisico|cura,tanque
Draven|D|atirador|fisico|explosao
Ekko|MJ|assassino-ap|magico|explosao,cc,escudo
Evelynn|J|assassino-ap|magico|explosao,cc
Ezreal|DJ|atirador|fisico|poke
Fiddlesticks|JS|mago-continuo|magico|cc,cura
Fiora|B|lutador-ad|fisico|cura
Fizz|MJ|assassino-ap|magico|explosao
Galio|MSJ|tanque|magico|cc,tanque,escudo
Garen|B|lutador-ad|fisico|cura,tanque
Gnar|BJ|lutador-ad|fisico|cc,tanque
Gragas|JBMS|lutador-ap|magico|cc,cura
Graves|J|atirador|fisico|explosao
Gwen|BJ|lutador-ap|magico|cura,escudo
Hecarim|J|lutador-ad|fisico|cura,cc
Heimerdinger|M|mago-continuo|magico|poke,cc
Hwei|MS|mago-continuo|magico|poke,cc,escudo
Irelia|MBJ|lutador-ad|fisico|cura,cc
Janna|S|suporte-encantador|magico|escudo,cc,cura
Jarvan IV|JBS|lutador-ad|fisico|cc,escudo
Jax|JB|lutador-ad|fisico|cc
Jayce|BMJ|lutador-ad|fisico|poke,explosao
Jhin|D|atirador|fisico|poke,cc
Jinx|D|atirador|fisico|poke
K'Sante|B|tanque|fisico|cc,tanque,escudo
Kai'Sa|D|atirador|misto|explosao,escudo
Kalista|DB|atirador|fisico|
Karma|SM|suporte-encantador|magico|escudo,poke,cc
Kassadin|MJ|assassino-ap|magico|explosao,escudo
Katarina|M|assassino-ap|magico|explosao,cura
Kayle|BMJS|atirador|misto|cura
Kayn|J|assassino-ad|fisico|cura
Kennen|BMDJ|mago-explosao|magico|cc,explosao
Kha'Zix|J|assassino-ad|fisico|explosao,cura
Kindred|J|atirador|fisico|cura
Kog'Maw|D|atirador|misto|poke
Lee Sin|J|lutador-ad|fisico|escudo,cc
Leona|S|suporte-tanque|magico|cc,tanque
Lillia|JB|mago-continuo|magico|cc,poke,cura
Lissandra|M|mago-explosao|magico|cc,explosao
Lucian|DJ|atirador|fisico|explosao
Lulu|S|suporte-encantador|magico|escudo,cc
Lux|SM|mago-explosao|magico|cc,escudo,poke
Malphite|SBJ|tanque|magico|cc,tanque,escudo
Maokai|JBS|tanque|magico|cc,tanque,cura
Master Yi|J|lutador-ad|fisico|cura
Mel|M|mago-continuo|magico|poke,escudo
Milio|S|suporte-encantador|magico|escudo,cura
Miss Fortune|D|atirador|fisico|poke
Mordekaiser|BJ|lutador-ap|magico|escudo,cura
Morgana|SMJ|mago-continuo|magico|cc,escudo
Nami|S|suporte-encantador|magico|cura,cc
Nasus|BMJ|lutador-ad|fisico|cura
Nautilus|SBJ|suporte-tanque|magico|cc,tanque,escudo
Nidalee|JBS|mago-explosao|magico|poke,cura,explosao
Nilah|DJ|atirador|fisico|escudo,cura
Nocturne|J|assassino-ad|fisico|cc,escudo
Norra|M|mago-explosao|magico|poke,cc
Nunu & Willump|J|tanque|magico|cc,tanque,cura,escudo
Olaf|JB|lutador-ad|fisico|cura,escudo
Orianna|MS|mago-continuo|magico|cc,escudo,poke
Ornn|BS|tanque|magico|cc,tanque,escudo
Pantheon|BJS|lutador-ad|fisico|cc,explosao
Poppy|BJ|tanque|fisico|cc,tanque,escudo
Pyke|SM|assassino-ad|fisico|cc,explosao,cura
Rakan|S|suporte-encantador|magico|cc,escudo,cura
Rammus|J|tanque|magico|cc,tanque
Rek'Sai|J|lutador-ad|fisico|cura,cc
Rell|S|suporte-tanque|magico|cc,tanque,escudo
Renekton|BJ|lutador-ad|fisico|cura,cc
Rengar|JB|assassino-ad|fisico|explosao,cura
Riven|BJ|lutador-ad|fisico|escudo,cc
Rumble|BMJ|mago-continuo|magico|poke,escudo
Ryze|MBJ|mago-continuo|magico|cc,escudo
Samira|D|atirador|fisico|explosao
Senna|DS|atirador|fisico|cura,cc,escudo
Seraphine|SM|suporte-encantador|magico|escudo,cura,cc
Sett|BS|lutador-ad|fisico|escudo,cc,cura
Shen|BJ|tanque|fisico|cc,tanque,escudo
Shyvana|J|lutador-ap|magico|escudo
Singed|BJSM|tanque|magico|cc,cura
Sion|B|tanque|fisico|cc,tanque,escudo
Sivir|D|atirador|fisico|escudo
Skarner|BJS|tanque|fisico|cc,tanque,escudo
Smolder|D|atirador|fisico|poke
Sona|S|suporte-encantador|magico|cura,escudo,cc
Soraka|S|suporte-encantador|magico|cura,cc
Swain|MSB|mago-continuo|magico|cura,cc
Sylas|MJB|lutador-ap|magico|cura,cc,escudo
Syndra|MS|mago-explosao|magico|cc,explosao
Taliyah|MJS|mago-continuo|magico|cc,poke
Talon|MJ|assassino-ad|fisico|explosao
Teemo|BM|mago-continuo|magico|poke,cc
Thresh|S|suporte-tanque|magico|cc,escudo
Tristana|DJ|atirador|fisico|explosao
Tryndamere|JB|lutador-ad|fisico|cura
Twisted Fate|MJ|mago-explosao|magico|cc,poke
Twitch|DJ|atirador|fisico|explosao
Urgot|BJ|lutador-ad|fisico|escudo,cc
Varus|D|atirador|fisico|poke,cc
Vayne|DBJ|atirador|fisico|cc
Veigar|MS|mago-explosao|magico|cc,explosao
Vel'Koz|MS|mago-continuo|magico|poke,cc
Vex|M|mago-explosao|magico|cc,explosao,escudo
Vi|J|lutador-ad|fisico|cc,escudo
Viego|JB|lutador-ad|fisico|cura,cc
Viktor|M|mago-continuo|magico|poke,cc,escudo
Vladimir|MB|mago-continuo|magico|cura
Volibear|BJ|lutador-ad|fisico|cura,cc,escudo
Warwick|JB|lutador-ad|fisico|cura,cc
Wukong|JBS|lutador-ad|fisico|cc
Xayah|D|atirador|fisico|cc
Xin Zhao|J|lutador-ad|fisico|cura,cc
Yasuo|MB|lutador-ad|fisico|escudo,cc
Yone|MBJ|lutador-ad|fisico|cc,escudo
Yunara|D|atirador|fisico|
Yuumi|S|suporte-encantador|magico|cura,escudo
Zed|MJ|assassino-ad|fisico|explosao
Zeri|D|atirador|fisico|escudo
Ziggs|M|mago-explosao|magico|poke,cc
Zilean|S|suporte-encantador|magico|cc
Zoe|M|mago-explosao|magico|poke,cc,explosao
Zyra|SMJ|mago-continuo|magico|cc,poke
"""

ROTAS = {"B": "barao", "J": "selva", "M": "meio", "D": "dragao", "S": "suporte"}

def slug(nome):
    s = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

# nome do item -> explicação simples (iniciante)
ITENS = {
 "colhedor-de-essencia": ("Colhedor de Essência", "Crítico e mana: você usa habilidades sem ficar sem energia."),
 "canhao-fumegante": ("Canhão Fumegante", "Alcance extra de vez em quando: bate de mais longe, mais seguro."),
 "gume-do-infinito": ("Gume do Infinito", "Seus acertos críticos (dano extra sorteado) ficam muito mais fortes."),
 "dancarina-fantasma": ("Dançarina Fantasma", "Bate mais rápido e anda mais rápido: bom para fugir e perseguir."),
 "sedenta-por-sangue": ("A Sedenta por Sangue", "Roubo de vida: parte do dano que você causa volta como vida sua."),
 "espada-do-rei-destruido": ("Espada do Rei Destruído", "Dano baseado na vida do alvo: derrete quem tem muita vida."),
 "lembrancas-de-dominik": ("Lembranças de Dominik", "Penetração de armadura: ignora parte da defesa física inimiga."),
 "lembrete-mortal": ("Lembrete Mortal", "Corta a cura inimiga pela metade (Feridas Dolorosas) e penetra armadura."),
 "mata-craquens": ("Mata-Cráquens", "A cada 3 ataques, dano extra que cresce contra alvo machucado."),
 "arco-escudo-imortal": ("Arco-escudo Imortal", "Quando sua vida cai, ganha um escudo que pode te salvar."),
 "anjo-guardiao": ("Anjo Guardião", "Você revive uma vez depois de morrer."),
 "mandibula-de-malmortius": ("Mandíbula de Malmortius", "Defesa contra dano mágico + escudo mágico automático."),
 "limiar-da-noite": ("Limiar da Noite", "Bloqueia a primeira habilidade inimiga que te acertaria."),
 "presa-da-serpente": ("Presa da Serpente", "Reduz os escudos inimigos quando você causa dano."),
 "danca-da-morte": ("Dança da Morte", "Parte do dano que você recebe vira sangramento devagar, dando tempo de reagir."),
 "lamina-fantasma-de-youmuu": ("Lâmina Fantasma de Youmuu", "Letalidade (ignora armadura de alvo frágil) e velocidade para caçar."),
 "eclipse": ("Eclipse", "Dano + escudo ao acertar o mesmo alvo duas vezes."),
 "rancor-de-serylda": ("Rancor de Serylda", "Penetração de armadura e lentidão nas habilidades."),
 "cutelo-negro": ("Clivador Negro", "Cada golpe reduz a armadura do alvo: ótimo contra tanque e para o time."),
 "ruptor-divino": ("Ruptor Divino", "Depois de habilidade, o próximo ataque causa dano baseado na vida do alvo e te cura."),
 "lanca-de-shojin": ("Lança de Shojin", "Suas habilidades voltam mais rápido durante a luta."),
 "sinal-de-sterak": ("Sinal de Sterak", "Escudo grande quando sua vida cai: sobrevive ao foco inimigo."),
 "lamina-da-furia-de-guinsoo": ("Lâmina da Fúria de Guinsoo", "Ataques cada vez mais rápidos com dano extra a cada golpe."),
 "limite-da-razao": ("Limite da Razão", "Defesa mágica + velocidade de ataque e dano mágico nos ataques."),
 "serrespada-quimiopunk": ("Serrespada Quimiotéc", "Corta a cura inimiga pela metade ao causar dano físico."),
 "eco-de-luden": ("Eco de Luden", "Sua habilidade explode com dano extra em área."),
 "capuz-da-morte-de-rabadon": ("Capuz da Morte de Rabadon", "Aumenta todo o seu poder mágico de uma vez."),
 "cajado-do-vazio": ("Cajado do Vazio", "Penetração mágica: ignora parte da defesa mágica inimiga."),
 "morellonomicon": ("Morellonomicon", "Corta a cura inimiga pela metade ao causar dano mágico."),
 "tormento-de-liandry": ("Tormento de Liandry", "Queima o alvo aos poucos, baseado na vida dele: anti-tanque mágico."),
 "ampulheta-de-zhonya": ("Ampulheta de Zhonya", "Você fica invencível e parado por instantes: escapa do foco."),
 "veu-da-banshee": ("Véu da Banshee", "Bloqueia a primeira habilidade inimiga e dá defesa mágica."),
 "impeto-cosmico": ("Ímpeto Cósmico", "Poder mágico, vida e velocidade ao acertar habilidades."),
 "cajado-do-arcanjo": ("Cajado do Arcanjo", "Transforma mana em poder e escudo: margem de erro maior."),
 "orbe-infinito": ("Orbe do Infinito", "Crítico mágico contra alvo com vida baixa: finaliza."),
 "apice-da-tempestade": ("Ápice da Tempestade", "Explosão de dano mágico cedo, para apagar alvo frágil."),
 "tridente-das-oceanides": ("Tridente das Oceânides", "Reduz escudos inimigos ao causar dano de habilidade."),
 "dente-de-nashor": ("Dente de Na'Shor", "Ataques rápidos com dano mágico extra."),
 "egide-de-fogo-solar": ("Égide de Fogo Solar", "Queima inimigos perto de você e dá armadura e vida."),
 "coracao-congelado": ("Coração Congelado", "Armadura e reduz a velocidade de ataque de quem está perto."),
 "pressagio-de-randuin": ("Presságio de Randuin", "Armadura e vida contra críticos e atiradores."),
 "couraca-do-defunto": ("Couraça do Defunto", "Armadura, vida e velocidade para chegar na luta."),
 "forca-da-natureza": ("Força da Natureza", "Defesa mágica que cresce ao receber dano mágico."),
 "armadura-de-espinhos": ("Armadura de Espinhos", "Devolve dano a quem te ataca e corta a cura dele."),
 "armadura-de-warmog": ("Armadura de Warmog", "Muita vida e regeneração fora de combate."),
 "placa-gargolitica": ("Placa Gargolítica", "Escudo enorme na hora do aperto, ideal para iniciar luta."),
 "mascara-abissal": ("Máscara Abissal", "Defesa mágica e inimigos perto sofrem mais dano mágico."),
 "desespero-eterno": ("Desespero Eterno", "Drena vida de inimigos perto e te mantém de pé."),
 "virtude-radiante": ("Virtude Radiante", "Cura você e aliados ao usar a ult."),
 "eco-harmonico": ("Eco Harmônico", "Sua cura/escudo alcança um aliado extra."),
 "turibulo-ardente": ("Turíbulo Ardente", "Curar/escudar aliado deixa os ataques dele mais rápidos e fortes."),
 "cajado-aquafluxo": ("Cajado Aquafluxo", "Curar/escudar aliado dá poder mágico para vocês dois."),
 "redencao": ("Redenção", "Área que cura aliados depois de um instante: salva a luta."),
 "bencao-de-mikael": ("Bênção de Mikael", "Remove controle de grupo (stun, enraizamento) de um aliado e cura."),
 "ecos-de-helia": ("Ecos de Helia", "Dano vira cura e cura vira dano: troca constante."),
 "medalhao-dos-solari-de-ferro": ("Medalhão dos Solari de Ferro", "Escudo para todo o time perto de você."),
 "convergencia-de-zeke": ("Convergência de Zeke", "Sua ult deixa um aliado causando dano extra."),
 "juramento-do-cavaleiro": ("Juramento do Cavaleiro", "Você absorve parte do dano do aliado protegido."),
 # Itens de missão de suporte (500 de ouro; evoluem ao gerar 750 de ouro
 # com o item — fontes: WildRift Alpha e Wild Rift Meta pt-BR, patch 7.3h).
 "escudo-reliquia": ("Escudo Relíquia", "Item de suporte: gera ouro ao executar minions perto de um aliado e te dá vida. Ao gerar 750 de ouro, evolui para Baluarte da Montanha sozinho."),
 "foice-espectral": ("Foice Espectral", "Item de suporte: gera ouro ao acertar campeões e estruturas perto de um aliado. Ao gerar 750 de ouro, evolui para Foice da Névoa Negra sozinha."),
 "botas-de-agilidade": ("Grevas do Berserker", "Anda e bate mais rápido: velocidade de ataque para atiradores."),
 "passos-de-mercurio": ("Passos de Mercúrio", "Defesa mágica e sai mais rápido de stun/lentidão."),
 "botas-galvanizadas": ("Botas Galvanizadas de Aço", "Armadura contra dano físico e ataques básicos."),
 "botas-ionianas-da-lucidez": ("Botas Ionianas da Lucidez", "Habilidades voltam mais rápido."),
 "botas-do-feiticeiro": ("Botas de Mana", "Poder mágico e regeneração de mana: suas magias doem mais e você fica mais tempo na rota."),
 "botas-da-rapidez": ("Botas da Rapidez", "Bota básica de 400 de ouro: o primeiro passo antes de fechar a bota do seu tipo de campeão."),
}

# arquétipo -> (rótulo simples, grupo situacional, botas, núcleo 5 itens)
ARQUETIPOS = {
 "atirador": ("Atirador (dano de longe)", "fisico-critico", "botas-de-agilidade",
   ["colhedor-de-essencia","canhao-fumegante","gume-do-infinito","dancarina-fantasma","sedenta-por-sangue"]),
 "assassino-ad": ("Assassino físico (apaga alvo frágil)", "fisico", "botas-ionianas-da-lucidez",
   ["lamina-fantasma-de-youmuu","eclipse","limiar-da-noite","rancor-de-serylda","anjo-guardiao"]),
 "lutador-ad": ("Lutador físico (dano + resistência)", "fisico", "botas-galvanizadas",
   ["cutelo-negro","ruptor-divino","danca-da-morte","sinal-de-sterak","anjo-guardiao"]),
 "mago-explosao": ("Mago de explosão (dano rápido)", "magico", "botas-do-feiticeiro",
   ["eco-de-luden","apice-da-tempestade","capuz-da-morte-de-rabadon","orbe-infinito","cajado-do-vazio"]),
 "mago-continuo": ("Mago de dano contínuo", "magico", "botas-do-feiticeiro",
   ["eco-de-luden","tormento-de-liandry","capuz-da-morte-de-rabadon","impeto-cosmico","cajado-do-vazio"]),
 "assassino-ap": ("Assassino mágico", "magico", "botas-do-feiticeiro",
   ["apice-da-tempestade","eco-de-luden","capuz-da-morte-de-rabadon","ampulheta-de-zhonya","cajado-do-vazio"]),
 "lutador-ap": ("Lutador mágico (dano + resistência)", "magico", "botas-ionianas-da-lucidez",
   ["tormento-de-liandry","impeto-cosmico","ampulheta-de-zhonya","capuz-da-morte-de-rabadon","cajado-do-vazio"]),
 "tanque": ("Tanque (linha de frente)", "tanque", "botas-galvanizadas",
   ["egide-de-fogo-solar","couraca-do-defunto","forca-da-natureza","armadura-de-warmog","placa-gargolitica"]),
 "suporte-encantador": ("Suporte encantador (cura e escudo)", "suporte-encantador", "botas-ionianas-da-lucidez",
   ["eco-harmonico","turibulo-ardente","cajado-aquafluxo","redencao","bencao-de-mikael"]),
 "suporte-tanque": ("Suporte tanque (protege e inicia)", "suporte-tanque", "botas-galvanizadas",
   ["medalhao-dos-solari-de-ferro","convergencia-de-zeke","juramento-do-cavaleiro","couraca-do-defunto","forca-da-natureza"]),
}

# núcleos específicos já validados na Fase 1 (pool da Larissa)
NUCLEOS_ESPECIFICOS = {
 "sivir": ["colhedor-de-essencia","canhao-fumegante","gume-do-infinito","dancarina-fantasma","sedenta-por-sangue"],
 "jinx": ["canhao-fumegante","gume-do-infinito","dancarina-fantasma","sedenta-por-sangue","lembrancas-de-dominik"],
 "varus": ["espada-do-rei-destruido","canhao-fumegante","gume-do-infinito","lembrancas-de-dominik","sedenta-por-sangue"],
 "miss-fortune": ["colhedor-de-essencia","canhao-fumegante","gume-do-infinito","lembrancas-de-dominik","sedenta-por-sangue"],
 "samira": ["sedenta-por-sangue","gume-do-infinito","dancarina-fantasma","lembrancas-de-dominik","anjo-guardiao"],
}
BOTAS_ESPECIFICAS = {"samira": "botas-galvanizadas"}

PROBLEMAS = [
 {"id":"muito-tank","rotulo":"Muito tanque","descricao":"Inimigo com muita vida/defesa, difícil de derrubar.","explicacao":"Tanque é quem aguenta muito dano na frente do time. Contra ele, penetração (ignorar defesa) vale mais que dano bruto."},
 {"id":"muita-cura","rotulo":"Muita cura","descricao":"Eles recuperam vida o tempo todo nas trocas.","explicacao":"Item anti-cura aplica Feridas Dolorosas: corta a cura inimiga pela metade. Um por time basta."},
 {"id":"assassino-fed","rotulo":"Assassino forte","descricao":"Alguém apaga você em segundos (burst).","explicacao":"Burst é dano muito rápido. Escudo, defesa ou reviver compram tempo para seu time reagir."},
 {"id":"muito-ap","rotulo":"Muito dano mágico","descricao":"Magias inimigas doendo demais.","explicacao":"AP é poder de habilidade (dano mágico). Resistência mágica reduz esse dano."},
 {"id":"muito-cc","rotulo":"Muito controle (CC)","descricao":"Stun, enraizamento e lentidão em cadeia.","explicacao":"CC é controle de grupo: efeitos que te travam. Tenacidade faz você sair deles mais rápido."},
 {"id":"muito-escudo","rotulo":"Muito escudo","descricao":"Escudos protegendo os alvos o tempo todo.","explicacao":"Escudo é vida temporária extra. Itens anti-escudo reduzem essa proteção ao causar dano."},
 {"id":"muito-ad","rotulo":"Muito dano físico","descricao":"Ataques e dano físico inimigo doendo demais.","explicacao":"AD é dano físico. Armadura reduz esse dano; escudo e reviver compram tempo contra quem apaga você."},
 {"id":"muito-poke","rotulo":"Muito poke (desgaste de longe)","descricao":"Eles desgastam você de longe antes da luta.","explicacao":"Poke é dano de longe repetido. Sustentação, escudo e defesa deixam você chegar na luta com vida."},
]

# problema -> grupo -> (item, justificativa simples)
SITUACIONAIS = {
 "muita-cura": {
  "fisico-critico": ("lembrete-mortal","A cura inimiga está decidindo as trocas. O Lembrete Mortal corta essa cura pela metade e ainda penetra armadura, então seu dano continua forte."),
  "fisico": ("serrespada-quimiopunk","Você causa dano físico de perto: a Serrespada corta a cura inimiga pela metade sem você perder dano nem vida."),
  "magico": ("morellonomicon","Seu dano é mágico: o Morellonomicon corta a cura inimiga pela metade sempre que sua magia acerta."),
  "tanque": ("armadura-de-espinhos","Você fica na frente apanhando: a Armadura de Espinhos corta a cura de quem te ataca e devolve dano."),
  "suporte-encantador": ("morellonomicon","Mesmo de suporte, seu dano mágico pode cortar a cura inimiga com o Morellonomicon. Combine com o time: um anti-cura basta."),
  "suporte-tanque": ("armadura-de-espinhos","Você absorve os ataques: a Armadura de Espinhos corta a cura de quem bate em você e te deixa mais tanque."),
 },
 "muito-tank": {
  "fisico-critico": ("lembrancas-de-dominik","Contra muita vida e armadura, penetração vale mais que dano bruto. As Lembranças ignoram parte da armadura do tanque."),
  "fisico": ("cutelo-negro","O Clivador Negro reduz a armadura do alvo a cada golpe: você e seu time inteiro passam a doer mais nele."),
  "magico": ("cajado-do-vazio","O tanque fez defesa mágica: o Cajado do Vazio ignora parte dela e suas magias voltam a doer."),
  "tanque": ("desespero-eterno","Contra outro tanque, o Desespero Eterno drena a vida de quem está perto e te mantém de pé na luta longa."),
  "suporte-encantador": ("cajado-do-vazio","Seu papel é proteger, mas contra tanque o Cajado do Vazio faz seu dano mágico não ser ignorado. Priorize depois dos itens de suporte."),
  "suporte-tanque": ("desespero-eterno","Na linha de frente contra tanque, drenar vida com Desespero Eterno te mantém vivo e pressionando."),
 },
 "assassino-fed": {
  "fisico-critico": ("arco-escudo-imortal","Você está morrendo antes de bater. O escudo do Arco-escudo compra segundos para o time reagir, sem atrasar seu crítico."),
  "fisico": ("danca-da-morte","A Dança da Morte espalha o dano recebido ao longo do tempo: o assassino não te apaga de uma vez."),
  "magico": ("ampulheta-de-zhonya","Quando o assassino pular em você, ative a Ampulheta: invencível por instantes, ele perde o alvo e seu time chega."),
  "tanque": ("pressagio-de-randuin","Contra dano físico e crítico, o Presságio de Randuin te deixa muito mais duro de derrubar."),
  "suporte-encantador": ("medalhao-dos-solari-de-ferro","O Medalhão dá escudo para você e o time na hora do salto do assassino."),
  "suporte-tanque": ("medalhao-dos-solari-de-ferro","Escudo em área do Medalhão protege você e o atirador do burst inicial."),
 },
 "muito-ap": {
  "fisico-critico": ("mandibula-de-malmortius","Dano mágico te apagando: a Mandíbula dá defesa mágica e escudo automático, sem abandonar seu dano."),
  "fisico": ("limite-da-razao","Defesa mágica com velocidade de ataque: o Limite da Razão te protege e mantém seu dano."),
  "magico": ("veu-da-banshee","O Véu bloqueia a primeira magia inimiga e dá defesa mágica: sobrevive ao combo inicial."),
  "tanque": ("forca-da-natureza","A Força da Natureza é a maior defesa mágica: quanto mais magia você recebe, mais duro fica."),
  "suporte-encantador": ("bencao-de-mikael","A Bênção de Mikael dá defesa mágica, cura e ainda remove controle de um aliado."),
  "suporte-tanque": ("mascara-abissal","Defesa mágica barata e inimigos perto sofrem mais dano mágico do seu time."),
 },
 "muito-cc": {
  "fisico-critico": ("limiar-da-noite","Um stun em você é morte. O Limiar bloqueia a primeira habilidade que te travaria. Combine com Passos de Mercúrio."),
  "fisico": ("limiar-da-noite","O escudo de feitiço do Limiar bloqueia o primeiro controle e te deixa continuar lutando."),
  "magico": ("veu-da-banshee","O Véu bloqueia a primeira habilidade de controle. Com Passos de Mercúrio, você sai rápido do resto."),
  "tanque": ("placa-gargolitica","Você vai tomar o controle na frente: a Placa Gargolítica dá um escudo enorme para aguentar o foco."),
  "suporte-encantador": ("bencao-de-mikael","A Bênção de Mikael remove o controle de um aliado na hora: salva quem foi pego."),
  "suporte-tanque": ("medalhao-dos-solari-de-ferro","Depois do controle em área, o escudo do Medalhão segura o dano seguinte do time."),
 },
 "muito-escudo": {
  "fisico-critico": ("presa-da-serpente","Os escudos anulam seu dano. A Presa da Serpente reduz escudos ao causar dano e abre caminho para finalizar."),
  "fisico": ("presa-da-serpente","Dano físico com anti-escudo: a Presa da Serpente derrete a proteção dos alvos."),
  "magico": ("tridente-das-oceanides","Suas magias passam a reduzir escudos inimigos com o Tridente das Oceânides."),
  "tanque": ("presa-da-serpente","Mesmo tanque, se seu dano é físico a Presa ajuda o time a furar escudos. Se for mágico, troque pelo Tridente das Oceânides."),
  "suporte-encantador": ("tridente-das-oceanides","Seu dano de habilidade reduz os escudos inimigos, ajudando seu time a finalizar."),
  "suporte-tanque": ("presa-da-serpente","Ao causar dano físico, você reduz escudos inimigos para o time finalizar. Se seu dano for mágico, use o Tridente das Oceânides."),
 },
 "muito-ad": {
  "fisico": ("danca-da-morte","Contra dano físico pesado, a Dança da Morte transforma parte do dano em sangramento devagar: você não apaga de uma vez e consegue responder."),
  "fisico-critico": ("arco-escudo-imortal","Contra dano físico pesado, o escudo automático do Arco-escudo compra os segundos para você continuar atirando ou fugir."),
  "magico": ("ampulheta-de-zhonya","Contra dano físico pesado, a Zhonya te deixa invencível por instantes: o combo inimigo passa e você responde."),
  "suporte-encantador": ("medalhao-dos-solari-de-ferro","Contra dano físico pesado, o escudo do Medalhão protege você e o time inteiro na hora do foco."),
  "suporte-tanque": ("coracao-congelado","Contra dano físico pesado, o Coração Congelado dá armadura e reduz a velocidade de ataque de quem está perto."),
  "tanque": ("pressagio-de-randuin","Contra dano físico e críticos, o Randuin dá armadura e vida para você ficar na frente sem derreter."),
 },
 "muito-poke": {
  "fisico": ("sedenta-por-sangue","Contra poke, roubo de vida devolve nas trocas a vida que você perde de longe."),
  "fisico-critico": ("sedenta-por-sangue","Contra poke, roubo de vida devolve farmando a vida que você perde de longe, sem precisar voltar à base."),
  "magico": ("cajado-do-arcanjo","Contra poke, o escudo do Cajado do Arcanjo absorve o desgaste e te mantém na rota."),
  "suporte-encantador": ("redencao","Contra poke, a Redenção cura o time depois do desgaste e salva a luta seguinte."),
  "suporte-tanque": ("virtude-radiante","Contra poke, a Virtude Radiante cura você e aliados ao usar a ult, recuperando o desgaste."),
  "tanque": ("armadura-de-warmog","Contra poke, a Warmog regenera sua vida fora de combate: o desgaste de longe não te tira da luta."),
 },
}

BOTAS_POR_PROBLEMA = {
 "muito-cc": ("passos-de-mercurio","Passos de Mercúrio: você sai mais rápido de stun e lentidão."),
 "muito-ap": ("passos-de-mercurio","Passos de Mercúrio: defesa mágica extra contra as magias."),
 "assassino-fed": ("botas-galvanizadas","Botas Galvanizadas de Aço: armadura contra o dano físico do assassino."),
 "muito-ad": ("botas-galvanizadas","Botas Galvanizadas de Aço: armadura contra o dano físico inimigo."),
 "muito-poke": ("passos-de-mercurio","Passos de Mercúrio: defesa mágica contra o desgaste de longe."),
}

# Balanceamento do patch 7.3i (notas oficiais Riot, 2026-12-23):
# https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-7-3i/
# tipo: buff | nerf | ajuste. Resumo em linguagem simples para iniciante.
# Só entram as mudanças DESTE patch: os selos e dicas do app dizem
# "neste patch", então o conjunto do 7.3h sai quando o 7.3i entra.
BALANCEAMENTO_CAMPEOES = {
 "kayle": ("buff", "Mais alcance de ataque ao evoluir (nível 5: 525 → 550; nível 13: 575 → 600): bate de mais longe no fim do jogo."),
 "milio": ("buff", "Escudo escala melhor com poder mágico (30% → 40% de AP): comprar AP protege mais o aliado."),
 "ziggs": ("buff", "Mais armadura por nível (4 → 5): aguenta um pouco mais contra assassino e lutador."),
 "diana": ("buff", "Escudo base maior ao evoluir a habilidade (50/70/90/110 → 50/80/110/140): fica mais tempo na luta."),
 "fizz": ("nerf", "Menos dano em monstros da selva (100% → 85%): limpa a selva mais devagar."),
 "ezreal": ("ajuste", "Dano redistribuído: 1ª habilidade escala menos com dano de ataque, 2ª habilidade mais forte e com recarga menor (10s → 7s). Combo vale mais que só dano bruto."),
 "seraphine": ("ajuste", "1ª habilidade com mais dano e recarga menor no começo (mas maior no nível máximo); lentidão dura mais (1s → 1,2s)."),
 "alistar": ("ajuste", "Mais velocidade de movimento e cura própria maior; cura nos aliados começa menor e termina maior."),
}
BALANCEAMENTO_ITENS = {
 "apice-da-tempestade": ("nerf", "Mais caro neste patch (2.800 → 2.900 de ouro): o pico de dano demora um pouco mais."),
 "virtude-radiante": ("nerf", "Cura por segundo menor (2,5% → 2% da vida máxima): sustenta menos a luta em equipe."),
 "juramento-do-cavaleiro": ("nerf", "Absorve menos dano do aliado protegido (12% → 10%): protege um pouco menos o atirador."),
}
# Cinzas Predestinadas (Fated Ashes) é componente, não item final: entra no
# catálogo só como registro — nunca é recomendado como compra final. O nerf
# dela foi no patch 7.3h, então não leva selo "neste patch" no 7.3i.
ITENS["cinzas-predestinadas"] = ("Cinzas do Destino", "Componente mágico. Nerfado no patch 7.3h: evite priorizar.")

# Runas/feitiços e ordem de habilidades por arquétipo (a validar no cliente;
# nomes genéricos das árvores do Wild Rift, sem prometer meta exato).
RUNAS_FEITICOS = {
 "atirador": (["Precisão (dano contínuo)", "Triunfo", "Lenda: Espontaneidade", "Golpe de Misericórdia"],
              ["Flash", "Curar"], "Flash para fugir do foco; Curar para sobreviver à troca na rota do Dragão."),
 "assassino-ad": (["Dominação (explosão)", "Impacto Súbito", "Coleta de Olhos", "Caçador Voraz"],
              ["Flash", "Incendiar"], "Incendiar garante o abate cedo e corta cura; Flash para entrar e sair."),
 "lutador-ad": (["Precisão ou Determinação", "Conquistador", "Triunfo", "Inabalável"],
              ["Flash", "Teleporte"], "Teleporte ajuda a voltar para a rota do Barão — mas a recarga é maior desde o patch 7.3h, use com calma."),
 "mago-explosao": (["Dominação (explosão)", "Eletrocutar", "Impacto Súbito", "Caçador Supremo"],
              ["Flash", "Incendiar"], "Incendiar fecha o combo; Flash posiciona para a explosão."),
 "mago-continuo": (["Feitiçaria (dano ao longo do tempo)", "Cometa Arcano", "Faixa de Fluxo de Mana", "Transcendência"],
              ["Flash", "Barreira"], "Barreira compra tempo contra quem pula em você enquanto seu dano contínuo trabalha."),
 "assassino-ap": (["Dominação (explosão)", "Eletrocutar", "Impacto Súbito", "Caçador Voraz"],
              ["Flash", "Incendiar"], "Explosão rápida: Incendiar para finalizar, Flash para escapar."),
 "lutador-ap": (["Determinação + Feitiçaria", "Aperto dos Mortos-Vivos", "Osso Revestido", "Transcendência"],
              ["Flash", "Teleporte"], "Teleporte para não perder a rota — recarga maior desde o patch 7.3h, guarde para objetivos."),
 "tanque": (["Determinação (resistência)", "Pós-choque", "Osso Revestido", "Inabalável"],
              ["Flash", "Teleporte"], "Flash para iniciar a luta com seu controle; Teleporte para chegar nos objetivos."),
 "suporte-encantador": (["Inspiração + Feitiçaria", "Aery", "Faixa de Fluxo de Mana", "Entrega de Biscoitos"],
              ["Flash", "Exaustão"], "Exaustão enfraquece quem pular no seu atirador; Flash para se posicionar."),
 "suporte-tanque": (["Determinação (resistência)", "Pós-choque", "Fonte da Vida", "Inabalável"],
              ["Flash", "Incendiar"], "Flash + controle inicia a luta; Incendiar corta a cura do alvo focado."),
}
ORDEM_HABILIDADES = {
 "atirador": "Priorize a habilidade de dano principal, depois a de mobilidade/alcance; ult sempre que der.",
 "assassino-ad": "Maximize a habilidade de maior dano primeiro; ult sempre que der.",
 "lutador-ad": "Maximize a habilidade de troca/dano principal; ult sempre que der.",
 "mago-explosao": "Maximize a habilidade de dano principal; ult sempre que der.",
 "mago-continuo": "Maximize a habilidade de dano em área/contínuo; ult sempre que der.",
 "assassino-ap": "Maximize a habilidade de explosão; ult sempre que der.",
 "lutador-ap": "Maximize a habilidade de dano/sustentação principal; ult sempre que der.",
 "tanque": "Maximize a habilidade de controle ou escudo; ult sempre que der.",
 "suporte-encantador": "Maximize cura/escudo primeiro; ult sempre que der.",
 "suporte-tanque": "Maximize o controle principal; ult sempre que der.",
}
# Perigos do adversário em linguagem simples, a partir dos traços.
PERIGOS = {
 "cura": "Ele se cura nas trocas: sem anti-cura, você perde a guerra de desgaste.",
 "escudo": "Ele ganha escudo: seu dano some na proteção antes de machucar de verdade.",
 "cc": "Ele te trava (stun/enraizamento): fique atrás dos minions e não gaste o Flash à toa.",
 "tanque": "Ele aguenta muito dano: foque farm e peça ajuda em vez de forçar troca longa.",
 "explosao": "Ele apaga alvo frágil rápido: respeite o alcance dele quando suas habilidades estiverem em recarga.",
 "poke": "Ele te machuca de longe aos poucos: desvie das habilidades e não fique parado farmando.",
}
# Compras baratas de sobrevivência (componentes) por problema — "perdendo a lane".
SOBREVIVENCIA = {
 "muita-cura": ("Execução (componente anti-cura)", "Componente barato que já corta a cura inimiga; vira Lembrete Mortal ou Serrespada depois."),
 "muito-tank": ("Componente de penetração da sua build", "Em vez de item de dano novo, avance a penetração: é o que faz o tanque sentir."),
 "assassino-fed": ("Armadura de Pano ou Manto Negatron", "Defesa barata conforme o dano dele: sobreviver vale mais que dano agora."),
 "muito-ap": ("Manto Negatron", "Defesa mágica barata que vira item maior depois."),
 "muito-cc": ("Botas básicas + poção", "Velocidade para desviar do controle e vida para aguentar a rota."),
 "muito-escudo": ("Componente de dano da sua build", "Avance seu item principal: escudo se fura com dano consistente e anti-escudo depois."),
 "muito-ad": ("Armadura de Pano", "Armadura barata cedo reduz o dano físico da rota."),
 "muito-poke": ("Poção e escudo de vida", "Sustentação barata para não sair da rota a cada desgaste."),
 "geral": ("Poção + item de vida/defesa barato", "Pare de tentar ganhar a troca: farme de longe, guarde vida e espere o caçador."),
}

# Preços (ouro) dos itens no Wild Rift, conferidos em fontes de referência
# (WildRift Alpha / WR-Meta) em 2026-12-16; Ápice da Tempestade atualizado
# para 2.900 pelas notas oficiais do patch 7.3i (2026-12-23). Só preço confirmado entra;
# item sem preço confirmado fica sem o campo e o app mostra "preço a conferir".
PRECOS = {
 "ampulheta-de-zhonya": 3300,
 "anjo-guardiao": 3200,
 "apice-da-tempestade": 2900,
 "arco-escudo-imortal": 3000,
 "armadura-de-espinhos": 2850,
 "armadura-de-warmog": 2850,
 "bencao-de-mikael": 2500,
 "botas-de-agilidade": 1200,
 "botas-do-feiticeiro": 1200,
 "botas-galvanizadas": 1200,
 "botas-da-rapidez": 400,
 "botas-ionianas-da-lucidez": 1000,
 "cajado-aquafluxo": 2400,
 "cajado-do-arcanjo": 3000,
 "cajado-do-vazio": 3000,
 "canhao-fumegante": 2650,
 "capuz-da-morte-de-rabadon": 3400,
 "cinzas-predestinadas": 800,
 "colhedor-de-essencia": 3000,
 "convergencia-de-zeke": 2400,
 "coracao-congelado": 2550,
 "couraca-do-defunto": 2800,
 "cutelo-negro": 3000,
 "danca-da-morte": 3300,
 "dancarina-fantasma": 2650,
 "dente-de-nashor": 2900,
 "desespero-eterno": 3000,
 "eclipse": 2900,
 "escudo-reliquia": 500,
 "eco-de-luden": 2800,
 "eco-harmonico": 2500,
 "ecos-de-helia": 2400,
 "egide-de-fogo-solar": 2900,
 "espada-do-rei-destruido": 3100,
 "foice-espectral": 500,
 "forca-da-natureza": 2800,
 "gume-do-infinito": 3400,
 "impeto-cosmico": 3000,
 "juramento-do-cavaleiro": 2450,
 "lamina-da-furia-de-guinsoo": 3000,
 "lamina-fantasma-de-youmuu": 2900,
 "lanca-de-shojin": 3100,
 "lembrancas-de-dominik": 3300,
 "lembrete-mortal": 3000,
 "limiar-da-noite": 3000,
 "limite-da-razao": 2800,
 "mandibula-de-malmortius": 3000,
 "mascara-abissal": 2400,
 "mata-craquens": 2900,
 "medalhao-dos-solari-de-ferro": 2500,
 "morellonomicon": 2550,
 "orbe-infinito": 3100,
 "passos-de-mercurio": 1200,
 "placa-gargolitica": 2900,
 "presa-da-serpente": 2800,
 "pressagio-de-randuin": 2800,
 "rancor-de-serylda": 3100,
 "redencao": 2450,
 "ruptor-divino": 3300,
 "sedenta-por-sangue": 3200,
 "serrespada-quimiopunk": 2800,
 "sinal-de-sterak": 3200,
 "tormento-de-liandry": 3000,
 "tridente-das-oceanides": 2600,
 "turibulo-ardente": 2400,
 "veu-da-banshee": 3000,
 "virtude-radiante": 2650,
}

# Guia rápido de rota para iniciante: quando avançar, quando recuar e
# objetivos, em linguagem simples. Curto de propósito (leitura entre mortes).
GUIAS_ROTA = {
 "barao": {
  "avancar": "Avance quando a onda de minions for sua (mais minions seus) e você souber onde está o caçador inimigo. Empurre a onda até a torre antes de sair da rota.",
  "recuar": "Recue se o caçador inimigo sumiu do mapa, se você gastou suas habilidades principais ou se sua vida está baixa. Na rota solo, morrer cedo custa a torre.",
  "objetivos": ["Arauto do Vale (lado do Barão)", "Barão Nashor no fim do jogo", "Torres da rota do Barão"],
  "dica": "Você joga sozinho por muito tempo: farm seguro e não morrer valem mais que tentar abate arriscado.",
 },
 "selva": {
  "avancar": "Avance para uma rota quando o inimigo estiver avançado demais (perto da torre do seu time) e seu aliado tiver vida e habilidades para ajudar no gank.",
  "recuar": "Não force gank em rota perdida nem entre na selva inimiga sem visão: farmar seus campos e garantir objetivo também é ajudar.",
  "objetivos": ["Dragão (priorize com o time)", "Arauto do Vale", "Barão Nashor no fim do jogo"],
  "dica": "Olhe o minimapa o tempo todo: seu trabalho é aparecer onde o time precisa, não só farmar.",
 },
 "meio": {
  "avancar": "Empurre a onda rápido e, com a rota livre, ajude a selva ou visite a rota do Dragão. Volte antes de perder minions na sua torre.",
  "recuar": "Recue se o adversário some (ele pode estar emboscando outra rota — avise o time) ou se o caçador inimigo pode estar por perto.",
  "objetivos": ["Dragão e Arauto (você chega rápido nos dois)", "Torres do meio abrem o mapa"],
  "dica": "A rota do meio é o centro do mapa: quem empurra primeiro ajuda o time inteiro.",
 },
 "dragao": {
  "avancar": "Avance atrás dos seus minions e do suporte, batendo de longe. Só avance fundo se souber onde estão caçador e meio inimigos.",
  "recuar": "Recue se o suporte saiu, se sua vida está baixa ou se inimigos sumiram do mapa. Atirador morto não causa dano: sobreviver é seu trabalho.",
  "objetivos": ["Dragão (perto da sua rota)", "Torre da rota do Dragão", "Barão no fim do jogo, com o time"],
  "dica": "Farme o máximo que puder sem morrer: seu dano cresce com itens, e item vem de ouro.",
 },
 "suporte": {
  "avancar": "Avance junto do atirador para pressionar e coloque visão (ward) no rio antes do Dragão. Sem visão, não avance no escuro.",
  "recuar": "Recue se o atirador recuou ou se vocês estão sem vida/habilidades. Não morra tentando salvar uma troca já perdida.",
  "objetivos": ["Visão para o Dragão", "Proteger o atirador nas lutas", "Barão no fim do jogo, com visão ao redor"],
  "dica": "Seu ouro vem de ajudar: fique perto do atirador, proteja ele e avise perigos no mapa.",
 },
}

# Montagem do catálogo: cada linha da tabela C vira um campeão com
# núcleo/botas do arquétipo, salvo exceções específicas já validadas
# (pool da Larissa) e o balanceamento do patch quando houver.
# "buildOrigem" registra essa procedência para o app ser honesto na
# tela sobre o que é padrão do arquétipo e o que foi conferido.
campeoes = []
for linha in C.strip().splitlines():
    nome, rotas, arquetipo, dano, tracos = linha.split("|")
    cid = slug(nome)
    rotulo, grupo, botas, nucleo = ARQUETIPOS[arquetipo]
    campeoes.append({
        "id": cid, "nome": nome,
        "rotas": [ROTAS[r] for r in rotas],
        "arquetipo": arquetipo, "arquetipoRotulo": rotulo, "grupo": grupo,
        "dano": dano,
        "tracos": [t for t in tracos.split(",") if t],
        "buildNucleo": NUCLEOS_ESPECIFICOS.get(cid, nucleo),
        "buildOrigem": "especifica" if cid in NUCLEOS_ESPECIFICOS else "arquetipo",
        "botasPadrao": BOTAS_ESPECIFICAS.get(cid, botas),
        **({"balanceamento": {"tipo": BALANCEAMENTO_CAMPEOES[cid][0],
                               "resumo": BALANCEAMENTO_CAMPEOES[cid][1]}}
           if cid in BALANCEAMENTO_CAMPEOES else {}),
    })

# Documento final versionado por patch: é este JSON que o app importa
# (src/data/patch-7.3i.json). Fontes e aviso vão dentro do arquivo
# para quem abrir os dados saber de onde vieram e o que falta validar.
# Trocas de build do patch (mudancasPatch.trocasDeBuild) são
# registradas à mão a partir das notas oficiais — o gerador não as
# inventa nem as apaga: se o JSON atual já tem trocas registradas,
# elas são lidas daqui e regravadas intactas. Sem isto, regenerar os
# dados na virada de patch apagaria o registro em silêncio (foi o
# achado B6 da auditoria de 31/12/2026). Para registrar uma troca,
# edite a lista no JSON gerado (formato em
# src/engine/mudancas-patch.js) e regenere quantas vezes precisar.
destino = Path(__file__).resolve().parent.parent / "src/data/patch-7.3i.json"
trocas_de_build = []
if destino.exists():
    try:
        anterior = json.loads(destino.read_text())
        registradas = anterior.get("mudancasPatch", {}).get("trocasDeBuild")
        if isinstance(registradas, list):
            trocas_de_build = registradas
    except (ValueError, AttributeError):
        # JSON anterior ilegível não trava a regeneração: começa sem
        # trocas, e o teste de preparo de patch reprova se a
        # estrutura sumir.
        trocas_de_build = []

dados = {
 "patch": "7.3i", "atualizadoEm": "2026-12-23",
 "aviso": "Builds núcleo por arquétipo/classe (salvo pool ADC específica) — a validar pela Larissa e pela namorada jogando, no cliente do jogo.",
 "mudancasPatch": {
   "fonte": "https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-7-3i/",
   "publicadoEm": "2026-12-23",
   "campeoes": {k: {"tipo": v[0], "resumo": v[1]} for k, v in BALANCEAMENTO_CAMPEOES.items()},
   "itens": {k: {"tipo": v[0], "resumo": v[1]} for k, v in BALANCEAMENTO_ITENS.items()},
   "trocasDeBuild": trocas_de_build,
 },
 "fontes": [
   "https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-7-3i/",
   "https://www.wildriftalpha.com/champions",
   "https://gamgem.com/wild-rift/champions",
   "https://www.wildriftmeta.com/pt-br/items/",
   "https://wildriftcore.com/pt-br/items/",
   "https://www.wildriftalpha.com/items/relic-shield",
   "https://www.wildriftmeta.com/pt-br/items/black-mist-scythe/",
 ],
 "rotas": [
   {"id":"barao","rotulo":"Barão","descricao":"Rota solo de cima"},
   {"id":"selva","rotulo":"Selva","descricao":"Caça monstros e ajuda as rotas"},
   {"id":"meio","rotulo":"Meio","descricao":"Rota solo do centro"},
   {"id":"dragao","rotulo":"Dragão / ADC","descricao":"Atirador da rota de baixo"},
   {"id":"suporte","rotulo":"Suporte","descricao":"Protege o atirador e o time"},
 ],
 "problemas": PROBLEMAS,
 "arquetipos": {k: {"rotulo": v[0], "grupo": v[1], "botasPadrao": v[2],
                    "buildNucleo": v[3],
                    "runas": RUNAS_FEITICOS[k][0], "feiticos": RUNAS_FEITICOS[k][1],
                    "feiticosMotivo": RUNAS_FEITICOS[k][2],
                    "ordemHabilidades": ORDEM_HABILIDADES[k]}
                for k, v in ARQUETIPOS.items()},
 "perigos": PERIGOS,
 "sobrevivencia": {k: {"compra": v[0], "motivo": v[1]} for k, v in SOBREVIVENCIA.items()},
 "guiasRota": GUIAS_ROTA,
 "itens": {k: {"nome": v[0], "explicacao": v[1],
               **({"preco": PRECOS[k]} if k in PRECOS else {}),
               **({"balanceamento": {"tipo": BALANCEAMENTO_ITENS[k][0],
                                      "resumo": BALANCEAMENTO_ITENS[k][1]}}
                  if k in BALANCEAMENTO_ITENS else {})}
           for k, v in ITENS.items()},
 "situacionais": {p: {g: {"item": i, "justificativa": j} for g, (i, j) in grupos.items()}
                  for p, grupos in SITUACIONAIS.items()},
 "botasPorProblema": {p: {"item": i, "motivo": m} for p, (i, m) in BOTAS_POR_PROBLEMA.items()},
 "campeoes": campeoes,
}

# sort_keys + indent fixo: regenerar sem mudança de conteúdo gera o
# mesmo arquivo byte a byte, então o diff no Git mostra só o que
# realmente mudou de um patch para o outro.
destino.write_text(json.dumps(dados, ensure_ascii=False, indent=1, sort_keys=True) + "\n")
from collections import Counter
print(len(campeoes), "campeões;", Counter(r for c in campeoes for r in c["rotas"]))
print(Counter(c["arquetipo"] for c in campeoes))
