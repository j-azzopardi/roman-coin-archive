// Which Wikimedia Commons file illustrates which part of the site.
// key prefixes: ruler-<slug>, type-<slug>, denom-<slug>, dynasty-<slug>, page-<name>.
// Coin photos were checked against their catalogue reference before being listed.

export const MANIFEST = [
  // Rulers: portrait busts where a good one exists, otherwise the ruler's own coin.
  { key: "ruler-julius-caesar", file: "Retrato_de_Julio_César_(26724093101)_(cropped).jpg", alt: "The Tusculum portrait of Julius Caesar, a marble head made in his lifetime or shortly after" },
  { key: "ruler-brutus", file: "Brutus Eid Mar.jpg", alt: "EID MAR denarius of Brutus: his portrait on one side, a cap of liberty between two daggers on the other" },
  { key: "ruler-augustus", file: "Augustus_of_Prima_Porta.jpg", alt: "The Augustus of Prima Porta, a marble statue of the emperor in armour" },
  { key: "ruler-tiberius", file: "8095_-_Roma_-_Ara_Pacis_-_Tiberio_-_Foto_Giovanni_Dall'Orto_-_28-Mar-2008.jpg", alt: "Portrait of Tiberius in the Ara Pacis Museum, Rome" },
  { key: "ruler-caligula", file: "Caligula.Carlsberg_Glyptotek.(cropped).jpg", alt: "Marble portrait head of Caligula, Ny Carlsberg Glyptotek" },
  { key: "ruler-claudius", file: "Claudius_crop.jpg", alt: "Marble portrait of the emperor Claudius" },
  { key: "ruler-nero", file: "Nero_Glyptothek_Munich_321.jpg", alt: "Marble bust of Nero, Glyptothek Munich" },
  { key: "ruler-galba", file: "Gold_Aureus_of_Galba_(MANTIS).jpg", alt: "Gold aureus of Galba, American Numismatic Society collection" },
  { key: "ruler-otho", file: "Statue_of_the_emperor_Otho,_Ma_1215_(cropped1).jpg", alt: "Statue of the emperor Otho, Louvre" },
  { key: "ruler-vitellius", file: "Gold_Aureus_of_Vitellius_(MANTIS).jpg", alt: "Gold aureus of Vitellius, American Numismatic Society collection" },
  { key: "ruler-vespasian", file: "Vespasian,_from_Naples,_c._AD_70,_Ny_Carlsberg_Glyptotek,_Copenhagen_(13646730625).jpg", alt: "Marble portrait of Vespasian from Naples, about AD 70" },
  { key: "ruler-titus", file: "Titus_Ny_Carlsberg_Glyptotek_IN3159.jpg", alt: "Marble portrait of Titus, Ny Carlsberg Glyptotek" },
  { key: "ruler-domitian", file: "Domiziano_da_collezione_albani,_fine_del_I_sec._dc._02.JPG", alt: "Marble bust of Domitian from the Albani collection, late 1st century AD" },
  { key: "ruler-trajan", file: "Traianus_Glyptothek_Munich_72.jpg", alt: "Marble bust of Trajan, Glyptothek Munich" },
  { key: "ruler-hadrian", file: "München_SMAEK_2019-03-23n.jpg", alt: "Portrait of Hadrian in the State Museum of Egyptian Art, Munich" },
  { key: "ruler-marcus-aurelius", file: "MSR-ra-61-b-1-DM.jpg", alt: "Marble bust of Marcus Aurelius, Musée Saint-Raymond, Toulouse" },
  { key: "ruler-constantine-the-great", file: "Constantine_I_the_Great.jpg", alt: "Portrait of Constantine the Great" },

  // Coin types: each photo shows the catalogued type.
  { key: "type-eid-mar-denarius", file: "Brutus Eid Mar.jpg", alt: "EID MAR denarius: Brutus's portrait, and a cap of liberty between two daggers with EID MAR below" },
  { key: "type-elephant-denarius", file: "CaesarElephant.jpg", alt: "Julius Caesar's elephant denarius, Crawford 443/1: elephant trampling a serpent, and priestly implements" },
  { key: "type-venus-aeneas-denarius", file: "Denarius Aineias CAESAR Staatliche Münzsammlung.jpg", alt: "Caesar denarius of 47–46 BC: Aeneas carrying his father Anchises and the Palladium, legend CAESAR" },
  { key: "type-dict-perpetvo-portrait-denarius", file: "Iulius Caesar denarius 44 BC 851830.jpg", alt: "Caesar portrait denarius of 44 BC, CAESAR DICT PERPETVO, Venus Victrix on the reverse (Crawford 480/10)" },
  { key: "type-gaius-lucius-denarius", file: "Augustus, denarius, 7-6 BC. RIC 1 (2) (Augustus), 207. (FindID 228153).jpg", alt: "Denarius of Augustus, RIC I 207: Gaius and Lucius Caesar standing with shields and spears" },
  { key: "type-tribute-penny-denarius", file: "Emperor Tiberius Denarius - Tribute Penny.jpg", alt: "Tribute penny denarius of Tiberius: laureate head, and a seated figure with PONTIF MAXIM" },
  { key: "type-salus-denarius", file: "NERO-RIC I 60-780423 SALUS DENARIUS.jpg", alt: "Denarius of Nero, RIC I 60: laureate head, and Salus seated with SALVS below" },

  // Denominations (the quinarius has no reliably described photo yet).
  { key: "denom-aureus", file: "Aureus_of_Septimius_Severus,_AD_193.jpg", alt: "Gold aureus of Septimius Severus, AD 193" },
  { key: "denom-denarius", file: "Octavian_and_Antony_denarius.jpg", alt: "Silver denarius of Octavian and Mark Antony, struck at Ephesus" },
  { key: "denom-sestertius", file: "ArSestertiusDioscuri.jpg", alt: "Early silver sestertius of the Republic, after 211 BC: Roma and the Dioscuri" },
  { key: "denom-dupondius", file: "0201trajan.jpg", alt: "Brass dupondius of Trajan" },
  { key: "denom-as", file: "Vecchi_051_-_transparent_background.PNG", alt: "Cast bronze aes grave as of the early Republic, about 240–225 BC" },
  { key: "denom-antoninianus", file: "7antoninianii.jpg", alt: "Seven antoniniani showing the coin's fall from silver to bronze in the 3rd century" },
  { key: "denom-solidus", file: "Theodosius_II_solidus.jpg", alt: "Gold solidus of Theodosius II" },

  // Dynasties
  { key: "dynasty-late-republic", file: "Vincenzo_Camuccini_-_La_morte_di_Cesare.jpg", alt: "The Death of Caesar, painting by Vincenzo Camuccini" },
  { key: "dynasty-julio-claudian", file: "Statue-Augustus.jpg", alt: "Marble statue of Augustus" },
  { key: "dynasty-four-emperors", file: "Year_of_the_Four_Emperors.jpg", alt: "Coins of Galba, Otho, Vitellius and Vespasian, the four emperors of AD 69" },
  { key: "dynasty-flavian", file: "The_Triumph_of_Titus_Alma_Tadema.jpg", alt: "The Triumph of Titus, painting by Lawrence Alma-Tadema" },
  { key: "dynasty-nerva-antonine", file: "Roman_Empire_125.png", alt: "Map of the Roman Empire in AD 125 under Hadrian" },
  { key: "dynasty-constantinian", file: "Römische_Goldmünze_Gaudium_Romanorum.jpg", alt: "Gold coin of the Constantinian period with the legend GAVDIVM ROMANORVM" },

  // Section pages
  { key: "page-home", file: "Coin_collection.jpg", alt: "A coin collection: an album with a pile of coins in front of it" },
  { key: "page-roman", file: "Roman_Empire_Trajan_117AD.png", alt: "Map of the Roman Empire at its greatest extent under Trajan, AD 117" },
  { key: "page-twelve-caesars", file: "Suetonius,_De_vita_Caesarum,_Berlin,_Ms._lat._fol._28.jpg", alt: "A manuscript page of Suetonius's Lives of the Caesars, Berlin State Library" },
  { key: "page-value", file: "Marcus_Aurelius_Denarius2.jpg", alt: "Silver denarius of Marcus Aurelius" },
  { key: "page-guides", file: "Coin_collectors_and_enthusiasts_by_Yogabrata_Chakraborty,_2022.jpg", alt: "Coin collectors examining coins at a fair" },
];
