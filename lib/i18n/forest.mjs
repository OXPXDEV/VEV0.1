import {FORESTS,TREES,AXES,LUMBERJACKS,FOREST_ITEMS,FOREST_BIOMES,FOREST_LANDMARKS,TREE_GENERA} from '../game/forest-catalog.mjs';
const rows=`
FLORESTA|FOREST|BOSQUE
Floresta|Forest|Bosque
Florestas|Forests|Bosques
Árvores|Trees|Árboles
Lenhadores|Lumberjacks|Leñadores
Madeiras|Wood|Maderas
Machados|Axes|Hachas
Materiais florestais|Forest materials|Materiales forestales
Baús da Floresta|Forest Chests|Cofres del Bosque
Baú da Floresta|Forest Chest|Cofre del Bosque
Chave da Floresta|Forest Key|Llave del Bosque
PRIMEIROS PASSOS NA FLORESTA|FIRST STEPS IN THE FOREST|PRIMEROS PASOS EN EL BOSQUE
Bem-vindo ao bosque|Welcome to the grove|Bienvenido al bosque
Seu primeiro lenhador|Your first lumberjack|Tu primer leñador
Equipe seu lenhador|Equip your lumberjack|Equipa a tu leñador
Receba um Baú da Floresta, uma Chave da Floresta e um Machado de Madeira.|Claim a Forest Chest, a Forest Key and a Wooden Axe.|Recibe un Cofre del Bosque, una Llave del Bosque y un Hacha de Madera.
Abra o baú com a chave. O primeiro lenhador é comum e vem com aparência e passiva aleatórias.|Open the chest with the key. Your first lumberjack is common with a random appearance and passive.|Abre el cofre con la llave. Tu primer leñador es común y tiene apariencia y pasiva aleatorias.
Equipe sua carta no primeiro espaço. O Machado de Madeira será equipado automaticamente.|Equip your card in the first slot. The Wooden Axe will be equipped automatically.|Equipa tu carta en el primer espacio. El Hacha de Madera se equipará automáticamente.
O lenhador corta uma árvore, recolhe o feixe e leva a madeira ao baú da cabana. Os recursos só entram no inventário após o depósito.|The lumberjack cuts a tree, collects the bundle and carries it to the cabin chest. Resources enter your inventory only after deposit.|El leñador corta un árbol, recoge el fajo y lo lleva al cofre de la cabaña. Los recursos entran en el inventario solo después del depósito.
Receber kit florestal|Claim forest kit|Recibir kit forestal
Kit florestal recebido.|Forest kit received.|Kit forestal recibido.
Equipar primeiro lenhador|Equip first lumberjack|Equipar al primer leñador
O BOSQUE TAMBÉM GUARDA RIQUEZAS|THE GROVE HOLDS RICHES TOO|EL BOSQUE TAMBIÉN GUARDA RIQUEZAS
Corte, transporte e guarde. Sua equipe cuida de cada etapa.|Cut, carry and store. Your team handles every step.|Corta, transporta y guarda. Tu equipo se encarga de cada paso.
CORTE AUTOMÁTICO|AUTOMATIC LOGGING|TALA AUTOMÁTICA
Floresta isométrica com lenhadores cortando árvores e levando madeira ao baú|Isometric forest with lumberjacks cutting trees and carrying wood to the chest|Bosque isométrico con leñadores cortando árboles y llevando madera al cofre
Arraste para explorar · Selecione árvore, lenhador, cabana ou baú|Drag to explore · Select a tree, lumberjack, cabin or chest|Arrastra para explorar · Selecciona un árbol, leñador, cabaña o cofre
Centralizar floresta|Center forest|Centrar bosque
Concluindo entregas antes da mudança|Finishing deliveries before moving|Terminando las entregas antes del cambio
Cancelar mudança|Cancel move|Cancelar cambio
lenhadores trabalhando|lumberjacks working|leñadores trabajando
madeiras/min|wood/min|maderas/min
Gerenciar lenhadores|Manage lumberjacks|Gestionar leñadores
Composição real da floresta|Actual forest composition|Composición real del bosque
árvores disponíveis|trees available|árboles disponibles
tocos|stumps|tocones
crescendo|growing|creciendo
Percentuais calculados sobre as 96 posições do mapa, incluindo tocos e árvores em crescimento.|Percentages are calculated over all 96 map positions, including stumps and growing trees.|Los porcentajes se calculan sobre las 96 posiciones del mapa, incluidos tocones y árboles en crecimiento.
Vida da árvore|Tree health|Vida del árbol
Madeiras por feixe|Wood per bundle|Maderas por fajo
antes dos bônus|before bonuses|antes de las bonificaciones
Ouro por madeira|Gold per wood|Oro por madera
100% online · 25% offline por até 24 horas. Mineração, pesca e floresta continuam juntas.|100% online · 25% offline for up to 24 hours. Mining, fishing and logging keep running together.|100% en línea · 25% sin conexión hasta 24 horas. Minería, pesca y tala siguen funcionando juntas.
EXPLORE A PRÓXIMA CLAREIRA|EXPLORE THE NEXT GLADE|EXPLORA EL SIGUIENTE CLARO
Exploração florestal concluída|Forest exploration completed|Exploración forestal completada
Próximo destino|Next destination|Próximo destino
Avance com XP e madeiras comuns e incomuns. Caminhada e depósito fazem parte do tempo de produção.|Advance with XP and common and uncommon wood. Walking and depositing are included in production time.|Avanza con XP y maderas comunes y poco comunes. Caminar y depositar forman parte del tiempo de producción.
XP de exploração florestal|Forest exploration XP|XP de exploración forestal
Estimativa com a equipe atual|Estimate with your current team|Estimación con tu equipo actual
Pronto|Ready|Listo
Machado exigido|Required axe|Hacha requerida
Liberar e explorar|Unlock and explore|Desbloquear y explorar
Reúna XP, madeiras e o machado exigido|Gather XP, wood and the required axe|Reúne XP, maderas y el hacha requerida
Avançar na floresta|Advance in the forest|Avanzar en el bosque
Consumir as madeiras exibidas e liberar o próximo nível? As entregas em transporte serão concluídas antes da mudança.|Spend the displayed wood and unlock the next level? Deliveries in transit will finish before moving.|¿Gastar las maderas mostradas y desbloquear el siguiente nivel? Las entregas en transporte terminarán antes del cambio.
Avanço florestal automático|Automatic forest advancement|Avance forestal automático
Ao atingir XP e materiais suficientes, as madeiras serão consumidas para liberar e explorar o próximo nível automaticamente.|Once enough XP and materials are available, wood will be spent to unlock and explore the next level automatically.|Al reunir suficiente XP y materiales, las maderas se consumirán para desbloquear y explorar el siguiente nivel automáticamente.
Equipe de lenhadores|Lumberjack team|Equipo de leñadores
20 espaços independentes: dois gratuitos, oito por Ouro e dez por Lumita.|20 independent slots: two free, eight for Gold and ten for Lumita.|20 espacios independientes: dos gratuitos, ocho por Oro y diez por Lumita.
Escolher lenhador|Choose lumberjack|Elegir leñador
Equipar lenhador|Equip lumberjack|Equipar leñador
Equipar machado|Equip axe|Equipar hacha
Retirar machado|Unequip axe|Quitar hacha
Sem machado|No axe|Sin hacha
Machado incompatível|Incompatible axe|Hacha incompatible
Caminhando até a árvore|Walking to the tree|Caminando hacia el árbol
Cortando a árvore|Cutting the tree|Cortando el árbol
Derrubando a árvore|Felling the tree|Derribando el árbol
Recolhendo o feixe|Picking up the bundle|Recogiendo el fajo
Levando madeira ao baú|Carrying wood to the chest|Llevando madera al cofre
Guardando a madeira|Storing the wood|Guardando la madera
Aguardando árvore disponível|Waiting for an available tree|Esperando un árbol disponible
Abra baús da floresta para receber novas cartas.|Open forest chests to receive new cards.|Abre cofres del bosque para recibir nuevas cartas.
Liberar espaço florestal|Unlock forest slot|Desbloquear espacio forestal
Oficina de machados|Axe workshop|Taller de hachas
25 machados para 100 florestas. Colete os ingredientes para revelar cada receita.|25 axes for 100 forests. Gather the ingredients to reveal each recipe.|25 hachas para 100 bosques. Recoge los ingredientes para revelar cada receta.
Fabricar machado|Craft axe|Fabricar hacha
Machado fabricado e enviado ao inventário.|Axe crafted and delivered to inventory.|Hacha fabricada y enviada al inventario.
Colete os materiais na floresta anterior para revelar esta receita.|Gather materials in the previous forest to reveal this recipe.|Recoge materiales en el bosque anterior para revelar esta receta.
Exploração florestal|Forest exploration|Exploración forestal
Explorar florestas|Explore forests|Explorar bosques
Explorar floresta|Explore forest|Explorar bosque
100 florestas, dez níveis e seis espécies exclusivas em cada mapa.|100 forests, ten levels and six exclusive species in each map.|100 bosques, diez niveles y seis especies exclusivas en cada mapa.
Bioma florestal|Forest biome|Bioma forestal
As chances acima são de surgimento. O mapa mostra separadamente a composição real das árvores presentes.|The odds above are spawn chances. The map separately shows the actual composition of existing trees.|Las probabilidades anteriores son de aparición. El mapa muestra por separado la composición real de los árboles presentes.
Lenhadores do bosque|Grove lumberjacks|Leñadores del bosque
Catálogo de árvores|Tree catalog|Catálogo de árboles
600 espécies e madeiras, distribuídas pelas 100 florestas.|600 species and wood types across 100 forests.|600 especies y maderas distribuidas entre los 100 bosques.
18 aparências, nove famílias e seis passivas aleatórias.|18 appearances, nine families and six random passives.|18 apariencias, nueve familias y seis pasivas aleatorias.
espécies|species|especies
Ainda não coletado|Not gathered yet|Aún no recogido
de surgimento|spawn chance|de aparición
Vender todas as madeiras|Sell all wood|Vender todas las maderas
Vender todas as madeiras destravadas por|Sell all unlocked wood for|Vender todas las maderas desbloqueadas por
Vender madeira|Sell wood|Vender madera
Material florestal para fabricar machados.|Forest material for crafting axes.|Material forestal para fabricar hachas.
Consome uma Chave da Floresta e entrega uma carta de lenhador.|Consumes a Forest Key and awards a lumberjack card.|Consume una Llave del Bosque y entrega una carta de leñador.
Abre um Baú da Floresta.|Opens a Forest Chest.|Abre un Cofre del Bosque.
Uma chave e um baú por lenhador. Abra até cinco de uma vez.|One key and one chest per lumberjack. Open up to five at once.|Una llave y un cofre por leñador. Abre hasta cinco a la vez.
Revelando lenhadores…|Revealing lumberjacks…|Revelando leñadores…
Abrir baú da floresta|Open forest chest|Abrir cofre del bosque
Lenhador recebido no inventário.|Lumberjack received in inventory.|Leñador recibido en el inventario.
Baús e chaves podem aparecer em qualquer árvore entregue. São creditados após a entrega e podem ser vendidos no mercado.|Chests and keys can drop from any delivered tree. They are credited after delivery and can be sold on the market.|Los cofres y las llaves pueden aparecer con cualquier árbol entregado. Se acreditan tras la entrega y pueden venderse en el mercado.
O primeiro baú do tutorial garante um lenhador comum. Os demais usam estas chances, iguais para todas as aparências:|The first tutorial chest guarantees a common lumberjack. Other chests use these odds, identical for all appearances:|El primer cofre del tutorial garantiza un leñador común. Los demás usan estas probabilidades, iguales para todas las apariencias:
Baú por árvore entregue|Chest per delivered tree|Cofre por árbol entregado
Chave por árvore entregue|Key per delivered tree|Llave por árbol entregado
Item florestal disponível|Available forest item|Artículo forestal disponible
As três profissões continuam trabalhando|All three professions keep working|Las tres profesiones siguen trabajando
madeiras guardadas no baú da cabana|wood stored in the cabin chest|maderas guardadas en el cofre de la cabaña
Fibra Vegetal|Plant Fiber|Fibra Vegetal
Resina|Resin|Resina
Âmbar Silvestre|Wild Amber|Ámbar Silvestre
Cristal Silvestre|Wild Crystal|Cristal Silvestre
Braços do bosque|Arms of the grove|Brazos del bosque
Passos entre raízes|Steps among roots|Pasos entre raíces
Olhar silvestre|Wild gaze|Mirada silvestre
Feixes abundantes|Abundant bundles|Fajos abundantes
Companheiro da mata|Forest companion|Compañero del bosque
Aprendiz do bosque|Grove apprentice|Aprendiz del bosque
Passiva aleatória.|Random passive.|Pasiva aleatoria.
Carregando floresta…|Loading forest…|Cargando bosque…
Configure os cortes, as 100 florestas, receitas, drops e progressão sem alterar os sistemas de mineração e pesca.|Configure logging, all 100 forests, recipes, drops and progression while preserving mining and fishing.|Configura la tala, los 100 bosques, las recetas, los drops y la progresión conservando la minería y la pesca.
Ritmo da floresta|Forest pace|Ritmo del bosque
Intervalo dos golpes (s)|Hit interval (s)|Intervalo de golpes (s)
Tempo de queda (s)|Felling time (s)|Tiempo de caída (s)
Tempo de recolher o feixe (s)|Bundle pickup time (s)|Tiempo de recogida del fajo (s)
Multiplicador de progressão|Progression multiplier|Multiplicador de progresión
Baú por árvore entregue (%)|Chest per delivered tree (%)|Cofre por árbol entregado (%)
Chave por árvore entregue (%)|Key per delivered tree (%)|Llave por árbol entregado (%)
Raridades e crescimento|Rarities and regrowth|Rarezas y crecimiento
Surgimento de árvores|Tree spawning|Aparición de árboles
Crescimento em segundos|Regrowth in seconds|Crecimiento en segundos
Cada grupo de probabilidades deve somar 100%. O crescimento usa tempo efetivo de produção.|Each probability group must total 100%. Regrowth uses effective production time.|Cada grupo de probabilidades debe sumar 100%. El crecimiento usa tiempo efectivo de producción.
Espaços de lenhadores|Lumberjack slots|Espacios de leñadores
Drops de materiais florestais|Forest material drops|Drops de materiales forestales
Salvar configurações florestais|Save forest settings|Guardar configuración forestal
Exigências das 1.000 etapas|Requirements for all 1,000 stages|Requisitos de las 1.000 etapas
XP exigido|Required XP|XP requerida
Somente madeiras comuns e incomuns da própria floresta são aceitas para avançar.|Only common and uncommon wood from the current forest can be used to advance.|Solo se aceptan maderas comunes y poco comunes del bosque actual para avanzar.
Esta é a última etapa da exploração florestal.|This is the final forest exploration stage.|Esta es la última etapa de exploración forestal.
Catálogo florestal|Forest catalog|Catálogo forestal
Resistência|Resistance|Resistencia
Madeira da receita|Recipe wood|Madera de la receta
Buscar jogador|Find player|Buscar jugador
Histórico florestal|Forest history|Historial forestal
Conclua a entrega no baú antes de alterar este lenhador.|Finish the chest delivery before changing this lumberjack.|Termina la entrega al cofre antes de modificar este leñador.
Faltam baús ou chaves da floresta.|Not enough forest chests or keys.|No hay suficientes cofres o llaves del bosque.
Faltam Ouro, madeiras ou materiais florestais.|Not enough Gold, wood or forest materials.|Falta Oro, maderas o materiales forestales.
Lenhador indisponível.|Lumberjack unavailable.|Leñador no disponible.
Machado indisponível.|Axe unavailable.|Hacha no disponible.
Machado inválido ou duplicado.|Invalid or duplicate axe.|Hacha no válida o duplicada.
Lenhador duplicado.|Duplicate lumberjack.|Leñador duplicado.
Limite de lenhadores.|Lumberjack limit reached.|Límite de leñadores alcanzado.
Limite de machados livres.|Free axe limit reached.|Límite de hachas libres alcanzado.
Item florestal indisponível ou travado.|Forest item unavailable or locked.|Artículo forestal no disponible o bloqueado.
Madeira indisponível ou travada.|Wood unavailable or locked.|Madera no disponible o bloqueada.
Floresta ou nível ainda bloqueados.|Forest or level is still locked.|El bosque o nivel aún está bloqueado.
A etapa florestal mudou. Atualize antes de confirmar.|The forest stage changed. Refresh before confirming.|La etapa forestal cambió. Actualiza antes de confirmar.
Equipe o machado exigido para a próxima floresta.|Equip the required axe for the next forest.|Equipa el hacha requerida para el siguiente bosque.
Falta XP de exploração florestal.|Not enough forest exploration XP.|Falta XP de exploración forestal.
Faltam madeiras para avançar.|Not enough wood to advance.|Faltan maderas para avanzar.
Receba primeiro o kit florestal.|Claim the forest kit first.|Recibe primero el kit forestal.
Espaço florestal bloqueado.|Forest slot locked.|Espacio forestal bloqueado.
Colete os ingredientes pela primeira vez para revelar o machado.|Gather the ingredients for the first time to reveal the axe.|Recoge los ingredientes por primera vez para revelar el hacha.
Oferta de espaço florestal mudou.|The forest slot offer changed.|La oferta del espacio forestal cambió.
Opção de avanço inválida.|Invalid advancement option.|Opción de avance no válida.
Madeira ou proteção inválidas.|Invalid wood or protection.|Madera o protección no válidas.
Categoria florestal inválida.|Invalid forest category.|Categoría forestal no válida.
`;
const biomeEN=['Temperate Grove','Pine Forest','Tropical Jungle','Swamp Woods','Autumn Grove','Glacial Forest','Volcanic Woods','Enchanted Grove','Astral Forest','Ancestral Woods'],biomeES=['Bosque Templado','Pinar','Selva Tropical','Bosque Pantanoso','Bosque Otoñal','Bosque Glacial','Bosque Volcánico','Bosque Encantado','Bosque Astral','Bosque Ancestral'];
const landmarkEN=['of the Glade','of the Dew','of the Hills','of the Valley','of the Waterfall','of the Roots','of the Mist','of the Guardians','of Twilight','of the Heart'],landmarkES=['del Claro','del Rocío','de las Colinas','del Valle','de la Cascada','de las Raíces','de la Niebla','de los Guardianes','del Crepúsculo','del Corazón'];
const generaEN=[['Oak','Beech','Birch','Maple','Cedar','Ash'],['Pine','Fir','Sequoia','Araucaria','Cypress','Yew'],['Jatoba','Trumpet Tree','Mahogany','Jacaranda','Cumaru','Brazilwood'],['Willow','Mangrove','Alder','Bald Cypress','Resin Tree','Spirit Root'],['Chestnut','Walnut','Elm','Sweetgum','Cherry','Amber Oak'],['White Birch','White Pine','Blue Fir','Ice Cedar','Boreal Willow','Aurora Tree'],['Ash Acacia','Ember Cedar','Scarlet Mahogany','Igneous Thorn','Obsidian Tree','Phoenix Tree'],['Hazel','Moon Birch','Runic Jacaranda','Fairy Willow','Celestial Oak','Dream Tree'],['Star Pine','Nebulous Cedar','Comet Maple','Cosmic Ash','Constellation Tree','Infinity Tree'],['Primordial Oak','Sacred Sequoia','Ash of Ages','Titan Cedar','Origin Tree','Eternity Tree']];
const generaES=[['Roble','Haya','Abedul','Arce','Cedro','Fresno'],['Pino','Abeto','Secuoya','Araucaria','Ciprés','Tejo'],['Jatobá','Lapacho','Caoba','Jacarandá','Cumaru','Palo de Brasil'],['Sauce','Mangle','Aliso','Ciprés Calvo','Árbol de Resina','Raíz Espíritu'],['Castaño','Nogal','Olmo','Liquidámbar','Cerezo','Roble Ámbar'],['Abedul Blanco','Pino Blanco','Abeto Azul','Cedro de Hielo','Sauce Boreal','Árbol Aurora'],['Acacia de Ceniza','Cedro de Brasa','Caoba Roja','Espino Ígneo','Árbol Obsidiana','Árbol Fénix'],['Avellano','Abedul Lunar','Jacarandá Rúnico','Sauce de Hadas','Roble Celestial','Árbol de los Sueños'],['Pino Estelar','Cedro Nebuloso','Arce Cometa','Fresno Cósmico','Árbol Constelación','Árbol del Infinito'],['Roble Primordial','Secuoya Sagrada','Fresno de las Eras','Cedro de los Titanes','Árbol del Origen','Árbol de la Eternidad']];
const axesEN=['Wood','Smooth Stone','Flint','Reinforced Root','Dense Resin','Thorn','Ancient Cedar','Green Quartz','Amber','Braided Root','Runic Bark','Wild Crystal','Frost','Ember','Living Obsidian','Aurora','Moonlight','Guardian','Dream','Star','Comet','Constellation','Titan','Origin','Eternity'],axesES=['Madera','Piedra Lisa','Sílex','Raíz Reforzada','Resina Densa','Espina','Cedro Antiguo','Cuarzo Verde','Ámbar','Raíz Trenzada','Corteza Rúnica','Cristal Silvestre','Escarcha','Brasa','Obsidiana Viva','Aurora','Luz de Luna','Guardián','Sueño','Estrella','Cometa','Constelación','Titán','Origen','Eternidad'];
const familiesEN=['Human','Dwarf','Elf','Goblin','Orc','Monster','Slime','Alien','Animal'],familiesES=['Humano','Enano','Elfo','Goblin','Orco','Monstruo','Slime','Alienígena','Animal'];
export default [...rows.trim().split('\n').map(x=>x.split('|')),...FOREST_BIOMES.map((b,i)=>[b.name,biomeEN[i],biomeES[i]]),...FORESTS.map(f=>[f.name,`${biomeEN[f.biome]} ${landmarkEN[f.landmark]}`,`${biomeES[f.biome]} ${landmarkES[f.landmark]}`]),...TREES.flatMap(tree=>{const i=FORESTS[tree.forest-1].landmark,en=`${generaEN[tree.biome][tree.rarity]} ${landmarkEN[i]}`,es=`${generaES[tree.biome][tree.rarity]} ${landmarkES[i]}`;return [[tree.name,en,es],[tree.woodName,`${en} Wood`,`Madera de ${es}`]];}),...AXES.map((a,i)=>[a.name,`${axesEN[i]} Axe`,`Hacha de ${axesES[i]}`]),...LUMBERJACKS.map(m=>[m.name,m.name.replace('do Bosque','of the Grove'),m.name.replace('do Bosque','del Bosque')]),...FOREST_ITEMS.map(item=>{if(item.kind==='wood'){const tree=TREES.find(t=>t.id===item.itemId);return [item.description,`Forest ${tree.forest} · ${tree.price} Gold.`,`Bosque ${tree.forest} · ${tree.price} Oro.`];}if(item.kind==='lumberjack'){const index=Math.floor(Number(item.itemId)/2);return [item.description,`${familiesEN[index]} lumberjack with random attributes and passive.`,`Leñador ${familiesES[index]} con atributos y pasiva aleatorios.`];}if(item.kind==='axe'){const a=AXES.find(a=>a.id===item.itemId);return [item.description,`Forests ${a.tier*4+1}–${a.tier*4+4} · Strength ×${a.power.toFixed(2)}.`,`Bosques ${a.tier*4+1}–${a.tier*4+4} · Fuerza ×${a.power.toFixed(2)}.`];}return rows.trim().split('\n').map(x=>x.split('|')).find(x=>x[0]===item.description);}).filter(Boolean)];
