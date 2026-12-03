import appearances from './appearances.mjs';
import errors from './errors.mjs';
const words=`
Pedra|Stone|Piedra
Pedra comum|Common Stone|Piedra común
Bauxita|Bauxite|Bauxita
Carvão|Coal|Carbón
Cobre|Copper|Cobre
Estanho|Tin|Estaño
Zinco|Zinc|Zinc
Argila|Clay|Arcilla
Calcário|Limestone|Caliza
Ardósia|Slate|Pizarra
Granito|Granite|Granito
Malaquita|Malachite|Malaquita
Calcopirita|Chalcopyrite|Calcopirita
Bornita|Bornite|Bornita
Azurita|Azurite|Azurita
Crisocola|Chrysocolla|Crisocola
Cassiterita|Cassiterite|Casiterita
Cuprita|Cuprite|Cuprita
Covelita|Covellite|Covelina
Tenorita|Tenorite|Tenorita
Calcocita|Chalcocite|Calcosina
Cobre Solar|Solar Copper|Cobre Solar
Ferro|Iron|Hierro
Hematita|Hematite|Hematita
Magnetita|Magnetite|Magnetita
Pirita|Pyrite|Pirita
Goethita|Goethite|Goethita
Ilmenita|Ilmenite|Ilmenita
Cromita|Chromite|Cromita
Manganês|Manganese|Manganeso
Vanádio|Vanadium|Vanadio
Titânio|Titanium|Titanio
Quartzo|Quartz|Cuarzo
Ametista|Amethyst|Amatista
Citrino|Citrine|Citrino
Fluorita|Fluorite|Fluorita
Topázio|Topaz|Topacio
Turmalina|Tourmaline|Turmalina
Ágata|Agate|Ágata
Jaspe|Jasper|Jaspe
Ônix|Onyx|Ónice
Cristal Harmônico|Harmonic Crystal|Cristal Armónico
Prata|Silver|Plata
Electro|Electrum|Electro
Platina|Platinum|Platino
Paládio|Palladium|Paladio
Ródio|Rhodium|Rodio
Irídio|Iridium|Iridio
Ósmio|Osmium|Osmio
Oricalco|Orichalcum|Oricalco
Aurorita|Aurorite|Aurorita
Sal Glacial|Glacial Salt|Sal Glacial
Criolita|Cryolite|Criolita
Aquamarina|Aquamarine|Aguamarina
Celestita|Celestite|Celestina
Opala Azul|Blue Opal|Ópalo Azul
Gelo Eterno|Eternal Ice|Hielo Eterno
Safira|Sapphire|Zafiro
Cianita|Kyanite|Cianita
Diamante Boreal|Boreal Diamond|Diamante Boreal
Coração Glacial|Glacial Heart|Corazón Glacial
Obsidiana|Obsidian|Obsidiana
Basalto|Basalt|Basalto
Enxofre|Sulfur|Azufre
Granada|Garnet|Granate
Rubi|Ruby|Rubí
Espinélio|Spinel|Espinela
Cinábrio|Cinnabar|Cinabrio
Pedra Ígnea|Igneous Stone|Piedra Ígnea
Magmita|Magmite|Magmita
Núcleo Vulcânico|Volcanic Core|Núcleo Volcánico
Cobalto|Cobalt|Cobalto
Níquel|Nickel|Níquel
Uraninita|Uraninite|Uraninita
Tório|Thorium|Torio
Autunita|Autunite|Autunita
Torbernita|Torbernite|Torbernita
Peridoto|Peridot|Peridoto
Esmeralda|Emerald|Esmeralda
Neonita|Neonite|Neonita
Cristal Radiante|Radiant Crystal|Cristal Radiante
Meteorito|Meteorite|Meteorito
Tectita|Tektite|Tectita
Moldavita|Moldavite|Moldavita
Prismarina|Prismarine|Prismarina
Pedra Lunar|Moonstone|Piedra Lunar
Estelita|Stellite|Estelita
Adamantita|Adamantite|Adamantita
Astrálio|Astralium|Astralio
Aetherium|Aetherium|Aetherium
Coração Estelar|Stellar Heart|Corazón Estelar
Pedra Sombria|Dark Stone|Piedra Oscura
Noctilita|Noctilite|Noctilita
Abissita|Abyssite|Abisita
Oblivita|Oblivite|Oblivita
Voidita|Voidite|Voidita
Eclipse|Eclipse|Eclipse
Riftstone|Riftstone|Piedra de Grieta
Éter Negro|Black Aether|Éter Negro
Cristal Primordial|Primordial Crystal|Cristal Primordial
Núcleo do Vazio|Void Core|Núcleo del Vacío
Madeira|Wood|Madera
Bronze|Bronze|Bronce
Aço|Steel|Acero
Diamante|Diamond|Diamante
Éter|Aether|Éter
Comum|Common|Común
Incomum|Uncommon|Poco común
Raro|Rare|Raro
Épico|Epic|Épico
Lendário|Legendary|Legendario
Mítico|Mythic|Mítico
Único|Unique|Único
Única|Unique|Única
Mãos firmes|Steady Hands|Manos Firmes
Ritmo de trabalho|Working Rhythm|Ritmo de Trabajo
Olhar de prospector|Prospector's Eye|Ojo de Prospector
Espírito de equipe|Team Spirit|Espíritu de Equipo
Afinidade cristalina|Crystal Affinity|Afinidad Cristalina
Bolso fundo|Deep Pockets|Bolsillos Profundos
Brasa|Ember|Brasa
Geada|Frost|Escarcha
Astro|Star|Astro
Astral|Astral|Astral
Raiz|Root|Raíz
Aurora|Aurora|Aurora
Abismo|Abyss|Abismo
Tempestade|Storm|Tormenta
Sonho|Dream|Sueño
Maré|Tide|Marea
Magma|Magma|Magma
Lua|Moon|Luna
Lunar|Lunar|Lunar
Primordial|Primordial|Primordial
da Brasa|of Embers|de las Brasas
da Geada|of Frost|de la Escarcha
da Raiz|of Roots|de la Raíz
da Aurora|of Aurora|de la Aurora
do Abismo|of the Abyss|del Abismo
da Tempestade|of the Storm|de la Tormenta
do Sonho|of Dreams|del Sueño
da Maré|of the Tide|de la Marea
do Magma|of Magma|del Magma
Centelha|Spark|Chispa
Vigia|Watcher|Vigía
Eco|Echo|Eco
Juramento|Oath|Juramento
Despertar|Awakening|Despertar
Guardião|Guardian|Guardián
Caminhante|Wanderer|Caminante
Oráculo|Oracle|Oráculo
Soberano|Sovereign|Soberano
Relíquia|Relic|Reliquia
Eternidade|Eternity|Eternidad
Cristal|Crystal|Cristal
Cristais|Crystals|Cristales
Cristal Astral|Astral Crystal|Cristal Astral
Cristal Lunar|Lunar Crystal|Cristal Lunar
Firmeza|Fortitude|Firmeza
Ritmo|Rhythm|Ritmo
Colheita|Harvest|Cosecha
Pedreira|Quarry|Cantera
Raízes|Roots|Raíces
Prisma|Prism|Prisma
Vigília|Vigil|Vigilia
Aprendiz|Apprentice|Aprendiz
Fortuna|Fortune|Fortuna
Prospecção|Prospecting|Prospección
Alquimia|Alchemy|Alquimia
Galeria|Gallery|Galería
Profundeza|Depth|Profundidad
Inverno|Winter|Invierno
Vulcão|Volcano|Volcán
Mentoria|Mentorship|Mentoría
Precisão|Precision|Precisión
Harmonia|Harmony|Armonía
Liderança|Leadership|Liderazgo
Cadência|Cadence|Cadencia
Potência|Potency|Potencia
Abundância|Abundance|Abundancia
Cronista|Chronicler|Cronista
Força de mineração|Mining strength|Fuerza minera
Velocidade de mineração|Mining speed|Velocidad minera
Rendimento de materiais|Material yield|Rendimiento de materiales
Rendimento de Pedra|Stone yield|Rendimiento de Piedra
Força nas minas 1–25|Strength in mines 1–25|Fuerza en las minas 1–25
Força nas minas 51–100|Strength in mines 51–100|Fuerza en las minas 51–100
Força nos biomas cristalino e astral|Strength in crystal and astral biomes|Fuerza en biomas cristalinos y astrales
Força nos primeiros três biomas|Strength in the first three biomes|Fuerza en los tres primeros biomas
Força no bioma glacial|Strength in the glacial biome|Fuerza en el bioma glacial
Força no bioma vulcânico|Strength in the volcanic biome|Fuerza en el bioma volcánico
Rendimento offline|Offline yield|Rendimiento sin conexión
XP do portador|Bearer XP|XP del portador
Rendimento pela sorte|Luck yield|Rendimiento por suerte
Chance de encontrar cristais|Crystal discovery chance|Probabilidad de encontrar cristales
Chance de encontrar essências|Essence discovery chance|Probabilidad de encontrar esencias
XP do portador e da equipe|Bearer and team XP|XP del portador y del equipo
Força e velocidade|Strength and speed|Fuerza y velocidad
Rendimento e XP|Yield and XP|Rendimiento y XP
Aura de força para a equipe|Team strength aura|Aura de fuerza para el equipo
Velocidade com três ou mais mineradores|Speed with three or more miners|Velocidad con tres o más mineros
Força e rendimento|Strength and yield|Fuerza y rendimiento
Chance de cristais e essências|Crystal and essence chance|Probabilidad de cristales y esencias
Rendimento offline e XP|Offline yield and XP|Rendimiento sin conexión y XP
Força, velocidade e rendimento|Strength, speed and yield|Fuerza, velocidad y rendimiento
Sol de Obsidiana|Obsidian Sun|Sol de Obsidiana
Ponteiro do Éter|Aether Hand|Aguja del Éter
Juramento Rúnico|Runic Oath|Juramento Rúnico
Prisma da Origem|Origin Prism|Prisma del Origen
Forja Solar|Solar Forge|Forja Solar
Segundo Infinito|Infinite Second|Segundo Infinito
Pacto da Montanha|Mountain Pact|Pacto de la Montaña
Primeira Luz|First Light|Primera Luz
Cadência Temporal|Temporal Cadence|Cadencia Temporal
Memória da Rocha|Rock Memory|Memoria de la Roca
Refração Viva|Living Refraction|Refracción Viva
Auron, Guardião Estelar|Auron, Stellar Guardian|Auron, Guardián Estelar
Vexa, Cronista do Éter|Vexa, Aether Chronicler|Vexa, Cronista del Éter
Brakk, Mestre das Runas|Brakk, Rune Master|Brakk, Maestro de las Runas
Nix, Coração de Prisma|Nix, Prism Heart|Nix, Corazón de Prisma
Baú de Mineração|Mining Chest|Cofre de Minería
Baú de Minérios|Ore Chest|Cofre de Minerales
Baú Lurita|Lurita Chest|Cofre Lurita
Chave de Mineração|Mining Key|Llave de Minería
Chave de Minérios|Ore Key|Llave de Minerales
Chave Lurita|Lurita Key|Llave Lurita
Chaves|Keys|Llaves
Mineração|Mining|Minería
Pedreira Inicial|Starting Quarry|Cantera Inicial
Galerias de Cobre|Copper Galleries|Galerías de Cobre
Grutas Ferríferas|Iron Grottos|Grutas de Hierro
Cavernas Cristalinas|Crystal Caverns|Cavernas Cristalinas
Ruínas Douradas|Golden Ruins|Ruinas Doradas
Abismo Glacial|Glacial Abyss|Abismo Glacial
Veios Vulcânicos|Volcanic Veins|Vetas Volcánicas
Fendas Radioativas|Radioactive Rifts|Grietas Radiactivas
Cavernas Astrais|Astral Caverns|Cavernas Astrales
As primeiras faíscas de uma grande expedição.|The first sparks of a great expedition.|Las primeras chispas de una gran expedición.
Veios quentes entre raízes antigas.|Warm veins among ancient roots.|Vetas cálidas entre raíces antiguas.
O coração de ferro da montanha.|The mountain's iron heart.|El corazón de hierro de la montaña.
Luz que nunca conheceu o sol.|Light that has never known the sun.|Luz que nunca conoció el sol.
Um reino esquecido sob a pedra.|A forgotten kingdom beneath the stone.|Un reino olvidado bajo la piedra.
O silêncio azul das profundezas.|The blue silence of the depths.|El silencio azul de las profundidades.
Onde a montanha ainda respira.|Where the mountain still breathes.|Donde la montaña aún respira.
Uma energia estranhamente viva.|A strangely living energy.|Una energía extrañamente viva.
Fragmentos de um céu enterrado.|Fragments of a buried sky.|Fragmentos de un cielo enterrado.
Além da última luz.|Beyond the last light.|Más allá de la última luz.
Entrada|Entrance|Entrada
Veio|Vein|Veta
Passagem|Passage|Pasaje
Refúgio|Refuge|Refugio
Fenda|Rift|Grieta
Salão|Hall|Salón
Câmara|Chamber|Cámara
Santuário|Sanctuary|Santuario
Coração|Heart|Corazón
Diárias|Daily|Diarias
Semanais|Weekly|Semanales
Mensais|Monthly|Mensuales
Mãos à rocha|Hands to the Rock|Manos a la Roca
Um brilho entre as pedras|A Glimmer Among Stones|Un Brillo entre las Piedras
Turno na galeria|Gallery Shift|Turno en la Galería
Provisões para amanhã|Provisions for Tomorrow|Provisiones para Mañana
Mochila abastecida|Stocked Bag|Mochila Abastecida
Primeira faísca do dia|First Spark of the Day|Primera Chispa del Día
Uma chave, uma descoberta|One Key, One Discovery|Una Llave, un Descubrimiento
Boas-vindas à equipe|Welcome to the Team|Bienvenido al Equipo
Mais um passo abaixo|One Step Deeper|Un Paso Más Abajo
Runa do dia|Rune of the Day|Runa del Día
A montanha nos conhece|The Mountain Knows Us|La Montaña Nos Conoce
O som da bigorna|The Sound of the Anvil|El Sonido del Yunque
Tesouros da semana|Treasures of the Week|Tesoros de la Semana
Alicerce da expedição|Expedition Foundation|Cimientos de la Expedición
Semana de bons veios|A Week of Good Veins|Semana de Buenas Vetas
Expediente nas profundezas|Working in the Depths|Jornada en las Profundidades
Comércio do acampamento|Camp Trade|Comercio del Campamento
Reforços para a galeria|Gallery Reinforcements|Refuerzos para la Galería
Novos caminhos|New Paths|Nuevos Caminos
Oficina de runas|Rune Workshop|Taller de Runas
Legado das Profundezas|Legacy of the Depths|Legado de las Profundidades
Mestre da forja|Master of the Forge|Maestro de la Forja
Novos companheiros|New Companions|Nuevos Compañeros
Dez passos além|Ten Steps Beyond|Diez Pasos Más Allá
Runas em despertar|Awakening Runes|Runas que Despiertan
Fundação da montanha|Mountain Foundation|Fundación de la Montaña
Riquezas escondidas|Hidden Riches|Riquezas Escondidas
Um dia de expedição|A Day of Expedition|Un Día de Expedición
Mercador das galerias|Gallery Merchant|Mercader de las Galerías
Colecionador de descobertas|Collector of Discoveries|Coleccionista de Descubrimientos
O coração da montanha|The Heart of the Mountain|El Corazón de la Montaña
Fortaleza subterrânea|Underground Fortress|Fortaleza Subterránea
Um oceano de minérios|An Ocean of Ores|Un Océano de Minerales
Três dias nas profundezas|Three Days in the Depths|Tres Días en las Profundidades
Cinquenta marcas da bigorna|Fifty Anvil Marks|Cincuenta Marcas del Yunque
Fortuna do acampamento|Camp Fortune|Fortuna del Campamento
Uma guilda em formação|A Guild in the Making|Un Gremio en Formación
Guardião dos tesouros|Treasure Guardian|Guardián de los Tesoros
Desbravador incansável|Tireless Trailblazer|Explorador Incansable
Arquimago das picaretas|Archmage of Pickaxes|Archimago de las Picas
Materiais extraídos|Materials mined|Materiales extraídos
Minérios extraídos|Ores mined|Minerales extraídos
Pedra extraída|Stone mined|Piedra extraída
Baús abertos|Chests opened|Cofres abiertos
Mineradores contratados|Miners hired|Mineros contratados
Níveis de mina liberados|Mine levels unlocked|Niveles de mina desbloqueados
Picaretas forjadas|Pickaxes forged|Picas forjadas
Ouro vendido à loja|Gold earned from shop sales|Oro ganado por ventas a la tienda
Segundos de mineração efetiva|Effective mining seconds|Segundos efectivos de minería
Tentativas de encantamento|Enchantment attempts|Intentos de encantamiento
Sem previsão|No estimate|Sin estimación
Sorte|Luck|Suerte
Drops|Drops|Botín
Novo bônus|New boost|Nuevo bono
Servidor|Server|Servidor
XP adicional para um minerador equipado escolhido. No servidor, beneficia todos os mineradores trabalhando.|Additional XP for one selected equipped miner. Server-wide, it benefits all working miners.|XP adicional para un minero equipado elegido. En el servidor beneficia a todos los mineros trabajando.
Mais Pedra, minérios, cristais e essências coletados por toda a equipe. Não altera prêmios de baús, compras ou recompensas.|More Stone, ore, crystals and essences collected by the team. Does not affect chest prizes, purchases or rewards.|Más Piedra, minerales, cristales y esencias recogidos por el equipo. No afecta premios de cofres, compras ni recompensas.
Aumenta as chances de cristais, essências, picaretas, mineradores, baús e chaves nas minas; favorece essências raras e picaretas únicas.|Increases mine drop chances for crystals, essences, pickaxes, miners, chests and keys; favors rare essences and unique pickaxes.|Aumenta las probabilidades de cristales, esencias, picas, mineros, cofres y llaves en las minas; favorece esencias raras y picas únicas.
Aumenta a velocidade de deslocamento dos mineradores na mina.|Increases miners' movement speed in the mine.|Aumenta la velocidad de movimiento de los mineros en la mina.
Trinta passos, grandes descobertas. Complete missões e escreva sua história na montanha.|Thirty steps, great discoveries. Complete missions and write your story in the mountain.|Treinta pasos, grandes descubrimientos. Completa misiones y escribe tu historia en la montaña.
Abre o baú correspondente.|Opens the matching chest.|Abre el cofre correspondiente.
Ingrediente para forjar picaretas únicas.|Ingredient for forging unique pickaxes.|Ingrediente para forjar picas únicas.
Material para sua expedição.|Material for your expedition.|Material para tu expedición.
Saldo de Ouro para sua expedição.|Gold balance for your expedition.|Saldo de Oro para tu expedición.
Minerador com atributos e passiva sorteados.|Miner with rolled stats and passive.|Minero con atributos y pasiva aleatorios.
Picareta única com passiva de cristal.|Unique pickaxe with a crystal passive.|Pica única con pasiva de cristal.
Somente mineradores Épicos (80%), Lendários (18%) e Míticos (2%), em qualquer mina. Aparência, atributos e passiva aleatórios.|Only Epic (80%), Legendary (18%) and Mythic (2%) miners, in any mine. Random appearance, stats and passive.|Solo mineros Épicos (80%), Legendarios (18%) y Míticos (2%), en cualquier mina. Apariencia, atributos y pasiva aleatorios.
Quatro mineradores e quatro picaretas exclusivos, além de Ouro, chaves e baús. Compre na loja oficial por Lumita. Abre sem chave.|Four exclusive miners and four exclusive pickaxes, plus Gold, keys and chests. Buy in the official shop for Lumita. Opens without a key.|Cuatro mineros y cuatro picas exclusivos, además de Oro, llaves y cofres. Cómpralo en la tienda oficial por Lumita. Se abre sin llave.
Oito exclusivos, Ouro, chaves e baús. Abre sem chave.|Eight exclusives, Gold, keys and chests. Opens without a key.|Ocho exclusivos, Oro, llaves y cofres. Se abre sin llave.
Um minerador de nível 1, com aparência, atributos e passiva aleatórios. As raridades acompanham as minas descobertas.|A level 1 miner with random appearance, stats and passive. Rarities scale with discovered mines.|Un minero de nivel 1 con apariencia, atributos y pasiva aleatorios. Las rarezas dependen de las minas descubiertas.
Um pacote de Pedra e do minério principal da mina em exploração. A quantidade acompanha o nível da mina no momento da abertura.|A bundle of Stone and the current mine's main ore. Quantity scales with mine level when opened.|Un paquete de Piedra y del mineral principal de la mina explorada. La cantidad depende del nivel de la mina al abrirlo.
Um pacote de materiais saiu do Baú de Minérios.|A material bundle came from the Ore Chest.|Salió un paquete de materiales del Cofre de Minerales.
`.trim().split('\n').map(row=>row.split('|'));
export default [...words,...appearances,...errors];
