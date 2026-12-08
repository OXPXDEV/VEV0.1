import {FISH,RODS,FISHER_APPEARANCES,FISHER_FAMILIES,FISHING_ITEMS} from '../game/fishing-catalog.mjs';
const rows=`
MINA|MINE|MINA
PESCA|FISHING|PESCA
Pesca|Fishing|Pesca
Rio|River|Río
Pescadores|Fishers|Pescadores
Peixes|Fish|Peces
Varas|Rods|Cañas
Materiais de pesca|Fishing materials|Materiales de pesca
Baús de Pesca|Fishing Chests|Cofres de Pesca
Escolher profissão|Choose profession|Elegir profesión
Mineração|Mining|Minería
Mineração e pesca automáticas continuam|Automatic mining and fishing continue|La minería y la pesca automáticas continúan
PRIMEIROS PASSOS NO RIO|FIRST STEPS AT THE RIVER|PRIMEROS PASOS EN EL RÍO
Seu primeiro dia de pesca|Your first day of fishing|Tu primer día de pesca
Abra seu baú de pesca|Open your fishing chest|Abre tu cofre de pesca
Monte sua equipe|Build your team|Forma tu equipo
Acompanhe a primeira entrega|Watch the first delivery|Observa la primera entrega
Receba um baú, uma chave e uma Vara de Bambu para começar.|Claim a chest, a key and a Bamboo Rod to get started.|Recibe un cofre, una llave y una Caña de Bambú para empezar.
Use a chave no baú. Seu primeiro pescador vem com uma passiva aleatória.|Use the key on the chest. Your first fisher has a random passive.|Usa la llave en el cofre. Tu primer pescador tiene una pasiva aleatoria.
Escolha o primeiro espaço da equipe e equipe seu pescador. A Vara de Bambu será equipada automaticamente.|Choose the first team slot and equip your fisher. The Bamboo Rod will be equipped automatically.|Elige el primer espacio del equipo y equipa a tu pescador. La Caña de Bambú se equipará automáticamente.
O pescador irá capturar um peixe, atravessar a margem e guardá-lo no baú da cabana. Só então ele entra no inventário.|The fisher will catch a fish, walk along the bank and store it in the cabin chest. Only then does it enter your inventory.|El pescador capturará un pez, recorrerá la orilla y lo guardará en el cofre de la cabaña. Solo entonces entra en tu inventario.
Receber kit de pesca|Claim fishing kit|Recibir kit de pesca
Kit de pesca recebido.|Fishing kit received.|Kit de pesca recibido.
Abrir meu primeiro baú|Open my first chest|Abrir mi primer cofre
Equipar primeiro pescador|Equip first fisher|Equipar al primer pescador
Entrega automática em andamento|Automatic delivery in progress|Entrega automática en curso
O rio está logo adiante.|The river is just ahead.|El río está más adelante.
Descubra a quinta mina para liberar a pesca. Mineração e pesca funcionarão juntas, com equipes independentes.|Discover the fifth mine to unlock fishing. Mining and fishing run together, with independent teams.|Descubre la quinta mina para desbloquear la pesca. Minería y pesca funcionan juntas, con equipos independientes.
Descubra a quinta mina para liberar a pesca.|Discover the fifth mine to unlock fishing.|Descubre la quinta mina para desbloquear la pesca.
ÀS MARGENS DO VEIO ETERNO|ON THE BANKS OF VEIO ETERNO|A ORILLAS DE VEIO ETERNO
Cada captura tem um caminho.|Every catch has a journey.|Cada captura tiene un camino.
Pesque, leve até a cabana e guarde suas descobertas.|Fish, carry your catch to the cabin and store your discoveries.|Pesca, lleva tus capturas a la cabaña y guarda tus descubrimientos.
Maestria de Pesca|Fishing Mastery|Maestría de Pesca
Cabana do rio|River cabin|Cabaña del río
Um peixe por viagem. A caminhada, a fila e o depósito fazem parte da produção.|One fish per trip. Walking, queuing and depositing are part of production.|Un pez por viaje. Caminar, esperar turno y depositar forman parte de la producción.
Gerenciar pescadores|Manage fishers|Gestionar pescadores
Oficina de varas|Rod workshop|Taller de cañas
Abrir armazenamento|Open storage|Abrir almacén
100% online · 25% offline por até 24 horas. As duas equipes continuam trabalhando.|100% online · 25% offline for up to 24 hours. Both teams keep working.|100% en línea · 25% sin conexión hasta 24 horas. Ambos equipos siguen trabajando.
Últimas entregas|Latest deliveries|Últimas entregas
pescadores trabalhando|fishers working|pescadores trabajando
peixes guardados|fish stored|peces guardados
peixes guardados no baú da cabana|fish stored in the cabin chest|peces guardados en el cofre de la cabaña
Coleção de peixes|Fish collection|Colección de peces
Equipe de pesca|Fishing team|Equipo de pesca
20 espaços independentes da equipe de mineração. Dois espaços gratuitos, oito por Ouro e dez por Lumita.|20 slots independent of your mining team. Two free slots, eight for Gold and ten for Lumita.|20 espacios independientes del equipo minero. Dos gratuitos, ocho por Oro y diez por Lumita.
Escolher pescador|Choose fisher|Elegir pescador
Equipar pescador|Equip fisher|Equipar pescador
Equipar vara|Equip rod|Equipar caña
Retirar vara|Unequip rod|Quitar caña
Mover para reserva|Move to reserve|Mover a la reserva
Comprar espaço permanente por|Buy permanent slot for|Comprar espacio permanente por
Liberar espaço|Unlock slot|Desbloquear espacio
Libere o anterior|Unlock previous slot|Desbloquea el anterior
Liberar espaço de pesca|Unlock fishing slot|Desbloquear espacio de pesca
Abra baús de pesca para receber novas cartas.|Open fishing chests to receive new cards.|Abre cofres de pesca para recibir nuevas cartas.
Controle|Control|Control
Agilidade|Agility|Agilidad
Nível máximo|Maximum level|Nivel máximo
Passiva permanente do pescador|Permanent fisher passive|Pasiva permanente del pescador
Em transporte · ainda fora do inventário|In transit · not in inventory yet|En transporte · aún fuera del inventario
Caminhando até o rio|Walking to the river|Caminando hacia el río
Lançando a linha|Casting the line|Lanzando el sedal
Esperando um peixe|Waiting for a fish|Esperando un pez
Recolhendo o peixe|Reeling in the fish|Recogiendo el pez
Levando peixe ao baú|Carrying fish to the chest|Llevando el pez al cofre
Aguardando para guardar|Waiting to deposit|Esperando para guardar
Chegando ao baú|Approaching the chest|Llegando al cofre
Guardando o peixe|Storing the fish|Guardando el pez
Sem vara|No rod|Sin caña
Na reserva|In reserve|En la reserva
Mãos pacientes|Patient hands|Manos pacientes
Lançamento ágil|Agile casting|Lanzamiento ágil
Olhos do rio|River eyes|Ojos del río
Cestos abundantes|Abundant baskets|Cestas abundantes
Companheiro do rio|River companion|Compañero del río
Aprendiz das correntes|Current apprentice|Aprendiz de las corrientes
Humano|Human|Humano
Anão|Dwarf|Enano
Elfo|Elf|Elfo
Goblin|Goblin|Goblin
Orc|Orc|Orco
Monstro|Monster|Monstruo
Slime|Slime|Slime
Alien|Alien|Alienígena
Animal|Animal|Animal
Fibra de Junco|Reed Fiber|Fibra de Junco
Escama Resistente|Tough Scale|Escama Resistente
Pérola de Rio|River Pearl|Perla de Río
Cristal da Correnteza|Current Crystal|Cristal de la Corriente
Fabrique quantas varas precisar com Ouro e materiais de pesca. Cada nível de maestria revela uma receita.|Craft as many rods as you need with Gold and fishing materials. Each mastery level reveals a recipe.|Fabrica las cañas que necesites con Oro y materiales de pesca. Cada nivel de maestría revela una receta.
Receita bloqueada|Recipe locked|Receta bloqueada
Fabricar vara|Craft rod|Fabricar caña
Vara fabricada e enviada ao inventário.|Rod crafted and delivered to inventory.|Caña fabricada y enviada al inventario.
60 espécies. As chances abaixo consideram a maestria, a vara e a sorte do pescador selecionado.|60 species. The odds below account for the selected fisher's mastery, rod and luck.|60 especies. Las probabilidades tienen en cuenta la maestría, la caña y la suerte del pescador seleccionado.
18 aparências, nove famílias e passivas aleatórias. Encontre cartas nos baús de pesca.|18 appearances, nine families and random passives. Find cards in fishing chests.|18 apariencias, nueve familias y pasivas aleatorias. Encuentra cartas en los cofres de pesca.
Pescadores do rio|River fishers|Pescadores del río
Pescador para calcular chances|Fisher for odds calculation|Pescador para calcular probabilidades
Sem pescador selecionado|No fisher selected|Ningún pescador seleccionado
Descoberto|Discovered|Descubierto
Ainda não pescado|Not caught yet|Aún no pescado
Baú de Pesca|Fishing Chest|Cofre de Pesca
Chave de Pesca|Fishing Key|Llave de Pesca
Uma chave e um baú por pescador. Abra até cinco de uma vez.|One key and one chest per fisher. Open up to five at once.|Una llave y un cofre por pescador. Abre hasta cinco a la vez.
Ver chances|View odds|Ver probabilidades
baús disponíveis|chests available|cofres disponibles
chaves disponíveis|keys available|llaves disponibles
Revelando pescadores…|Revealing fishers…|Revelando pescadores…
Abrir baú de pesca|Open fishing chest|Abrir cofre de pesca
Pescador recebido no inventário.|Fisher received in inventory.|Pescador recibido en el inventario.
Baús e chaves podem aparecer em qualquer captura. São creditados após a entrega e podem ser vendidos no mercado.|Chests and keys can drop from any catch. They are credited after delivery and can be sold on the market.|Los cofres y las llaves pueden aparecer en cualquier captura. Se acreditan después de la entrega y pueden venderse en el mercado.
O primeiro baú do tutorial garante um pescador comum. Os demais usam estas chances, iguais para todas as aparências:|The first tutorial chest guarantees a common fisher. Other chests use these odds, identical for every appearance:|El primer cofre del tutorial garantiza un pescador común. Los demás usan estas probabilidades, iguales para todas las apariencias:
Baú por captura|Chest per catch|Cofre por captura
Chave por captura|Key per catch|Llave por captura
Vender todos os peixes destravados por|Sell all unlocked fish for|Vender todos los peces desbloqueados por
Vender todos os peixes|Sell all fish|Vender todos los peces
Vender peixe|Sell fish|Vender pez
Material de pesca para fabricar varas.|Fishing material for crafting rods.|Material de pesca para fabricar cañas.
Abre um Baú de Pesca.|Opens a Fishing Chest.|Abre un Cofre de Pesca.
Consome uma Chave de Pesca e entrega uma carta de pescador.|Consumes a Fishing Key and awards a fisher card.|Consume una Llave de Pesca y entrega una carta de pescador.
Item de pesca disponível|Available fishing item|Artículo de pesca disponible
Arraste para explorar · Clique no pescador, cabana ou baú|Drag to explore · Click a fisher, cabin or chest|Arrastra para explorar · Haz clic en un pescador, la cabaña o el cofre
Rio com pescadores trabalhando e entregando peixes no baú|River with fishers working and delivering fish to the chest|Río con pescadores trabajando y entregando peces al cofre
PESCA AUTOMÁTICA · RIO DAS NASCENTES|AUTOMATIC FISHING · HEADWATER RIVER|PESCA AUTOMÁTICA · RÍO DE LOS MANANTIALES
Centralizar rio|Center river|Centrar río
Carregando pesca…|Loading fishing…|Cargando pesca…
Configurações do rio, progressão, receitas e recompensas. Os saldos e itens dos jogadores são preservados.|River settings, progression, recipes and rewards. Player balances and items are preserved.|Configuración del río, progresión, recetas y recompensas. Se conservan los saldos y artículos de los jugadores.
Ritmo da pesca|Fishing pace|Ritmo de pesca
Velocidade de caminhada|Walking speed|Velocidad al caminar
Espera pela captura (s)|Catch wait (s)|Espera de captura (s)
Recolhimento base (s)|Base reeling time (s)|Tiempo base de recogida (s)
Tempo de depósito (s)|Deposit time (s)|Tiempo de depósito (s)
Baú por captura (%)|Chest per catch (%)|Cofre por captura (%)
Chave por captura (%)|Key per catch (%)|Llave por captura (%)
Raridades de peixes e baús|Fish and chest rarities|Rarezas de peces y cofres
Cada grupo deve somar 100%. As chances de peixe são normalizadas entre as espécies liberadas; a sorte melhora os raros.|Each group must total 100%. Fish odds are normalized among unlocked species; luck improves rare catches.|Cada grupo debe sumar 100%. Las probabilidades se normalizan entre las especies desbloqueadas; la suerte mejora los peces raros.
Espaços e maestria|Slots and mastery|Espacios y maestría
Espaços por Ouro|Gold slots|Espacios por Oro
Espaços por Lumita|Lumita slots|Espacios por Lumita
XP acumulado de maestria|Cumulative mastery XP|XP acumulada de maestría
Salvar configurações de pesca|Save fishing settings|Guardar configuración de pesca
Catálogo de pesca|Fishing catalog|Catálogo de pesca
Preço em Ouro|Price in Gold|Precio en Oro
Dificuldade|Difficulty|Dificultad
Custo em Ouro|Cost in Gold|Coste en Oro
Entregar item ao jogador|Grant item to player|Entregar artículo al jugador
Jogador|Player|Jugador
Selecione um jogador|Select a player|Selecciona un jugador
Entregar item selecionado|Grant selected item|Entregar artículo seleccionado
Histórico da pesca|Fishing history|Historial de pesca
Buscar|Search|Buscar
Fechar|Close|Cerrar
Conclua a entrega no baú antes de alterar este pescador.|Finish the chest delivery before changing this fisher.|Termina la entrega al cofre antes de modificar este pescador.
Faltam baús ou chaves de pesca.|Not enough fishing chests or keys.|No hay suficientes cofres o llaves de pesca.
Faltam Ouro ou materiais de pesca.|Not enough Gold or fishing materials.|Falta Oro o materiales de pesca.
Vara indisponível.|Rod unavailable.|Caña no disponible.
Pescador indisponível.|Fisher unavailable.|Pescador no disponible.
Item de pesca indisponível ou travado.|Fishing item unavailable or locked.|Artículo de pesca no disponible o bloqueado.
Peixe indisponível ou travado.|Fish unavailable or locked.|Pez no disponible o bloqueado.
O inventário mudou. Confira novamente a venda.|Inventory changed. Review the sale again.|El inventario cambió. Revisa la venta otra vez.
Evolua a Maestria de Pesca para revelar esta receita.|Increase Fishing Mastery to reveal this recipe.|Aumenta la Maestría de Pesca para revelar esta receta.
`;
const fishEN=['Tetra','Piaba','Pearl Cichlid','Guppy','Green Cichlid','Armored Catfish','Tilapia','Wolf Fish','Headstander','Saguiru','Knifefish','Armored Hoplo','Prochilodus','Pacu','Silver Catfish','Pimelodus','Piraputanga','Brycon','Golden Dorado','Spotted Catfish','Surubim','Giant Catfish','Arapaima','Tambaqui','Jade Carp','Moss Catfish','Turquoise Headstander','Ruby Wolf Fish','Amber Pacu','Mirror Fish','Moon Salmon','Violet Eel','Prism Pleco','Crystal Tetra','Pearl Sturgeon','Blue Dorado','Silver Arowana','Runic Puffer','Ghost Cichlid','Mist Fish','Aurora Carp','Sentinel Catfish','Storm Eel','Obsidian Piranha','Star Surubim','Light Pacu','Moon Ray','Sapphire Fish','Current Dragon','Solar Arapaima','Celestial Koi','Spring Guardian','River Colossus','Water Heart','Infinity Tetra','Royal Sturgeon','Twilight Carp','Spring Leviathan','Current Spirit','Eternal Fish'];
const fishES=['Tetra','Piaba','Cíclido Perla','Guppy','Cíclido Verde','Bagrecito','Tilapia','Tararira','Piau','Saguiru','Pez Cuchillo','Tamboatá','Sábalo','Pacú','Bagre Plateado','Bagre Mandi','Piraputanga','Matrinxã','Dorado','Surubí Pintado','Surubí','Bagre Gigante','Arapaima','Tambaquí','Carpa de Jade','Bagre de Musgo','Piau Turquesa','Tararira Rubí','Pacú Ámbar','Pez Espejo','Salmón Lunar','Anguila Violeta','Bagre Prisma','Tetra de Cristal','Esturión de Nácar','Dorado Azul','Arowana Plateada','Pez Globo Rúnico','Cíclido Fantasma','Pez de la Niebla','Carpa de Aurora','Bagre Centinela','Anguila de la Tormenta','Piraña de Obsidiana','Surubí Estelar','Pacú de Luz','Raya Lunar','Pez de Zafiro','Dragón de las Corrientes','Arapaima Solar','Koi Celestial','Guardián de los Manantiales','Coloso del Río','Corazón de las Aguas','Tetra del Infinito','Esturión Real','Carpa del Crepúsculo','Leviatán de los Manantiales','Espíritu de la Corriente','Pez Eterno'];
const rodEN=['Bamboo','Willow','Reinforced Reed','Braided Fiber','Silver Scale','River Pearl','Current','Mother-of-Pearl','Aurora','River Spirit'],rodES=['Bambú','Sauce','Junco Reforzado','Fibra Trenzada','Escama Plateada','Perla de Río','Corriente','Nácar','Aurora','Espíritu del Río'];
const familyEN=['Human','Dwarf','Elf','Goblin','Orc','Monster','Slime','Alien','Animal'],familyES=['Humano','Enano','Elfo','Goblin','Orco','Monstruo','Slime','Alienígena','Animal'];
export default [...FISHER_FAMILIES.map((f,i)=>[`Pescador ${f} com atributos e passiva sorteados.`,`${familyEN[i]} fisher with random attributes and passive.`,`Pescador ${familyES[i]} con atributos y pasiva aleatorios.`]),...rows.trim().split('\n').map(row=>row.split('|')),...FISH.map((x,i)=>[x.name,fishEN[i],fishES[i]]),...RODS.map((x,i)=>[x.name,`${rodEN[i]} Rod`,`Caña de ${rodES[i]}`]),...FISHER_APPEARANCES.map(x=>[x.name,x.name.replace('das Águas','of the Waters'),x.name.replace('das Águas','de las Aguas')]),...FISHING_ITEMS.filter(x=>x.kind==='fish').map(x=>{const f=FISH.find(f=>f.id===x.itemId);return [x.description,`Fish · Mastery ${f.stage} · ${f.price} Gold.`,`Pez · Maestría ${f.stage} · ${f.price} Oro.`];}),...RODS.map(x=>[`Vara T${x.tier+1} · ${x.power.toFixed(2)} de controle.`,`T${x.tier+1} rod · ${x.power.toFixed(2)} control.`,`Caña T${x.tier+1} · ${x.power.toFixed(2)} de control.`])];
